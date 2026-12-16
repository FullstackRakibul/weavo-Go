import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Observable, from, mergeMap, of, throwError, timer } from 'rxjs';
import { environment } from '../../../../environment';
import { checkTemplate, renderMail, templateKeyError } from '../lib/mail-template-render';
import { ALLOWED_ATTACHMENTS, bytesMatch, cleanFileName, extensionOf } from '../lib/mail-attachments';
import { base64UrlEncode, splitJwt } from '../lib/mail-jwt';
import {
  AttachmentInfo,
  DatabaseMailCall,
  DbMailProfile,
  JsonObject,
  JsonValue,
  MailClient,
  MailJwtClaims,
  MailTemplate,
  MailTemplateSummary,
  MailWarning,
  MailWarningCounter,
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
 * In-memory stand-in for the mail API in Calcifer, used while
 * `environment.mailConsole.mockApi` is on. It follows the Mail Console v2
 * contract (routes, the one response shape, check order, problem codes,
 * sessions, rate warnings, file types, status flow) so the UI can be built
 * and reviewed before the backend exists. It is not the mail API: delete
 * this file once the real one is wired.
 *
 * Signatures are fake: a hash of the profile's JWT secret and the token,
 * compared as text. Good enough to catch an edited JWT, nothing more.
 *
 * Mail to an address containing "fail" ends Failed; "retry" keeps retrying.
 * `dispatch` stays null until the first send attempt (Forwarding).
 */

/** Open item 5: these values belong in config on the server. */
const LIMITS = {
  windowMs: 60_000,
  statusReadsPerMinute: 120,
  warnAt: 0.8,
  clockSkewMs: 30_000,
} as const;
const MIN_LIFETIME_SECONDS = 60;
const JWT_AUDIENCE = 'mail-api';
const DBMAIL_PROCEDURE = 'msdb.dbo.sp_send_dbmail';
/** Profiles the mock pretends exist in SQL Server Database Mail. */

export class MailMockBackend extends HttpHandler {
  private readonly db = seed();

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return from(this.safeRoute(req)).pipe(
      mergeMap((res) => {
        const headers = new HttpHeaders({ 'Content-Type': 'application/json', ...(res.headers ?? {}) });
        return timer(180 + Math.round(Math.random() * 320)).pipe(
          mergeMap(() =>
            res.status >= 400
              ? throwError(() => new HttpErrorResponse({ status: res.status, error: res.body, headers, url: req.url }))
              : of(new HttpResponse<unknown>({ status: res.status, body: res.body, headers, url: req.url })),
          ),
        );
      }),
    );
  }

  private async safeRoute(req: HttpRequest<unknown>): Promise<MockResult> {
    try {
      return await this.route(req);
    } catch {
      // Like the server: a 500 never shows the exception text.
      return fail(500, 'Something went wrong.');
    }
  }

  // ── Routing ────────────────────────────────────────────────────
  private async route(req: HttpRequest<unknown>): Promise<MockResult> {
    const base = environment.mailConsole.apiBaseUrl.replace(/\/$/, '');
    const url = req.url.split('?')[0];
    const admin = `${base}/mail/admin`;
    if (url.startsWith(admin + '/')) return this.adminRoute(req.method, url.slice(admin.length), req.body);
    if (url.startsWith(`${base}/mail/`)) return this.clientRoute(req, url.slice(`${base}/mail`.length));
    return fail(404, `No route for ${req.method} ${url}.`);
  }

  private adminRoute(method: string, path: string, body: unknown): MockResult {
    const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
    const [area, id, action] = seg;
    // `delivery/profiles` is a fixed path, not an id.
    const route = area === 'delivery' ? `${method} ${seg.join('/')}` : `${method} ${area}${id !== undefined ? '/:id' : ''}${action ? '/' + action : ''}`;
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
        return this.rotateToken(id);
      case 'POST clients/:id/end-sessions':
        return this.withClient(id, (c) => {
          const n = this.endSessions(c.clientId);
          return ok({ endedSessions: n }, `Ended ${n} session${n === 1 ? '' : 's'}.`);
        });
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
        return ok({ ...this.db.delivery, retryDelaysSeconds: [...this.db.delivery.retryDelaysSeconds] });
      case 'GET delivery/profiles':
        return ok(this.profilesView());
      case 'PUT delivery/profiles':
        return this.saveProfiles(body);
      default:
        return fail(404, `No admin route ${method} ${path}.`);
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
      profiles: [...c.profiles],
      defaultProfile: c.defaultProfile,
      ratePerMinute: c.ratePerMinute,
      recipientsPerMinute: c.recipientsPerMinute,
      activeSessions: this.activeSessions(c.clientId).length,
      lastUsedAt: c.lastUsedAt,
      createdAt: c.createdAt,
    };
  }

  private activeSessions(clientId: string): StoredSession[] {
    const now = Date.now();
    return [...this.db.sessions.values()].filter((s) => s.clientId === clientId && !s.ended && !s.closed && s.exp > now);
  }

  private endSessions(clientId: string): number {
    const active = this.activeSessions(clientId);
    for (const s of active) s.ended = true;
    return active.length;
  }

  private withClient(id: string, fn: (c: StoredClient) => MockResult): MockResult {
    const c = this.db.clients.find((x) => x.clientId === id);
    return c ? fn(c) : fail(404, 'Client not found.');
  }

  private validateClientBody(body: unknown, partial: boolean): Record<string, string[]> {
    if (!isJsonObject(body)) return { body: ['Expected a JSON object.'] };
    const errors: Record<string, string[]> = {};
    const known = new Set(this.db.profiles.map((p) => p.profileName));
    const wholeIn = (k: string, min: number, max: number) => {
      if (partial && !(k in body)) return;
      const r = body[k];
      if (typeof r !== 'number' || !Number.isInteger(r) || r < min || r > max) errors[k] = [`Whole number from ${min} to ${max}.`];
    };
    if (!partial || 'name' in body) if (typeof body['name'] !== 'string' || !body['name'].trim()) errors['name'] = ['Required.'];
    if (!partial || 'team' in body) if (typeof body['team'] !== 'string' || !body['team'].trim()) errors['team'] = ['Required.'];
    wholeIn('ratePerMinute', 1, 10000);
    if ('recipientsPerMinute' in body) wholeIn('recipientsPerMinute', 1, 100000);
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
    return errors;
  }

  private issueClient(body: unknown): MockResult {
    const errors = this.validateClientBody(body, false);
    if (Object.keys(errors).length) return validation(errors);
    const b = body as JsonObject;
    const c: StoredClient = {
      clientId: 'mc_' + randomId(10),
      token: 'mct_' + randomId(32),
      name: String(b['name']).trim(),
      team: String(b['team']).trim(),
      enabled: true,
      profiles: [...(b['profiles'] as string[])],
      defaultProfile: String(b['defaultProfile']),
      ratePerMinute: b['ratePerMinute'] as number,
      recipientsPerMinute: typeof b['recipientsPerMinute'] === 'number' ? b['recipientsPerMinute'] : 500,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      sends: [],
      statusReads: [],
    };
    this.db.clients.unshift(c);
    return ok({ clientId: c.clientId, token: c.token }, 'Client issued. The token is shown once.', 201);
  }

  private updateClient(id: string, body: unknown): MockResult {
    return this.withClient(id, (c) => {
      const errors = this.validateClientBody(body, true);
      if (Object.keys(errors).length) return validation(errors);
      const b = body as JsonObject;
      if (typeof b['enabled'] === 'boolean') {
        c.enabled = b['enabled'];
        if (!c.enabled) this.endSessions(c.clientId);
      }
      if (typeof b['name'] === 'string') c.name = b['name'].trim();
      if (typeof b['team'] === 'string') c.team = b['team'].trim();
      if (typeof b['ratePerMinute'] === 'number') c.ratePerMinute = b['ratePerMinute'];
      if (typeof b['recipientsPerMinute'] === 'number') c.recipientsPerMinute = b['recipientsPerMinute'];
      if (isStringArray(b['profiles'])) c.profiles = [...b['profiles']];
      if (typeof b['defaultProfile'] === 'string') c.defaultProfile = b['defaultProfile'];
      return ok(this.clientView(c), 'Client updated.');
    });
  }

  private revokeClient(id: string): MockResult {
    return this.withClient(id, (c) => {
      this.endSessions(c.clientId);
      this.db.clients = this.db.clients.filter((x) => x.clientId !== c.clientId);
      return ok(null, 'Client revoked.');
    });
  }

  /** Stops new sessions with the old token; running sessions continue until exp. */
  private rotateToken(id: string): MockResult {
    return this.withClient(id, (c) => {
      c.token = 'mct_' + randomId(32);
      return ok({ clientId: c.clientId, token: c.token }, 'Token rotated. Running sessions continue until they expire.');
    });
  }

  // ── Templates ──────────────────────────────────────────────────
  private withTemplate(key: string, fn: (t: MailTemplate) => MockResult): MockResult {
    const t = this.db.templates.find((x) => x.key === key);
    return t ? fn(t) : fail(404, `No template '${key}'.`, 'template_not_found');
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
    return ok(clone(t), from ? 'Template cloned.' : 'Template created.', 201);
  }

  private saveDraft(t: MailTemplate, body: unknown): MockResult {
    if (t.fixed) return fail(403, 'Fixed templates are read-only. Clone it to customise.');
    const content = toContent(body);
    if (!content) return validation({ body: ['Expected subject, html, text and variables.'] });
    const b = body as JsonObject;
    if (typeof b['name'] === 'string' && b['name'].trim()) t.name = b['name'].trim();
    if (typeof b['description'] === 'string') t.description = b['description'];
    t.draft = content;
    t.updatedAt = new Date().toISOString();
    return ok(clone(t), 'Draft saved.');
  }

  private publish(t: MailTemplate): MockResult {
    if (t.fixed) return fail(403, 'Fixed templates are read-only.');
    if (!t.draft) return fail(409, 'There is no draft to publish.');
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
    return ok(clone(t), `Published v${version}.`);
  }

  private renderPreview(body: unknown): MockResult {
    if (!isJsonObject(body)) return validation({ body: ['Expected a JSON object.'] });
    const str = (k: string): string => (typeof body[k] === 'string' ? (body[k] as string) : '');
    const data = isJsonObject(body['data']) ? body['data'] : {};
    const out = renderMail({ subject: str('subject'), html: str('html'), text: str('text') }, data);
    if (out.error) return validation({ [out.error.where]: [`Line ${out.error.line}: ${out.error.message}`] });
    return ok({ subject: out.subject, html: out.html, text: out.text }, 'Rendered.');
  }

  // ── Profiles ───────────────────────────────────────────────────
  private profilesView(): DbMailProfile[] {
    return this.db.profiles.map((p) => ({
      profileName: p.profileName,
      usedFor: p.usedFor,
      alwaysBcc: p.alwaysBcc,
      jwtIssuer: p.jwtIssuer,
      jwtSecretSet: p.jwtSecret.length > 0,
      defaultLifetimeSeconds: p.defaultLifetimeSeconds,
      maxLifetimeSeconds: p.maxLifetimeSeconds,
      clientCount: this.db.clients.filter((c) => c.profiles.includes(p.profileName)).length,
    }));
  }

  private saveProfiles(body: unknown): MockResult {
    if (!Array.isArray(body)) return validation({ body: ['Expected an array of profiles.'] });
    const next: StoredProfile[] = [];
    const errors: Record<string, string[]> = {};
    body.forEach((raw: unknown, i) => {
      const at = (k: string) => `[${i}].${k}`;
      if (!isJsonObject(raw) || typeof raw['profileName'] !== 'string' || !raw['profileName'].trim()) {
        errors[at('profileName')] = ['Required.'];
        return;
      }
      const name = raw['profileName'].trim();
      const existing = this.db.profiles.find((p) => p.profileName === name);
      if (next.some((p) => p.profileName === name)) errors[at('profileName')] = ['Duplicate name.'];
      const bcc = typeof raw['alwaysBcc'] === 'string' ? raw['alwaysBcc'] : '';
      if (bcc.split(';').map((s) => s.trim()).some((s) => s && !isEmail(s))) {
        errors[at('alwaysBcc')] = ['Not a valid ;-separated address list.'];
      }
      const issuer = typeof raw['jwtIssuer'] === 'string' ? raw['jwtIssuer'].trim() : '';
      if (!issuer) errors[at('jwtIssuer')] = ['Required.'];
      const secret = typeof raw['jwtSecret'] === 'string' ? raw['jwtSecret'] : '';
      if (secret && secret.length < 32) errors[at('jwtSecret')] = ['At least 32 characters.'];
      if (!secret && !existing?.jwtSecret) errors[at('jwtSecret')] = ['Required for a new profile.'];
      const def = raw['defaultLifetimeSeconds'];
      const max = raw['maxLifetimeSeconds'];
      const whole = (v: JsonValue | undefined): v is number => typeof v === 'number' && Number.isInteger(v) && v >= MIN_LIFETIME_SECONDS;
      if (!whole(def)) errors[at('defaultLifetimeSeconds')] = [`Whole number, at least ${MIN_LIFETIME_SECONDS}.`];
      if (!whole(max)) errors[at('maxLifetimeSeconds')] = [`Whole number, at least ${MIN_LIFETIME_SECONDS}.`];
      else if (whole(def) && max < def) errors[at('maxLifetimeSeconds')] = ['Must not be lower than the default.'];
      next.push({
        profileName: name,
        usedFor: typeof raw['usedFor'] === 'string' ? raw['usedFor'] : '',
        alwaysBcc: bcc,
        jwtIssuer: issuer,
        jwtSecret: secret || existing?.jwtSecret || '',
        defaultLifetimeSeconds: whole(def) ? def : 300,
        maxLifetimeSeconds: whole(max) ? max : 900,
      });
    });
    const removed = this.db.profiles.filter((p) => !next.some((n) => n.profileName === p.profileName));
    for (const p of removed) {
      const users = this.db.clients.filter((c) => c.profiles.includes(p.profileName)).map((c) => c.name);
      if (users.length) errors[p.profileName] = [`In use by ${users.join(', ')}.`];
    }
    if (Object.keys(errors).length) return validation(errors);
    this.db.profiles = next;
    return ok(this.profilesView(), 'Profiles saved.');
  }

  // ── Client API ─────────────────────────────────────────────────
  private async clientRoute(req: HttpRequest<unknown>, path: string): Promise<MockResult> {
    if (req.method === 'POST' && path === '/session') return this.startSession(req);
    if (req.method === 'POST' && path === '/session/close') return this.closeSession(req);
    if (req.method === 'POST' && path === '/send') return this.send(req);
    const m = /^\/messages\/([^/]+)$/.exec(path);
    if (req.method === 'GET' && m) return this.status(req, decodeURIComponent(m[1]));
    return fail(404, `No route ${req.method} /mail${path}.`);
  }

  /** Check 1 of every call. */
  private knownClient(h: HttpHeaders): StoredClient | MockResult {
    const c = this.db.clients.find((x) => x.clientId === (h.get('X-Client-Id') ?? ''));
    return c && c.enabled ? c : fail(401, 'Unknown or disabled client.', 'client_unknown');
  }

  private startSession(req: HttpRequest<unknown>): MockResult {
    const c = this.knownClient(req.headers);
    if (!isClient(c)) return c;
    if (req.headers.get('X-Client-Token') !== c.token) return fail(401, 'The client token does not match.', 'token_invalid');

    const body = isJsonObject(req.body) ? req.body : {};
    const profileName = typeof body['profile'] === 'string' && body['profile'] ? body['profile'] : c.defaultProfile;
    const profile = this.db.profiles.find((p) => p.profileName === profileName);
    if (!profile || !c.profiles.includes(profileName)) {
      return fail(403, `Profile '${profileName}' is not allowed for this client.`, 'profile_not_allowed');
    }
    const asked = body['lifetimeSeconds'];
    if (asked !== undefined && (typeof asked !== 'number' || !Number.isInteger(asked) || asked < 1)) {
      return validation({ lifetimeSeconds: ['Whole number of seconds.'] }, 'The session request is not valid.');
    }
    const wanted = typeof asked === 'number' ? asked : profile.defaultLifetimeSeconds;
    const granted = Math.max(MIN_LIFETIME_SECONDS, Math.min(wanted, profile.maxLifetimeSeconds));

    const now = Date.now();
    const iat = Math.floor(now / 1000);
    const session: StoredSession = {
      sid: 'ses_' + randomId(12),
      clientId: c.clientId,
      secret: 'mcs_' + randomId(40),
      profile: profile.profileName,
      exp: (iat + granted) * 1000,
      ended: false,
      closed: false,
    };
    this.db.sessions.set(session.sid, session);
    c.lastUsedAt = new Date(now).toISOString();
    const claims: MailJwtClaims = {
      iss: profile.jwtIssuer,
      aud: JWT_AUDIENCE,
      sub: c.clientId,
      profile: profile.profileName,
      sid: session.sid,
      iat,
      exp: iat + granted,
      jti: randomUuid(),
    };
    const capped = typeof asked === 'number' && granted !== asked;
    return ok(
      {
        secret: session.secret,
        accessToken: sign(profile, claims),
        tokenType: 'Bearer',
        profile: profile.profileName,
        lifetimeSeconds: granted,
        expiresAt: new Date(session.exp).toISOString(),
      },
      capped ? `Session opened. Lifetime set to ${granted} s by profile ${profile.profileName}.` : 'Session opened.',
      200,
      { 'Cache-Control': 'no-store' },
    );
  }

  /**
   * Check 2 of send, status and close. A session closed by the app or ended
   * by an admin answers session_closed, except on close (`allowClosed`),
   * which answers 200 again for an already closed session.
   */
  private verifyJwt(h: HttpHeaders, c: StoredClient, allowClosed = false): { session: StoredSession; claims: MailJwtClaims } | MockResult {
    const invalid = (why: string) => fail(401, why, 'jwt_invalid');
    const m = /^Bearer\s+(\S+)$/.exec(h.get('Authorization') ?? '');
    if (!m) return invalid('Missing Authorization: Bearer <JWT>.');
    const parts = splitJwt(m[1]);
    if (!parts.headerJson || !parts.claims) return invalid('Not a JWT.');
    if (parts.headerJson['alg'] !== 'HS256') return invalid('Only HS256 is accepted.');
    const profile = this.db.profiles.find((p) => p.profileName === parts.headerJson?.['kid']);
    if (!profile) return invalid('The JWT names no known profile in kid.');
    if (mockSignature(profile.jwtSecret, `${parts.header}.${parts.payload}`) !== parts.signature) return invalid('Bad signature.');
    const claims = parts.claims as unknown as MailJwtClaims;
    if (claims.iss !== profile.jwtIssuer || claims.aud !== JWT_AUDIENCE) return invalid('Wrong issuer or audience.');
    if (claims.sub !== c.clientId) return invalid('This JWT belongs to another client.');
    if (typeof claims.exp !== 'number' || Date.now() > claims.exp * 1000 + LIMITS.clockSkewMs) {
      return fail(401, 'The JWT has expired. Open a new session.', 'jwt_expired');
    }
    const session = this.db.sessions.get(claims.sid);
    if (!session || session.clientId !== c.clientId) return invalid('Unknown session.');
    if ((session.closed || session.ended) && !allowClosed) {
      return fail(401, 'This session was closed by the app or an administrator. Open a new session.', 'session_closed');
    }
    return { session, claims };
  }

  /**
   * Close: client → JWT → secret. The session's secret and JWT stop working at
   * once. Closing a session that is already closed (or ended by an admin)
   * returns 200 with data: null again.
   */
  private closeSession(req: HttpRequest<unknown>): MockResult {
    const c = this.knownClient(req.headers);
    if (!isClient(c)) return c;
    const jwt = this.verifyJwt(req.headers, c, true);
    if (!isVerified(jwt)) return jwt;
    if (req.headers.get('X-Client-Secret') !== jwt.session.secret) {
      return fail(401, "The secret does not belong to this JWT's session.", 'secret_invalid');
    }
    jwt.session.closed = true;
    return ok(null, 'Session closed.');
  }

  private async send(req: HttpRequest<unknown>): Promise<MockResult> {
    const c = this.knownClient(req.headers);
    if (!isClient(c)) return c;
    const jwt = this.verifyJwt(req.headers, c);
    if (!isVerified(jwt)) return jwt;
    if (req.headers.get('X-Client-Secret') !== jwt.session.secret) {
      return fail(401, "The secret does not belong to this JWT's session.", 'secret_invalid');
    }

    // Read the request now; its errors are reported at the "mail valid" check.
    const parsed = readSendBody(req.body);
    const body = parsed.mail ?? {};

    const asked = typeof body['profile'] === 'string' && body['profile'] ? body['profile'] : null;
    if (asked !== null && asked !== jwt.claims.profile) {
      return fail(403, `Profile '${asked}' differs from the session's profile '${jwt.claims.profile}'.`, 'profile_not_allowed');
    }
    if (!c.profiles.includes(jwt.claims.profile)) {
      return fail(403, `Profile '${jwt.claims.profile}' is no longer allowed for this client.`, 'profile_not_allowed');
    }

    // Rate: refuse only when a limit is already reached; one large mail just fills the window.
    const now = Date.now();
    c.sends = c.sends.filter((s) => now - s.at < LIMITS.windowMs);
    const usedMails = c.sends.length;
    const usedRecipients = c.sends.reduce((n, s) => n + s.recipients, 0);
    if (usedMails >= c.ratePerMinute) return this.refuse(c, 'mails', usedMails, c.ratePerMinute, c.sends[0]?.at ?? now);
    if (usedRecipients >= c.recipientsPerMinute) {
      return this.refuse(c, 'recipients', usedRecipients, c.recipientsPerMinute, c.sends[0]?.at ?? now);
    }

    // Mail valid: attachments, template, fields.
    if (parsed.error) return validation(parsed.error);
    const files = parsed.files;
    if (files.length && !this.db.delivery.attachmentsEnabled) {
      return validation({ files: ['Attachments are not enabled on this server.'] }, 'Attachments are not enabled on this server.');
    }
    const fileErrors: Record<string, string[]> = {};
    for (const f of files) {
      const name = cleanFileName(f.name) || '(no name)';
      const ext = extensionOf(f.name);
      const kind = ALLOWED_ATTACHMENTS[ext];
      if (!kind) {
        fileErrors[name] = [`${ext ? '.' + ext : 'A file without an extension'} is not an allowed type.`];
        continue;
      }
      const head = new Uint8Array(await f.slice(0, kind === 'text' ? 512 : 8).arrayBuffer());
      if (!bytesMatch(kind, head)) fileErrors[name] = [`The content is not a .${ext} file.`];
    }
    if (Object.keys(fileErrors).length) {
      return fail(415, 'An attachment type is not allowed.', 'attachment_type_not_allowed', fileErrors);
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
        return fail(404, t ? `'${templateKey}' has never been published.` : `No template '${templateKey}'.`, 'template_not_found');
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
    if (Object.keys(errors).length) return validation(errors, 'The mail is not valid.');

    const recipients = to.length + cc.length + bcc.length;
    c.sends.push({ at: now, recipients });
    c.lastUsedAt = new Date(now).toISOString();
    const warning =
      warnFor('mails', c.sends.length, c.ratePerMinute) ??
      warnFor('recipients', usedRecipients + recipients, c.recipientsPerMinute);

    const profile = this.db.profiles.find((p) => p.profileName === jwt.claims.profile);
    const id = 'msg_' + randomId(12);
    const attachments: AttachmentInfo[] = files.map((f) => ({ fileName: cleanFileName(f.name), sizeBytes: f.size }));
    const dispatch: DatabaseMailCall = {
      procedure: DBMAIL_PROCEDURE,
      parameters: {
        profile_name: jwt.claims.profile,
        recipients: to.join(';'),
        copy_recipients: cc.join(';'),
        blind_copy_recipients: [profile?.alwaysBcc ?? '', bcc.join(';')].filter(Boolean).join(';'),
        subject,
        body: html.length > 500 ? html.slice(0, 500) : html,
        body_format: 'HTML',
        // Open item 3: the real path is a shared folder SQL Server can read.
        file_attachments: files.map((f) => `<attachments folder>\\${randomId(16)}.${extensionOf(f.name)}`).join(';'),
      },
    };
    const all = [...to, ...cc, ...bcc];
    const outcome: StoredMessage['outcome'] = all.some((a) => a.includes('fail'))
      ? 'fail'
      : all.some((a) => a.includes('retry'))
        ? 'retry'
        : 'ok';
    this.db.messages.set(id, {
      id,
      clientId: c.clientId,
      createdAt: now,
      dispatch,
      attachments,
      outcome,
      mailItemId: 40000 + Math.floor(Math.random() * 9999),
    });
    return ok({ id, status: 'Queued', statusUrl: `/mail/messages/${id}`, warning }, 'Mail queued.', 202);
  }

  private status(req: HttpRequest<unknown>, messageId: string): MockResult {
    const c = this.knownClient(req.headers);
    if (!isClient(c)) return c;
    const jwt = this.verifyJwt(req.headers, c);
    if (!isVerified(jwt)) return jwt;

    const now = Date.now();
    c.statusReads = c.statusReads.filter((t) => now - t < LIMITS.windowMs);
    if (c.statusReads.length >= LIMITS.statusReadsPerMinute) {
      return this.refuse(c, 'statusReads', c.statusReads.length, LIMITS.statusReadsPerMinute, c.statusReads[0] ?? now);
    }
    c.statusReads.push(now);

    const msg = this.db.messages.get(messageId);
    if (!msg || msg.clientId !== c.clientId) return fail(404, 'Message not found.', 'message_not_found');
    const warning = warnFor('statusReads', c.statusReads.length, LIMITS.statusReadsPerMinute);
    return ok({ ...messageStatus(msg), warning }, 'Status read.');
  }

  /** 429 mail_bombing. Logged without any credential, as the server must. */
  private refuse(c: StoredClient, counter: MailWarningCounter, used: number, limit: number, oldest: number): MockResult {
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + LIMITS.windowMs - Date.now()) / 1000));
    console.warn(`[mail mock] mail_bombing refused · client ${c.clientId} · ${counter} ${used}/${limit} · ${new Date().toISOString()}`);
    return fail(
      429,
      `${used} of ${limit} ${COUNTER_WORDS[counter]} used this minute. Try again in ${retryAfterSeconds} s.`,
      'mail_bombing',
      undefined,
      { retryAfterSeconds, counter, used, limit },
      { 'Retry-After': String(retryAfterSeconds) },
    );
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
  name: string;
  team: string;
  enabled: boolean;
  profiles: string[];
  defaultProfile: string;
  ratePerMinute: number;
  recipientsPerMinute: number;
  lastUsedAt: string | null;
  createdAt: string;
  sends: { at: number; recipients: number }[];
  statusReads: number[];
}

