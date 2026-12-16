import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { MailWarning, isJsonObject } from './mail-console.models';

/**
 * The one table of mail API problem codes, and the checks each client call
 * runs, in order. The API stops at the first failed check.
 */

export type CallKind = 'session' | 'send' | 'status' | 'close';
export type MailCheck = 'client' | 'token' | 'jwt' | 'secret' | 'profile' | 'rate' | 'mail' | 'message';

const LABELS: Record<MailCheck, string> = {
  client: 'Client known and enabled',
  token: 'Client token',
  jwt: 'Mail JWT',
  secret: 'Session secret',
  profile: 'Profile allowed',
  rate: 'Rate limit',
  mail: 'Mail valid',
  message: 'Message found',
};

const ORDER: Record<CallKind, readonly MailCheck[]> = {
  session: ['client', 'token', 'profile'],
  send: ['client', 'jwt', 'secret', 'profile', 'rate', 'mail'],
  status: ['client', 'jwt', 'rate', 'message'],
  close: ['client', 'jwt', 'secret'],
};

export function checksFor(kind: CallKind): readonly { id: MailCheck; label: string }[] {
  return ORDER[kind].map((id) => ({ id, label: LABELS[id] }));
}

export const CALL_LABELS: Record<CallKind, string> = {
  session: 'Open session',
  send: 'Send',
  status: 'Read status',
  close: 'Close session',
};

export type ProblemCode =
  | 'client_unknown'
  | 'token_invalid'
  | 'jwt_invalid'
  | 'jwt_expired'
  | 'session_closed'
  | 'secret_invalid'
  | 'profile_not_allowed'
  | 'mail_bombing'
  | 'attachment_type_not_allowed'
  | 'template_not_found'
  | 'validation'
  | 'message_not_found'
  | 'mail_unavailable';

export interface ProblemInfo {
  status: number;
  message: string;
  hint: string;
  /** The check that refuses with this code; null when the call stops before any check. */
  check: MailCheck | null;
}

export const MAIL_PROBLEMS: Readonly<Record<ProblemCode, ProblemInfo>> = {
  client_unknown: {
    status: 401,
    message: 'Unknown or disabled client.',
    hint: 'Check X-Client-Id. A disabled or revoked client is refused the same way.',
    check: 'client',
  },
  token_invalid: {
    status: 401,
    message: 'The client token is wrong.',
    hint: 'Check X-Client-Token. After a rotation the old token cannot start sessions.',
    check: 'token',
  },
  jwt_invalid: {
    status: 401,
    message: 'The mail JWT was refused.',
    hint: "Bad signature, issuer or audience, or another client's JWT. Open a new session.",
    check: 'jwt',
  },
  jwt_expired: {
    status: 401,
    message: 'The mail JWT has expired.',
    hint: 'Open a new session.',
    check: 'jwt',
  },
  session_closed: {
    status: 401,
    message: 'The session was closed.',
    hint: 'This session was closed by the app or an administrator. Open a new session.',
    check: 'jwt',
  },
  secret_invalid: {
    status: 401,
    message: "The secret does not belong to this JWT's session.",
    hint: 'Send the secret that came with the same session as the JWT.',
    check: 'secret',
  },
  profile_not_allowed: {
    status: 403,
    message: 'This client may not use that profile.',
    hint: "Leave `profile` out to use the session's profile, or allow the profile on the Clients screen.",
    check: 'profile',
  },
  mail_bombing: {
    status: 429,
    message: 'Possible mail bombing: a limit for this client is reached.',
    hint: 'Wait for Retry-After, or raise the limit on the Clients screen.',
    check: 'rate',
  },
  attachment_type_not_allowed: {
    status: 415,
    message: 'An attachment type is not allowed.',
    hint: 'Only PDF, Word, Excel, PowerPoint and text files can be attached.',
    check: 'mail',
  },
  template_not_found: {
    status: 404,
    message: 'Template not found or never published.',
    hint: 'Check the template key. Only published versions can be sent.',
    check: 'mail',
  },
  validation: {
    status: 400,
    message: 'The request is not valid.',
    hint: 'Fix the fields listed below. Template data must match the published schema.',
    check: 'mail',
  },
  message_not_found: {
    status: 404,
    message: 'Message not found.',
    hint: "Check the message ID. Another client's messages are not found either.",
    check: 'message',
  },
  mail_unavailable: {
    status: 503,
    message: 'Mail service is not set up on the server. Contact the administrator.',
    hint: 'This is a server setup problem, not a problem with your request.',
    check: null,
  },
};

