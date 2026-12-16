/**
 * Preview renderer for mail templates. Pure functions, no eval.
 *
 * Syntax (section 6.2 of the Mail Console spec):
 *   {{ var }}  {{ var | default: "x" }}  {{ item.field }}
 *   {% if var %} … {% else %} … {% endif %}   ({% if not var %} also accepted)
 *   {% for x in list %} … {% endfor %}
 * Every output is HTML-escaped. The mail API's engine is the reference: the
 * console's "Check on server" button shows its output when the two differ.
 */
import {
  JsonObject,
  JsonValue,
  TemplateContent,
  TemplateVariable,
  isJsonObject,
} from '../data/mail-console.models';

export class TemplateSyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

// ── Tokens and AST ───────────────────────────────────────────────

type Token =
  | { type: 'text'; value: string; line: number }
  | { type: 'out'; inner: string; line: number }
  | { type: 'tag'; inner: string; line: number };

interface Filter {
  name: 'default';
  arg: string;
}

type Node =
  | { kind: 'text'; value: string }
  | { kind: 'out'; path: string[]; filters: Filter[] }
  | { kind: 'if'; negate: boolean; path: string[]; then: Node[]; otherwise: Node[] }
  | { kind: 'for'; item: string; path: string[]; body: Node[] };

const IDENT = '[A-Za-z_][A-Za-z0-9_]*';
const PATH_RE = new RegExp(`^${IDENT}(?:\\.${IDENT})*$`);
const IDENT_RE = new RegExp(`^${IDENT}$`);

function lineAt(src: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (src.charCodeAt(i) === 10) line++;
  return line;
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const out = src.indexOf('{{', i);
    const tag = src.indexOf('{%', i);
    const next = out === -1 ? tag : tag === -1 ? out : Math.min(out, tag);
    if (next === -1) {
      tokens.push({ type: 'text', value: src.slice(i), line: lineAt(src, i) });
      break;
    }
    if (next > i) tokens.push({ type: 'text', value: src.slice(i, next), line: lineAt(src, i) });
    const isOut = next === out;
    const close = src.indexOf(isOut ? '}}' : '%}', next + 2);
    const line = lineAt(src, next);
    if (close === -1) {
      throw new TemplateSyntaxError(`Unclosed '${isOut ? '{{' : '{%'}' (expected '${isOut ? '}}' : '%}'}').`, line);
    }
    const inner = src.slice(next + 2, close).trim();
    tokens.push(isOut ? { type: 'out', inner, line } : { type: 'tag', inner, line });
    i = close + 2;
  }
  return tokens;
}

function parsePath(text: string, line: number): string[] {
  if (!PATH_RE.test(text)) throw new TemplateSyntaxError(`'${text}' is not a variable name.`, line);
  return text.split('.');
}

const FILTER_RE = /^\|\s*([A-Za-z_]+)\s*(?::\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?))?\s*/;

function unquote(raw: string): string {
  if (raw.startsWith('"') || raw.startsWith("'")) {
    return raw.slice(1, -1).replace(/\\(.)/g, '$1');
  }
  return raw;
}

function parseOutput(inner: string, line: number): Node {
  if (!inner) throw new TemplateSyntaxError('Empty {{ }}.', line);
  const pipe = inner.indexOf('|');
  const pathText = (pipe === -1 ? inner : inner.slice(0, pipe)).trim();
  const path = parsePath(pathText, line);
  const filters: Filter[] = [];
  let rest = pipe === -1 ? '' : inner.slice(pipe).trim();
  while (rest) {
    const m = FILTER_RE.exec(rest);
    if (!m) throw new TemplateSyntaxError(`Cannot read the filter in '{{ ${inner} }}'.`, line);
    const name = m[1];
    if (name !== 'default') throw new TemplateSyntaxError(`Unknown filter '${name}'. Only 'default' is supported.`, line);
    if (m[2] === undefined) throw new TemplateSyntaxError("The 'default' filter needs a value, e.g. default: \"n/a\".", line);
    filters.push({ name, arg: unquote(m[2]) });
    rest = rest.slice(m[0].length).trim();
  }
  return { kind: 'out', path, filters };
}

