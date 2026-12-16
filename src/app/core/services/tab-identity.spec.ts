import {
  HOME_TAB_ID, findTabForUrl, migrateSavedTabs, normalizePath, tabPathFor,
} from './tab-identity';

const t = (id: string) => ({ id });

describe('normalizePath', () => {
  it('drops the hash, query string, fragment and trailing slash', () => {
    expect(normalizePath('#/hcm/performance/?tab=1#top')).toBe('/hcm/performance');
    expect(normalizePath('hcm//employees')).toBe('/hcm/employees');
    expect(normalizePath('')).toBe(HOME_TAB_ID);
  });
});

describe('tabPathFor', () => {
  it('gives the same page id in two modules two different paths', () => {
    expect(tabPathFor({ id: 'overview', moduleId: 'hcm' })).toBe('/hcm/overview');
    expect(tabPathFor({ id: 'overview', moduleId: 'administration' })).toBe('/administration/overview');
  });

  it('gives one path for the same page opened from two places', () => {
    const fromSidebar = tabPathFor({ id: 'employees', moduleId: 'hcm' });
    const fromQuickAccess = tabPathFor({ id: 'hcm/employees', path: '/hcm/employees', moduleId: 'hcm' });
    const fromSearch = tabPathFor({ id: '/hcm/employees', path: '/hcm/employees?x=1', moduleId: 'hcm' });
    expect(new Set([fromSidebar, fromQuickAccess, fromSearch])).toEqual(new Set(['/hcm/employees']));
  });

  it('maps pages outside modules and the old Home id', () => {
    expect(tabPathFor({ id: 'todo', moduleId: null })).toBe('/todo');
    expect(tabPathFor({ id: 'tab-home', moduleId: null })).toBe(HOME_TAB_ID);
  });
});

describe('findTabForUrl', () => {
  const tabs = [t('/'), t('/performance'), t('/hcm/performance'), t('/hcm'), t('/mail_console/clients')];

  it('matches the exact path, ignoring the query string', () => {
    expect(findTabForUrl(tabs, '/hcm/performance?x=1')?.id).toBe('/hcm/performance');
    expect(findTabForUrl(tabs, '/performance')?.id).toBe('/performance');
  });

  it('matches the longest parent path that ends at a "/"', () => {
    expect(findTabForUrl(tabs, '/hcm/performance/42')?.id).toBe('/hcm/performance');
    expect(findTabForUrl(tabs, '/hcm/leaves')?.id).toBe('/hcm');
    expect(findTabForUrl(tabs, '/mail_console/clients/mc_1')?.id).toBe('/mail_console/clients');
  });

  it('does not match on substrings or use Home as a parent', () => {
    expect(findTabForUrl([t('/'), t('/performance')], '/hcm/performance')).toBeUndefined();
    expect(findTabForUrl([t('/'), t('/hcm')], '/hcmx')).toBeUndefined();
    expect(findTabForUrl(tabs, '/')?.id).toBe('/');
  });
});

describe('migrateSavedTabs', () => {
  it('rebuilds ids from the path, drops Home and duplicates, and maps the active id', () => {
    const saved = [
      { id: 'tab-home', title: 'Home', moduleId: null },
      { id: 'tab-1700000000000-ab12', title: 'Employees', moduleId: 'hcm', path: '/hcm/employees' },
      { id: 'tab-1700000000001-cd34', title: 'Employee Directory', moduleId: null, path: '/hcm/employees' },
      { id: 'attendance', title: 'Attendance', moduleId: 'hcm' },
      { id: 'todo', title: 'Task Manager', moduleId: null },
    ];
    const { tabs, activeId } = migrateSavedTabs(saved, 'tab-1700000000001-cd34');
    expect(tabs.map((x) => x.id)).toEqual(['/hcm/employees', '/hcm/attendance', '/projects/task-manager']);
    expect(tabs.every((x) => x.id === x.path)).toBe(true);
    expect(tabs[0].title).toBe('Employees');
    expect(activeId).toBe('/hcm/employees');
  });

  it('moves saved /todo tabs to the Projects Task Manager and merges them', () => {
    const saved = [
      { id: 'todo', title: 'Task Manager', moduleId: null },
      { id: 'task-manager', title: 'Task Manager', moduleId: 'projects' },
    ];
    const { tabs, activeId } = migrateSavedTabs(saved, '/todo');
    expect(tabs.map((x) => `${x.id}|${x.moduleId}`)).toEqual(['/projects/task-manager|projects']);
    expect(activeId).toBe('/projects/task-manager');
  });

  it('maps the old Home id and ignores unknown active ids', () => {
    expect(migrateSavedTabs([], 'tab-home').activeId).toBe(HOME_TAB_ID);
    expect(migrateSavedTabs([], 'gone').activeId).toBeNull();
  });

  it('ignores data that is not a list of tabs', () => {
    expect(migrateSavedTabs({ a: 1 }, null).tabs).toEqual([]);
    expect(migrateSavedTabs([null, 3, { id: 'x' }], null).tabs).toEqual([]);
  });
});
