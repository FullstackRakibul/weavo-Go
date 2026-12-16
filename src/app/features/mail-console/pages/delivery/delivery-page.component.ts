import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { LucideAngularModule, Pencil, Plus, Trash2 } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { MailAdminService } from '../../data/mail-admin.service';
import { MailConsoleStore } from '../../data/mail-console.store';
import { DbMailProfile, DbMailProfileUpdate, isEmail } from '../../data/mail-console.models';
import { describeAdminError } from '../../data/mail-problems';
import { MailDialog } from '../../ui/confirm-dialog';
import { MailFeedback } from '../../ui/feedback';
import { UI } from '../../ui/mc-ui';
import { DBMAIL_FIELDS, PLACEHOLDER } from '../../ui/samples';
import { McLoadErrorComponent, McSkeletonComponent } from '../../ui/states';

const PROFILE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,127}$/;
const MIN_LIFETIME = 60;
const MIN_SECRET = 32;

interface ProfileRow {
  /** Local key for tracking; the server name is `original`. */
  key: number;
  original: string | null;
  profileName: string;
  usedFor: string;
  alwaysBcc: string;
  jwtIssuer: string;
  jwtSecretSet: boolean;
  /** Typed in the edit row only; blank keeps the stored secret. */
  jwtSecret: string;
  defaultLifetimeSeconds: string;
  maxLifetimeSeconds: string;
}

type RowField = 'profileName' | 'usedFor' | 'alwaysBcc' | 'jwtIssuer' | 'jwtSecret' | 'defaultLifetimeSeconds' | 'maxLifetimeSeconds';

@Component({
  selector: 'app-mail-delivery-page',
  standalone: true,
  imports: [LucideAngularModule, McSkeletonComponent, McLoadErrorComponent],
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
  protected readonly fields = DBMAIL_FIELDS;
  protected readonly Icons = { plus: Plus, edit: Pencil, trash: Trash2 };

  protected readonly settings = computed(() => this.store.delivery().data);
  protected readonly retryText = computed(() => (this.settings()?.retryDelaysSeconds ?? []).map(duration).join(', '));

  // ── Profiles ───────────────────────────────────────────────────
  protected readonly rows = signal<ProfileRow[]>([]);
  protected readonly editingKey = signal<number | null>(null);
  protected readonly rowError = signal<string | null>(null);
  protected readonly savingProfiles = signal(false);
  private nextKey = 1;

  constructor() {
    effect(() => {
      const profiles = this.store.profiles().data;
      untracked(() => {
        if (this.editingKey() === null) this.rows.set(profiles.map((p) => this.toRow(p)));
      });
    });
  }

  ngOnInit(): void {
    this.pageHeader.setHeader({ buttons: [] });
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

  // ── Profiles ───────────────────────────────────────────────────

  protected usersOf(row: ProfileRow): string[] {
    if (!row.original) return [];
    return (this.store.profileUsers().get(row.original) ?? []).map((c) => c.name);
  }

  protected clientCount(row: ProfileRow): number {
    return this.store.profiles().data.find((p) => p.profileName === row.original)?.clientCount ?? 0;
  }

  protected addProfile(): void {
    if (this.editingKey() !== null) return;
    const row: ProfileRow = {
      key: this.nextKey++,
      original: null,
      profileName: '',
      usedFor: '',
      alwaysBcc: '',
      jwtIssuer: 'weavogo-mail',
      jwtSecretSet: false,
      jwtSecret: '',
      defaultLifetimeSeconds: '300',
      maxLifetimeSeconds: '900',
    };
    this.rows.update((r) => [...r, row]);
    this.editingKey.set(row.key);
    this.rowError.set(null);
  }

  protected edit(row: ProfileRow): void {
    if (this.editingKey() !== null) return;
    this.editingKey.set(row.key);
    this.rowError.set(null);
  }

  protected setField(row: ProfileRow, field: RowField, event: Event): void {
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

  /** Lifetime problem for the edit row, shown under the inputs. */
  protected lifetimeProblem(row: ProfileRow): string | null {
    const def = Number(row.defaultLifetimeSeconds);
    const max = Number(row.maxLifetimeSeconds);
    if (!Number.isInteger(def) || def < MIN_LIFETIME || !Number.isInteger(max) || max < MIN_LIFETIME) {
      return `Lifetimes are whole seconds, at least ${MIN_LIFETIME}.`;
    }
    return max < def ? 'Maximum must not be lower than default.' : null;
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
            : !row.jwtIssuer.trim()
              ? 'JWT issuer is required.'
              : row.jwtSecret && row.jwtSecret.length < MIN_SECRET
                ? `The JWT secret must be at least ${MIN_SECRET} characters.`
                : !row.jwtSecret && !row.jwtSecretSet
                  ? 'A new profile needs a JWT secret.'
                  : this.lifetimeProblem(row)
                    ? this.lifetimeProblem(row)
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
      message: 'The mail API stops accepting it. The Database Mail profile in SQL Server is not touched.',
      confirmLabel: 'Delete profile',
      tone: 'danger',
    });
    if (ok) await this.saveAll(this.rows().filter((r) => r.key !== row.key && r.original !== null));
  }

  private async saveAll(rows: ProfileRow[]): Promise<void> {
    const body: DbMailProfileUpdate[] = rows
      .filter((r) => r.original !== null || r.key === this.editingKey())
      .map((r) => {
        const p: DbMailProfileUpdate = {
          profileName: r.profileName.trim(),
          usedFor: r.usedFor.trim(),
          alwaysBcc: normaliseBcc(r.alwaysBcc),
          jwtIssuer: r.jwtIssuer.trim(),
          defaultLifetimeSeconds: Number(r.defaultLifetimeSeconds),
          maxLifetimeSeconds: Number(r.maxLifetimeSeconds),
        };
        // Blank keeps the stored secret: it is not sent at all.
        if (r.jwtSecret) p.jwtSecret = r.jwtSecret;
        return p;
      });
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
    return {
      key: this.nextKey++,
      original: p.profileName,
      profileName: p.profileName,
      usedFor: p.usedFor,
      alwaysBcc: p.alwaysBcc,
      jwtIssuer: p.jwtIssuer,
      jwtSecretSet: p.jwtSecretSet,
      jwtSecret: '',
      defaultLifetimeSeconds: String(p.defaultLifetimeSeconds),
      maxLifetimeSeconds: String(p.maxLifetimeSeconds),
    };
  }
}

function normaliseBcc(text: string): string {
  return text
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
}

/** 30 → "30 s", 120 → "2 min", 7200 → "2 h". */
export function duration(seconds: number): string {
  if (seconds % 3600 === 0) return `${seconds / 3600} h`;
  if (seconds % 60 === 0) return `${seconds / 60} min`;
  return `${seconds} s`;
}
