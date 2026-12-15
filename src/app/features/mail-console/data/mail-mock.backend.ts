import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, mergeMap, of, throwError, timer } from 'rxjs';
import { environment } from '../../../../environment';
import { checkTemplate, renderMail, templateKeyError } from '../lib/mail-template-render';
import {
  DbMailProfile,
  DeliverySettings,
  ForwardedCall,
  JsonObject,
  JsonValue,
  MailClient,
  MailTemplate,
  MailTemplateSummary,
  MessageState,
  MessageStatus,
  TemplateContent,
  TemplateVariable,
  isEmail,
  isJsonObject,
  isStringArray,
  last4,
} from './mail-console.models';

/**
 * In-memory stand-in for mail-api and its admin proxy, used while
 * `environment.mailConsole.mockApi` is on. It follows the Mail Console
 * contract (routes, check order, problem codes, status flow) so the UI can
 * be built and reviewed before the backend exists. It is not mail-api:
 * delete this file once the real service is wired.
 *
 * Mail to an address containing "fail" ends Failed; "retry" keeps retrying.
 */
export class MailMockBackend extends HttpHandler {
  private readonly db = seed();

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    let res: MockResult;
    try {
      res = this.route(req);
    } catch (e) {
      res = problem(500, 'Mock error', e instanceof Error ? e.message : 'Unknown');
    }
    const headers = new HttpHeaders({ 'Content-Type': 'application/json', ...(res.headers ?? {}) });
    return timer(180 + Math.round(Math.random() * 320)).pipe(
      mergeMap(() =>
        res.status >= 400
          ? throwError(() => new HttpErrorResponse({ status: res.status, error: res.body, headers, url: req.url }))
          : of(new HttpResponse<unknown>({ status: res.status, body: res.body, headers, url: req.url })),
      ),
    );
  }

  // ── Routing ────────────────────────────────────────────────────

  private route(req: HttpRequest<unknown>): MockResult {
    const admin = `${environment.mailConsole.adminBaseUrl}/mail/admin`;
    const api = environment.mailConsole.apiBaseUrl.replace(/\/$/, '');
    const url = req.url.split('?')[0];
    if (url.startsWith(admin)) return this.adminRoute(req.method, url.slice(admin.length), req.body);
    if (url.startsWith(api)) return this.clientRoute(req, url.slice(api.length));
    return problem(404, 'Not found', `No mock route for ${req.method} ${url}`);
  }

  private adminRoute(method: string, path: string, body: unknown): MockResult {
    const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
    const [area, id, action] = seg;
    const route = `${method} ${area}${id !== undefined ? '/:id' : ''}${action ? '/' + action : ''}`;
    switch (route) {
      case 'GET clients':
        return ok(this.db.clients.map((c) => this.clientView(c)));
      case 'POST clients':
        return this.issueClient(body);
      case 'PUT clients/:id':
        return this.updateClient(id, body);
      case 'DELETE clients/:id':
        return this.revokeClient(id);
      case 'POST clients/:id/rotate-token':
      case 'POST clients/:id/rotate-secret':
        return this.rotate(id, action === 'rotate-token' ? 'token' : 'secret');
      case 'GET templates':
        return ok(this.db.templates.map(summary));
      case 'POST templates':
        return this.createTemplate(body, null);
      case 'GET templates/:id':
        return this.withTemplate(id, (t) => ok(clone(t)));
      case 'PUT templates/:id/draft':
        return this.withTemplate(id, (t) => this.saveDraft(t, body));
      case 'POST templates/:id/publish':
        return this.withTemplate(id, (t) => this.publish(t));
      case 'POST templates/:id/clone':
        return this.withTemplate(id, (t) => this.createTemplate(body, t));
      case 'POST templates/:id/render':
        return this.withTemplate(id, () => this.renderPreview(body));
      case 'GET delivery':
        return ok(this.deliveryView());
      case 'PUT delivery':
        return this.saveDelivery(body);
      case 'POST delivery/test':
        return this.testDelivery();
      case 'GET delivery/profiles':
        return ok(this.profilesView());
      case 'PUT delivery/profiles':
        return this.saveProfiles(body);
      default:
        return problem(404, 'Not found', `No admin route ${method} ${path}`);
    }
  }

  // ── Clients ────────────────────────────────────────────────────

  private clientView(c: StoredClient): MailClient {
    return {
      clientId: c.clientId,
      name: c.name,
      team: c.team,
      enabled: c.enabled,
      tokenLast4: last4(c.token),
      secretLast4: last4(c.secret),
      profiles: [...c.profiles],
      defaultProfile: c.defaultProfile,
      ratePerMinute: c.ratePerMinute,
      lastUsedAt: c.lastUsedAt,
      createdAt: c.createdAt,
    };
  }

  private validateClientBody(body: unknown, partial: boolean): Record<string, string[]> | JsonObject {
    if (!isJsonObject(body)) return { body: ['Expected a JSON object.'] };
    const errors: Record<string, string[]> = {};
    const known = new Set(this.db.profiles.map((p) => p.profileName));
    if (!partial || 'name' in body) if (typeof body['name'] !== 'string' || !body['name'].trim()) errors['name'] = ['Required.'];
    if (!partial || 'team' in body) if (typeof body['team'] !== 'string' || !body['team'].trim()) errors['team'] = ['Required.'];
    if (!partial || 'ratePerMinute' in body) {
      const r = body['ratePerMinute'];
      if (typeof r !== 'number' || !Number.isInteger(r) || r < 1 || r > 10000) errors['ratePerMinute'] = ['Whole number from 1 to 10000.'];
    }
    if (!partial || 'profiles' in body) {
      const p = body['profiles'];
      if (!isStringArray(p) || p.length === 0) errors['profiles'] = ['Allow at least one profile.'];
      else if (p.some((x) => !known.has(x))) errors['profiles'] = ['Unknown profile.'];
    }
    if (!partial || 'defaultProfile' in body) {
      const d = body['defaultProfile'];
      const p = isStringArray(body['profiles']) ? body['profiles'] : null;
      if (typeof d !== 'string' || (p && !p.includes(d))) errors['defaultProfile'] = ['Must be one of the allowed profiles.'];
    }
    return Object.keys(errors).length ? errors : body;
  }

  private issueClient(body: unknown): MockResult {
    const checked = this.validateClientBody(body, false);
    if (!isValidBody(checked, body)) return validation(checked as Record<string, string[]>);
    const b = body as JsonObject;
    const c: StoredClient = {
      clientId: 'mc_' + randomId(10),
      token: 'mct_' + randomId(32),
      secret: 'mcs_' + randomId(40),
      name: String(b['name']).trim(),
      team: String(b['team']).trim(),
      enabled: true,
      profiles: [...(b['profiles'] as string[])],
      defaultProfile: String(b['defaultProfile']),
      ratePerMinute: b['ratePerMinute'] as number,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      sends: [],
    };
    this.db.clients.unshift(c);
    return { status: 201, body: { clientId: c.clientId, token: c.token, secret: c.secret } };
  }

  private updateClient(id: string, body: unknown): MockResult {
    const c = this.db.clients.find((x) => x.clientId === id);
    if (!c) return problem(404, 'Client not found');
    const checked = this.validateClientBody(body, true);
    if (!isValidBody(checked, body)) return validation(checked as Record<string, string[]>);
    const b = body as JsonObject;
    if (typeof b['enabled'] === 'boolean') c.enabled = b['enabled'];
    if (typeof b['name'] === 'string') c.name = b['name'].trim();
    if (typeof b['team'] === 'string') c.team = b['team'].trim();
    if (typeof b['ratePerMinute'] === 'number') c.ratePerMinute = b['ratePerMinute'];
    if (isStringArray(b['profiles'])) c.profiles = [...b['profiles']];
    if (typeof b['defaultProfile'] === 'string') c.defaultProfile = b['defaultProfile'];
    return ok(this.clientView(c));
  }

  private revokeClient(id: string): MockResult {
    const before = this.db.clients.length;
    this.db.clients = this.db.clients.filter((x) => x.clientId !== id);
    return before === this.db.clients.length ? problem(404, 'Client not found') : { status: 204, body: null };
  }

  private rotate(id: string, which: 'token' | 'secret'): MockResult {
    const c = this.db.clients.find((x) => x.clientId === id);
    if (!c) return problem(404, 'Client not found');
    if (which === 'token') {
      c.token = 'mct_' + randomId(32);
      return ok({ clientId: c.clientId, token: c.token });
    }
    c.secret = 'mcs_' + randomId(40);
    return ok({ clientId: c.clientId, secret: c.secret });
  }

  // ── Templates ──────────────────────────────────────────────────

  private withTemplate(key: string, fn: (t: MailTemplate) => MockResult): MockResult {
    const t = this.db.templates.find((x) => x.key === key);
    return t ? fn(t) : problem(404, 'Template not found', `No template '${key}'.`);
  }

  private createTemplate(body: unknown, from: MailTemplate | null): MockResult {
    if (!isJsonObject(body)) return validation({ body: ['Expected a JSON object.'] });
    const key = typeof body['key'] === 'string' ? body['key'].trim() : '';
    const name = typeof body['name'] === 'string' ? body['name'].trim() : '';
    const errors: Record<string, string[]> = {};
    const keyErr = templateKeyError(key);
    if (keyErr) errors['key'] = [keyErr];
    else if (this.db.templates.some((t) => t.key === key)) errors['key'] = ['A template with this key exists.'];
    if (!name) errors['name'] = ['Required.'];
    if (Object.keys(errors).length) return validation(errors);
    const source = from ? (from.draft ?? from.published) : null;
    const t: MailTemplate = {
      key,
      name,
      description:
        typeof body['description'] === 'string' && body['description'].trim()
          ? body['description'].trim()
          : (from?.description ?? ''),
      fixed: false,
      publishedVersion: null,
      published: null,
      draft: source ? clone(source) : starterContent(),
      versions: [],
      updatedAt: new Date().toISOString(),
    };
    this.db.templates.push(t);
    return { status: 201, body: clone(t) };
  }

  private saveDraft(t: MailTemplate, body: unknown): MockResult {
    if (t.fixed) return problem(403, 'Fixed template', 'Fixed templates are read-only. Clone it to customise.');
    const content = toContent(body);
    if (!content) return validation({ body: ['Expected subject, html, text and variables.'] });
    const b = body as JsonObject;
    if (typeof b['name'] === 'string' && b['name'].trim()) t.name = b['name'].trim();
    if (typeof b['description'] === 'string') t.description = b['description'];
    t.draft = content;
    t.updatedAt = new Date().toISOString();
    return ok(clone(t));
  }

  private publish(t: MailTemplate): MockResult {
    if (t.fixed) return problem(403, 'Fixed template', 'Fixed templates are read-only.');
    if (!t.draft) return problem(409, 'Nothing to publish', 'There is no draft.');
    const errors = checkTemplate(t.draft).filter((i) => i.severity === 'error');
    if (errors.length) {
      return validation({ draft: errors.map((e) => (e.line ? `${e.where} line ${e.line}: ${e.message}` : e.message)) });
    }
    const version = (t.publishedVersion ?? 0) + 1;
    t.published = t.draft;
    t.draft = null;
    t.publishedVersion = version;
    t.versions.unshift({ version, publishedAt: new Date().toISOString(), publishedBy: 'you', content: clone(t.published) });
    t.updatedAt = new Date().toISOString();
    return ok(clone(t));
  }

  private renderPreview(body: unknown): MockResult {
    if (!isJsonObject(body)) return validation({ body: ['Expected a JSON object.'] });
    const str = (k: string): string => (typeof body[k] === 'string' ? (body[k] as string) : '');
    const data = isJsonObject(body['data']) ? body['data'] : {};
    const out = renderMail({ subject: str('subject'), html: str('html'), text: str('text') }, data);
    if (out.error) return validation({ [out.error.where]: [`Line ${out.error.line}: ${out.error.message}`] });
    return ok({ subject: out.subject, html: out.html, text: out.text });
  }

  // ── Delivery ───────────────────────────────────────────────────

  private deliveryView(): DeliverySettings {
    const { signingSecret, ...rest } = this.db.delivery;
    return { ...rest, secretSet: signingSecret.length > 0 };
  }

  private saveDelivery(body: unknown): MockResult {
    if (!isJsonObject(body)) return validation({ body: ['Expected a JSON object.'] });
    const errors: Record<string, string[]> = {};
    const url = typeof body['url'] === 'string' ? body['url'].trim() : '';
    if (!/^https?:\/\/\S+$/.test(url)) errors['url'] = ['Must be an http(s) URL.'];
    for (const k of ['issuer', 'audience'] as const) {
      if (typeof body[k] !== 'string' || !(body[k] as string).trim()) errors[k] = ['Required.'];
    }
    const life = body['tokenLifetimeSeconds'];
    if (life !== 120 && life !== 300 && life !== 900) errors['tokenLifetimeSeconds'] = ['Use 120, 300 or 900.'];
    if (Object.keys(errors).length) return validation(errors);
    const d = this.db.delivery;
    d.url = url;
    d.issuer = String(body['issuer']).trim();
    d.audience = String(body['audience']).trim();
    d.tokenLifetimeSeconds = life as number;
    if (typeof body['retrySchedule'] === 'string') d.retrySchedule = body['retrySchedule'];
    if (typeof body['signingSecret'] === 'string' && body['signingSecret']) d.signingSecret = body['signingSecret'];
    return ok(this.deliveryView());
  }

  private testDelivery(): MockResult {
    const d = this.db.delivery;
    const latencyMs = 60 + Math.round(Math.random() * 140);
    if (!/^https:\/\/mail\.hameemgroup\.com\//.test(d.url)) {
      return ok({ mailingApiStatus: null, latencyMs: 10000, detail: 'Timed out after 10 s.' });
    }
    if (!d.signingSecret || d.issuer !== 'mail-api' || d.audience !== 'dbmail') {
      return ok({ mailingApiStatus: 401, latencyMs, detail: 'invalid_token: issuer, audience or signature rejected.' });
    }
    return ok({ mailingApiStatus: 400, latencyMs, detail: 'profile_name is required.' });
  }

  private profilesView(): DbMailProfile[] {
    return this.db.profiles.map((p) => ({
      ...p,
      clientCount: this.db.clients.filter((c) => c.profiles.includes(p.profileName)).length,
    }));
  }

  private saveProfiles(body: unknown): MockResult {
    if (!Array.isArray(body)) return validation({ body: ['Expected an array of profiles.'] });
    const next: DbMailProfile[] = [];
    const errors: Record<string, string[]> = {};
    body.forEach((raw: unknown, i) => {
      if (!isJsonObject(raw) || typeof raw['profileName'] !== 'string' || !raw['profileName'].trim()) {
        errors[`[${i}].profileName`] = ['Required.'];
        return;
      }
      const name = raw['profileName'].trim();
      if (next.some((p) => p.profileName === name)) errors[`[${i}].profileName`] = ['Duplicate name.'];
      const bcc = typeof raw['alwaysBcc'] === 'string' ? raw['alwaysBcc'] : '';
      if (bcc.split(';').map((s) => s.trim()).some((s) => s && !isEmail(s))) {
        errors[`[${i}].alwaysBcc`] = ['Not a valid ;-separated address list.'];
      }
      next.push({ profileName: name, usedFor: typeof raw['usedFor'] === 'string' ? raw['usedFor'] : '', alwaysBcc: bcc });
    });
    const removed = this.db.profiles.filter((p) => !next.some((n) => n.profileName === p.profileName));
    for (const p of removed) {
      const users = this.db.clients.filter((c) => c.profiles.includes(p.profileName)).map((c) => c.name);
      if (users.length) errors[p.profileName] = [`In use by ${users.join(', ')}.`];
    }
    if (Object.keys(errors).length) return validation(errors);
    this.db.profiles = next;
    return ok(this.profilesView());
  }

  // ── Client API ─────────────────────────────────────────────────

  private clientRoute(req: HttpRequest<unknown>, path: string): MockResult {
    const auth = this.authenticate(req.headers);
    if (req.method === 'POST' && path === '/mail/v1/send') {
      if ('result' in auth) return auth.result;
      return this.send(auth.client, req.body);
    }
    const m = /^\/mail\/v1\/messages\/([^/]+)$/.exec(path);
    if (req.method === 'GET' && m) {
      if ('result' in auth) return auth.result;
      const msg = this.db.messages.get(decodeURIComponent(m[1]));
      if (!msg || msg.clientId !== auth.client.clientId) return problem(404, 'Message not found');
      return ok(messageStatus(msg));
    }
    return problem(404, 'Not found', `No route ${req.method} ${path}`);
  }

  private authenticate(h: HttpHeaders): { client: StoredClient } | { result: MockResult } {
    const c = this.db.clients.find((x) => x.clientId === (h.get('X-Client-Id') ?? ''));
    if (!c || !c.enabled) return { result: coded(401, 'client_unknown', 'Unknown or disabled client.') };
    if (h.get('X-Client-Token') !== c.token) return { result: coded(401, 'token_invalid', 'The token does not match.') };
    if (h.get('X-Client-Secret') !== c.secret) return { result: coded(401, 'secret_invalid', 'The secret does not match.') };
    return { client: c };
  }

  private send(c: StoredClient, body: unknown): MockResult {
    if (!isJsonObject(body)) return coded(400, 'validation', 'Body must be a JSON object.', { body: ['Expected a JSON object.'] });
    const profileName = typeof body['profile'] === 'string' && body['profile'] ? body['profile'] : c.defaultProfile;
    if (!c.profiles.includes(profileName)) {
      return coded(403, 'profile_not_allowed', `Profile '${profileName}' is not allowed for this client.`);
    }
    const now = Date.now();
    c.sends = c.sends.filter((t) => now - t < 60_000);
    if (c.sends.length >= c.ratePerMinute) {
      return { status: 429, body: { title: 'Too Many Requests', status: 429 }, headers: { 'Retry-After': '30' } };
    }

    const errors: Record<string, string[]> = {};
    const list = (k: string): string[] => {
      const v = body[k];
      if (v === undefined) return [];
      if (!isStringArray(v)) {
        errors[k] = ['Must be an array of addresses.'];
        return [];
      }
      const bad = v.filter((a) => !isEmail(a));
      if (bad.length) errors[k] = [`Not an email address: ${bad.join(', ')}`];
      return v;
    };
    const to = list('to');
    const cc = list('cc');
    const bcc = list('bcc');
    if (!to.length && !errors['to']) errors['to'] = ['At least one recipient is required.'];

    let subject = '';
    let html = '';
    const templateKey = typeof body['template'] === 'string' ? body['template'] : null;
    const subjectOverride = typeof body['subject'] === 'string' ? body['subject'] : null;
    if (templateKey !== null) {
      const t = this.db.templates.find((x) => x.key === templateKey);
      if (!t || !t.published) {
        return coded(404, 'template_not_found', t ? `'${templateKey}' has never been published.` : `No template '${templateKey}'.`);
      }
      const data = body['data'] === undefined ? {} : body['data'];
      if (!isJsonObject(data)) errors['data'] = ['Must be an object.'];
      else Object.assign(errors, validateData(t.published.variables, data));
      if (!Object.keys(errors).length && isJsonObject(data)) {
        const out = renderMail(t.published, data);
        subject = subjectOverride ?? out.subject;
        html = out.html;
      }
    } else {
      if (!subjectOverride?.trim()) errors['subject'] = ['Required without a template.'];
      if (typeof body['body'] !== 'string' || !body['body'].trim()) errors['body'] = ['Required without a template.'];
      subject = subjectOverride ?? '';
      html = typeof body['body'] === 'string' ? body['body'] : '';
    }
    if (Object.keys(errors).length) return coded(400, 'validation', 'One or more fields are not valid.', errors);

    c.sends.push(now);
    c.lastUsedAt = new Date(now).toISOString();
    const profile = this.db.profiles.find((p) => p.profileName === profileName);
    const iat = Math.floor(now / 1000);
    const id = 'msg_' + randomId(12);
    const forwarded: ForwardedCall = {
      url: this.db.delivery.url,
      claims: {
        iss: this.db.delivery.issuer,
        aud: this.db.delivery.audience,
        sub: c.clientId,
        iat,
        exp: iat + this.db.delivery.tokenLifetimeSeconds,
        jti: randomUuid(),
      },
      body: {
        profile_name: profileName,
        recipients: to.join(';'),
        copy_recipients: cc.join(';'),
        blind_copy_recipients: [profile?.alwaysBcc ?? '', bcc.join(';')].filter(Boolean).join(';'),
        subject,
        body: html.length > 500 ? html.slice(0, 500) : html,
        body_format: 'HTML',
      },
    };
    const outcome = [...to, ...cc, ...bcc].some((a) => a.includes('fail'))
      ? 'fail'
      : [...to, ...cc, ...bcc].some((a) => a.includes('retry'))
        ? 'retry'
        : 'ok';
    this.db.messages.set(id, { id, clientId: c.clientId, createdAt: now, forwarded, outcome, mailitemId: 40000 + Math.floor(Math.random() * 9999) });
    return { status: 202, body: { id, status: 'Queued', statusUrl: `/mail/v1/messages/${id}` } };
  }
}

