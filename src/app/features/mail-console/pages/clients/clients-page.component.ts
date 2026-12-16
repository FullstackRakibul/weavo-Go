import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Copy, KeyRound, LucideAngularModule, Plus } from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { MailAdminService } from '../../data/mail-admin.service';
import { MailConsoleStore } from '../../data/mail-console.store';
import { ClientCredentials, IssueClientRequest, MailClient } from '../../data/mail-console.models';
import { describeAdminError } from '../../data/mail-problems';
import { MailDialog } from '../../ui/confirm-dialog';
import { CredentialRevealComponent } from '../../ui/credential-reveal.component';
import { MailFeedback } from '../../ui/feedback';
import { UI, ago } from '../../ui/mc-ui';
import { McLoadErrorComponent, McSkeletonComponent } from '../../ui/states';

@Component({
  selector: 'app-mail-clients-page',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, CredentialRevealComponent, McSkeletonComponent, McLoadErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clients-page.component.html',
})
export class ClientsPageComponent implements OnInit, OnDestroy {
  protected readonly store = inject(MailConsoleStore);
  private readonly admin = inject(MailAdminService);
  private readonly dialog = inject(MailDialog);
  protected readonly feedback = inject(MailFeedback);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly ui = UI;
  protected readonly ago = ago;
  protected readonly Icons = { key: KeyRound, plus: Plus, copy: Copy };

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  // ── Issue form ─────────────────────────────────────────────────
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    team: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
    ratePerMinute: new FormControl(60, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(10000)],
    }),
    recipientsPerMinute: new FormControl(500, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(100000)],
    }),
    profiles: new FormControl<string[]>([], { nonNullable: true, validators: [Validators.required] }),
    defaultProfile: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly allowed = computed(() => this.formValue().profiles ?? []);
  protected readonly issuing = signal(false);
  protected readonly issueError = signal<string | null>(null);
  protected readonly submitted = signal(false);

  // ── Table ──────────────────────────────────────────────────────
  protected readonly busy = signal<ReadonlySet<string>>(new Set());
  protected readonly clients = computed(() => this.store.clients().data);

  /** Issue and rotation both reveal the client ID and token, which is all a session needs. */
  protected readonly revealCredentials = computed<ClientCredentials | null>(() => {
    const r = this.store.pendingReveal();
    return r && r.credentials.clientId && r.credentials.token
      ? { clientId: r.credentials.clientId, token: r.credentials.token }
      : null;
  });

  constructor() {
    // Default profile must be one of the allowed ones.
    effect(() => {
      const allowed = this.allowed();
      const current = this.form.controls.defaultProfile.value;
      if (!allowed.includes(current)) this.form.controls.defaultProfile.setValue(allowed[0] ?? '');
    });
  }

  ngOnInit(): void {
    this.pageHeader.setHeader({
      buttons: [{ label: 'Issue client', icon: Plus, variant: 'primary', action: () => this.focusIssueForm() }],
    });
    void this.store.loadClients();
    void this.store.loadProfiles();
  }

  ngOnDestroy(): void {
    // Credentials just shown are not kept once the user leaves this screen.
    this.store.pendingReveal.set(null);
    this.pageHeader.clearHeader();
  }

  protected focusIssueForm(): void {
    const el = this.nameInput()?.nativeElement;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
  }

  protected retryLoad(): void {
    void this.store.loadClients(true);
    void this.store.loadProfiles(true);
  }

  protected onProfileChange(name: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const c = this.form.controls.profiles;
    const next = checked ? [...new Set([...c.value, name])] : c.value.filter((p) => p !== name);
    c.setValue(next);
    c.markAsTouched();
  }

  protected invalid(name: 'name' | 'team' | 'ratePerMinute' | 'recipientsPerMinute' | 'profiles'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  protected async issue(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid || this.issuing()) return;
    const v = this.form.getRawValue();
    const body: IssueClientRequest = {
      name: v.name.trim(),
      team: v.team.trim(),
      ratePerMinute: Number(v.ratePerMinute),
      recipientsPerMinute: Number(v.recipientsPerMinute),
      profiles: v.profiles,
      defaultProfile: v.defaultProfile,
    };
    this.issuing.set(true);
    this.issueError.set(null);
    try {
      const credentials = await firstValueFrom(this.admin.issueClient(body));
      this.store.pendingReveal.set({ kind: 'issued', clientName: body.name, credentials });
      this.form.reset();
      this.submitted.set(false);
      void this.store.loadClients(true);
    } catch (e) {
      // The form keeps what was typed.
      this.issueError.set(describeAdminError(e));
    } finally {
      this.issuing.set(false);
    }
  }

  // ── Row actions ────────────────────────────────────────────────

  protected async rotate(client: MailClient): Promise<void> {
    const ok = await this.dialog.confirm({
      title: `Rotate the token of ${client.name}?`,
      message:
        'Apps cannot start new sessions with the old token. Sessions already running continue until they expire. You will see the new token once, and must give it to them.',
      confirmLabel: 'Rotate token',
      tone: 'danger',
    });
    if (!ok) return;
    await this.withBusy(client.clientId, async () => {
      const credentials = await firstValueFrom(this.admin.rotateToken(client.clientId));
      this.store.pendingReveal.set({ kind: 'token', clientName: client.name, credentials });
      void this.store.loadClients(true);
    });
  }

  protected async endSessions(client: MailClient): Promise<void> {
    const ok = await this.dialog.confirm({
      title: `End all sessions of ${client.name}?`,
      message:
        'Every running session ends now, so its JWT and secret stop working at once. Apps can start new sessions with their token.',
      confirmLabel: 'End sessions',
      tone: 'danger',
    });
    if (!ok) return;
    await this.withBusy(client.clientId, async () => {
      const result = await firstValueFrom(this.admin.endSessions(client.clientId));
      const n = result?.endedSessions ?? 0;
      this.feedback.toast(`${client.name}: ended ${n} session${n === 1 ? '' : 's'}`);
      void this.store.loadClients(true);
    });
  }

  protected async toggleEnabled(client: MailClient): Promise<void> {
    await this.withBusy(client.clientId, async () => {
      const updated = await firstValueFrom(this.admin.updateClient(client.clientId, { enabled: !client.enabled }));
      this.store.setClients(this.clients().map((c) => (c.clientId === updated.clientId ? updated : c)));
      this.feedback.toast(updated.enabled ? `${updated.name} enabled` : `${updated.name} disabled · its sessions ended`);
    });
  }

  protected async revoke(client: MailClient): Promise<void> {
    const ok = await this.dialog.confirm({
      title: `Revoke ${client.name}?`,
      message: 'Apps using this client stop sending at once and its sessions end. Its ID and token are deleted and cannot be restored.',
      confirmLabel: 'Revoke client',
      tone: 'danger',
    });
    if (!ok) return;
    await this.withBusy(client.clientId, async () => {
      await firstValueFrom(this.admin.revokeClient(client.clientId));
      this.store.setClients(this.clients().filter((c) => c.clientId !== client.clientId));
      if (this.store.pendingReveal()?.credentials.clientId === client.clientId) this.store.pendingReveal.set(null);
      this.feedback.toast(`${client.name} revoked`);
    });
  }

  protected useInConsole(): void {
    const c = this.revealCredentials();
    if (!c) return;
    this.store.useCredentials(c);
    this.store.pendingReveal.set(null);
    void this.router.navigate(['../console'], { relativeTo: this.route });
  }

  protected done(): void {
    this.store.pendingReveal.set(null);
  }

  private async withBusy(id: string, fn: () => Promise<void>): Promise<void> {
    this.busy.update((s) => new Set([...s, id]));
    try {
      await fn();
    } catch (e) {
      this.feedback.toast(describeAdminError(e), 'error');
    } finally {
      this.busy.update((s) => new Set([...s].filter((x) => x !== id)));
    }
  }
}
