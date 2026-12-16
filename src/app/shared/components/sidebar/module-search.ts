/**
 * Pure list logic for the sidebar module picker.
 * Kept free of Angular so it can be unit tested directly.
 */

/** The fields of a module that the picker searches. */
export interface SearchableModule {
  id: string;
  label: string;
  name?: string;
  description: string;
}

export interface ModuleSections<M extends SearchableModule> {
  /** Other modules that have open tabs. */
  switchBack: M[];
  /** Every other match: "All modules", or "Results" while searching. */
  rest: M[];
  /** The trimmed, lower-cased query the sections were built for. */
  query: string;
}

export interface TextPart {
  text: string;
  hit: boolean;
}

const nameMatches = (m: SearchableModule, q: string) =>
  m.label.toLowerCase().includes(q) || (m.name ?? '').toLowerCase().includes(q);

/**
 * Split modules into the picker's two sections.
 *
 * - Without a query the current module is left out: it is already shown in the
 *   picker header. While searching it is included like any other module.
 * - A module matches on its label, full name or description. While searching,
 *   name matches come before description matches; order is otherwise kept.
 */
export function buildModuleSections<M extends SearchableModule>(
  modules: readonly M[],
  currentId: string | null,
  openTabCount: (id: string) => number,
  rawQuery: string,
): ModuleSections<M> {
  const query = rawQuery.trim().toLowerCase();
  const matches = modules.filter(
    (m) =>
      (m.id !== currentId || query !== '') &&
      (query === '' || nameMatches(m, query) || m.description.toLowerCase().includes(query)),
  );

  const switchBack = matches.filter((m) => m.id !== currentId && openTabCount(m.id) > 0);
  const rest = matches.filter((m) => !switchBack.includes(m));
  if (query) {
    // Array.prototype.sort is stable, so equal ranks keep the registry order.
    rest.sort((a, b) => Number(nameMatches(b, query)) - Number(nameMatches(a, query)));
  }
  return { switchBack, rest, query };
}

/** Split `text` around the first case-insensitive occurrence of `query`. */
export function highlightMatch(text: string, query: string): TextPart[] {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return [{ text, hit: false }];
  return [
    { text: text.slice(0, at), hit: false },
    { text: text.slice(at, at + q.length), hit: true },
    { text: text.slice(at + q.length), hit: false },
  ].filter((part) => part.text !== '');
}