// ── Helpers ─────────────────────────────────────────────────────

interface MockResult {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

interface StoredClient {
  clientId: string;
  token: string;
  secret: string;
  name: string;
  team: string;
  enabled: boolean;
  profiles: string[];
  defaultProfile: string;
  ratePerMinute: number;
  lastUsedAt: string | null;
  createdAt: string;
  sends: number[];
}

interface StoredMessage {
  id: string;
  clientId: string;
  createdAt: number;
  forwarded: ForwardedCall;
  outcome: 'ok' | 'fail' | 'retry';
  mailitemId: number;
}

function ok(body: unknown): MockResult {
  return { status: 200, body };
}

function problem(status: number, title: string, detail?: string): MockResult {
  return { status, body: { title, status, ...(detail ? { detail } : {}) } };
}

function coded(status: number, code: string, detail: string, errors?: Record<string, string[]>): MockResult {
  return { status, body: { title: code, status, code, detail, ...(errors ? { errors } : {}) } };
}

function validation(errors: Record<string, string[]>): MockResult {
  return { status: 400, body: { title: 'One or more fields are not valid.', status: 400, errors } };
}

function isValidBody(checked: unknown, body: unknown): boolean {
  return checked === body;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function randomId(length: number): string {
  const alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

function randomUuid(): string {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : randomId(32);
}

function summary(t: MailTemplate): MailTemplateSummary {
  return {
    key: t.key,
    name: t.name,
    description: t.description,
    fixed: t.fixed,
    publishedVersion: t.publishedVersion,
    hasDraft: t.draft !== null,
    variableCount: (t.published ?? t.draft)?.variables.length ?? 0,
  };
}

function toContent(body: unknown): TemplateContent | null {
  if (!isJsonObject(body)) return null;
  const { subject, html, text, variables } = body;
  if (typeof subject !== 'string' || typeof html !== 'string' || typeof text !== 'string' || !Array.isArray(variables)) {
    return null;
  }
  const vars: TemplateVariable[] = [];
  for (const v of variables) {
    if (!isJsonObject(v)) return null;
    const type = v['type'];
    if (type !== 'string' && type !== 'number' && type !== 'date' && type !== 'bool' && type !== 'list') return null;
    vars.push({
      name: typeof v['name'] === 'string' ? v['name'] : '',
      type,
      required: v['required'] === true,
      sample: typeof v['sample'] === 'string' ? v['sample'] : '',
    });
  }
  return { subject, html, text, variables: vars };
}

function validateData(vars: readonly TemplateVariable[], data: JsonObject): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const v of vars) {
    const value: JsonValue | undefined = data[v.name];
    const key = `data.${v.name}`;
    if (value === undefined || value === null || value === '') {
      if (v.required) errors[key] = ['Required.'];
      continue;
    }
    const okType =
      v.type === 'number'
        ? typeof value === 'number'
        : v.type === 'bool'
          ? typeof value === 'boolean'
          : v.type === 'list'
            ? Array.isArray(value)
            : typeof value === 'string';
    if (!okType) errors[key] = [`Must be a ${v.type === 'list' ? 'JSON array' : v.type}.`];
    else if (v.type === 'date' && Number.isNaN(Date.parse(value as string))) errors[key] = ['Must be a date, e.g. 2026-12-15.'];
  }
  return errors;
}

function messageStatus(m: StoredMessage): MessageStatus {
  const t = Date.now() - m.createdAt;
  let status: MessageState = 'Queued';
  let attempts = 0;
  let lastError: string | null = null;
  let mailitemId: number | null = null;
  if (t >= 1500) {
    status = 'Forwarding';
    attempts = 1;
  }
  if (t >= 3500) {
    if (m.outcome === 'ok') {
      status = 'Accepted';
      mailitemId = m.mailitemId;
    } else {
      status = 'Retrying';
      attempts = 1 + Math.floor((t - 3500) / 4000);
      lastError = '503 Service Unavailable from the mailing API.';
      if (m.outcome === 'fail' && t >= 9000) {
        status = 'Failed';
        attempts = 6;
        lastError = 'Gave up after 6 attempts: 503 Service Unavailable.';
      }
    }
  }
  return { id: m.id, status, attempts, lastError, mailitemId, forwarded: t >= 1500 ? m.forwarded : null };
}

function starterContent(): TemplateContent {
  return {
    subject: 'Hello {{ recipientName }}',
    html: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">\n  <p>Hello {{ recipientName | default: "there" }},</p>\n  <p>Write your message here.</p>\n</div>',
    text: 'Hello {{ recipientName | default: "there" }},\n\nWrite your message here.',
    variables: [{ name: 'recipientName', type: 'string', required: false, sample: 'Rahim' }],
  };
}

// ── Seed data ───────────────────────────────────────────────────

function seed() {
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const incident: TemplateContent = {
    subject: '[{{ environment | default: "Production" }}] {{ serviceName }}: {{ incidentTitle }}',
    html: [
      '<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">',
      '  <div style="background:#b91c1c;color:#ffffff;padding:16px 20px;font-size:16px;font-weight:bold">',
      '    Incident: {{ incidentTitle }}',
      '  </div>',
      '  <div style="padding:20px;color:#0f172a;font-size:14px;line-height:1.6">',
      '    <p><strong>Service:</strong> {{ serviceName }}<br><strong>Environment:</strong> {{ environment | default: "Production" }}</p>',
      '    {% if steps %}<p style="margin-bottom:4px"><strong>Timeline</strong></p>',
      '    <ul style="margin-top:0;padding-left:18px">{% for step in steps %}<li>{{ step.label }}</li>{% endfor %}</ul>{% endif %}',
      '    <p style="color:#64748b;font-size:12px">Sent by the IT Operations notification service.</p>',
      '  </div>',
      '</div>',
    ].join('\n'),
    text: 'Incident: {{ incidentTitle }}\nService: {{ serviceName }}\nEnvironment: {{ environment | default: "Production" }}',
    variables: [
      { name: 'serviceName', type: 'string', required: true, sample: 'ERP Gateway' },
      { name: 'incidentTitle', type: 'string', required: true, sample: 'Database failover in progress' },
      { name: 'environment', type: 'string', required: false, sample: 'Production' },
      { name: 'steps', type: 'list', required: false, sample: '[{"label":"Failover started"},{"label":"Replica promoted"}]' },
    ],
  };
  const incidentV1: TemplateContent = { ...incident, variables: incident.variables.slice(0, 3), html: incident.html.replace(/\n {4}\{% if steps[\s\S]*?\{% endif %\}/, '') };
  const reset: TemplateContent = {
    subject: 'Reset your WeavoGo password',
    html: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">\n  <p>Hello {{ userName }},</p>\n  <p>Use the link below within {{ expiresInMinutes }} minutes.</p>\n  <p><a href="{{ resetUrl }}" style="background:#2563eb;color:#ffffff;padding:10px 16px;border-radius:6px;text-decoration:none">Reset password</a></p>\n</div>',
    text: 'Hello {{ userName }},\nReset your password within {{ expiresInMinutes }} minutes: {{ resetUrl }}',
    variables: [
      { name: 'userName', type: 'string', required: true, sample: 'Karim Ahmed' },
      { name: 'resetUrl', type: 'string', required: true, sample: 'https://weavo.hameemgroup.com/#/reset?t=abc' },
      { name: 'expiresInMinutes', type: 'number', required: true, sample: '30' },
    ],
  };
  const payslip: TemplateContent = {
    subject: 'Your payslip is ready',
    html: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">\n  <p>Dear {{ employeeName }},</p>\n  <p>Your payslip is ready in WeavoGo.</p>\n</div>',
    text: 'Dear {{ employeeName }},\nYour payslip is ready in WeavoGo.',
    variables: [{ name: 'employeeName', type: 'string', required: true, sample: 'Nusrat Jahan' }],
  };
  const payslipDraft: TemplateContent = {
    subject: 'Your payslip for {{ month }} is ready',
    html: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">\n  <p>Dear {{ employeeName }},</p>\n  <p>Your payslip for <strong>{{ month }}</strong> is ready in WeavoGo.</p>\n  {% if netPay %}<p style="font-size:18px;color:#047857">Net pay: BDT {{ netPay }}</p>{% endif %}\n</div>',
    text: 'Dear {{ employeeName }},\nYour payslip for {{ month }} is ready in WeavoGo.',
    variables: [
      { name: 'employeeName', type: 'string', required: true, sample: 'Nusrat Jahan' },
      { name: 'month', type: 'string', required: true, sample: 'November 2026' },
      { name: 'netPay', type: 'number', required: false, sample: '48500' },
    ],
  };

  const templates: MailTemplate[] = [
    {
      key: 'sys.incident',
      name: 'System incident',
      description: 'Alert IT operations when a production service degrades or fails over.',
      fixed: true,
      publishedVersion: 2,
      published: incident,
      draft: null,
      versions: [
        { version: 2, publishedAt: hoursAgo(72), publishedBy: 'it-admin', content: incident },
        { version: 1, publishedAt: hoursAgo(400), publishedBy: 'it-admin', content: incidentV1 },
      ],
      updatedAt: hoursAgo(72),
    },
    {
      key: 'sys.password-reset',
      name: 'Password reset',
      description: 'One-time link for a user to set a new WeavoGo password.',
      fixed: true,
      publishedVersion: 1,
      published: reset,
      draft: null,
      versions: [{ version: 1, publishedAt: hoursAgo(500), publishedBy: 'it-admin', content: reset }],
      updatedAt: hoursAgo(500),
    },
    {
      key: 'payroll.payslip-ready',
      name: 'Payslip ready',
      description: 'Tell an employee that this month’s payslip can be downloaded.',
      fixed: false,
      publishedVersion: 1,
      published: payslip,
      draft: payslipDraft,
      versions: [{ version: 1, publishedAt: hoursAgo(200), publishedBy: 'hr-systems', content: payslip }],
      updatedAt: hoursAgo(5),
    },
    {
      key: 'notice.factory-closure',
      name: 'Factory closure notice',
      description: 'Holiday or emergency closure of a unit, sent to unit managers.',
      fixed: false,
      publishedVersion: null,
      published: null,
      draft: starterContent(),
      versions: [],
      updatedAt: hoursAgo(30),
    },
  ];

  const clients: StoredClient[] = [
    {
      clientId: 'mc_erpgateway',
      token: 'mct_' + randomId(32),
      secret: 'mcs_' + randomId(40),
      name: 'ERP Gateway',
      team: 'ERP Engineering',
      enabled: true,
      profiles: ['ITSupport'],
      defaultProfile: 'ITSupport',
      ratePerMinute: 120,
      lastUsedAt: hoursAgo(2),
      createdAt: hoursAgo(900),
      sends: [],
    },
    {
      clientId: 'mc_payrollntf',
      token: 'mct_' + randomId(32),
      secret: 'mcs_' + randomId(40),
      name: 'Payroll Notifier',
      team: 'HR Systems',
      enabled: false,
      profiles: ['HRNotifications', 'FinanceAlerts'],
      defaultProfile: 'HRNotifications',
      ratePerMinute: 60,
      lastUsedAt: null,
      createdAt: hoursAgo(300),
      sends: [],
    },
  ];

  return {
    clients,
    templates,
    profiles: [
      { profileName: 'ITSupport', usedFor: 'Incidents and system alerts', alwaysBcc: 'it-audit@hameemgroup.com' },
      { profileName: 'HRNotifications', usedFor: 'Payslips, leave and onboarding', alwaysBcc: '' },
      { profileName: 'FinanceAlerts', usedFor: 'Payment approvals', alwaysBcc: 'finance-archive@hameemgroup.com' },
    ] as DbMailProfile[],
    delivery: {
      url: 'https://mail.hameemgroup.com/api/dbmail/send',
      issuer: 'mail-api',
      audience: 'dbmail',
      signingSecret: 'mock-signing-secret',
      tokenLifetimeSeconds: 300,
      retrySchedule: '30s, 2m, 10m, 30m, 2h',
    },
    messages: new Map<string, StoredMessage>(),
  };
}
