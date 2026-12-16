import { DestroyRef, Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { sampleData } from '../lib/mail-template-render';
import { compactRequest } from '../lib/mail-snippets';
import { jwtExpiry } from '../lib/mail-jwt';
import { cleanFileName } from '../lib/mail-attachments';
import { MailAdminService } from './mail-admin.service';
import { MailClientService, RawResponse } from './mail-client.service';
import { MailHttp } from './mail-http';
import {
  AttachmentInfo,
  ClientCredentials,
  CredentialReveal,
  DbMailProfile,
  DeliverySettings,
  FINAL_STATES,
  JsonObject,
  MailClient,
  MailSession,
  MailTemplate,
  MailTemplateSummary,
  MailWarning,
  MessageState,
  MessageStatus,
  SendAccepted,
  SendRequest,
  SessionRequest,
  envelopeData,
  isJsonObject,
  isStringArray,
} from './mail-console.models';
import { CallKind, CallOutcome, describeAdminError, describeOutcome } from './mail-problems';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';
export interface Loadable<T> {
  state: LoadState;
  data: T;
  error: string | null;
}

export type InputMode = 'form' | 'json';
export type InspectorTab = 'response' | 'preview' | 'dbmail' | 'code';

export interface LastCall {
  kind: CallKind;
  at: Date;
  status: number;
  contentType: string | null;
  ms: number;
  /** Raw body for display. A session's secret and JWT are masked out of it. */
  body: unknown;
  outcome: CallOutcome;
  clientId: string;
  /** Send only: the request and the files sent with it. */
  request: SendRequest | null;
  files: AttachmentInfo[];
}

/** The session the console started last. Its secret and JWT are in their own, editable signals. */
export interface ActiveSession {
  profile: string;
  lifetimeSeconds: number;
  /** What was asked for; null when nothing was. */
  requestedSeconds: number | null;
  /** Epoch ms. */
  expiresAt: number;
  /** As issued, so an edited secret or JWT can be put back. Memory only. */
  issuedSecret: string;
  issuedJwt: string;
  /** Epoch ms when step 4 closed it; the secret and JWT are kept for testing. */
  closedAt: number | null;
}

export type TrackPhase = 'polling' | 'final' | 'stale' | 'error' | 'expired' | 'closed';
export interface Tracking {
  messageId: string;
  status: MessageStatus | null;
  phase: TrackPhase;
  startedAt: number;
  error: string | null;
}

/** One row of "Calls this session". Never holds the token, secret or JWT. */
export interface CallRecord {
  seq: number;
  at: Date;
  clientId: string;
  httpStatus: number;
  state: MessageState | null;
  label: string;
  to: string[];
  messageId: string | null;
  mailItemId: number | null;
  attachments: number;
}

const POLL_EVERY_MS = 3000;
const POLL_FOR_MS = 120_000;

const EMPTY_CREDENTIALS: ClientCredentials = { clientId: '', token: '' };

export const DEFAULT_REQUEST: SendRequest = {
  to: ['it-ops@hameemgroup.com'],
  template: 'sys.incident',
  data: {
    serviceName: 'ERP Gateway',
    incidentTitle: 'Database failover in progress',
    environment: 'Production',
  },
};

/**
 * Mail Console state. Provided by the shell component (not root, not the
 * route), so it is destroyed when the user leaves Mail Console, and the
 * token, session secret, JWT and files held here go with it. Nothing here is
 * persisted, logged or put in a URL.
 */
@Injectable()
export class MailConsoleStore {
  private readonly admin = inject(MailAdminService);
  private readonly api = inject(MailClientService);
  readonly isMock = inject(MailHttp).isMock;

  // ── Admin data ─────────────────────────────────────────────────
  readonly clients = signal<Loadable<MailClient[]>>(idle([]));
  readonly templates = signal<Loadable<MailTemplateSummary[]>>(idle([]));
  readonly profiles = signal<Loadable<DbMailProfile[]>>(idle([]));
  readonly delivery = signal<Loadable<DeliverySettings | null>>(idle(null));
  /** Full templates by key, loaded on demand. */
  readonly templateDetails = signal<Readonly<Record<string, MailTemplate>>>({});

  /** Credentials just issued or rotated; cleared when leaving Clients or on Done. */
  readonly pendingReveal = signal<CredentialReveal | null>(null);

  /** Clients per profile, for "in use by" messages. */
  readonly profileUsers = computed(() => {
    const map = new Map<string, MailClient[]>();
    for (const c of this.clients().data) {
      for (const p of c.profiles) map.set(p, [...(map.get(p) ?? []), c]);
    }
    return map;
  });

  /** Ticks every second while Mail Console is open; drives the countdowns. */
  readonly now = signal(Date.now());

  // ── API console: 1 · Connect ───────────────────────────────────
  readonly credentials = signal<ClientCredentials>(EMPTY_CREDENTIALS);
  /** Lifetime is text so an empty field means "not asked". */
  readonly sessionRequest = signal<{ profile: string; lifetimeSeconds: string }>({ profile: '', lifetimeSeconds: '300' });
  readonly openingSession = signal(false);

  // ── API console: 2 · Verify ────────────────────────────────────
  readonly session = signal<ActiveSession | null>(null);
  /** The last open-session call, for step 2's checks. Its secret and JWT are masked. */
  readonly sessionCall = signal<LastCall | null>(null);
  /** Editable on purpose: testing a wrong secret or JWT is what the console is for. */
  readonly sessionSecret = signal('');
  readonly sessionJwt = signal('');

  // ── API console: 4 · Close ─────────────────────────────────────
  readonly closingSession = signal(false);
  readonly sessionClosed = computed(() => (this.session()?.closedAt ?? null) !== null);

  readonly sessionRemaining = computed(() => {
    const s = this.session();
    return s ? Math.max(0, Math.ceil((s.expiresAt - this.now()) / 1000)) : null;
  });
  readonly sessionExpired = computed(() => this.sessionRemaining() === 0);

  // ── API console: 3 · Communicate ───────────────────────────────
  /** Single source of truth for the request. Form and JSON both edit it. */
  readonly request = signal<SendRequest>(DEFAULT_REQUEST);
  /** JSON text being edited; null shows the formatted request. */
  readonly jsonDraft = signal<string | null>(null);
  readonly jsonError = signal<string | null>(null);
  readonly attachments = signal<File[]>([]);
  readonly inputMode = signal<InputMode>('form');
  readonly inspectorTab = signal<InspectorTab>('response');
  readonly sending = signal(false);
  readonly lastCall = signal<LastCall | null>(null);
  readonly tracking = signal<Tracking | null>(null);
  readonly calls = signal<CallRecord[]>([]);
  /** The latest mail-bombing warning from a send or status call. */
  readonly warning = signal<MailWarning | null>(null);

  readonly jsonText = computed(() => this.jsonDraft() ?? formatRequest(this.request()));
  /** A session must have been opened; an expired, closed or edited one may still be sent, to test the error. */
  readonly canSend = computed(() => !this.sending() && this.jsonError() === null && this.session() !== null);

  /** Seconds left of the last 429's Retry-After, or null. */
  readonly retryAfterRemaining = computed(() => {
    const c = this.lastCall();
    const after = c?.outcome.retryAfterSeconds;
    if (!c || !after) return null;
    const left = Math.ceil((c.at.getTime() + after * 1000 - this.now()) / 1000);
    return left > 0 ? left : 0;
  });

  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private pollSeq = 0;
  /** Snapshot of what the tracked send used. Memory only. */
  private pollAuth: { clientId: string; accessToken: string } | null = null;
  private callSeq = 0;

  constructor() {
    const tick = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(tick);
      this.stopPolling();
      this.clearSecrets();
    });
  }

  /** Drops every credential, session value and file this store holds. */
  private clearSecrets(): void {
    this.pollAuth = null;
    this.credentials.set(EMPTY_CREDENTIALS);
    this.session.set(null);
    this.sessionCall.set(null);
    this.sessionSecret.set('');
    this.sessionJwt.set('');
    this.attachments.set([]);
    this.warning.set(null);
    this.lastCall.set(null);
    this.tracking.set(null);
    this.pendingReveal.set(null);
  }

  // ── Loading ────────────────────────────────────────────────────

  loadClients(force = false): Promise<void> {
    return this.load(this.clients, () => this.admin.listClients(), force);
  }
  loadTemplates(force = false): Promise<void> {
    return this.load(this.templates, () => this.admin.listTemplates(), force);
  }
  loadProfiles(force = false): Promise<void> {
    return this.load(this.profiles, () => this.admin.listProfiles(), force);
  }
  loadDelivery(force = false): Promise<void> {
    return this.load(this.delivery, () => this.admin.getDelivery(), force);
  }

  /** Loads (or returns the cached) full template. Rejects with a message. */
  async loadTemplate(key: string, force = false): Promise<MailTemplate> {
    const cached = this.templateDetails()[key];
    if (cached && !force) return cached;
    try {
      const t = await firstValueFrom(this.admin.getTemplate(key));
      this.putTemplate(t);
      return t;
    } catch (e) {
      throw new Error(describeAdminError(e));
    }
  }

  /** Stores a full template and refreshes its row in the list. */
  putTemplate(t: MailTemplate): void {
    this.templateDetails.update((m) => ({ ...m, [t.key]: t }));
    const row: MailTemplateSummary = {
      key: t.key,
      name: t.name,
      description: t.description,
      fixed: t.fixed,
      publishedVersion: t.publishedVersion,
      hasDraft: t.draft !== null,
      variableCount: (t.published ?? t.draft)?.variables.length ?? 0,
    };
    this.templates.update((l) => {
      const exists = l.data.some((x) => x.key === t.key);
      return { ...l, data: exists ? l.data.map((x) => (x.key === t.key ? row : x)) : [...l.data, row] };
    });
  }

  setClients(clients: MailClient[]): void {
    this.clients.set({ state: 'ready', data: clients, error: null });
  }
  setProfiles(profiles: DbMailProfile[]): void {
    this.profiles.set({ state: 'ready', data: profiles, error: null });
  }
  setDelivery(settings: DeliverySettings): void {
    this.delivery.set({ state: 'ready', data: settings, error: null });
  }

  private async load<T>(target: WritableSignal<Loadable<T>>, source: () => Observable<T>, force: boolean): Promise<void> {
    const current = target();
    if (current.state === 'loading' || (current.state === 'ready' && !force)) return;
    target.set({ ...current, state: current.state === 'ready' ? 'ready' : 'loading', error: null });
    try {
      const data = await firstValueFrom(source());
      target.set({ state: 'ready', data, error: null });
    } catch (e) {
      target.set({ state: 'error', data: current.data, error: describeAdminError(e) });
    }
  }

  // ── Console: request editing ───────────────────────────────────

  /** Form edits: the form becomes the truth, and any JSON draft is dropped. */
  patchRequest(fn: (r: SendRequest) => SendRequest): void {
    this.request.update(fn);
    this.jsonDraft.set(null);
    this.jsonError.set(null);
  }

  /** JSON edits: keep the text; update the request only when it is valid. */
  editJson(text: string): void {
    this.jsonDraft.set(text);
    const parsed = parseSendRequest(text);
    if (parsed.ok) {
      this.request.set(parsed.value);
      this.jsonError.set(null);
    } else {
      this.jsonError.set(parsed.error);
    }
  }

  formatJson(): void {
    if (this.jsonError() === null) this.jsonDraft.set(null);
  }

  /** Fills template + sample data from the template's published schema. */
  useTemplate(t: MailTemplate | null, key: string): void {
    const vars = t?.published?.variables ?? [];
    const data: JsonObject = sampleData(vars).data;
    this.patchRequest((r) => {
      const next: SendRequest = { to: r.to, cc: r.cc, bcc: r.bcc, profile: r.profile, template: key, data };
      return dropUndefined(next);
    });
  }

  /** "Use in API console": copy the ID and token before the reveal is cleared. */
  useCredentials(c: ClientCredentials): void {
    this.credentials.set({ ...c });
    this.session.set(null);
    this.sessionCall.set(null);
    this.sessionSecret.set('');
    this.sessionJwt.set('');
  }

  /** "Send test to me" from Templates: template + my address. */
  prepareTemplateTest(t: MailTemplate, email: string): void {
    this.useTemplate(t, t.key);
    this.patchRequest((r) => ({ ...r, to: email ? [email] : r.to }));
    this.inspectorTab.set('preview');
  }

  // ── Console: attachments ───────────────────────────────────────

  addFiles(files: readonly File[]): void {
    this.attachments.update((list) => [...list, ...files]);
  }

  removeFile(index: number): void {
    this.attachments.update((list) => list.filter((_, i) => i !== index));
  }

  // ── Console: session ───────────────────────────────────────────

  /** Step 1: opens a session with the client ID and token. Returns true when one was granted. */
  async openSession(): Promise<boolean> {
    if (this.openingSession()) return false;
    const credentials = { ...this.credentials() };
    const form = this.sessionRequest();
    const body: SessionRequest = {};
    if (form.profile) body.profile = form.profile;
    const asked = form.lifetimeSeconds.trim() === '' ? null : Number(form.lifetimeSeconds);
    if (asked !== null) body.lifetimeSeconds = asked;

    this.openingSession.set(true);
    this.inspectorTab.set('response');
    const started = performance.now();
    let raw: RawResponse;
    try {
      raw = await firstValueFrom(this.api.openSession(credentials, body));
    } finally {
      this.openingSession.set(false);
    }
    const outcome = describeOutcome('session', raw.status, raw.body, raw.headers);
    const call: LastCall = {
      kind: 'session',
      at: new Date(),
      status: raw.status,
      contentType: raw.contentType,
      ms: Math.round(performance.now() - started),
      body: redactSession(raw.body),
      outcome,
      clientId: credentials.clientId,
      request: null,
      files: [],
    };
    this.lastCall.set(call);
    this.sessionCall.set(call);

    const granted = raw.status === 200 ? sessionOf(raw.body) : null;
    if (!granted) return false;
    const expiresAt = Date.parse(granted.expiresAt);
    this.session.set({
      profile: granted.profile,
      lifetimeSeconds: granted.lifetimeSeconds,
      requestedSeconds: asked !== null && Number.isFinite(asked) ? asked : null,
      expiresAt: Number.isNaN(expiresAt) ? Date.now() + granted.lifetimeSeconds * 1000 : expiresAt,
      issuedSecret: granted.secret,
      issuedJwt: granted.accessToken,
      closedAt: null,
    });
    this.sessionSecret.set(granted.secret);
    this.sessionJwt.set(granted.accessToken);
    this.now.set(Date.now());
    return true;
  }

  /** After the JWT expired or the session closed while polling: new session, then keep checking the same message. */
  async openSessionAndResume(): Promise<void> {
    const t = this.tracking();
    const ok = await this.openSession();
    if (ok && t) {
      this.startTracking(t.messageId, { clientId: this.credentials().clientId, accessToken: this.sessionJwt() }, t.status);
    }
  }

  /** Puts back the secret and JWT as the session issued them. */
  resetSessionValues(): void {
    const s = this.session();
    if (!s) return;
    this.sessionSecret.set(s.issuedSecret);
    this.sessionJwt.set(s.issuedJwt);
  }

  /**
   * Step 4: closes the session with its secret and JWT. The values stay in
   * step 2 and the mail form is kept, so a refused call can be tested.
   */
  async closeSession(): Promise<void> {
    if (this.closingSession() || !this.session()) return;
    const auth = { clientId: this.credentials().clientId, secret: this.sessionSecret(), accessToken: this.sessionJwt() };
    this.closingSession.set(true);
    this.inspectorTab.set('response');
    const started = performance.now();
    let raw: RawResponse;
    try {
      raw = await firstValueFrom(this.api.closeSession(auth));
    } finally {
      this.closingSession.set(false);
    }
    const outcome = describeOutcome('close', raw.status, raw.body, raw.headers);
    this.lastCall.set({
      kind: 'close',
      at: new Date(),
      status: raw.status,
      contentType: raw.contentType,
      ms: Math.round(performance.now() - started),
      body: raw.body,
      outcome,
      clientId: auth.clientId,
      request: null,
      files: [],
    });
    // Closed now, or already closed by an earlier call: either way it is over.
    if (outcome.kind === 'ok' || outcome.code === 'session_closed') {
      this.session.update((s) => (s ? { ...s, closedAt: Date.now() } : s));
      const t = this.tracking();
      if (t && t.phase === 'polling' && this.pollAuth?.accessToken === auth.accessToken) {
        this.stopPolling();
        this.tracking.set({ ...t, phase: 'closed', error: null });
      }
    }
  }

  // ── Console: send and track ────────────────────────────────────

  async send(): Promise<void> {
    if (!this.canSend()) return;
    const auth = { clientId: this.credentials().clientId, secret: this.sessionSecret(), accessToken: this.sessionJwt() };
    const request = this.request();
    const files = [...this.attachments()];
    this.sending.set(true);
    this.inspectorTab.set('response');
    const started = performance.now();
    let raw: RawResponse;
    try {
      raw = await firstValueFrom(this.api.send(auth, compactRequest(request), files));
    } finally {
      this.sending.set(false);
    }
    const outcome = describeOutcome('send', raw.status, raw.body, raw.headers);
    this.lastCall.set({
      kind: 'send',
      at: new Date(),
      status: raw.status,
      contentType: raw.contentType,
      ms: Math.round(performance.now() - started),
      body: raw.body,
      outcome,
      clientId: auth.clientId,
      request,
      files: files.map((f) => ({ fileName: cleanFileName(f.name), sizeBytes: f.size })),
    });
    if (outcome.kind === 'ok') this.warning.set(outcome.warning);

    const accepted = raw.status === 202 ? acceptedOf(raw.body) : null;
    const record: CallRecord = {
      seq: ++this.callSeq,
      at: new Date(),
      clientId: auth.clientId,
      httpStatus: raw.status,
      state: accepted ? 'Queued' : null,
      label: request.template ?? request.subject ?? '(no subject)',
      to: request.to,
      messageId: accepted?.id ?? null,
      mailItemId: null,
      attachments: files.length,
    };
    this.calls.update((list) => [record, ...list].slice(0, 50));

    this.stopPolling();
    if (accepted) this.startTracking(accepted.id, { clientId: auth.clientId, accessToken: auth.accessToken });
    else this.tracking.set(null);
  }

  /** After the 2-minute window: poll for another 2 minutes. */
  checkAgain(): void {
    const t = this.tracking();
    if (!t || !this.pollAuth) return;
    this.startTracking(t.messageId, this.pollAuth, t.status);
  }

  private startTracking(messageId: string, auth: { clientId: string; accessToken: string }, last: MessageStatus | null = null): void {
    this.stopPolling();
    this.pollAuth = auth;
    this.tracking.set({ messageId, status: last, phase: 'polling', startedAt: Date.now(), error: null });
    this.schedulePoll(last ? 0 : POLL_EVERY_MS);
  }

  private schedulePoll(delay: number): void {
    const seq = this.pollSeq;
    this.pollTimer = setTimeout(() => void this.pollOnce(seq), delay);
  }

  /** One status call at a time: the next is scheduled only after this one ends. */
  private async pollOnce(seq: number): Promise<void> {
    const t = this.tracking();
    const auth = this.pollAuth;
    if (!t || !auth || seq !== this.pollSeq) return;

    // A JWT past its exp cannot read the status; stop instead of collecting 401s.
    const exp = jwtExpiry(auth.accessToken);
    if (exp !== null && Date.now() >= exp) {
      this.tracking.set({ ...t, phase: 'expired', error: null });
      return;
    }

    const raw = await firstValueFrom(this.api.status(auth, t.messageId));
    if (seq !== this.pollSeq) return;

    const outcome = describeOutcome('status', raw.status, raw.body, raw.headers);
    let status = t.status;
    let error: string | null = null;
    const read = raw.status === 200 ? messageStatusOf(raw.body) : null;
    if (read) {
      status = read;
      this.warning.set(read.warning ?? outcome.warning);
      this.calls.update((list) =>
        list.map((c) => (c.messageId === read.id ? { ...c, state: read.status, mailItemId: read.mailItemId } : c)),
      );
    } else {
      error = outcome.detail ?? outcome.message;
    }

    const final = status !== null && FINAL_STATES.includes(status.status);
    const timedOut = Date.now() - t.startedAt >= POLL_FOR_MS;
    const expired = outcome.code === 'jwt_expired';
    const closed = outcome.code === 'session_closed';
    // A 4xx on the status route will not fix itself; network errors, 429 and 5xx might.
    const hardError = error !== null && raw.status >= 400 && raw.status < 500 && raw.status !== 429;
    const phase: TrackPhase = final
      ? 'final'
      : expired
        ? 'expired'
        : closed
          ? 'closed'
          : hardError
            ? 'error'
            : timedOut
              ? 'stale'
              : 'polling';
    this.tracking.set({ ...t, status, phase, error });
    if (phase === 'polling') {
      const wait = raw.status === 429 && outcome.retryAfterSeconds ? outcome.retryAfterSeconds * 1000 : POLL_EVERY_MS;
      this.schedulePoll(wait);
    }
  }

  private stopPolling(): void {
    this.pollSeq++;
    if (this.pollTimer !== null) clearTimeout(this.pollTimer);
    this.pollTimer = null;
  }
}

