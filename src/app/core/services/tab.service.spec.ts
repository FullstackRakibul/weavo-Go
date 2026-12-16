import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TabService } from './tab.service';

@Component({ template: '' })
class BlankPage {}

const STORAGE_KEY = 'weavo_open_tabs';
const ACTIVE_KEY = 'weavo_active_tab';

function createService(): TabService {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: '**', component: BlankPage }])],
  });
  return TestBed.inject(TabService);
}

const ids = (service: TabService) => service.tabs().map((t) => t.id);

describe('TabService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('opens two tabs for the same page id in two modules', () => {
    const service = createService();
    service.openTab({ id: 'overview', title: 'Overview', moduleId: 'hcm' });
    service.openTab({ id: 'overview', title: 'Overview', moduleId: 'administration' });
    expect(ids(service)).toEqual(['/', '/hcm/overview', '/administration/overview']);
    expect(service.activeTabId()).toBe('/administration/overview');
  });

  it('opens one tab for the same path from two places and activates it again', () => {
    const service = createService();
    service.openTab({ id: 'employees', title: 'Employees', moduleId: 'hcm' });
    service.openTab({ id: '/hcm/performance', path: '/hcm/performance', title: 'Performance', moduleId: 'hcm' });
    service.openTab({ title: 'Employee Directory', moduleId: 'hcm', path: '/hcm/employees' });
    expect(ids(service)).toEqual(['/', '/hcm/employees', '/hcm/performance']);
    expect(service.activeTabId()).toBe('/hcm/employees');
    expect(service.activeTab()?.title).toBe('Employees');
  });

  it('closing one of two same-named tabs leaves the other', () => {
    const service = createService();
    service.openTab({ id: 'overview', title: 'Overview', moduleId: 'hcm' });
    service.openTab({ id: 'overview', title: 'Overview', moduleId: 'administration' });
    service.closeTab('/administration/overview');
    expect(ids(service)).toEqual(['/', '/hcm/overview']);
    expect(service.activeTabId()).toBe('/hcm/overview');
  });

  it('never closes Home', () => {
    const service = createService();
    service.closeTab('/');
    expect(ids(service)).toEqual(['/']);
  });

  it('follows the URL with exact or parent paths only', async () => {
    const service = createService();
    const router = TestBed.inject(Router);
    service.openTab({ id: 'performance', title: 'Performance (top level)', moduleId: null });
    service.openTab({ id: 'employees', title: 'Employees', moduleId: 'hcm' });
    await router.navigateByUrl('/hcm/performance');
    expect(service.activeTabId()).toBe('/hcm/employees'); // no tab owns it; '/performance' must not match
    await router.navigateByUrl('/performance?x=1');
    expect(service.activeTabId()).toBe('/performance');
    await router.navigateByUrl('/hcm/employees/42');
    expect(service.activeTabId()).toBe('/hcm/employees');
  });

  it('loads tabs saved by older versions with path ids and no duplicates', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([
      { id: 'tab-home', title: 'Home', moduleId: null },
      { id: 'tab-1700000000000-ab12', title: 'Employees', moduleId: 'hcm', path: '/hcm/employees' },
      { id: 'hcm/employees', title: 'Employee Directory', moduleId: null, path: '/hcm/employees' },
      { id: 'todo', title: 'Task Manager', moduleId: null },
    ]));
    localStorage.setItem(ACTIVE_KEY, 'todo');
    const service = createService();
    expect(ids(service)).toEqual(['/', '/hcm/employees', '/projects/task-manager']);
    expect(service.activeTabId()).toBe('/projects/task-manager');
  });

  it('starts with Home only when the saved tabs are corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    const service = createService();
    expect(ids(service)).toEqual(['/']);
    expect(service.activeTabId()).toBe('/');
  });
});
