import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGridComponent } from './data-grid.component';
import type { DataGridColumn, DataGridRow } from './data-grid.model';

interface Row extends DataGridRow {
  id: string;
  name: string;
  dept: string;
  joined: Date;
}

const COLUMNS: readonly DataGridColumn<Row>[] = [
  { key: 'id', header: 'ID' },
  { key: 'name', header: 'Name' },
  { key: 'dept', header: 'Department' },
  { key: 'joined', header: 'Joined', kind: 'date' },
];

function makeRows(count: number): Row[] {
  const depts = ['Production', 'Finance', 'HR'];
  return Array.from({ length: count }, (_, i) => ({
    id: `EMP-${1000 + i}`,
    name: `Person ${i}`,
    dept: depts[i % depts.length],
    joined: new Date(2023, i % 12, 1),
  }));
}

describe('DataGridComponent', () => {
  let fixture: ComponentFixture<DataGridComponent<Row>>;
  let grid: DataGridComponent<Row>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataGridComponent] });
    fixture = TestBed.createComponent<DataGridComponent<Row>>(DataGridComponent<Row>);
    grid = fixture.componentInstance;
    fixture.componentRef.setInput('rows', makeRows(30));
    fixture.componentRef.setInput('columns', COLUMNS);
    fixture.componentRef.setInput('pageSize', 12);
    fixture.detectChanges();
  });

  it('paginates rows and reports the visible range', () => {
    expect(grid.pagedRows().length).toBe(12);
    expect(grid.total()).toBe(30);
    expect(grid.pageCount()).toBe(3);
    expect(grid.rangeStart()).toBe(1);
    expect(grid.rangeEnd()).toBe(12);

    grid.goToPage(3);
    expect(grid.pagedRows().length).toBe(6);
    expect(grid.rangeStart()).toBe(25);
    expect(grid.rangeEnd()).toBe(30);
  });

  it('clamps the page beyond the last one', () => {
    grid.goToPage(99);
    expect(grid.currentPage()).toBe(3);
  });

  it('filters by global search across all columns', () => {
    grid.onSearch('Finance');
    expect(grid.total()).toBe(10);
    expect(grid.sorted().every((r) => r.dept === 'Finance')).toBe(true);
  });

  it('resets to the first page when searching', () => {
    grid.goToPage(3);
    grid.onSearch('Person 1');
    expect(grid.currentPage()).toBe(1);
  });

  it('applies a column value filter and clears it when empty', () => {
    grid.applyColumnFilter('dept', new Set(['HR']));
    expect(grid.total()).toBe(10);
    expect(grid.isFilterActive('dept')).toBe(true);

    grid.applyColumnFilter('dept', new Set());
    expect(grid.total()).toBe(30);
    expect(grid.isFilterActive('dept')).toBe(false);
  });

  it('lists unique display values for a column filter', () => {
    const options = grid.optionsFor(COLUMNS[2]);
    expect([...options]).toEqual(['Finance', 'HR', 'Production']);
  });

  it('sorts ascending and descending on a column', () => {
    grid.applySort('name', 'desc');
    expect(grid.sorted()[0].name).toBe('Person 29');

    grid.applySort('name', 'asc');
    expect(grid.sorted()[0].name).toBe('Person 0');
  });

  it('sorts dates chronologically rather than as text', () => {
    grid.applySort('joined', 'asc');
    const dates = grid.sorted().map((r) => r.joined.getTime());
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
  });

  it('formats date cells as DD-Mon-YYYY', () => {
    const row = grid.pagedRows()[0];
    expect(grid.display(row, COLUMNS[3])).toBe('01-Jan-2023');
  });

  it('toggles selection for a single row', () => {
    const row = grid.pagedRows()[0];
    grid.toggleRow(row);
    expect(grid.isRowSelected(row)).toBe(true);
    grid.toggleRow(row);
    expect(grid.isRowSelected(row)).toBe(false);
  });

  it('selects and clears every row on the current page', () => {
    grid.togglePageSelection();
    expect(grid.allOnPageSelected()).toBe(true);
    expect(grid.selectedKeys().size).toBe(12);

    grid.togglePageSelection();
    expect(grid.allOnPageSelected()).toBe(false);
    expect(grid.selectedKeys().size).toBe(0);
  });

  it('hides and restores a column', () => {
    const event = new MouseEvent('click');
    grid.toggleColumn('dept', event);
    expect(grid.visibleColumns().map((c) => c.key)).not.toContain('dept');

    grid.toggleColumn('dept', event);
    expect(grid.visibleColumns().map((c) => c.key)).toContain('dept');
  });

  it('defaults to compact density', () => {
    expect(grid.density()).toBe('compact');
    expect(grid.headPadding()).toBe('px-2.5 py-2');
    expect(grid.cellPadding()).toBe('px-2.5 py-1.5');
  });

  it('switches cell padding with the density setting', () => {
    grid.density.set('normal');
    expect(grid.headPadding()).toBe('px-3.5 py-3');
    expect(grid.cellPadding()).toBe('px-3.5 py-2.5');

    grid.density.set('compact');
    expect(grid.headPadding()).toBe('px-2.5 py-2');
    expect(grid.cellPadding()).toBe('px-2.5 py-1.5');
  });

  describe('fullscreen', () => {
    it('portals the grid to the body and restores it on exit', () => {
      const root = fixture.nativeElement.firstElementChild as HTMLElement;
      const originalParent = root.parentElement;

      grid.toggleFullscreen();
      expect(grid.isFullscreen()).toBe(true);
      // Escaping the page's stacking context is the whole point of the portal.
      expect(root.parentElement).toBe(document.body);

      grid.toggleFullscreen();
      expect(grid.isFullscreen()).toBe(false);
      expect(root.parentElement).toBe(originalParent);
    });

    it('locks body scroll only while fullscreen', () => {
      grid.toggleFullscreen();
      expect(document.body.classList.contains('overflow-hidden')).toBe(true);

      grid.toggleFullscreen();
      expect(document.body.classList.contains('overflow-hidden')).toBe(false);
    });

    it('leaves fullscreen on escape', () => {
      grid.toggleFullscreen();
      grid.onEscape();
      expect(grid.isFullscreen()).toBe(false);
    });

    it('closes an open popover before leaving fullscreen', () => {
      grid.toggleFullscreen();
      grid.showSettings.set(true);

      grid.onEscape();
      // First escape dismisses the popover, not the fullscreen view.
      expect(grid.showSettings()).toBe(false);
      expect(grid.isFullscreen()).toBe(true);

      grid.onEscape();
      expect(grid.isFullscreen()).toBe(false);
    });

    it('does not strand the portalled node when destroyed', () => {
      grid.toggleFullscreen();
      fixture.destroy();

      expect(document.body.querySelector('table')).toBeNull();
      expect(document.body.classList.contains('overflow-hidden')).toBe(false);
    });
  });

  it('copies a cell value and flashes confirmation', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    await grid.copyText('EMP-1000', new MouseEvent('click'));

    expect(writeText).toHaveBeenCalledWith('EMP-1000');
    expect(grid.copiedValue()).toBe('EMP-1000');

    vi.unstubAllGlobals();
  });

  it('leaves the copied marker unset when the clipboard rejects', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });

    await grid.copyText('EMP-1000', new MouseEvent('click'));

    expect(grid.copiedValue()).toBeNull();
    vi.unstubAllGlobals();
  });

  describe('server-side paging', () => {
    beforeEach(() => {
      // One 12-row slice standing in for a much larger server-side set.
      fixture.componentRef.setInput('rows', makeRows(12));
      fixture.componentRef.setInput('serverTotal', 172523);
      fixture.componentRef.setInput('serverPage', 4);
      fixture.detectChanges();
    });

    it('reports the server total rather than the loaded row count', () => {
      expect(grid.total()).toBe(172523);
      expect(grid.pageCount()).toBe(14377);
    });

    it('renders the supplied rows without slicing them again', () => {
      expect(grid.pagedRows().length).toBe(12);
    });

    it('computes the range from the server page offset', () => {
      expect(grid.rangeStart()).toBe(37);
      expect(grid.rangeEnd()).toBe(48);
    });

    it('emits pageChange instead of paging locally', () => {
      const emitted: number[] = [];
      grid.pageChange.subscribe((page) => emitted.push(page));

      grid.goToPage(5);

      expect(emitted).toEqual([5]);
      // Local page state stays untouched; the host owns it.
      expect(grid.currentPage()).toBe(4);
    });

    it('does not emit when asked for the page already shown', () => {
      const emitted: number[] = [];
      grid.pageChange.subscribe((page) => emitted.push(page));

      grid.goToPage(4);

      expect(emitted).toEqual([]);
    });

    it('clamps an out-of-range page before emitting', () => {
      const emitted: number[] = [];
      grid.pageChange.subscribe((page) => emitted.push(page));

      grid.goToPage(999999);

      expect(emitted).toEqual([14377]);
    });
  });

  it('keeps the page in range after filtering strands it', () => {
    grid.goToPage(3);
    grid.applyColumnFilter('dept', new Set(['HR']));
    expect(grid.currentPage()).toBe(1);
    expect(grid.pagedRows().length).toBe(10);
  });
});