interface StoredSession {
  sid: string;
  clientId: string;
  secret: string;
  profile: string;
  /** Epoch ms. */
  exp: number;
  /** Ended by an admin (end sessions, disable, revoke). */
  ended: boolean;
  /** Closed by the app with POST /mail/session/close. */
  closed: boolean;
}

interface StoredProfile {
  profileName: string;
  usedFor: string;
  alwaysBcc: string;
  jwtIssuer: string;
  jwtSecret: string;
  defaultLifetimeSeconds: number;
  maxLifetimeSeconds: number;
}

interface StoredMessage {
  id: string;
  clientId: string;
  createdAt: number;
  dispatch: DatabaseMailCall;
  attachments: AttachmentInfo[];
  outcome: 'ok' | 'fail' | 'retry';
  mailItemId: number;
}

const COUNTER_WORDS: Record<MailWarningCounter, string> = {
  mails: 'mails',
  recipients: 'recipients',
  statusReads: 'status reads',
};

function isClient(v: StoredClient | MockResult): v is StoredClient {
  return 'clientId' in v;
}

function isVerified(v: { session: StoredSession; claims: MailJwtClaims } | MockResult): v is { session: StoredSession; claims: MailJwtClaims } {
  return 'claims' in v;
}

function ok(data: unknown, message = 'OK', status = 200, headers?: Record<string, string>): MockResult {
  return { status, body: { statusCode: status, message, data }, headers };
}