function isProblemCode(code: unknown): code is ProblemCode {
  return typeof code === 'string' && code in MAIL_PROBLEMS;
}

// ── Reading the response shape ───────────────────────────────────

/** The parts of an error envelope the UI uses. */
export interface MailProblem {
  statusCode: number | null;
  message: string | null;
  code: string | null;
  errors: Record<string, string[]>;
  retryAfterSeconds: number | null;
}

/** Reads `{ statusCode, message, data: { code, errors, retryAfterSeconds } }`. */
export function toProblem(body: unknown): MailProblem | null {
  if (!isJsonObject(body)) return null;
  const data = isJsonObject(body['data']) ? body['data'] : {};
  const errors: Record<string, string[]> = {};
  const raw = data['errors'];
  if (isJsonObject(raw)) {
    for (const [field, value] of Object.entries(raw)) {
      if (Array.isArray(value)) errors[field] = value.map((v) => String(v));
      else if (typeof value === 'string') errors[field] = [value];
    }
  }
  return {
    statusCode: typeof body['statusCode'] === 'number' ? body['statusCode'] : null,
    message: typeof body['message'] === 'string' ? body['message'] : null,
    code: typeof data['code'] === 'string' ? data['code'] : null,
    errors,
    retryAfterSeconds: typeof data['retryAfterSeconds'] === 'number' ? data['retryAfterSeconds'] : null,
  };
}

/** `data.warning` of a successful send or status response. */
export function warningOf(body: unknown): MailWarning | null {
  if (!isJsonObject(body) || !isJsonObject(body['data'])) return null;
  const w = body['data']['warning'];
  if (!isJsonObject(w) || w['code'] !== 'mail_bombing') return null;
  return {
    code: 'mail_bombing',
    message: typeof w['message'] === 'string' ? w['message'] : '',
    counter: w['counter'] === 'recipients' ? 'recipients' : w['counter'] === 'statusReads' ? 'statusReads' : 'mails',
    used: typeof w['used'] === 'number' ? w['used'] : 0,
    limit: typeof w['limit'] === 'number' ? w['limit'] : 0,
  };
}

// ── Client API outcome ───────────────────────────────────────────

export type OutcomeKind = 'ok' | 'problem' | 'rate_limited' | 'network' | 'unexpected';
export type CheckState = 'passed' | 'failed' | 'not_reached';

export interface CallOutcome {
  kind: OutcomeKind;
  status: number;
  message: string;
  hint: string;
  code: ProblemCode | null;
  failedCheck: MailCheck | null;
  /** Field → messages, from `data.errors`. */
  fieldErrors: Record<string, string[]>;
  /** The API's own `message`, shown beside the failed check. */
  detail: string | null;
  retryAfterSeconds: number | null;
  /** `data.warning` of a successful call. */
  warning: MailWarning | null;
}

const SUCCESS: Record<CallKind, number> = { session: 200, send: 202, status: 200, close: 200 };

