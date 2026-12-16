import { Calendar } from 'lucide-angular';
import { NavItem } from '../../../core/models/module.model';
import { availableQuickActions, moveItem, restoreQuickActions } from './quick-actions';

const item = (id: string): NavItem => ({ id, label: id, icon: Calendar });

describe('availableQuickActions', () => {
  it('offers a default shortcut again after the user removed it', () => {
    const defaults = [item('a'), item('b')];
    const result = availableQuickActions([item('a')], defaults, [item('x')]);
    expect(result.map((i) => i.id)).toEqual(['b', 'x']);
  });

  it('never offers a shortcut that is already in the list', () => {
    const result = availableQuickActions([item('a'), item('x')], [item('a')], [item('x')]);
    expect(result).toEqual([]);
  });

  it('lists an id once when it is both a default and an extra', () => {
    const result = availableQuickActions([], [item('a')], [item('a'), item('b')]);
    expect(result.map((i) => i.id)).toEqual(['a', 'b']);
  });
});

describe('moveItem', () => {
  it('moves an item forward and backward', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  it('returns the same array for no-op or invalid moves', () => {
    const list = ['a', 'b'];
    expect(moveItem(list, 1, 1)).toBe(list);
    expect(moveItem(list, -1, 0)).toBe(list);
    expect(moveItem(list, 0, 2)).toBe(list);
    expect(moveItem(list, Number.NaN, 0)).toBe(list);
  });
});

describe('restoreQuickActions', () => {
  const catalog = [{ id: 'hcm/attendance' }, { id: 'approvals' }, { id: 'todo' }, { id: 'help' }];
  const defaults = catalog.slice(0, 3);
  const fixed = ['hcm/attendance', 'approvals'];
  const ids = (items: { id: string }[]) => items.map((i) => i.id);

  it('keeps the saved order', () => {
    expect(ids(restoreQuickActions(['approvals', 'help', 'hcm/attendance'], catalog, defaults, fixed)))
      .toEqual(['approvals', 'help', 'hcm/attendance']);
  });

  it('drops unknown and duplicate ids', () => {
    expect(ids(restoreQuickActions(['todo', 'gone', 'todo', 'approvals', 'hcm/attendance'], catalog, defaults, fixed)))
      .toEqual(['todo', 'approvals', 'hcm/attendance']);
  });

  it('puts missing fixed shortcuts back at the front', () => {
    expect(ids(restoreQuickActions(['help'], catalog, defaults, fixed)))
      .toEqual(['hcm/attendance', 'approvals', 'help']);
  });

  it('falls back to the defaults for missing or invalid data', () => {
    for (const bad of [null, undefined, 'todo', { a: 1 }, [1, 2]]) {
      expect(ids(restoreQuickActions(bad, catalog, defaults, fixed))).toEqual(ids(defaults));
    }
  });
});
