import { DestroyRef, Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { sampleData } from '../lib/mail-template-render';
import { compactRequest } from '../lib/mail-snippets';
import { MailAdminService } from './mail-admin.service';
import { MailClientService, RawResponse } from './mail-client.service';
import { MailHttp } from './mail-http';
import {
  ClientCredentials,
  CredentialReveal,
  DbMailProfile,
  DeliverySettings,
  FINAL_STATES,
  JsonObject,
  MailClient,
  MailTemplate,
  MailTemplateSummary,
  MessageState,
  MessageStatus,
  SendAccepted,
  SendRequest,
  isJsonObject,
  isStringArray,
} from './mail-console.models';
import { CallOutcome, describeAdminError, describeOutcome } from './mail-problems';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';
export interface Loadable<T> {
  state: LoadState;
  data: T;
  error: string | null;
}

export type InputMode = 'form' | 'json';
export type InspectorTab = 'response' | 'preview' | 'forwarded' | 'code';

export interface LastCall {
  at: Date;
  status: number;
  contentType: string | null;
  ms: number;
  body: unknown;
  outcome: CallOutcome;
  request: SendRequest;
  clientId: string;
}

export type TrackPhase = 'polling' | 'final' | 'stale' | 'error';
export interface Tracking {
  messageId: string;
  status: MessageStatus | null;
  phase: TrackPhase;
  startedAt: number;
  error: string | null;
}

/** One row of "Calls this session". Never holds the token or secret. */
export interface CallRecord {
  seq: number;
  at: Date;
  clientId: string;
  httpStatus: number;
  state: MessageState | null;
  label: string;
  to: string[];
  messageId: string | null;
  mailitemId: number | null;
}

const POLL_EVERY_MS = 1500;
const POLL_FOR_MS = 120_000;

const EMPTY_CREDENTIALS: ClientCredentials = { clientId: '', token: '', secret: '' };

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
 * credentials held here go with it. Nothing here is persisted.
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

  /** Clients per profile: from the API when given, else counted (gap 9). */
  readonly profileUsers = computed(() => {
    const map = new Map<string, MailClient[]>();
    for (const c of this.clients().data) {
      for (const p of c.profiles) map.set(p, [...(map.get(p) ?? []), c]);
    }
    return map;
  });

  // ── API console ────────────────────────────────────────────────
  readonly credentials = signal<ClientCredentials>(EMPTY_CREDENTIALS);
  /** Single source of truth for the request. Form and JSON both edit it. */
  readonly request = signal<SendRequest>(DEFAULT_REQUEST);
  /** JSON text being edited; null shows the formatted request. */
  readonly jsonDraft = signal<string | null>(null);
  readonly jsonError = signal<string | null>(null);
  readonly inputMode = signal<InputMode>('form');
  readonly inspectorTab = signal<InspectorTab>('response');
  readonly sending = signal(false);
  readonly lastCall = signal<LastCall | null>(null);
  readonly tracking = signal<Tracking | null>(null);
  readonly calls = signal<CallRecord[]>([]);

  readonly jsonText = computed(() => this.jsonDraft() ?? formatRequest(this.request()));
  readonly canSend = computed(() => !this.sending() && this.jsonError() === null);

  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private pollSeq = 0;
  /** Snapshot of the credentials used for the send being tracked. Memory only. */
  private pollCredentials: ClientCredentials | null = null;
  private callSeq = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopPolling();
      this.pollCredentials = null;
      this.credentials.set(EMPTY_CREDENTIALS);
      this.pendingReveal.set(null);
    });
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

  /** "Use in API console": copy credentials before the reveal is cleared. */
  useCredentials(c: ClientCredentials): void {
    this.credentials.set({ ...c });
  }

  /** "Send test to me" fallback (gap 4): template + my address. */
  prepareTemplateTest(t: MailTemplate, email: string): void {
    this.useTemplate(t, t.key);
    this.patchRequest((r) => ({ ...r, to: email ? [email] : r.to }));
    this.inspectorTab.set('preview');
  }

  // ── Console: send and track ────────────────────────────────────

  async send(): Promise<void> {
    if (!this.canSend()) return;
    const credentials = { ...this.credentials() };
    const request = this.request();
    this.sending.set(true);
    this.inspectorTab.set('response');
    const started = performance.now();
    let raw: RawResponse;
    try {
      raw = await firstValueFrom(this.api.send(credentials, compactRequest(request)));
    } finally {
      this.sending.set(false);
    }
    const ms = Math.round(performance.now() - started);
    const outcome = describeOutcome(raw.status, raw.body, raw.headers);
    this.lastCall.set({
      at: new Date(),
      status: raw.status,
      contentType: raw.contentType,
      ms,
      body: raw.body,
      outcome,
      request,
      clientId: credentials.clientId,
    });

    const accepted = raw.status === 202 && isAccepted(raw.body) ? raw.body : null;
    const record: CallRecord = {
      seq: ++this.callSeq,
      at: new Date(),
      clientId: credentials.clientId,
      httpStatus: raw.status,
      state: accepted ? 'Queued' : null,
      label: request.template ?? request.subject ?? '(no subject)',
      to: request.to,
      messageId: accepted?.id ?? null,
      mailitemId: null,
    };
    this.calls.update((list) => [record, ...list].slice(0, 50));

    this.stopPolling();
    if (accepted) this.startTracking(accepted.id, credentials);
    else this.tracking.set(null);
  }

  /** After the 2-minute window: poll for another 2 minutes. */
  checkAgain(): void {
    const t = this.tracking();
    if (!t || !this.pollCredentials) return;
    this.startTracking(t.messageId, this.pollCredentials, t.status);
  }

  private startTracking(messageId: string, credentials: ClientCredentials, last: MessageStatus | null = null): void {
    this.stopPolling();
    this.pollCredentials = credentials;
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
    const credentials = this.pollCredentials;
    if (!t || !credentials || seq !== this.pollSeq) return;
    const raw = await firstValueFrom(this.api.status(credentials, t.messageId));
    if (seq !== this.pollSeq) return;

    let status = t.status;
    let error: string | null = null;
    if (raw.status === 200 && isMessageStatus(raw.body)) {
      status = raw.body;
      const s = status;
      this.calls.update((list) =>
        list.map((c) => (c.messageId === s.id ? { ...c, state: s.status, mailitemId: s.mailitemId } : c)),
      );
    } else {
      error = describeOutcome(raw.status, raw.body, raw.headers).message;
    }

    const final = status !== null && FINAL_STATES.includes(status.status);
    const timedOut = Date.now() - t.startedAt >= POLL_FOR_MS;
    // A 4xx on the status route will not fix itself; network errors and 5xx might.
    const hardError = error !== null && raw.status >= 400 && raw.status < 500;
    const phase: TrackPhase = final ? 'final' : hardError ? 'error' : timedOut ? 'stale' : 'polling';
    this.tracking.set({ ...t, status, phase, error });
    if (phase === 'polling') this.schedulePoll(POLL_EVERY_MS);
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

function isAccepted(body: unknown): body is SendAccepted {
  return isJsonObject(body) && typeof body['id'] === 'string';
}

function isMessageStatus(body: unknown): body is MessageStatus {
  return isJsonObject(body) && typeof body['id'] === 'string' && typeof body['status'] === 'string';
}
