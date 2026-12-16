import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import {
  AlertCircle,
  Braces,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Eye,
  FileJson2,
  LucideAngularModule,
  Code2,
  Send,
  SlidersHorizontal,
} from 'lucide-angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { MailClientService } from '../../data/mail-client.service';
import { CallRecord, InspectorTab, MailConsoleStore } from '../../data/mail-console.store';
import {
  DatabaseMailCall,
  FINAL_STATES,
  JsonObject,
  JsonValue,
  MailTemplate,
  SendRequest,
  SessionRequest,
  TemplateVariable,
  isEmail,
  splitAddresses,
} from '../../data/mail-console.models';
import { renderMail } from '../../lib/mail-template-render';
import { cleanFileName, extensionOf, isAllowedAttachment } from '../../lib/mail-attachments';
import { AttachmentPickerComponent } from '../../ui/attachment-picker.component';
import { DbMailCallComponent, DbMailSource } from '../../ui/dbmail-call.component';
import { ConnectStepComponent } from '../../ui/connect-step.component';
import { VerifyStepComponent } from '../../ui/verify-step.component';
import { CloseStepComponent } from '../../ui/close-step.component';
import { ClientCodeComponent } from '../../ui/client-code.component';
import { MailFeedback } from '../../ui/feedback';
import { UI, clock } from '../../ui/mc-ui';
import { ResponsePanelComponent } from '../../ui/response-panel.component';
import { PLACEHOLDER } from '../../ui/samples';
import { SegmentOption, SegmentedComponent } from '../../ui/segmented.component';
import { TemplatePreviewComponent } from '../../ui/template-preview.component';

type AddressField = 'to' | 'cc' | 'bcc';
type ContentMode = 'template' | 'body';

interface PreviewMail {
  profile: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  html: string;
  problem: string | null;
}