function fail(
  status: number,
  message: string,
  code?: string,
  errors?: Record<string, string[]>,
  extra?: JsonObject,
  headers?: Record<string, string>,
): MockResult {
  const data = code || errors || extra ? { ...(code ? { code } : {}), ...(errors ? { errors } : {}), ...(extra ?? {}) } : null;
  return { status, body: { statusCode: status, message, data }, headers };
}

function validation(errors: Record<string, string[]>, message = 'One or more fields are not valid.'): MockResult {
  return fail(400, message, 'validation', errors);
}

function warnFor(counter: MailWarningCounter, used: number, limit: number): MailWarning | null {
  if (used < Math.ceil(limit * LIMITS.warnAt)) return null;
  return {
    code: 'mail_bombing',
    message: `${used} of ${limit} ${COUNTER_WORDS[counter]} used this minute. More will be refused.`,
    counter,
    used,
    limit,
  };
}

/** JSON body, or multipart with a `mail` text field and `files` parts. */
function readSendBody(raw: unknown): { mail: JsonObject | null; files: File[]; error: Record<string, string[]> | null } {
  if (raw instanceof FormData) {
    const files = raw.getAll('files').filter((f): f is File => f instanceof File);
    const text = raw.get('mail');
    if (typeof text !== 'string') return { mail: null, files, error: { mail: ['Missing the mail part.'] } };
    try {
      const parsed: unknown = JSON.parse(text);
      return isJsonObject(parsed)
        ? { mail: parsed, files, error: null }
        : { mail: null, files, error: { mail: ['Must be a JSON object.'] } };
    } catch {
      return { mail: null, files, error: { mail: ['Not valid JSON.'] } };
    }
  }
  return isJsonObject(raw) ? { mail: raw, files: [], error: null } : { mail: null, files: [], error: { body: ['Expected a JSON object.'] } };
}

