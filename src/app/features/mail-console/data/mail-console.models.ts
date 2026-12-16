/**
 * Mail Console types. Field names follow the mail-api contract (camelCase
 * JSON), except `DbMailParameters`, which are the parameter names of
 * msdb.dbo.sp_send_dbmail and are shown verbatim.
 */

/** Any JSON value. Used for template data and raw response bodies. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

// ── Response shape ───────────────────────────────────────────────

/**
 * Every mail-api response, success or error. `statusCode` equals the HTTP
 * status. This is not WeavoGo's `{ status, message, data }` shape.
 */
export interface MailEnvelope<T> {
  statusCode: number;
  message: string;
  data: T | null;
}

/** `data` of an error response. */
export interface MailErrorData {
  code?: string;
  errors?: Record<string, string[]>;
  retryAfterSeconds?: number;
}

export type MailWarningCounter = 'mails' | 'recipients' | 'statusReads';

/** Returned with a successful call once a counter passes 80% of its limit. */
export interface MailWarning {
  code: 'mail_bombing';
  message: string;
  counter: MailWarningCounter;
  used: number;
  limit: number;
}

// ── Clients ──────────────────────────────────────────────────────

export interface MailClient {
  clientId: string;
  name: string;
  team: string;
  enabled: boolean;
  tokenLast4: string;
  profiles: string[];
  defaultProfile: string;
  ratePerMinute: number;
  recipientsPerMinute: number;
  activeSessions: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface IssueClientRequest {
  name: string;
  team: string;
  ratePerMinute: number;
  recipientsPerMinute: number;
  profiles: string[];
  defaultProfile: string;
}

export type UpdateClientRequest = Partial<IssueClientRequest> & { enabled?: boolean };

/** Returned once, at issue (ID + token) or token rotation. */
export interface IssuedCredentials {
  clientId: string;
  token: string;
}

export interface EndSessionsResult {
  endedSessions: number;
}

export type RevealKind = 'issued' | 'token';

export interface CredentialReveal {
  kind: RevealKind;
  clientName: string;
  credentials: IssuedCredentials;
}

/** What a client app holds permanently. Memory only in the console. */
export interface ClientCredentials {
  clientId: string;
  token: string;
}

// ── Sessions ─────────────────────────────────────────────────────

export interface SessionRequest {
  profile?: string;
  lifetimeSeconds?: number;
}

/** `data` of `POST /mail/session`. The secret and JWT are memory only. */
export interface MailSession {
  secret: string;
  accessToken: string;
  tokenType: 'Bearer';
  profile: string;
  lifetimeSeconds: number;
  expiresAt: string;
}

/** Claims of the mail JWT that mail-api signs with the profile's secret. */
export interface MailJwtClaims {
  iss: string;
  aud: string;
  sub: string;
  profile: string;
  sid: string;
  iat: number;
  exp: number;
  jti: string;
}

// ── Delivery (Database Mail) ─────────────────────────────────────

/** A Database Mail profile as mail-api reads it. */
export interface DbMailProfile {
  profileName: string;
  usedFor: string;
  /** `;`-separated addresses added to every mail sent with this profile. */
  alwaysBcc: string;
  /** Issuer of the mail JWT signed for this profile. */
  jwtIssuer: string;
  /** The JWT secret itself is never returned. */
  jwtSecretSet: boolean;
  defaultLifetimeSeconds: number;
  maxLifetimeSeconds: number;
  clientCount: number;
}

/** A profile as saved. `jwtSecret` is left out to keep the stored one. */
export interface DbMailProfileUpdate {
  profileName: string;
  usedFor: string;
  alwaysBcc: string;
  jwtIssuer: string;
  jwtSecret?: string;
  defaultLifetimeSeconds: number;
  maxLifetimeSeconds: number;
}

export interface DeliverySettings {
  /** Waits between attempts, in seconds. */
  retryDelaysSeconds: number[];
  /** Whether this server accepts attachments (it needs a shared folder). */
  attachmentsEnabled: boolean;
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
  content: TemplateContent;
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

/** The `mail` JSON. Files travel beside it as `files` parts. */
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
  warning: MailWarning | null;
}

export type MessageState = 'Queued' | 'Forwarding' | 'Accepted' | 'Retrying' | 'Failed';
export const FINAL_STATES: readonly MessageState[] = ['Accepted', 'Failed'];

export interface AttachmentInfo {
  fileName: string;
  sizeBytes: number;
}

/** Parameters passed to msdb.dbo.sp_send_dbmail. */
export interface DbMailParameters {
  profile_name: string;
  recipients: string;
  copy_recipients: string;
  blind_copy_recipients: string;
  subject: string;
  /** Cut to 500 characters by mail-api in the status. */
  body: string;
  body_format: 'HTML';
  /** Full paths joined with `;`, or empty. */
  file_attachments: string;
}

export interface DatabaseMailCall {
  procedure: string;
  parameters: DbMailParameters;
}

export interface MessageStatus {
  id: string;
  status: MessageState;
  attempts: number;
  lastError: string | null;
  mailItemId: number | null;
  /** Null until the first send attempt. */
  dispatch: DatabaseMailCall | null;
  attachments: AttachmentInfo[];
  warning: MailWarning | null;
}

// ── Small shared helpers ─────────────────────────────────────────

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

/** `data` of an envelope-shaped body, or undefined when the body is not one. */
export function envelopeData(body: unknown): JsonValue | undefined {
  return isJsonObject(body) && 'statusCode' in body ? body['data'] : undefined;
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
