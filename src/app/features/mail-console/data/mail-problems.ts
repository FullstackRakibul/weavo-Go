import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { ProblemDetails, isJsonObject } from './mail-console.models';

/**
 * The one table of mail-api problem codes. mail-api checks a request in
 * the order of MAIL_CHECKS and stops at the first failure.
 */

export type MailCheck = 'client' | 'token' | 'secret' | 'profile' | 'mail';

export const MAIL_CHECKS: readonly { id: MailCheck; label: string }[] = [
  { id: 'client', label: 'Client known and enabled' },
  { id: 'token', label: 'Token' },
  { id: 'secret', label: 'Secret' },
  { id: 'profile', label: 'Profile allowed' },
  { id: 'mail', label: 'Mail valid' },
];

export type ProblemCode =
  | 'client_unknown'
  | 'token_invalid'
  | 'secret_invalid'
  | 'profile_not_allowed'
  | 'template_not_found'
  | 'validation';

export interface ProblemInfo {
  status: number;
  message: string;
  hint: string;
  check: MailCheck;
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
    hint: 'Check X-Client-Token. A rotated token stops working at once.',
    check: 'token',
  },
  secret_invalid: {
    status: 401,
    message: 'The client secret is wrong.',
    hint: 'Check X-Client-Secret. A rotated secret stops working at once.',
    check: 'secret',
  },
  profile_not_allowed: {
    status: 403,
    message: 'This client may not use that profile.',
    hint: "Leave `profile` out to use the client's default, or allow the profile on the Clients screen.",
    check: 'profile',
  },
  template_not_found: {
    status: 404,
    message: 'Template not found or never published.',
    hint: 'Check the template key. Only published versions can be sent.',
    check: 'mail',
  },
  validation: {
    status: 400,
    message: 'The mail is not valid.',
    hint: 'Fix the fields listed below. Template data must match the published schema.',
    check: 'mail',
  },
};

function isProblemCode(code: unknown): code is ProblemCode {
  return typeof code === 'string' && code in MAIL_PROBLEMS;
}

// ── Client API outcome ───────────────────────────────────────────

export type OutcomeKind = 'accepted' | 'problem' | 'rate_limited' | 'network' | 'unexpected';
export type CheckState = 'passed' | 'failed' | 'not_reached';

export interface CallOutcome {
  kind: OutcomeKind;
  status: number;
  message: string;
  hint: string;
  code: ProblemCode | null;
  failedCheck: MailCheck | null;
  /** Field → messages, from a 400 `errors` object. */
  fieldErrors: Record<string, string[]>;
  /** Detail from mail-api, shown beside the failed check. */
  detail: string | null;
  retryAfterSeconds: number | null;
}

export function toProblem(body: unknown): ProblemDetails | null {
  if (!isJsonObject(body)) return null;
  const errors: Record<string, string[]> = {};
  const raw = body['errors'];
  if (isJsonObject(raw)) {
    for (const [field, value] of Object.entries(raw)) {
      if (Array.isArray(value)) errors[field] = value.map((v) => String(v));
      else if (typeof value === 'string') errors[field] = [value];
    }
  }
  const str = (k: string): string | undefined => (typeof body[k] === 'string' ? (body[k] as string) : undefined);
  return {
    type: str('type'),
    title: str('title'),
    detail: str('detail'),
    code: str('code'),
    status: typeof body['status'] === 'number' ? (body['status'] as number) : undefined,
    errors,
  };
}

/** Maps any client API response (success or error) to what the UI shows. */
export function describeOutcome(status: number, body: unknown, headers: HttpHeaders | null): CallOutcome {
  const base: CallOutcome = {
    kind: 'unexpected',
    status,
    message: '',
    hint: '',
    code: null,
    failedCheck: null,
    fieldErrors: {},
    detail: null,
    retryAfterSeconds: null,
  };

  if (status === 202) {
    return { ...base, kind: 'accepted', message: 'Queued by mail-api.', hint: 'Watching the status until a final state.' };
  }
  if (status === 0) {
    return {
      ...base,
      kind: 'network',
      message: 'No response. mail-api is down, or CORS blocked the call.',
      hint: 'The browser cannot tell these apart. Check that mail-api runs, and that it allows this origin and the X-Client-* headers.',
    };
  }
  if (status === 429) {
    const after = Number(headers?.get('Retry-After'));
    const seconds = Number.isFinite(after) && after > 0 ? after : null;
    return {
      ...base,
      kind: 'rate_limited',
      message: 'Rate limit reached for this client.',
      hint: seconds ? `Try again in ${seconds} s.` : 'Wait a minute, or raise the rate on the Clients screen.',
      retryAfterSeconds: seconds,
    };
  }

  const problem = toProblem(body);
  if (problem && isProblemCode(problem.code)) {
    const info = MAIL_PROBLEMS[problem.code];
    return {
      ...base,
      kind: 'problem',
      message: info.message,
      hint: info.hint,
      code: problem.code,
      failedCheck: info.check,
      fieldErrors: problem.errors ?? {},
      detail: problem.detail ?? null,
    };
  }
  // A 400 without our code still carries field errors (ASP.NET model binding).
  if (status === 400 && problem?.errors && Object.keys(problem.errors).length) {
    const info = MAIL_PROBLEMS.validation;
    return {
      ...base,
      kind: 'problem',
      message: info.message,
      hint: info.hint,
      code: 'validation',
      failedCheck: 'mail',
      fieldErrors: problem.errors,
      detail: problem.detail ?? problem.title ?? null,
    };
  }
  return {
    ...base,
    message: `HTTP ${status}${problem?.title ? `: ${problem.title}` : ''}`,
    hint: 'Not a status this console knows. The raw body is below.',
    detail: problem?.detail ?? null,
  };
}

/** State of each of the five checks for one call. */
export function checkStates(outcome: CallOutcome): Record<MailCheck, CheckState> {
  const result = {} as Record<MailCheck, CheckState>;
  const failedAt = outcome.failedCheck ? MAIL_CHECKS.findIndex((c) => c.id === outcome.failedCheck) : -1;
  MAIL_CHECKS.forEach((check, i) => {
    if (outcome.kind === 'accepted') result[check.id] = 'passed';
    else if (failedAt === -1) result[check.id] = 'not_reached';
    else result[check.id] = i < failedAt ? 'passed' : i === failedAt ? 'failed' : 'not_reached';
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
  const detail = problem?.detail ?? problem?.title;
  switch (error.status) {
    case 0:
      return "Can't reach the Mail Console admin API. Check that the proxy is running.";
    case 401:
      return 'The admin API did not accept your WeavoGo login.';
    case 403:
      return detail ?? 'You do not have permission for this action.';
    case 404:
      return detail ?? 'The admin API does not have this route.';
    default:
      return detail ? `${detail} (HTTP ${error.status})` : `The admin API answered HTTP ${error.status}.`;
  }
}
