import { TestBed } from '@angular/core/testing';
import {
  QUICK_ACCESS_COLLAPSED_KEY,
  QuickAccessStateService,
  readQuickAccessCollapsed,
} from './quick-access-state.service';

const create = () => TestBed.inject(QuickAccessStateService);

describe('QuickAccessStateService collapsed state', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('is open when nothing is saved', () => {
    expect(create().collapsed()).toBe(false);
  });

  it('loads a saved collapsed state', () => {
    localStorage.setItem(QUICK_ACCESS_COLLAPSED_KEY, '1');
    expect(create().collapsed()).toBe(true);
  });

  it('is open for an unknown saved value', () => {
    for (const value of ['0', 'true', '', '{broken']) {
      localStorage.setItem(QUICK_ACCESS_COLLAPSED_KEY, value);
      expect(readQuickAccessCollapsed()).toBe(false);
    }
  });

  it('is open when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(create().collapsed()).toBe(false);
  });

  it('saves the toggled state and leaves edit mode', () => {
    const state = create();
    state.setReorderMode(true);
    state.toggleCollapsed();
    expect(state.collapsed()).toBe(true);
    expect(state.reorderMode()).toBe(false);
    expect(localStorage.getItem(QUICK_ACCESS_COLLAPSED_KEY)).toBe('1');
    state.toggleCollapsed();
    expect(localStorage.getItem(QUICK_ACCESS_COLLAPSED_KEY)).toBe('0');
  });

  it('still toggles when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    const state = create();
    state.toggleCollapsed();
    expect(state.collapsed()).toBe(true);
  });
});