interface Frame {
  kind: 'root' | 'if' | 'for';
  line: number;
  nodes: Node[];
  /** For if: the node whose branches we fill. */
  ifNode?: Extract<Node, { kind: 'if' }>;
  inElse?: boolean;
}

function parse(src: string): Node[] {
  const root: Frame = { kind: 'root', line: 1, nodes: [] };
  const stack: Frame[] = [root];
  const top = (): Frame => stack[stack.length - 1];

  for (const tok of tokenize(src)) {
    if (tok.type === 'text') {
      top().nodes.push({ kind: 'text', value: tok.value });
      continue;
    }
    if (tok.type === 'out') {
      top().nodes.push(parseOutput(tok.inner, tok.line));
      continue;
    }
    const words = tok.inner.split(/\s+/).filter(Boolean);
    const head = words[0] ?? '';
    if (head === 'if') {
      const negate = words[1] === 'not';
      const pathText = words.slice(negate ? 2 : 1).join(' ');
      if (!pathText) throw new TemplateSyntaxError('{% if %} needs a variable.', tok.line);
      const node: Extract<Node, { kind: 'if' }> = {
        kind: 'if',
        negate,
        path: parsePath(pathText, tok.line),
        then: [],
        otherwise: [],
      };
      top().nodes.push(node);
      stack.push({ kind: 'if', line: tok.line, nodes: node.then, ifNode: node });
    } else if (head === 'else') {
      const f = top();
      if (f.kind !== 'if' || !f.ifNode) throw new TemplateSyntaxError('{% else %} without an open {% if %}.', tok.line);
      if (f.inElse) throw new TemplateSyntaxError('A second {% else %} in the same {% if %}.', tok.line);
      f.inElse = true;
      f.nodes = f.ifNode.otherwise;
    } else if (head === 'endif') {
      if (top().kind !== 'if') throw new TemplateSyntaxError('{% endif %} without an open {% if %}.', tok.line);
      stack.pop();
    } else if (head === 'for') {
      if (words.length !== 4 || words[2] !== 'in' || !IDENT_RE.test(words[1])) {
        throw new TemplateSyntaxError('Write loops as {% for item in list %}.', tok.line);
      }
      const node: Extract<Node, { kind: 'for' }> = {
        kind: 'for',
        item: words[1],
        path: parsePath(words[3], tok.line),
        body: [],
      };
      top().nodes.push(node);
      stack.push({ kind: 'for', line: tok.line, nodes: node.body });
    } else if (head === 'endfor') {
      if (top().kind !== 'for') throw new TemplateSyntaxError('{% endfor %} without an open {% for %}.', tok.line);
      stack.pop();
    } else {
      throw new TemplateSyntaxError(`Unknown tag '{% ${tok.inner} %}'.`, tok.line);
    }
  }
  const open = top();
  if (open.kind !== 'root') {
    throw new TemplateSyntaxError(`Missing {% end${open.kind} %} for the ${open.kind} opened on line ${open.line}.`, open.line);
  }
  return root.nodes;
}

// ── Rendering ────────────────────────────────────────────────────

type Scope = ReadonlyMap<string, JsonValue>;

function lookup(path: string[], scope: Scope, data: JsonObject): JsonValue | undefined {
  const [head, ...rest] = path;
  let value: JsonValue | undefined = scope.has(head)
    ? scope.get(head)
    : Object.prototype.hasOwnProperty.call(data, head)
      ? data[head]
      : undefined;
  for (const key of rest) {
    if (!isJsonObject(value) || !Object.prototype.hasOwnProperty.call(value, key)) return undefined;
    value = value[key];
  }
  return value;
}

function isEmpty(value: JsonValue | undefined): boolean {
  return value === undefined || value === null || value === '';
}

