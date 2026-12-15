/**
 * Client code samples built from the console's current request.
 * Credentials always come from environment variables, never inline.
 */
import { JsonObject, JsonValue, SendRequest, isJsonObject } from '../data/mail-console.models';

export type SnippetLang = 'csharp' | 'curl' | 'node' | 'python';

export const SNIPPET_LANGS: readonly { id: SnippetLang; label: string }[] = [
  { id: 'csharp', label: '.NET C#' },
  { id: 'curl', label: 'cURL' },
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
];

const ENV = {
  id: 'MAIL_CLIENT_ID',
  token: 'MAIL_CLIENT_TOKEN',
  secret: 'MAIL_CLIENT_SECRET',
} as const;

/** The request as sent: empty optional lists and blank strings dropped. */
export function compactRequest(req: SendRequest): JsonObject {
  const out: JsonObject = { to: req.to };
  if (req.cc?.length) out['cc'] = req.cc;
  if (req.bcc?.length) out['bcc'] = req.bcc;
  if (req.profile) out['profile'] = req.profile;
  if (req.template !== undefined) out['template'] = req.template;
  if (req.data !== undefined) out['data'] = req.data;
  if (req.subject !== undefined) out['subject'] = req.subject;
  if (req.body !== undefined) out['body'] = req.body;
  return out;
}

export function buildSnippet(lang: SnippetLang, req: SendRequest, baseUrl: string): string {
  const body = compactRequest(req);
  switch (lang) {
    case 'csharp':
      return csharp(body, baseUrl);
    case 'curl':
      return curl(body, baseUrl);
    case 'node':
      return node(body, baseUrl);
    case 'python':
      return python(body, baseUrl);
  }
}

// ── C# ───────────────────────────────────────────────────────────

const CS_KEYWORDS = new Set(
  'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while'.split(
    ' ',
  ),
);

function csString(s: string): string {
  return (
    '"' +
    s.replace(/[\\"\u0000-\u001f\u2028\u2029]/g, (c) => {
      switch (c) {
        case '\\':
          return '\\\\';
        case '"':
          return '\\"';
        case '\n':
          return '\\n';
        case '\r':
          return '\\r';
        case '\t':
          return '\\t';
        default:
          return '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0');
      }
    }) +
    '"'
  );
}

function csName(key: string): string | null {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return null;
  return CS_KEYWORDS.has(key) ? '@' + key : key;
}

function csValue(v: JsonValue, indent: string): string {
  if (v === null) return '(object?)null';
  if (typeof v === 'string') return csString(v);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : `${v}d`;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) {
    if (v.length === 0) return 'Array.Empty<object>()';
    const allStrings = v.every((x) => typeof x === 'string');
    const allObjects = v.every((x) => isJsonObject(x));
    const head = allStrings || allObjects ? 'new[]' : 'new object?[]';
    const items = v.map((x) => csValue(x, indent + '    '));
    const flat = `${head} { ${items.join(', ')} }`;
    if (flat.length <= 90 && !flat.includes('\n')) return flat;
    return `${head}\n${indent}{\n${items.map((i) => `${indent}    ${i}`).join(',\n')}\n${indent}}`;
  }
  const entries = Object.entries(v);
  const named = entries.map(([k]) => csName(k));
  if (named.some((n) => n === null)) {
    // Keys that are not C# identifiers: use a dictionary.
    const items = entries.map(([k, x]) => `${indent}    [${csString(k)}] = ${csValue(x, indent + '    ')}`);
    return `new Dictionary<string, object?>\n${indent}{\n${items.join(',\n')}\n${indent}}`;
  }
  const parts = entries.map(([, x], i) => `${named[i]} = ${csValue(x, indent + '    ')}`);
  const flat = `new { ${parts.join(', ')} }`;
  if (flat.length <= 120 && !flat.includes('\n')) return flat;
  return `new\n${indent}{\n${parts.map((p) => `${indent}    ${p}`).join(',\n')}\n${indent}}`;
}

