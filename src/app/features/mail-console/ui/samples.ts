/**
 * Text that contains `{{ }}`, `{% %}`, `@` or JSON braces. Kept in TS and
 * bound, because written directly in an Angular template it breaks the
 * build (section 5.4).
 */

export const EXPECTED_202 = `{
  "id": "msg_7Hq2xK9pLm4a",
  "status": "Queued",
  "statusUrl": "/mail/v1/messages/msg_7Hq2xK9pLm4a"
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
  url: 'https://mail.hameemgroup.com/api/dbmail/send',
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

export const JWT_HEADER = { alg: 'HS256', typ: 'JWT' } as const;

/** Where each field of the mailing API body comes from (Mailing API screen). */
export const DBMAIL_FIELDS: readonly { field: string; source: string }[] = [
  { field: 'profile_name', source: "Request `profile`, else the client's default profile." },
  { field: 'recipients', source: 'Request `to`, joined with ;' },
  { field: 'copy_recipients', source: 'Request `cc`, joined with ;' },
  { field: 'blind_copy_recipients', source: "The profile's always-BCC list, then request `bcc`." },
  { field: 'subject', source: "Request `subject`, else the template's rendered subject." },
  { field: 'body', source: 'The rendered template HTML, or request `body`.' },
  { field: 'body_format', source: 'Always HTML.' },
];
