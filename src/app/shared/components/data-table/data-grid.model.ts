import type { LucideIconType } from '../../../core/models/module.model';

/** Any row the grid can render. Keys are addressed by `DataGridColumn.key`. */
export type DataGridRow = Record<string, unknown>;

/** How a cell's value is painted. */
export type DataGridCellKind =
  | 'text'
  | 'avatar' // circular initials + bold primary line + muted secondary line
  | 'stack' // two icon+text lines stacked (e.g. email / phone)
  | 'badge' // rounded outlined badge with optional icon
  | 'dot' // colour-coded dot + label
  | 'date' // calendar icon + DD-MMM-YYYY
  | 'icon-text' // leading icon + text
  | 'pill'; // solid rounded status pill

/** Resolved tone for badge/pill/dot cells. Maps to a token-based colour set. */
export type DataGridTone =
  'blue' | 'orange' | 'purple' | 'green' | 'red' | 'slate' | 'amber' | 'indigo';

export interface DataGridColumn<T extends DataGridRow = DataGridRow> {
  /** Property on the row used for sorting, filtering and default display. */
  readonly key: string;
  /** Uppercase header label. */
  readonly header: string;
  readonly kind?: DataGridCellKind;
  /** Header filter/sort popover. Defaults to true. */
  readonly filterable?: boolean;
  /** Hidden via the settings menu. Defaults to false. */
  readonly hidden?: boolean;
  /** Tailwind width class, e.g. `w-40`. */
  readonly width?: string;
  /** Secondary property for `avatar` / `stack` cells (the muted second line). */
  readonly secondaryKey?: string;
  /** Leading icon for `icon-text`, `date` and `badge` cells. */
  readonly icon?: LucideIconType;
  /** Leading icon for the second line of a `stack` cell. */
  readonly secondaryIcon?: LucideIconType;
  /** Per-icon override for `badge` cells, keyed by the cell's raw value. */
  readonly iconMap?: Readonly<Record<string, LucideIconType>>;
  /** Colour tone per raw value for `badge`, `pill` and `dot` cells. */
  readonly toneMap?: Readonly<Record<string, DataGridTone>>;
  /** Formats the raw value for display. Sorting still uses the raw value. */
  readonly format?: (value: unknown, row: T) => string;
  /** Enables a click-to-copy button on hover for the cell's display value. */
  readonly copyable?: boolean;
}

export type DataGridSortDirection = 'asc' | 'desc';

export interface DataGridSort {
  readonly key: string;
  readonly direction: DataGridSortDirection;
}

/** A row action shown in the `...` dropdown of the ACTIONS column. */
export interface DataGridAction<T extends DataGridRow = DataGridRow> {
  readonly id: string;
  readonly label: string;
  readonly icon: LucideIconType;
  /** Renders the item in the destructive colour. */
  readonly destructive?: boolean;
  readonly run: (row: T) => void;
}

export interface DataGridActionEvent<T extends DataGridRow = DataGridRow> {
  readonly actionId: string;
  readonly row: T;
}

/** Style of the ACTIONS column, toggled from the settings menu. */
export type DataGridActionStyle = 'dropdown' | 'inline';

/** Cell padding scale, toggled from the settings menu. */
export type DataGridDensity = 'normal' | 'compact';
