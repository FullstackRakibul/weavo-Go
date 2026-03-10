import { Injectable, signal, inject } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';

@Injectable({ providedIn: 'root' })
export class ResponsiveService {
  private breakpointObserver = inject(BreakpointObserver);

  readonly isMobile = signal(false);
  readonly isTablet = signal(false);
  readonly isDesktop = signal(true);

  // Breakpoints (matching Tailwind defaults)
  private readonly MOBILE_BREAKPOINT = '(max-width: 767.98px)';   // below md
  private readonly TABLET_BREAKPOINT = '(min-width: 768px) and (max-width: 1023.98px)'; // md to lg
  private readonly DESKTOP_BREAKPOINT = '(min-width: 1024px)';    // lg and above

  constructor() {
    this.breakpointObserver.observe([
      this.MOBILE_BREAKPOINT,
      this.TABLET_BREAKPOINT,
      this.DESKTOP_BREAKPOINT,
    ]).subscribe(result => {
      this.isMobile.set(result.breakpoints[this.MOBILE_BREAKPOINT] ?? false);
      this.isTablet.set(result.breakpoints[this.TABLET_BREAKPOINT] ?? false);
      this.isDesktop.set(result.breakpoints[this.DESKTOP_BREAKPOINT] ?? true);
    });
  }
}