function sign(profile: StoredProfile, claims: MailJwtClaims): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: profile.profileName }));
  const payload = base64UrlEncode(JSON.stringify(claims));
  return `${header}.${payload}.${mockSignature(profile.jwtSecret, `${header}.${payload}`)}`;
}

/** Not HMAC: a deterministic FNV-1a mix, so an edited token no longer matches. */
function mockSignature(secret: string, input: string): string {
  const text = secret + '|' + input;
  let out = '';
  for (let round = 0; round < 8; round++) {
    let h = 0x811c9dc5 ^ (round * 0x9e3779b1);
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    out += (h >>> 0).toString(36).padStart(7, '0');
  }
  return out;
}

function messageStatus(m: StoredMessage): Omit<MessageStatus, 'warning'> {
  const t = Date.now() - m.createdAt;
  let status: MessageState = 'Queued';
  let attempts = 0;
  let lastError: string | null = null;
  let mailItemId: number | null = null;
  if (t >= 1500) {
    status = 'Forwarding';
    attempts = 1;
  }
  if (t >= 3500) {
    if (m.outcome === 'ok') {
      status = 'Accepted';
      mailItemId = m.mailItemId;
    } else {
      status = 'Retrying';
      attempts = 1 + Math.floor((t - 3500) / 4000);
      lastError = 'Timeout calling msdb.dbo.sp_send_dbmail.';
      if (m.outcome === 'fail' && t >= 9000) {
        status = 'Failed';
        attempts = 6;
        lastError = 'Gave up after 6 attempts: timeout calling msdb.dbo.sp_send_dbmail.';
      }
    }
  }
  return {
    id: m.id,
    status,
    attempts,
    lastError,
    mailItemId,
    dispatch: t >= 1500 ? m.dispatch : null,
    attachments: m.attachments,
  };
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

  const client = (
    clientId: string,
    name: string,
    team: string,
    enabled: boolean,
    profiles: string[],
    ratePerMinute: number,
    lastUsedAt: string | null,
    createdAt: string,
  ): StoredClient => ({
    clientId,
    token: 'mct_' + randomId(32),
    name,
    team,
    enabled,
    profiles,
    defaultProfile: profiles[0],
    ratePerMinute,
    recipientsPerMinute: 500,
    lastUsedAt,
    createdAt,
    sends: [],
    statusReads: [],
  });

  const profile = (profileName: string, usedFor: string, alwaysBcc: string): StoredProfile => ({
    profileName,
    usedFor,
    alwaysBcc,
    jwtIssuer: 'weavogo-mail',
    jwtSecret: 'mock-jwt-secret-' + profileName + '-0123456789abcdef',
    defaultLifetimeSeconds: 300,
    maxLifetimeSeconds: 900,
  });

  return {
    clients: [
      client('mc_erpgateway', 'ERP Gateway', 'ERP Engineering', true, ['ITSupport'], 120, hoursAgo(2), hoursAgo(900)),
      client('mc_payrollntf', 'Payroll Notifier', 'HR Systems', false, ['HRNotifications', 'FinanceAlerts'], 60, null, hoursAgo(300)),
    ],
    templates,
    profiles: [
      profile('ITSupport', 'Incidents and system alerts', 'it-audit@hameemgroup.com'),
      profile('HRNotifications', 'Payslips, leave and onboarding', ''),
      profile('FinanceAlerts', 'Payment approvals', 'finance-archive@hameemgroup.com'),
    ],
    delivery: {
      retryDelaysSeconds: [30, 120, 600, 1800, 7200],
      attachmentsEnabled: true,
    },
    sessions: new Map<string, StoredSession>(),
    messages: new Map<string, StoredMessage>(),
  };
}
