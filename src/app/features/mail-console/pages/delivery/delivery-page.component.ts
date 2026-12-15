import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AlertCircle, CheckCircle2, Clock, LucideAngularModule, Pencil, Plug, Plus, Trash2 } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { MailAdminService } from '../../data/mail-admin.service';
import { MailConsoleStore } from '../../data/mail-console.store';
import { DbMailProfile, DeliverySettings, DeliverySettingsUpdate, DeliveryTestResult, isEmail } from '../../data/mail-console.models';
import { describeAdminError } from '../../data/mail-problems';
import { MailDialog } from '../../ui/confirm-dialog';
import { MailFeedback } from '../../ui/feedback';
import { UI } from '../../ui/mc-ui';
import { DBMAIL_FIELDS, PLACEHOLDER } from '../../ui/samples';
import { McLoadErrorComponent, McSkeletonComponent } from '../../ui/states';

const LIFETIMES: readonly { seconds: number; label: string }[] = [
  { seconds: 120, label: '2 min' },
  { seconds: 300, label: '5 min' },
  { seconds: 900, label: '15 min' },
];
const SCHEDULE_RE = /^\s*\d+\s*[smh](\s*,\s*\d+\s*[smh])*\s*$/;
const PROFILE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,127}$/;

interface ProfileRow {
  /** Local key for tracking; the server name is `original`. */
  key: number;
  original: string | null;
  profileName: string;
  usedFor: string;
  alwaysBcc: string;
}

interface TestView {
  tone: 'ok' | 'err' | 'warn';
  title: string;
  explain: string;
  result: DeliveryTestResult;
}

@Component({
  selector: 'app-mail-delivery-page',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, McSkeletonComponent, McLoadErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './delivery-page.component.html',
})
export class DeliveryPageComponent implements OnInit, OnDestroy {
  protected readonly store = inject(MailConsoleStore);
  private readonly admin = inject(MailAdminService);
  private readonly dialog = inject(MailDialog);
  private readonly feedback = inject(MailFeedback);
  private readonly pageHeader = inject(PageHeaderService);

  protected readonly ui = UI;
  protected readonly ph = PLACEHOLDER;
  protected readonly lifetimes = LIFETIMES;
  protected readonly fields = DBMAIL_FIELDS;
  protected readonly Icons = { ok: CheckCircle2, err: AlertCircle, wait: Clock, plug: Plug, plus: Plus, edit: Pencil, trash: Trash2 };

