/**
 * Text that contains `{{ }}`, `{% %}`, `@` or JSON braces. Kept in TS and
 * bound, because written directly in an Angular template it breaks the
 * build.
 */
import { CallKind } from '../data/mail-problems';

/** What a successful call of each kind returns: the one response shape. */
export const EXPECTED: Record<CallKind, { title: string; body: string }> = {
  session: {
    title: 'A session returns 200',
    body: `{
  "statusCode": 200,
  "message": "Session opened.",
  "data": {
    "secret": "mcs_…",
    "accessToken": "eyJ…",
    "tokenType": "Bearer",
    "profile": "ITSupport",
    "lifetimeSeconds": 300,
    "expiresAt": "2026-12-15T15:22:00Z"
  }
}`,
  },
  close: {
    title: 'Closing a session returns 200',
    body: `{
  "statusCode": 200,
  "message": "Session closed.",
  "data": null
}`,
  },
  send: {
    title: 'A send returns 202',
    body: `{
  "statusCode": 202,
  "message": "Mail queued.",
  "data": {
    "id": "msg_7Hq2xK9pLm4a",
    "status": "Queued",
    "statusUrl": "/mail/messages/msg_7Hq2xK9pLm4a",
    "warning": null
  }
}`,
  },
  status: {
    title: 'A status read returns 200',
    body: `{
  "statusCode": 200,
  "message": "Status read.",
  "data": {
    "id": "msg_7Hq2xK9pLm4a",
    "status": "Accepted",
    "mailItemId": 41237,
    "attachments": [{ "fileName": "report.pdf", "sizeBytes": 48211 }],
    "warning": null
  }
}`,
  },
};

export const EXPECTED_ERROR = `{
  "statusCode": 400,
  "message": "The mail is not valid.",
  "data": {
    "code": "validation",
    "errors": { "to": ["Not an email address: karim@"] }
  }
}`;

export const PLACEHOLDER = {
  to: 'it-ops@hameemgroup.com, …',
  cc: 'optional',
  bcc: 'optional',
  subject: 'Weekly report is ready',
  body: '<p>Hello team,</p>',
  list: '[{"label":"…"}]',
  date: '2026-12-15',
  alwaysBcc: 'audit@hameemgroup.com; archive@hameemgroup.com',
  templateKey: 'payroll.payslip-ready',
  varName: 'serviceName',
} as const;

export const SYNTAX_HELP: readonly { code: string; meaning: string }[] = [
  { code: '{{ name }}', meaning: 'Value, HTML-escaped' },
  { code: '{{ name | default: "n/a" }}', meaning: 'Fallback when empty' },
  { code: '{{ item.field }}', meaning: 'Field of an object' },
  { code: '{% if name %} … {% else %} … {% endif %}', meaning: 'Condition' },
  { code: '{% for item in list %} … {% endfor %}', meaning: 'Loop over a list' },
];

/** Where each parameter of msdb.dbo.sp_send_dbmail comes from (Delivery screen). */
export const DBMAIL_FIELDS: readonly { field: string; source: string }[] = [
  { field: 'profile_name', source: "The session's profile (request `profile` must equal it)." },
  { field: 'recipients', source: 'Request `to`, joined with ;' },
  { field: 'copy_recipients', source: 'Request `cc`, joined with ;' },
  { field: 'blind_copy_recipients', source: "The profile's always-BCC list, then request `bcc`." },
  { field: 'subject', source: "Request `subject`, else the template's rendered subject." },
  { field: 'body', source: 'The rendered template HTML, or request `body`.' },
  { field: 'body_format', source: 'Always HTML.' },
  { field: 'file_attachments', source: 'Full paths of the uploaded files in the shared folder, joined with ;' },
];
