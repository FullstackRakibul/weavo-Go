import { CanDeactivateFn } from '@angular/router';

/** A page that may hold unsaved work. */
export interface LeaveAware {
  /** Saves pending work; resolves false to stay on the page. */
  confirmLeave(): Promise<boolean>;
}

/** Saves a waiting template draft before leaving; asks when that save fails. */
export const templatesLeaveGuard: CanDeactivateFn<LeaveAware> = (page) => page.confirmLeave();
