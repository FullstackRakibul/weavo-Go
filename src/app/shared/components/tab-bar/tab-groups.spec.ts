import { ModuleId, Tab } from '../../../core/models/module.model';
import { insertTabByModule } from '../../../core/services/tab-order';
import { buildTabListSections, buildTabSegments } from './tab-groups';

const tab = (id: string, moduleId: ModuleId | null, title = id): Tab => ({ id, title, moduleId });
const names: Record<string, string> = { hcm: 'HCM', finance: 'Finance' };
const moduleName = (id: ModuleId) => names[id] ?? id;

describe('buildTabSegments', () => {
  it('groups tabs of one module where its first tab is and keeps loose tabs apart', () => {
    const segments = buildTabSegments([
      tab('home', null),
      tab('a', 'hcm'),
      tab('b', 'finance'),
      tab('c', 'hcm'),
      tab('todo', null),
    ]);
    expect(segments.map((s) => (s.kind === 'tab' ? s.tab.id : `${s.moduleId}:${s.tabs.map((t) => t.id)}`)))
      .toEqual(['home', 'hcm:a,c', 'finance:b', 'todo']);
  });
});

describe('buildTabListSections', () => {
  const tabs = [
    tab('home', null, 'Home'),
    tab('a', 'hcm', 'Employees'),
    tab('b', 'hcm', 'Payroll'),
    tab('c', 'finance', 'Ledger'),
  ];

  it('lists loose tabs first, then one section per module', () => {
    const sections = buildTabListSections(tabs, moduleName, '');
    expect(sections.map((s) => [s.moduleId, s.tabs.length])).toEqual([
      [null, 1],
      ['hcm', 2],
      ['finance', 1],
    ]);
  });

  it('matches tab titles', () => {
    const sections = buildTabListSections(tabs, moduleName, 'pay');
    expect(sections.map((s) => s.tabs.map((t) => t.id))).toEqual([['b']]);
  });

  it('keeps every tab of a module whose name matches', () => {
    const sections = buildTabListSections(tabs, moduleName, 'hcm');
    expect(sections.map((s) => s.tabs.map((t) => t.id))).toEqual([['a', 'b']]);
  });

  it('returns no sections when nothing matches', () => {
    expect(buildTabListSections(tabs, moduleName, 'zzz')).toEqual([]);
  });
});

describe('insertTabByModule', () => {
  const base = [tab('home', null), tab('a', 'hcm'), tab('b', 'finance')];

  it('inserts after the last tab of the same module', () => {
    expect(insertTabByModule(base, tab('c', 'hcm')).map((t) => t.id)).toEqual(['home', 'a', 'c', 'b']);
  });

  it('appends tabs without a module or of a new module', () => {
    expect(insertTabByModule(base, tab('x', null)).map((t) => t.id)).toEqual(['home', 'a', 'b', 'x']);
    expect(insertTabByModule(base, tab('q', 'quality')).map((t) => t.id)).toEqual(['home', 'a', 'b', 'q']);
  });
});