  // ── Connection ─────────────────────────────────────────────────
  protected readonly form = new FormGroup({
    url: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^https?:\/\/\S+$/)] }),
    issuer: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    audience: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    signingSecret: new FormControl('', { nonNullable: true }),
    tokenLifetimeSeconds: new FormControl(300, { nonNullable: true }),
    retrySchedule: new FormControl('', { nonNullable: true, validators: [Validators.pattern(SCHEDULE_RE)] }),
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly settings = computed(() => this.store.delivery().data);
  /** Unsaved changes: the form differs from what the server returned. */
  protected readonly dirty = computed(() => {
    const s = this.settings();
    const v = this.value();
    if (!s) return false;
    return (
      v.url !== s.url ||
      v.issuer !== s.issuer ||
      v.audience !== s.audience ||
      Number(v.tokenLifetimeSeconds) !== s.tokenLifetimeSeconds ||
      v.retrySchedule !== s.retrySchedule ||
      !!v.signingSecret
    );
  });
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly testing = signal(false);
  protected readonly test = signal<TestView | null>(null);
  protected readonly testError = signal<string | null>(null);

  // ── Profiles ───────────────────────────────────────────────────
  protected readonly rows = signal<ProfileRow[]>([]);
  protected readonly editingKey = signal<number | null>(null);
  protected readonly rowError = signal<string | null>(null);
  protected readonly savingProfiles = signal(false);
  private nextKey = 1;

  constructor() {
    // Fill the form from the server, unless the user has unsaved edits.
    effect(() => {
      const s = this.settings();
      if (!s) return;
      untracked(() => {
        if (!this.dirty()) this.resetForm(s);
      });
    });
    effect(() => {
      const profiles = this.store.profiles().data;
      untracked(() => {
        if (this.editingKey() === null) this.rows.set(profiles.map((p) => this.toRow(p)));
      });
    });
    effect(() => {
      const disabled = this.dirty() || this.testing() || !this.settings();
      untracked(() =>
        this.pageHeader.setHeader({
          buttons: [
            {
              label: this.testing() ? 'Testing…' : 'Test connection',
              icon: Plug,
              variant: 'primary',
              disabled,
              action: () => void this.runTest(),
            },
          ],
        }),
      );
    });
  }

  ngOnInit(): void {
    void this.store.loadDelivery();
    void this.store.loadProfiles();
    void this.store.loadClients();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  protected retry(): void {
    void this.store.loadDelivery(true);
  }

  protected invalid(name: 'url' | 'issuer' | 'audience' | 'retrySchedule'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  // ── Connection actions ─────────────────────────────────────────

  protected async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const v = this.form.getRawValue();
    const body: DeliverySettingsUpdate = {
      url: v.url.trim(),
      issuer: v.issuer.trim(),
      audience: v.audience.trim(),
      tokenLifetimeSeconds: Number(v.tokenLifetimeSeconds),
      retrySchedule: v.retrySchedule.trim(),
    };
    // Blank means "keep the current secret": it is not sent at all.
    if (v.signingSecret) body.signingSecret = v.signingSecret;
    this.saving.set(true);
    this.saveError.set(null);
    try {
      const saved = await firstValueFrom(this.admin.saveDelivery(body));
      this.resetForm(saved);
      this.store.setDelivery(saved);
      this.test.set(null);
      this.feedback.toast('Mailing API settings saved');
    } catch (e) {
      this.saveError.set(describeAdminError(e));
    } finally {
      this.saving.set(false);
    }
  }

  protected discard(): void {
    const s = this.settings();
    if (s) this.resetForm(s);
    this.saveError.set(null);
  }

  /** Tests the saved settings, which is why unsaved changes disable it. */
  protected async runTest(): Promise<void> {
    if (this.dirty() || this.testing()) return;
    this.testing.set(true);
    this.testError.set(null);
    this.test.set(null);
    try {
      const result = await firstValueFrom(this.admin.testDelivery());
      this.test.set(explainTest(result));
    } catch (e) {
      this.testError.set(describeAdminError(e));
    } finally {
      this.testing.set(false);
    }
  }

  private resetForm(s: DeliverySettings): void {
    this.form.reset({
      url: s.url,
      issuer: s.issuer,
      audience: s.audience,
      signingSecret: '',
      tokenLifetimeSeconds: s.tokenLifetimeSeconds,
      retrySchedule: s.retrySchedule,
    });
  }

  // ── Profiles ───────────────────────────────────────────────────

  protected usersOf(row: ProfileRow): string[] {
    if (!row.original) return [];
    return (this.store.profileUsers().get(row.original) ?? []).map((c) => c.name);
  }

  protected clientCount(row: ProfileRow): number {
    const fromApi = this.store.profiles().data.find((p) => p.profileName === row.original)?.clientCount;
    return fromApi ?? this.usersOf(row).length;
  }

  protected addProfile(): void {
    if (this.editingKey() !== null) return;
    const row: ProfileRow = { key: this.nextKey++, original: null, profileName: '', usedFor: '', alwaysBcc: '' };
    this.rows.update((r) => [...r, row]);
    this.editingKey.set(row.key);
    this.rowError.set(null);
  }

  protected edit(row: ProfileRow): void {
    if (this.editingKey() !== null) return;
    this.editingKey.set(row.key);
    this.rowError.set(null);
  }

  protected setField(row: ProfileRow, field: 'profileName' | 'usedFor' | 'alwaysBcc', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.rows.update((list) => list.map((r) => (r.key === row.key ? { ...r, [field]: value } : r)));
  }

  protected cancelEdit(): void {
    this.editingKey.set(null);
    this.rowError.set(null);
    this.rows.set(this.store.profiles().data.map((p) => this.toRow(p)));
  }

  protected bccProblems(row: ProfileRow): string[] {
    return row.alwaysBcc
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !isEmail(s));
  }

  protected async saveRow(row: ProfileRow): Promise<void> {
    const name = row.profileName.trim();
    const error = !name
      ? 'Profile name is required.'
      : !PROFILE_NAME_RE.test(name)
        ? 'Use letters, digits, space, dot, dash or underscore.'
        : this.rows().some((r) => r.key !== row.key && r.profileName.trim() === name)
          ? 'Another profile has this name.'
          : this.bccProblems(row).length
            ? `Not an email address: ${this.bccProblems(row).join(', ')}`
            : row.original && row.original !== name && this.usersOf(row).length
              ? `Renaming would break ${this.usersOf(row).join(', ')}. Add a new profile instead.`
              : null;
    if (error) {
      this.rowError.set(error);
      return;
    }
    await this.saveAll(this.rows().map((r) => (r.key === row.key ? { ...r, profileName: name } : r)));
  }

  protected async remove(row: ProfileRow): Promise<void> {
    const users = this.usersOf(row);
    if (users.length) {
      await this.dialog.confirm({
        title: `${row.profileName} is in use`,
        message: 'Remove it from these clients on the Clients screen first:',
        details: users,
        confirmLabel: '',
        infoOnly: true,
      });
      return;
    }
    const ok = await this.dialog.confirm({
      title: `Delete profile ${row.profileName}?`,
      message: 'mail-api stops accepting it. The Database Mail profile in SQL Server is not touched.',
      confirmLabel: 'Delete profile',
      tone: 'danger',
    });
    if (ok) await this.saveAll(this.rows().filter((r) => r.key !== row.key && r.original !== null));
  }

  private async saveAll(rows: ProfileRow[]): Promise<void> {
    const body: DbMailProfile[] = rows
      .filter((r) => r.original !== null || r.key === this.editingKey())
      .map((r) => ({ profileName: r.profileName.trim(), usedFor: r.usedFor.trim(), alwaysBcc: normaliseBcc(r.alwaysBcc) }));
    this.savingProfiles.set(true);
    this.rowError.set(null);
    try {
      const saved = await firstValueFrom(this.admin.saveProfiles(body));
      this.editingKey.set(null);
      this.store.setProfiles(saved);
      this.feedback.toast('Profiles saved');
    } catch (e) {
      // Keep the row open with what was typed.
      this.rowError.set(describeAdminError(e));
    } finally {
      this.savingProfiles.set(false);
    }
  }

  private toRow(p: DbMailProfile): ProfileRow {
    return { key: this.nextKey++, original: p.profileName, profileName: p.profileName, usedFor: p.usedFor, alwaysBcc: p.alwaysBcc };
  }
}

function normaliseBcc(text: string): string {
  return text
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
}

function explainTest(r: DeliveryTestResult): TestView {
  const s = r.mailingApiStatus;
  if (s === null) {
    return { tone: 'err', title: 'Not reachable', explain: 'Timeout or connection refused. Check the URL and that mail-api can reach it.', result: r };
  }
  if (s === 400) {
    return {
      tone: 'ok',
      title: 'Signature accepted',
      explain: 'The mailing API checked the JWT and then refused the empty body. That is the expected good result.',
      result: r,
    };
  }
  if (s === 401 || s === 403) {
    return { tone: 'err', title: 'JWT refused', explain: 'The issuer, audience or signing secret is wrong.', result: r };
  }
  if (s >= 500) {
    return { tone: 'err', title: 'Not reachable', explain: 'The mailing API answered with a server error.', result: r };
  }
  if (s >= 200 && s < 300) {
    return { tone: 'warn', title: 'Unexpected success', explain: 'It accepted an empty request. Check the mailing API.', result: r };
  }
  return { tone: 'warn', title: `HTTP ${s}`, explain: 'Not a status this test expects.', result: r };
}
