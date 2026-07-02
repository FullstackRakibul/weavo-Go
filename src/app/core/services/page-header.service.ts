/**
 * ══════════════════════════════════════════════════════════════════
 * PAGE HEADER SERVICE
 *
 * Signal-driven service that allows any page component to declare
 * its header metadata (title, description, action buttons, badges).
 *
 * The tab-content component reads these signals to render the
 * dynamic header — zero coupling to individual page logic.
 *
 * Usage in a page component:
 *   ngOnInit()    → pageHeader.setHeader({ title, description, buttons })
 *   ngOnDestroy() → pageHeader.clearHeader()
 * ══════════════════════════════════════════════════════════════════
 */
import { Injectable, signal } from '@angular/core';
import { LucideIconType } from '../models/module.model';

/** Action button rendered in the page header */
export interface HeaderButton {
  /** Button label text */
  label: string;
  /** Click handler — connects header button to page logic */
  action: () => void;
  /** Optional Lucide icon */
  icon?: LucideIconType;
  /** Visual variant: 'primary' | 'secondary' | 'destructive' | 'ghost' */
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  /** Disabled state */
  disabled?: boolean;
}

/** Status badge displayed next to the title */
export interface HeaderBadge {
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}

@Injectable({ providedIn: 'root' })
export class PageHeaderService {
  // ── Signals (read by tab-content header) ───────────────────────
  readonly title = signal<string>('');
  readonly description = signal<string>('');
  readonly breadcrumbs = signal<string[]>([]);
  readonly buttons = signal<HeaderButton[]>([]);
  readonly badge = signal<HeaderBadge | null>(null);

  /**
   * Set all header details at once.
   * Call in ngOnInit() of each page component.
   */
  setHeader(details: {
    title?: string;
    description?: string;
    breadcrumbs?: string[];
    buttons?: HeaderButton[];
    badge?: HeaderBadge | null;
  }): void {
    if (details.title !== undefined) this.title.set(details.title);
    if (details.description !== undefined) this.description.set(details.description);
    if (details.breadcrumbs !== undefined) this.breadcrumbs.set(details.breadcrumbs);
    if (details.buttons !== undefined) this.buttons.set(details.buttons);
    if (details.badge !== undefined) this.badge.set(details.badge);
  }

  /**
   * Clear all header state.
   * Call in ngOnDestroy() of each page component to prevent stale data.
   */
  clearHeader(): void {
    this.title.set('');
    this.description.set('');
    this.breadcrumbs.set([]);
    this.buttons.set([]);
    this.badge.set(null);
  }
}
