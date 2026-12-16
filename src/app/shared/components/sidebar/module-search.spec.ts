import { buildModuleSections, highlightMatch, SearchableModule } from './module-search';

const mods: SearchableModule[] = [
  { id: 'hcm', label: 'HCM', name: 'Human Capital Management', description: 'People and payroll' },
  { id: 'merch', label: 'Merchandising', description: 'Buyer orders and costing' },
  { id: 'fin', label: 'Finance', description: 'Ledgers, costing reports' },
  { id: 'qa', label: 'Quality', description: 'Inspections' },
];

const ids = (list: SearchableModule[]) => list.map((m) => m.id);
const openTabs = (counts: Record<string, number>) => (id: string) => counts[id] ?? 0;

describe('buildModuleSections', () => {
  it('leaves the current module out when not searching', () => {
    const s = buildModuleSections(mods, 'hcm', openTabs({}), '');
    expect(ids(s.rest)).toEqual(['merch', 'fin', 'qa']);
    expect(s.switchBack).toEqual([]);
  });

  it('puts other modules with open tabs under "Switch back to"', () => {
    const s = buildModuleSections(mods, 'hcm', openTabs({ hcm: 3, fin: 2 }), '');
    expect(ids(s.switchBack)).toEqual(['fin']);
    expect(ids(s.rest)).toEqual(['merch', 'qa']);
  });

  it('includes the current module in search results', () => {
    const s = buildModuleSections(mods, 'hcm', openTabs({}), 'hum');
    expect(ids(s.rest)).toEqual(['hcm']);
  });

  it('ranks name matches before description matches', () => {
    const s = buildModuleSections(mods, null, openTabs({}), 'Q');
    expect(ids(s.rest)).toEqual(['qa']);
    const byDescription = buildModuleSections(
      [...mods, { id: 'cost', label: 'Costing', description: 'x' }],
      null,
      openTabs({}),
      'costing',
    );
    expect(ids(byDescription.rest)).toEqual(['cost', 'merch', 'fin']);
  });

  it('returns empty sections when nothing matches', () => {
    const s = buildModuleSections(mods, null, openTabs({}), 'zzz');
    expect(s.switchBack).toEqual([]);
    expect(s.rest).toEqual([]);
    expect(s.query).toBe('zzz');
  });
});

describe('highlightMatch', () => {
  it('marks the first case-insensitive match', () => {
    expect(highlightMatch('Merchandising', 'CHAN')).toEqual([
      { text: 'Mer', hit: false },
      { text: 'chan', hit: true },
      { text: 'dising', hit: false },
    ]);
  });

  it('returns the whole text when there is no query or no match', () => {
    expect(highlightMatch('HCM', '')).toEqual([{ text: 'HCM', hit: false }]);
    expect(highlightMatch('HCM', 'x')).toEqual([{ text: 'HCM', hit: false }]);
  });
});