// ── Helpers ─────────────────────────────────────────────────────

function idle<T>(data: T): Loadable<T> {
  return { state: 'idle', data, error: null };
}

function dropUndefined(r: SendRequest): SendRequest {
  const out: SendRequest = { to: r.to };
  if (r.cc !== undefined) out.cc = r.cc;
  if (r.bcc !== undefined) out.bcc = r.bcc;
  if (r.profile !== undefined) out.profile = r.profile;
  if (r.template !== undefined) out.template = r.template;
  if (r.data !== undefined) out.data = r.data;
  if (r.subject !== undefined) out.subject = r.subject;
  if (r.body !== undefined) out.body = r.body;
  return out;
}

export function formatRequest(r: SendRequest): string {
  return JSON.stringify(compactRequest(r), null, 2);
}

const REQUEST_KEYS = new Set(['to', 'cc', 'bcc', 'profile', 'template', 'data', 'subject', 'body']);

/** Parses the JSON editor's text into a SendRequest, or says what is wrong. */
export function parseSendRequest(text: string): { ok: true; value: SendRequest } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON.' };
  }
  if (!isJsonObject(raw)) return { ok: false, error: 'The request must be a JSON object.' };
  const unknown = Object.keys(raw).filter((k) => !REQUEST_KEYS.has(k));
  if (unknown.length) {
    return { ok: false, error: `Unknown field${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Allowed: ${[...REQUEST_KEYS].join(', ')}.` };
  }
  const value: SendRequest = { to: [] };
  for (const k of ['to', 'cc', 'bcc'] as const) {
    const v = raw[k];
    if (v === undefined) continue;
    if (!isStringArray(v)) return { ok: false, error: `"${k}" must be an array of strings.` };
    value[k] = v;
  }
  for (const k of ['profile', 'template', 'subject', 'body'] as const) {
    const v = raw[k];
    if (v === undefined) continue;
    if (typeof v !== 'string') return { ok: false, error: `"${k}" must be a string.` };
    value[k] = v;
  }
  if (raw['data'] !== undefined) {
    if (!isJsonObject(raw['data'])) return { ok: false, error: '"data" must be an object.' };
    value.data = raw['data'];
  }
  return { ok: true, value };
}

