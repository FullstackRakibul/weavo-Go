/**
 * Class strings shared by Mail Console. Surfaces, text and borders use the
 * app's theme tokens. The app has no token for an accent blue or for status
 * colours, so those use the Tailwind palette, each with a dark variant.
 */
const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 focus-visible:ring-offset-1 focus-visible:ring-offset-background';
const btn = `inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;
const field =
  'w-full rounded-lg border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:cursor-not-allowed disabled:opacity-60';

export const UI = {
  focus,
  card: 'rounded-xl border border-border bg-card text-card-foreground',
  cardHeader: 'flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/50 px-5 py-3 rounded-t-xl',
  cardTitle: 'text-sm font-semibold text-foreground',
  cardBody: 'p-5',
  heading: 'text-base font-semibold tracking-tight text-foreground',
  sub: 'text-xs text-muted-foreground',
  label: 'mb-1 block text-xs font-medium text-foreground/80',
  input: `${field} border-input`,
  inputMono: `${field} border-input font-mono`,
  inputInvalid: `${field} border-red-500 dark:border-red-500/80`,
  inputMonoInvalid: `${field} border-red-500 font-mono dark:border-red-500/80`,
  btnPrimary: `${btn} bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500`,
  btnSoft: `${btn} bg-muted text-foreground hover:bg-muted/70 dark:hover:bg-muted/80`,
  btnBlue: `${btn} bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25`,
  btnDanger: `${btn} bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25`,
  btnSmall: 'px-2.5 py-1',
  iconBtn: `inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors cursor-pointer hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 ${focus}`,
  /** Dark code surface; a ring keeps it apart from the dark canvas. */
  code: 'overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:bg-zinc-900 dark:ring-1 dark:ring-zinc-700/80',
  codeArea:
    'w-full rounded-lg border bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100 focus-visible:outline-none focus-visible:ring-2 dark:bg-zinc-900',
  th: 'whitespace-nowrap px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground',
  td: 'px-4 py-3 align-top',
  mono: 'font-mono tabular-nums',
  ok: 'text-emerald-700 dark:text-emerald-400',
  err: 'text-red-700 dark:text-red-400',
  warn: 'text-amber-700 dark:text-amber-400',
  link: `text-blue-700 underline-offset-2 hover:underline dark:text-blue-300 cursor-pointer ${focus} rounded`,
  checkbox: 'h-3.5 w-3.5 rounded border-input accent-blue-600',
  noteWarn:
    'flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  noteErr:
    'flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
  noteInfo:
    'flex items-start gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground',
} as const;

/** Relative time: "just now", "5 min ago", "3 h ago", or a date. */
export function ago(iso: string | null): string {
  if (!iso) return 'never';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 14) return `${Math.round(s / 86400)} d ago`;
  return new Date(t).toLocaleDateString();
}

export function clock(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