function truthy(value: JsonValue | undefined): boolean {
  if (isEmpty(value) || value === false || value === 0) return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function toText(value: JsonValue | undefined): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map((v) => toText(v)).join(', ');
  return JSON.stringify(value);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderNodes(nodes: Node[], data: JsonObject, scope: Scope, escape: boolean): string {
  let out = '';
  for (const node of nodes) {
    switch (node.kind) {
      case 'text':
        out += node.value;
        break;
      case 'out': {
        let value = lookup(node.path, scope, data);
        for (const f of node.filters) if (isEmpty(value)) value = f.arg;
        const text = toText(value);
        out += escape ? escapeHtml(text) : text;
        break;
      }
      case 'if': {
        const hit = truthy(lookup(node.path, scope, data)) !== node.negate;
        out += renderNodes(hit ? node.then : node.otherwise, data, scope, escape);
        break;
      }
      case 'for': {
        const list = lookup(node.path, scope, data);
        if (!Array.isArray(list)) break;
        for (const item of list) {
          const inner = new Map(scope);
          inner.set(node.item, item);
          out += renderNodes(node.body, data, inner, escape);
        }
        break;
      }
    }
  }
  return out;
}

export type RenderOutcome = { ok: true; output: string } | { ok: false; error: TemplateSyntaxError };

/** Renders one source. `escape` is true for HTML; subject and text are not HTML. */
export function renderTemplate(src: string, data: JsonObject, escape = true): RenderOutcome {
  try {
    return { ok: true, output: renderNodes(parse(src), data, new Map(), escape) };
  } catch (e) {
    if (e instanceof TemplateSyntaxError) return { ok: false, error: e };
    throw e;
  }
}

// ── Analysis and checks ──────────────────────────────────────────

/** Root variable names a source reads (loop variables excluded). */
function collectRoots(nodes: Node[], locals: ReadonlySet<string>, into: Set<string>): void {
  for (const node of nodes) {
    if (node.kind === 'out' || node.kind === 'if' || node.kind === 'for') {
      if (!locals.has(node.path[0])) into.add(node.path[0]);
    }
    if (node.kind === 'if') {
      collectRoots(node.then, locals, into);
      collectRoots(node.otherwise, locals, into);
    } else if (node.kind === 'for') {
      collectRoots(node.body, new Set([...locals, node.item]), into);
    }
  }
}

export interface TemplateIssue {
  severity: 'error' | 'note';
  where: 'subject' | 'html' | 'text' | 'variables';
  message: string;
  line?: number;
}

export interface SampleDataResult {
  data: JsonObject;
  /** Variable name → why its sample could not be used. */
  errors: Record<string, string>;
}

/** Turns variable samples into the data object the preview renders with. */
export function sampleData(variables: readonly TemplateVariable[]): SampleDataResult {
  const data: JsonObject = {};
  const errors: Record<string, string> = {};
  for (const v of variables) {
    if (!v.name) continue;
    const s = v.sample;
    switch (v.type) {
      case 'number': {
        const n = Number(s);
        if (s.trim() === '' || !Number.isFinite(n)) {
          if (s.trim() !== '') errors[v.name] = 'Sample is not a number.';
        } else data[v.name] = n;
        break;
      }
      case 'bool':
        data[v.name] = s.trim().toLowerCase() === 'true';
        break;
      case 'list': {
        if (s.trim() === '') {
          data[v.name] = [];
          break;
        }
        try {
          const parsed: unknown = JSON.parse(s);
          if (Array.isArray(parsed)) data[v.name] = parsed as JsonValue[];
          else errors[v.name] = 'List sample must be a JSON array, e.g. [{"name":"A"}].';
        } catch {
          errors[v.name] = 'List sample is not valid JSON.';
        }
        break;
      }
      default:
        data[v.name] = s;
    }
  }
  return { data, errors };
}

const VAR_NAME_RE = IDENT_RE;

/** Live checks. Errors block Publish; notes do not. */
export function checkTemplate(content: TemplateContent): TemplateIssue[] {
  const issues: TemplateIssue[] = [];
  const used = new Set<string>();
  const sources: { where: 'subject' | 'html' | 'text'; src: string }[] = [
    { where: 'subject', src: content.subject },
    { where: 'html', src: content.html },
    { where: 'text', src: content.text },
  ];
  for (const { where, src } of sources) {
    try {
      collectRoots(parse(src), new Set(), used);
    } catch (e) {
      if (e instanceof TemplateSyntaxError) issues.push({ severity: 'error', where, message: e.message, line: e.line });
      else throw e;
    }
  }

  if (!content.subject.trim()) issues.push({ severity: 'error', where: 'subject', message: 'Subject is empty.' });
  if (!content.html.trim()) issues.push({ severity: 'error', where: 'html', message: 'HTML body is empty.' });

  const declared = new Set<string>();
  for (const v of content.variables) {
    if (!VAR_NAME_RE.test(v.name)) {
      issues.push({ severity: 'error', where: 'variables', message: `'${v.name || '(blank)'}' is not a valid variable name.` });
      continue;
    }
    if (declared.has(v.name)) issues.push({ severity: 'error', where: 'variables', message: `'${v.name}' is declared twice.` });
    declared.add(v.name);
  }

  for (const name of used) {
    if (!declared.has(name)) {
      issues.push({ severity: 'error', where: 'variables', message: `'${name}' is used but not declared.` });
    }
  }

  const samples = sampleData(content.variables);
  for (const v of content.variables) {
    if (!v.name) continue;
    const err = samples.errors[v.name];
    if (err && v.type === 'list') issues.push({ severity: 'error', where: 'variables', message: `${v.name}: ${err}` });
    else if (err) issues.push({ severity: 'note', where: 'variables', message: `${v.name}: ${err}` });
    if (!used.has(v.name)) issues.push({ severity: 'note', where: 'variables', message: `'${v.name}' is declared but unused.` });
    if (v.sample.trim() === '') issues.push({ severity: 'note', where: 'variables', message: `'${v.name}' has no sample.` });
  }
  return issues;
}

/** Names used in the sources but missing from `variables` (syntax errors ignored). */
export function undeclaredNames(content: TemplateContent): string[] {
  const used = new Set<string>();
  for (const src of [content.subject, content.html, content.text]) {
    try {
      collectRoots(parse(src), new Set(), used);
    } catch {
      /* reported by checkTemplate */
    }
  }
  const declared = new Set(content.variables.map((v) => v.name));
  return [...used].filter((n) => !declared.has(n));
}

export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
  /** First syntax error, if any part could not be rendered. */
  error: { where: 'subject' | 'html' | 'text'; message: string; line: number } | null;
}