function csharp(body: JsonObject, baseUrl: string): string {
  const value = csValue(body, '');
  return [
    'using System.Net.Http.Json;',
    '',
    `using var http = new HttpClient { BaseAddress = new Uri(${csString(baseUrl)}) };`,
    `http.DefaultRequestHeaders.Add("X-Client-Id", Environment.GetEnvironmentVariable("${ENV.id}"));`,
    `http.DefaultRequestHeaders.Add("X-Client-Token", Environment.GetEnvironmentVariable("${ENV.token}"));`,
    `http.DefaultRequestHeaders.Add("X-Client-Secret", Environment.GetEnvironmentVariable("${ENV.secret}"));`,
    '',
    `var response = await http.PostAsJsonAsync("/mail/v1/send", ${value});`,
    'Console.WriteLine($"{(int)response.StatusCode} {await response.Content.ReadAsStringAsync()}");',
  ].join('\n');
}

// ── cURL (POSIX shell) ───────────────────────────────────────────

/** Single-quoted shell word; a ' becomes '\'' . */
function shQuote(s: string): string {
  return "'" + s.replace(/'/g, `'\\''`) + "'";
}

function curl(body: JsonObject, baseUrl: string): string {
  return [
    `curl -sS -X POST ${shQuote(baseUrl.replace(/\/$/, '') + '/mail/v1/send')} \\`,
    `  -H "X-Client-Id: $${ENV.id}" \\`,
    `  -H "X-Client-Token: $${ENV.token}" \\`,
    `  -H "X-Client-Secret: $${ENV.secret}" \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  --data-raw ${shQuote(JSON.stringify(body, null, 2))}`,
  ].join('\n');
}

// ── Node.js (18+, global fetch) ──────────────────────────────────

function node(body: JsonObject, baseUrl: string): string {
  const literal = JSON.stringify(body, null, 2).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return [
    `const response = await fetch(${JSON.stringify(baseUrl.replace(/\/$/, '') + '/mail/v1/send')}, {`,
    "  method: 'POST',",
    '  headers: {',
    "    'Content-Type': 'application/json',",
    `    'X-Client-Id': process.env.${ENV.id},`,
    `    'X-Client-Token': process.env.${ENV.token},`,
    `    'X-Client-Secret': process.env.${ENV.secret},`,
    '  },',
    `  body: JSON.stringify(${literal.replace(/\n/g, '\n  ')}),`,
    '});',
    'console.log(response.status, await response.text());',
  ].join('\n');
}

// ── Python (requests) ────────────────────────────────────────────

function pyString(s: string): string {
  // JSON string escapes are valid Python escapes; JSON.stringify never emits \/.
  return JSON.stringify(s);
}

function pyValue(v: JsonValue, indent: string): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'None';
  if (typeof v === 'string') return pyString(v);
  const inner = indent + '    ';
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    const items = v.map((x) => pyValue(x, inner));
    const flat = `[${items.join(', ')}]`;
    return flat.length <= 80 && !flat.includes('\n') ? flat : `[\n${items.map((i) => inner + i).join(',\n')},\n${indent}]`;
  }
  const entries = Object.entries(v);
  if (!entries.length) return '{}';
  const items = entries.map(([k, x]) => `${pyString(k)}: ${pyValue(x, inner)}`);
  const flat = `{${items.join(', ')}}`;
  return flat.length <= 80 && !flat.includes('\n') ? flat : `{\n${items.map((i) => inner + i).join(',\n')},\n${indent}}`;
}

function python(body: JsonObject, baseUrl: string): string {
  return [
    'import os',
    'import requests',
    '',
    'response = requests.post(',
    `    ${pyString(baseUrl.replace(/\/$/, '') + '/mail/v1/send')},`,
    '    headers={',
    `        "X-Client-Id": os.environ["${ENV.id}"],`,
    `        "X-Client-Token": os.environ["${ENV.token}"],`,
    `        "X-Client-Secret": os.environ["${ENV.secret}"],`,
    '    },',
    `    json=${pyValue(body, '    ')},`,
    '    timeout=30,',
    ')',
    'print(response.status_code, response.text)',
  ].join('\n');
}