/** Maps any client API response (success or error) to what the UI shows. */
export function describeOutcome(kind: CallKind, status: number, body: unknown, headers: HttpHeaders | null): CallOutcome {
  const problem = toProblem(body);
  const base: CallOutcome = {
    kind: 'unexpected',
    status,
    message: '',
    hint: '',
    code: null,
    failedCheck: null,
    fieldErrors: {},
    detail: problem?.message ?? null,
    retryAfterSeconds: null,
    warning: null,
  };

  if (status === SUCCESS[kind]) {
    const hint =
      kind === 'session'
        ? 'Use the secret and JWT in step 2 to send. Reuse them until they expire.'
        : kind === 'send'
          ? 'Watching the status until a final state.'
          : kind === 'close'
            ? 'The secret and JWT stay in step 2, so a refused call can be tested.'
            : 'Status read.';
    return { ...base, kind: 'ok', message: problem?.message ?? 'OK', hint, warning: warningOf(body) };
  }
  if (status === 0) {
    return {
      ...base,
      kind: 'network',
      message: 'No response. The mail API is down, or CORS blocked the call.',
      hint: 'The browser cannot tell these apart. Check that the API runs, and that it allows this origin and the X-Client-* and Authorization headers.',
    };
  }
  if (status === 429) {
    const header = Number(headers?.get('Retry-After'));
    const seconds = problem?.retryAfterSeconds ?? (Number.isFinite(header) && header > 0 ? header : null);
    const info = MAIL_PROBLEMS.mail_bombing;
    return {
      ...base,
      kind: 'rate_limited',
      message: info.message,
      hint: seconds ? `Try again in ${seconds} s.` : info.hint,
      code: 'mail_bombing',
      failedCheck: 'rate',
      retryAfterSeconds: seconds,
    };
  }
  if (problem && isProblemCode(problem.code)) {
    const info = MAIL_PROBLEMS[problem.code];
    return {
      ...base,
      kind: 'problem',
      // A code with no check has no failed check to show the API's message beside,
      // so its own message is the headline (mail_unavailable names what is not set up).
      message: info.check === null ? problem.message || info.message : info.message,
      hint: info.hint,
      code: problem.code,
      failedCheck: info.check,
      fieldErrors: problem.errors,
    };
  }
  // A 400 without our code still carries field errors (ASP.NET model binding).
  if (status === 400 && problem && Object.keys(problem.errors).length) {
    const info = MAIL_PROBLEMS.validation;
    return { ...base, kind: 'problem', message: info.message, hint: info.hint, code: 'validation', failedCheck: 'mail', fieldErrors: problem.errors };
  }
  return {
    ...base,
    message: `HTTP ${status}${problem?.message ? `: ${problem.message}` : ''}`,
    hint: 'Not a status this console knows. The raw body is below.',
  };
}

/**
 * Where a request-body error stops a call whose list has no "mail" check:
 * the checks up to and including this one passed, the rest were not reached.
 * Opening a session reads its body after the client and token.
 */
const BODY_CHECKED_AFTER: Partial<Record<CallKind, MailCheck>> = { session: 'token' };

/** State of each check of one call. */
export function checkStates(kind: CallKind, outcome: CallOutcome): Record<string, CheckState> {
  const list = ORDER[kind];
  const result: Record<string, CheckState> = {};
  const failedAt = outcome.failedCheck ? list.indexOf(outcome.failedCheck) : -1;
  const bodyAfter = BODY_CHECKED_AFTER[kind];
  const passedThrough =
    failedAt === -1 && outcome.failedCheck === 'mail' && bodyAfter ? list.indexOf(bodyAfter) : -1;
  list.forEach((check, i) => {
    if (outcome.kind === 'ok') result[check] = 'passed';
    else if (failedAt !== -1) result[check] = i < failedAt ? 'passed' : i === failedAt ? 'failed' : 'not_reached';
    else result[check] = i <= passedThrough ? 'passed' : 'not_reached';
  });
  return result;
}

// ── Admin API errors ─────────────────────────────────────────────

/** One line for a failed admin call. Never includes request values. */
export function describeAdminError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : 'Something went wrong.';
  }
  const problem = toProblem(error.error);
  const fields = problem ? Object.entries(problem.errors).map(([k, v]) => `${k}: ${v.join(' ')}`) : [];
  const detail = [problem?.message, ...fields].filter(Boolean).join(' · ') || null;
  switch (error.status) {
    case 0:
      return "Can't reach the mail API. Check that it is running and allows this origin.";
    case 401:
      return 'The mail API did not accept your WeavoGo login.';
    case 403:
      return detail ?? 'You do not have permission for this action.';
    case 404:
      return detail ?? 'The mail API does not have this route.';
    default:
      return detail ? `${detail} (HTTP ${error.status})` : `The mail API answered HTTP ${error.status}.`;
  }
}