/** Renders subject, HTML and text. A failed part is left empty and reported. */
export function renderMail(content: Pick<TemplateContent, 'subject' | 'html' | 'text'>, data: JsonObject): RenderedMail {
  const result: RenderedMail = { subject: '', html: '', text: '', error: null };
  const parts: { where: 'subject' | 'html' | 'text'; src: string; escape: boolean }[] = [
    { where: 'subject', src: content.subject, escape: false },
    { where: 'html', src: content.html, escape: true },
    { where: 'text', src: content.text, escape: false },
  ];
  for (const p of parts) {
    const r = renderTemplate(p.src, data, p.escape);
    if (r.ok) result[p.where] = r.output;
    else result.error ??= { where: p.where, message: r.error.message, line: r.error.line };
  }
  return result;
}

const KEY_RE = /^[a-z0-9][a-z0-9._-]{0,39}$/;

/** Validation message for a custom template key, or null when it is fine. */
export function templateKeyError(key: string): string | null {
  if (!key) return 'Key is required.';
  if (!KEY_RE.test(key)) return 'Use 1–40 lowercase letters, digits, dot, dash or underscore, starting with a letter or digit.';
  if (key.startsWith('sys.')) return "Keys starting with 'sys.' are reserved for fixed templates.";
  return null;
}
