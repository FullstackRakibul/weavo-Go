import { Injectable, signal, computed } from '@angular/core';

export interface HeaderButton {
  label: string;
  action: () => void;
}

@Injectable({ providedIn: 'root' })
export class PageHeaderService {
  // Header details
  readonly title = signal<string>('');
  readonly description = signal<string>('');
  readonly breadcrumb = signal<string[]>([]);
  readonly buttons = signal<HeaderButton[]>([]);

  /** Set all header details at once */
  setHeader(details: {
    title?: string;
    description?: string;
    breadcrumb?: string[];
    buttons?: HeaderButton[];
  }) {
    if (details.title !== undefined) this.title.set(details.title);
    if (details.description !== undefined) this.description.set(details.description);
    if (details.breadcrumb !== undefined) this.breadcrumb.set(details.breadcrumb);
    if (details.buttons !== undefined) this.buttons.set(details.buttons);
  }

  /** Convenience getters */
  getHeader() {
    return {
      title: this.title(),
      description: this.description(),
      breadcrumb: this.breadcrumb(),
      buttons: this.buttons()
    };
  }
}
