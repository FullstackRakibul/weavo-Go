/**
 * Client code samples built from the console's current request. Each one
 * opens a session once, sends, then closes the session at the end. Only the client ID and token come from
 * environment variables; the secret and JWT come from the session.
 */
import { JsonObject, JsonValue, SendRequest, SessionRequest, isJsonObject } from '../data/mail-console.models';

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
} as const;

const REUSE = 'Reuse the session until it expires; do not start one per mail.';
const CLOSE = 'Close the session when the app is done: its secret and JWT stop working at once.';

/** What a sample needs besides the mail itself. */
export interface SnippetOptions {
  baseUrl: string;
  session: SessionRequest;
  /** Attached file names; each becomes a placeholder path. */
  fileNames: readonly string[];
}

function placeholderPath(name: string): string {
  return './files/' + name;
}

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

export function buildSnippet(lang: SnippetLang, req: SendRequest, opts: SnippetOptions): string {
  const body = compactRequest(req);
  const o = { ...opts, baseUrl: opts.baseUrl.replace(/\/$/, '') };
  switch (lang) {
    case 'csharp':
      return csharp(body, o);
    case 'curl':
      return curl(body, o);
    case 'node':
      return node(body, o);
    case 'python':
      return python(body, o);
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

function csharp(body: JsonObject, o: SnippetOptions): string {
  const value = csValue(body, '');
  const session = Object.keys(o.session).length ? csValue(o.session as JsonObject, '') : 'new { }';
  const files = o.fileNames;
  const lines = [
    'using System.Net.Http.Headers;',
    'using System.Net.Http.Json;',
    ...(files.length ? ['using System.Text.Json;'] : []),
    '',
    '// The trailing slash matters: routes below are relative to it.',
    `using var http = new HttpClient { BaseAddress = new Uri(${csString(o.baseUrl + '/')}) };`,
    `http.DefaultRequestHeaders.Add("X-Client-Id", Environment.GetEnvironmentVariable("${ENV.id}"));`,
    '',
    `// 1. Open a session once. ${REUSE}`,
    'using var start = new HttpRequestMessage(HttpMethod.Post, "mail/session")',
    '{',
    `    Content = JsonContent.Create(${session})`,
    '};',
    `start.Headers.Add("X-Client-Token", Environment.GetEnvironmentVariable("${ENV.token}"));`,
    'using var started = await http.SendAsync(start);',
    'started.EnsureSuccessStatusCode();',
    'var session = (await started.Content.ReadFromJsonAsync<Envelope<Session>>())!.Data!;',
    '',
    '// 2. Send the mail.',
    'http.DefaultRequestHeaders.Add("X-Client-Secret", session.Secret);',
    'http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);',
  ];
  if (files.length) {
    lines.push(
      `var mail = ${value};`,
      'using var form = new MultipartFormDataContent();',
      'form.Add(new StringContent(JsonSerializer.Serialize(mail)), "mail");',
      ...files.map(
        (f) => `form.Add(new StreamContent(File.OpenRead(${csString(placeholderPath(f))})), "files", ${csString(f)});`,
      ),
      'using var sent = await http.PostAsync("mail/send", form);',
    );
  } else {
    lines.push(`using var sent = await http.PostAsJsonAsync("mail/send", ${value});`);
  }
  lines.push(
    'Console.WriteLine(await sent.Content.ReadAsStringAsync());',
    '',
    `// 3. ${CLOSE}`,
    'using var closed = await http.PostAsync("mail/session/close", null);',
    'Console.WriteLine(await closed.Content.ReadAsStringAsync());',
    '',
    'record Envelope<T>(int StatusCode, string Message, T? Data);',
    'record Session(string Secret, string AccessToken, int LifetimeSeconds);',
  );
  return lines.join('\n');
}

// ── cURL (POSIX shell) ───────────────────────────────────────────

/** Single-quoted shell word; a ' becomes '\'' . */
function shQuote(s: string): string {
  return "'" + s.replace(/'/g, `'\\''`) + "'";
}

function curl(body: JsonObject, o: SnippetOptions): string {
  const json = JSON.stringify(body, null, 2);
  const lines = [
    '# Needs jq to read the session.',
    `# 1. Open a session once. ${REUSE}`,
    `session=$(curl -sS -X POST ${shQuote(o.baseUrl + '/mail/session')} \\`,
    `  -H "X-Client-Id: $${ENV.id}" \\`,
    `  -H "X-Client-Token: $${ENV.token}" \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  --data-raw ${shQuote(JSON.stringify(o.session))})`,
    `secret=$(printf '%s' "$session" | jq -r '.data.secret')`,
    `jwt=$(printf '%s' "$session" | jq -r '.data.accessToken')`,
    '',
    '# 2. Send the mail.',
    `curl -sS -X POST ${shQuote(o.baseUrl + '/mail/send')} \\`,
    `  -H "X-Client-Id: $${ENV.id}" \\`,
    '  -H "X-Client-Secret: $secret" \\',
    '  -H "Authorization: Bearer $jwt" \\',
  ];
  if (o.fileNames.length) {
    // --form-string never reads a file or parses ;type= out of the JSON.
    lines.push(`  --form-string ${shQuote('mail=' + json)}${o.fileNames.length ? ' \\' : ''}`);
    o.fileNames.forEach((f, i) => {
      lines.push(`  -F ${shQuote('files=@' + placeholderPath(f))}${i < o.fileNames.length - 1 ? ' \\' : ''}`);
    });
  } else {
    lines.push(`  -H 'Content-Type: application/json' \\`, `  --data-raw ${shQuote(json)}`);
  }
  lines.push(
    '',
    `# 3. ${CLOSE}`,
    `curl -sS -X POST ${shQuote(o.baseUrl + '/mail/session/close')} \\`,
    `  -H "X-Client-Id: $${ENV.id}" \\`,
    '  -H "X-Client-Secret: $secret" \\',
    '  -H "Authorization: Bearer $jwt"',
  );
  return lines.join('\n');
}

// ── Node.js (18+, global fetch) ──────────────────────────────────

function node(body: JsonObject, o: SnippetOptions): string {
  const literal = (v: JsonObject) =>
    JSON.stringify(v, null, 2).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const files = o.fileNames;
  const lines = [
    ...(files.length ? ["import { openAsBlob } from 'node:fs'; // Node 20+", ''] : []),
    `const base = ${JSON.stringify(o.baseUrl)};`,
    `const clientId = process.env.${ENV.id};`,
    '',
    `// 1. Open a session once. ${REUSE}`,
    'const started = await fetch(`${base}/mail/session`, {',
    "  method: 'POST',",
    `  headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId, 'X-Client-Token': process.env.${ENV.token} },`,
    `  body: JSON.stringify(${JSON.stringify(o.session)}),`,
    '});',
    'if (!started.ok) throw new Error(`Session refused: ${started.status} ${await started.text()}`);',
    'const { data: session } = await started.json();',
    '',
    '// 2. Send the mail.',
    `const mail = ${literal(body)};`,
    "const auth = { 'X-Client-Id': clientId, 'X-Client-Secret': session.secret, Authorization: `Bearer ${session.accessToken}` };",
  ];
  if (files.length) {
    lines.push(
      'const form = new FormData();',
      "form.append('mail', JSON.stringify(mail));",
      ...files.map((f) => `form.append('files', await openAsBlob(${JSON.stringify(placeholderPath(f))}), ${JSON.stringify(f)});`),
      '// No Content-Type header: fetch sets the multipart boundary.',
      "const response = await fetch(`${base}/mail/send`, { method: 'POST', headers: auth, body: form });",
    );
  } else {
    lines.push(
      'const response = await fetch(`${base}/mail/send`, {',
      "  method: 'POST',",
      "  headers: { ...auth, 'Content-Type': 'application/json' },",
      '  body: JSON.stringify(mail),',
      '});',
    );
  }
  lines.push(
    'console.log(response.status, await response.text());',
    '',
    `// 3. ${CLOSE}`,
    "const closed = await fetch(`${base}/mail/session/close`, { method: 'POST', headers: auth });",
    'console.log(closed.status, await closed.text());',
  );
  return lines.join('\n');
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

function python(body: JsonObject, o: SnippetOptions): string {
  const files = o.fileNames;
  const lines = [
    ...(files.length ? ['import json'] : []),
    'import os',
    'import requests',
    '',
    `base = ${pyString(o.baseUrl)}`,
    `client_id = os.environ["${ENV.id}"]`,
    '',
    `# 1. Open a session once. ${REUSE}`,
    'started = requests.post(',
    '    f"{base}/mail/session",',
    `    headers={"X-Client-Id": client_id, "X-Client-Token": os.environ["${ENV.token}"]},`,
    `    json=${pyValue(o.session as JsonObject, '    ')},`,
    '    timeout=30,',
    ')',
    'started.raise_for_status()',
    'session = started.json()["data"]',
    '',
    '# 2. Send the mail.',
    'headers = {',
    '    "X-Client-Id": client_id,',
    '    "X-Client-Secret": session["secret"],',
    '    "Authorization": f"Bearer {session[\'accessToken\']}",',
    '}',
    `mail = ${pyValue(body, '')}`,
  ];
  if (files.length) {
    lines.push(
      `paths = [${files.map((f) => pyString(placeholderPath(f))).join(', ')}]`,
      'files = [("files", (os.path.basename(p), open(p, "rb"))) for p in paths]',
      'try:',
      '    response = requests.post(',
      '        f"{base}/mail/send", headers=headers, data={"mail": json.dumps(mail)}, files=files, timeout=300',
      '    )',
      'finally:',
      '    for _, (_, handle) in files:',
      '        handle.close()',
    );
  } else {
    lines.push('response = requests.post(f"{base}/mail/send", headers=headers, json=mail, timeout=30)');
  }
  lines.push(
    'print(response.status_code, response.text)',
    '',
    `# 3. ${CLOSE}`,
    'closed = requests.post(f"{base}/mail/session/close", headers=headers, timeout=30)',
    'print(closed.status_code, closed.text)',
  );
  return lines.join('\n');
}