/** `data` of a 202 from send, when it has the expected shape. */
function acceptedOf(body: unknown): SendAccepted | null {
  const data = envelopeData(body);
  return isJsonObject(data) && typeof data['id'] === 'string' ? (data as unknown as SendAccepted) : null;
}

/** `data` of a 200 from status, when it has the expected shape. */
function messageStatusOf(body: unknown): MessageStatus | null {
  const data = envelopeData(body);
  if (!isJsonObject(data) || typeof data['id'] !== 'string' || typeof data['status'] !== 'string') return null;
  const status = data as unknown as MessageStatus;
  return { ...status, attachments: Array.isArray(status.attachments) ? status.attachments : [] };
}

/** `data` of a 200 from session, when it has the expected shape. */
function sessionOf(body: unknown): MailSession | null {
  const data = envelopeData(body);
  return isJsonObject(data) && typeof data['secret'] === 'string' && typeof data['accessToken'] === 'string'
    ? (data as unknown as MailSession)
    : null;
}

/** The session body for display: the secret and JWT are shown in step 2 only. */
function redactSession(body: unknown): unknown {
  if (!isJsonObject(body) || !isJsonObject(body['data'])) return body;
  const data = { ...body['data'] };
  if (typeof data['secret'] === 'string') data['secret'] = '(hidden here; see step 2)';
  if (typeof data['accessToken'] === 'string') data['accessToken'] = '(hidden here; see step 2)';
  return { ...body, data };
}