@Component({
  selector: 'app-mail-api-console-page',
  standalone: true,
  imports: [
    LucideAngularModule,
    SegmentedComponent,
    ResponsePanelComponent,
    DbMailCallComponent,
    ConnectStepComponent,
    VerifyStepComponent,
    CloseStepComponent,
    AttachmentPickerComponent,
    ClientCodeComponent,
    TemplatePreviewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-console-page.component.html',
})
export class ApiConsolePageComponent implements OnInit, OnDestroy {
  protected readonly store = inject(MailConsoleStore);
  protected readonly api = inject(MailClientService);
  protected readonly feedback = inject(MailFeedback);
  private readonly pageHeader = inject(PageHeaderService);

  protected readonly ui = UI;
  protected readonly ph = PLACEHOLDER;
  protected readonly clock = clock;
  protected readonly Icons = {
    copy: Copy,
    send: Send,
    ok: CheckCircle2,
    err: AlertCircle,
    wait: Clock,
  };

  protected readonly inputModes: SegmentOption[] = [
    { id: 'form', label: 'Form', icon: SlidersHorizontal },
    { id: 'json', label: 'JSON', icon: Braces },
  ];
  protected readonly contentModes: SegmentOption[] = [
    { id: 'template', label: 'Template + data' },
    { id: 'body', label: 'Subject + body' },
  ];
  protected readonly inspectorTabs: SegmentOption[] = [
    { id: 'response', label: 'Response', icon: FileJson2 },
    { id: 'preview', label: 'Preview', icon: Eye },
    { id: 'dbmail', label: 'Database Mail call', icon: Database },
    { id: 'code', label: 'Client code', icon: Code2 },
  ];
  protected readonly devices: SegmentOption[] = [
    { id: 'desktop', label: 'Desktop' },
    { id: 'mobile', label: 'Mobile' },
  ];
  protected readonly device = signal<string>('desktop');

  protected readonly routes = [
    { method: 'POST', path: this.api.sessionUrl, headers: 'X-Client-Id · X-Client-Token' },
    { method: 'POST', path: this.api.sendUrl, headers: 'X-Client-Id · X-Client-Secret · Authorization: Bearer <JWT>' },
    { method: 'GET', path: this.api.statusUrl('{id}').replace('%7Bid%7D', '{id}'), headers: 'X-Client-Id · Authorization: Bearer <JWT>' },
    { method: 'POST', path: this.api.closeUrl, headers: 'X-Client-Id · X-Client-Secret · Authorization: Bearer <JWT>' },
  ] as const;

  /** Step 3's one-line status of the tracked mail; the Response tab has the details. */
  protected readonly statusText = computed(() => {
    const t = this.store.tracking();
    if (!t) return '';
    const state = t.status?.status ?? 'Queued';
    const label = state === 'Accepted' ? 'Accepted by Database Mail' : state;
    switch (t.phase) {
      case 'polling':
        return `${label} · checking…`;
      case 'expired':
        return `${label} · stopped: the JWT expired`;
      case 'closed':
        return `${label} · stopped: the session was closed`;
      case 'stale':
        return `${label} · still waiting after 2 minutes`;
      case 'error':
        return `${label} · could not read the status`;
      default:
        return label;
    }
  });
  protected readonly statusClass = computed(() => {
    const t = this.store.tracking();
    const state = t?.status?.status;
    if (state === 'Accepted') return this.ui.ok;
    if (state === 'Failed') return this.ui.err;
    return t && t.phase !== 'polling' && t.phase !== 'final' ? this.ui.warn : 'text-muted-foreground';
  });

  // ── Derived request state ──────────────────────────────────────
  protected readonly req = this.store.request;
  protected readonly contentMode = computed<ContentMode>(() => (this.req().template !== undefined ? 'template' : 'body'));
  protected readonly client = computed(() =>
    this.store.clients().data.find((c) => c.clientId === this.store.credentials().clientId) ?? null,
  );
  protected readonly templateKey = computed(() => this.req().template ?? null);
  protected readonly template = computed<MailTemplate | null>(() => {
    const key = this.templateKey();
    return key ? (this.store.templateDetails()[key] ?? null) : null;
  });
  protected readonly templateLoading = signal(false);
  protected readonly templateLoadError = signal<string | null>(null);
  protected readonly schema = computed<TemplateVariable[]>(() => this.template()?.published?.variables ?? []);
  protected readonly templateOptions = computed(() => {
    const list = this.store.templates().data;
    const key = this.templateKey();
    const known = list.some((t) => t.key === key);
    return { list, unknownKey: key !== null && !known && this.store.templates().state === 'ready' ? key : null };
  });
  protected readonly draftDiffers = computed(() => {
    const t = this.template();
    return !!t?.draft && !!t.published && JSON.stringify(t.draft) !== JSON.stringify(t.published);
  });
  protected readonly extraDataKeys = computed(() => {
    const names = new Set(this.schema().map((v) => v.name));
    return Object.keys(this.req().data ?? {}).filter((k) => !names.has(k));
  });

  protected readonly profileOptions = computed(() => {
    const allowed = this.client()?.profiles ?? null;
    return this.store.profiles().data.map((p) => ({
      name: p.profileName,
      allowed: allowed === null ? null : allowed.includes(p.profileName),
    }));
  });

  /** A profile typed in JSON that the profile list does not have. */
  protected readonly unknownProfile = computed(() => {
    const p = this.req().profile;
    return p && !this.profileOptions().some((o) => o.name === p) ? p : null;
  });

  // ── Address inputs keep the typed text while the list stays in sync ──
  protected readonly toText = this.addressText('to');
  protected readonly ccText = this.addressText('cc');
  protected readonly bccText = this.addressText('bcc');

  /** Raw text of data inputs, kept while it still means the stored value. */
  private readonly dataDrafts = signal<Record<string, string>>({});

  // ── Warnings (never block Send) and server field errors ────────
  protected readonly fieldErrors = computed<Record<string, string[]>>(() => this.store.lastCall()?.outcome.fieldErrors ?? {});
  protected readonly unmatchedErrors = computed(() => {
    const shown = new Set(['to', 'cc', 'bcc', 'profile', 'template', 'subject', 'body', 'data', ...this.schema().map((v) => `data.${v.name}`)]);
    return Object.entries(this.fieldErrors())
      .filter(([k]) => !shown.has(k) || this.store.inputMode() === 'json')
      .map(([k, v]) => `${k}: ${v.join(' ')}`);
  });

  protected readonly warnings = computed<string[]>(() => {
    const w: string[] = [];
    const c = this.store.credentials();
    const r = this.req();
    const session = this.store.session();
    if (!c.clientId) w.push('Client ID is empty.');
    if (!session) w.push('No session yet. Open one in step 1.');
    else if (this.store.sessionClosed()) w.push('The session is closed, so the API will answer session_closed.');
    else if (this.store.sessionExpired()) w.push('The session has expired, so the API will answer jwt_expired.');
    if (r.profile && session && r.profile !== session.profile) {
      w.push(`Profile ${r.profile} differs from the session's profile ${session.profile}.`);
    }
    const files = this.store.attachments();
    const badFiles = files.filter((f) => !isAllowedAttachment(f.name)).map((f) => cleanFileName(f.name));
    if (badFiles.length) w.push(`Not an allowed attachment type: ${badFiles.join(', ')}`);
    if (files.length && this.store.delivery().data?.attachmentsEnabled === false) w.push('Attachments are not enabled on this server.');
    if (!r.to.length) w.push('No recipient in "to".');
    const bad = [...r.to, ...(r.cc ?? []), ...(r.bcc ?? [])].filter((a) => !isEmail(a));
    if (bad.length) w.push(`Not an email address: ${bad.join(', ')}`);
    const client = this.client();
    if (r.profile && client && !client.profiles.includes(r.profile)) w.push(`${client.name} may not use profile ${r.profile}.`);
    if (client && !client.enabled) w.push(`${client.name} is disabled.`);
    if (this.contentMode() === 'template') {
      const t = this.template();
      if (t && !t.published) w.push(`${t.key} has never been published.`);
      for (const v of this.schema()) {
        const value = r.data?.[v.name];
        if (v.required && (value === undefined || value === null || value === '')) w.push(`Required field ${v.name} is empty.`);
        else if (value !== undefined && !matchesType(v, value)) w.push(`${v.name} is not a ${v.type === 'list' ? 'JSON array' : v.type}.`);
      }
    } else {
      if (!r.subject?.trim()) w.push('Subject is empty.');
      if (!r.body?.trim()) w.push('Body is empty.');
    }
    return w;
  });

  // ── Inspector ──────────────────────────────────────────────────
  protected readonly preview = computed<PreviewMail>(() => {
    const r = this.req();
    const client = this.client();
    const profileName = r.profile || this.store.session()?.profile || client?.defaultProfile || '';
    const profile = this.store.profiles().data.find((p) => p.profileName === profileName);
    const fixedBcc = profile ? splitAddresses(profile.alwaysBcc) : [];
    const base = {
      profile: profileName || "(the session's profile)",
      to: r.to,
      cc: r.cc ?? [],
      bcc: [...fixedBcc, ...(r.bcc ?? [])],
    };
    if (this.contentMode() === 'body') {
      return { ...base, subject: r.subject ?? '', html: r.body ?? '', problem: null };
    }
    const t = this.template();
    if (!t) {
      return { ...base, subject: r.subject ?? '', html: '', problem: this.templateLoading() ? 'Loading the template…' : `Unknown template ${r.template ?? ''}.` };
    }
    if (!t.published) return { ...base, subject: r.subject ?? '', html: '', problem: `${t.key} has never been published, so the API will refuse it.` };
    const out = renderMail(t.published, r.data ?? {});
    return {
      ...base,
      subject: r.subject ?? out.subject,
      html: out.html,
      problem: out.error ? `Template error in ${out.error.where}, line ${out.error.line}: ${out.error.message}` : null,
    };
  });

  /** Session body for the code samples: what step 1 asks for. */
  protected readonly snippetSession = computed<SessionRequest>(() => {
    const r = this.store.sessionRequest();
    const out: SessionRequest = {};
    if (r.profile) out.profile = r.profile;
    const n = Number(r.lifetimeSeconds);
    if (r.lifetimeSeconds.trim() !== '' && Number.isFinite(n)) out.lifetimeSeconds = n;
    return out;
  });
  protected readonly fileNames = computed(() => this.store.attachments().map((f) => cleanFileName(f.name)));

  /**
   * Database Mail call. `dispatch` is null until the first send attempt, so
   * a sent mail shows an example until the worker has called Database Mail,
   * and nothing when it ended before any attempt.
   */
  protected readonly dbmail = computed<{ call: DatabaseMailCall | null; source: DbMailSource; state: string | null }>(() => {
    const t = this.store.tracking();
    const st = t?.status ?? null;
    if (st?.dispatch) return { call: st.dispatch, source: 'api', state: st.status };
    if (st && FINAL_STATES.includes(st.status)) return { call: null, source: 'none', state: st.status };
    const p = this.preview();
    return {
      source: t ? 'pending' : 'example',
      state: st?.status ?? (t ? 'Queued' : null),
      call: {
        procedure: 'msdb.dbo.sp_send_dbmail',
        parameters: {
          profile_name: p.profile,
          recipients: p.to.join(';'),
          copy_recipients: p.cc.join(';'),
          blind_copy_recipients: p.bcc.join(';'),
          subject: p.subject,
          body: p.html,
          body_format: 'HTML',
          file_attachments: this.store
            .attachments()
            .map((f) => `<attachments folder>\\<random name>.${extensionOf(f.name)}`)
            .join(';'),
        },
      },
    };
  });

  constructor() {
    // Load the selected template's detail (its published schema).
    effect(() => {
      const key = this.templateKey();
      if (!key) return;
      untracked(() => void this.ensureTemplate(key));
    });

    // Header action follows whether Send is possible.
    effect(() => {
      const disabled = !this.store.canSend();
      const label = this.store.sending() ? 'Sending…' : 'Send request';
      untracked(() =>
        this.pageHeader.setHeader({
          buttons: [{ label, icon: Send, variant: 'primary', disabled, action: () => void this.store.send() }],
        }),
      );
    });
  }

  ngOnInit(): void {
    void this.store.loadClients();
    void this.store.loadTemplates();
    void this.store.loadProfiles();
    void this.store.loadDelivery();
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  // ── Credentials ────────────────────────────────────────────────

  // ── Request editing ────────────────────────────────────────────

  protected onInputMode(mode: string): void {
    this.store.inputMode.set(mode === 'json' ? 'json' : 'form');
  }

  protected onAddresses(field: AddressField, event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.textFor(field).set(text);
    const list = splitAddresses(text);
    this.store.patchRequest((r) => {
      const next: SendRequest = { ...r, [field]: list };
      if (field !== 'to' && !list.length) delete next[field];
      return next;
    });
  }

  protected onProfile(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.patchRequest((r) => {
      const next: SendRequest = { ...r, profile: value };
      if (!value) delete next.profile;
      return next;
    });
  }

  private stash: Partial<SendRequest> = {};

  protected onContentMode(mode: string): void {
    if (mode === this.contentMode()) return;
    const r = this.req();
    if (mode === 'body') {
      this.stash = { ...this.stash, template: r.template, data: r.data, subject: r.subject };
      this.store.patchRequest((x) => {
        const next: SendRequest = { to: x.to, cc: x.cc, bcc: x.bcc, profile: x.profile };
        next.subject = this.stash.subject ?? '';
        next.body = this.stash.body ?? '<p>Hello,</p>\n<p>This is a test from the Mail Console.</p>';
        return stripUndefined(next);
      });
    } else {
      this.stash = { ...this.stash, body: r.body, subject: r.subject };
      const key = this.stash.template ?? this.store.templates().data.find((t) => t.publishedVersion !== null)?.key ?? 'sys.incident';
      this.store.patchRequest((x) => stripUndefined({ to: x.to, cc: x.cc, bcc: x.bcc, profile: x.profile, template: key, data: this.stash.data ?? {} }));
      if (!this.stash.data) void this.selectTemplate(key);
    }
  }

  protected async onTemplateSelect(event: Event): Promise<void> {
    await this.selectTemplate((event.target as HTMLSelectElement).value);
  }

  private async selectTemplate(key: string): Promise<void> {
    this.dataDrafts.set({});
    const t = await this.ensureTemplate(key);
    this.store.useTemplate(t, key);
  }

  private async ensureTemplate(key: string): Promise<MailTemplate | null> {
    if (this.store.templateDetails()[key]) return this.store.templateDetails()[key];
    this.templateLoading.set(true);
    this.templateLoadError.set(null);
    try {
      return await this.store.loadTemplate(key);
    } catch (e) {
      this.templateLoadError.set(e instanceof Error ? e.message : 'Could not load the template.');
      return null;
    } finally {
      this.templateLoading.set(false);
    }
  }

  protected onSubjectOverride(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.store.patchRequest((r) => {
      const next: SendRequest = { ...r, subject: value };
      if (!value && r.template !== undefined) delete next.subject;
      return next;
    });
  }

  protected onBodyField(field: 'subject' | 'body', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.store.patchRequest((r) => ({ ...r, [field]: value }));
  }

  /** Text shown in a data input: the typed text if it still means the stored value. */
  protected dataText(v: TemplateVariable): string {
    const value = this.req().data?.[v.name];
    const draft = this.dataDrafts()[v.name];
    if (draft !== undefined && JSON.stringify(parseData(v, draft)) === JSON.stringify(value)) return draft;
    if (value === undefined || value === null) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return JSON.stringify(value);
  }

  protected onData(v: TemplateVariable, event: Event): void {
    const text = (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
    this.dataDrafts.update((d) => ({ ...d, [v.name]: text }));
    const value = parseData(v, text);
    this.store.patchRequest((r) => {
      const data: JsonObject = { ...(r.data ?? {}) };
      if (value === undefined) delete data[v.name];
      else data[v.name] = value;
      return { ...r, data };
    });
  }

  protected dataWarning(v: TemplateVariable): string | null {
    const value = this.req().data?.[v.name];
    if (value === undefined || value === '') return v.required ? 'Required' : null;
    return matchesType(v, value) ? null : `Not a ${v.type === 'list' ? 'JSON array' : v.type}; sent as text`;
  }

  protected errorsFor(key: string): string[] {
    return this.fieldErrors()[key] ?? [];
  }

  protected onJson(event: Event): void {
    this.store.editJson((event.target as HTMLTextAreaElement).value);
  }

  protected onInspector(tab: string): void {
    this.store.inspectorTab.set(tab as InspectorTab);
  }

  protected stateClass(c: CallRecord): string {
    if (c.state === 'Accepted') return UI.ok;
    if (c.state === 'Failed' || (c.httpStatus !== 202 && c.state === null)) return UI.err;
    return UI.warn;
  }

  protected stateIcon(c: CallRecord) {
    if (c.state === 'Accepted') return this.Icons.ok;
    if (c.state === 'Failed' || c.state === null) return this.Icons.err;
    return this.Icons.wait;
  }

  private addressText(field: AddressField) {
    return linkedSignal<string[], string>({
      source: () => this.store.request()[field] ?? [],
      computation: (list, previous) =>
        previous && JSON.stringify(splitAddresses(previous.value)) === JSON.stringify(list) ? previous.value : list.join(', '),
    });
  }

  private textFor(field: AddressField) {
    return field === 'to' ? this.toText : field === 'cc' ? this.ccText : this.bccText;
  }
}

// ── Helpers ─────────────────────────────────────────────────────

function stripUndefined(r: SendRequest): SendRequest {
  return JSON.parse(JSON.stringify(r)) as SendRequest;
}

/** Typed value for a data input; text that is not of the type is kept as text. */
function parseData(v: TemplateVariable, text: string): JsonValue | undefined {
  const t = text.trim();
  if (t === '') return undefined;
  switch (v.type) {
    case 'number': {
      const n = Number(t);
      return Number.isFinite(n) && String(n) === t ? n : text;
    }
    case 'bool':
      return t === 'true' ? true : t === 'false' ? false : text;
    case 'list':
      try {
        const parsed: unknown = JSON.parse(t);
        return Array.isArray(parsed) ? (parsed as JsonValue[]) : text;
      } catch {
        return text;
      }
    default:
      return text;
  }
}

function matchesType(v: TemplateVariable, value: JsonValue): boolean {
  switch (v.type) {
    case 'number':
      return typeof value === 'number';
    case 'bool':
      return typeof value === 'boolean';
    case 'list':
      return Array.isArray(value);
    default:
      return typeof value === 'string';
  }
}
