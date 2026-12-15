/**
 * Mail Console types. Field names follow the mail-api contract
 * (camelCase JSON), except `DbMailBody`, which is the mailing API's
 * snake_case body and is shown verbatim.
 */

/** Any JSON value. Used for template data and raw response bodies. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

// ── Clients ──────────────────────────────────────────────────────

export interface MailClient {
  clientId: string;
  name: string;
  team: string;
  enabled: boolean;
  tokenLast4: string;
  secretLast4: string;
  profiles: string[];
  defaultProfile: string;
  ratePerMinute: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface IssueClientRequest {
  name: string;
  team: string;
  ratePerMinute: number;
  profiles: string[];
  defaultProfile: string;
}

export type UpdateClientRequest = Partial<IssueClientRequest> & { enabled?: boolean };

/** Returned once, at issue (all three) or rotation (id + the new value). */
export interface IssuedCredentials {
  clientId: string;
  token?: string;
  secret?: string;
}

export type RevealKind = 'issued' | 'token' | 'secret';

export interface CredentialReveal {
  kind: RevealKind;
  clientName: string;
  credentials: IssuedCredentials;
}

/** The three values a client app sends. Memory only. */
export interface ClientCredentials {
  clientId: string;
  token: string;
  secret: string;
}

// ── Delivery (mailing API) ───────────────────────────────────────

export interface DbMailProfile {
  profileName: string;
  usedFor: string;
  /** `;`-separated addresses added to every mail sent with this profile. */
  alwaysBcc: string;
  /** Not in the contract (gap 9); counted from the client list when absent. */
  clientCount?: number;
}

export interface DeliverySettings {
  url: string;
  issuer: string;
  audience: string;
  /** The signing secret itself is never returned. */
  secretSet: boolean;
  tokenLifetimeSeconds: number;
  retrySchedule: string;
}

export interface DeliverySettingsUpdate {
  url: string;
  issuer: string;
  audience: string;
  /** Omitted to keep the stored secret. */
  signingSecret?: string;
  tokenLifetimeSeconds: number;
  retrySchedule: string;
}

export interface DeliveryTestResult {
  /** The mailing API's HTTP status; null when it timed out or was unreachable. */
  mailingApiStatus: number | null;
  latencyMs: number;
  detail?: string;
}

// ── Templates ────────────────────────────────────────────────────

export type TemplateVarType = 'string' | 'number' | 'date' | 'bool' | 'list';
export const TEMPLATE_VAR_TYPES: readonly TemplateVarType[] = ['string', 'number', 'date', 'bool', 'list'];

export interface TemplateVariable {
  name: string;
  type: TemplateVarType;
  required: boolean;
  sample: string;
}

export interface TemplateContent {
  subject: string;
  html: string;
  text: string;
  variables: TemplateVariable[];
}

export interface TemplateVersion {
  version: number;
  publishedAt: string;
  publishedBy?: string;
  /** Only present if mail-api returns old content (gap 5). */
  content?: TemplateContent;
}

export interface MailTemplateSummary {
  key: string;
  name: string;
  description: string;
  fixed: boolean;
  publishedVersion: number | null;
  hasDraft: boolean;
  variableCount: number;
}

export interface MailTemplate {
  key: string;
  name: string;
  description: string;
  fixed: boolean;
  publishedVersion: number | null;
  published: TemplateContent | null;
  draft: TemplateContent | null;
  versions: TemplateVersion[];
  updatedAt: string;
}

export interface CreateTemplateRequest {
  key: string;
  name: string;
  description: string;
}

export interface SaveDraftRequest extends TemplateContent {
  name: string;
  description: string;
}

export interface RenderRequest {
  subject: string;
  html: string;
  text: string;
  data: JsonObject;
}

export interface RenderResult {
  subject: string;
  html: string;
  text: string;
}

// ── Client API ───────────────────────────────────────────────────

export interface SendRequest {
  to: string[];
  cc?: string[];
  bcc?: string[];
  profile?: string;
  template?: string;
  data?: JsonObject;
  subject?: string;
  body?: string;
}

export interface SendAccepted {
  id: string;
  status: 'Queued';
  statusUrl: string;
}

export type MessageState = 'Queued' | 'Forwarding' | 'Accepted' | 'Retrying' | 'Failed';
export const FINAL_STATES: readonly MessageState[] = ['Accepted', 'Failed'];

export interface JwtClaims {
  iss: string;
  aud: string;
  sub: string;
  iat: number;
  exp: number;
  jti: string;
}

/** The seven fields the mailing API receives. */
export interface DbMailBody {
  profile_name: string;
  recipients: string;
  copy_recipients: string;
  blind_copy_recipients: string;
  subject: string;
  body: string;
  body_format: 'HTML';
}

export interface ForwardedCall {
  url: string;
  claims: JwtClaims;
  /** `body` is cut to 500 characters by mail-api. */
  body: DbMailBody;
}

export interface MessageStatus {
  id: string;
  status: MessageState;
  attempts: number;
  lastError: string | null;
  mailitemId: number | null;
  forwarded: ForwardedCall | null;
}

/** RFC 7807 body with mail-api's `code` and field `errors`. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

// ── Small shared helpers ─────────────────────────────────────────

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

/** Splits "a@x.com, b@x.com; c@x.com" into trimmed, non-empty parts. */
export function splitAddresses(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}

export function last4(value: string): string {
  return value.slice(-4);
}

/** Host part of a URL, or the text itself when it is not a URL. */
export function hostOf(url: string): string {
  try {
    return new URL(url, globalThis.location?.origin ?? 'http://localhost').host || url;
  } catch {
    return url;
  }
}
