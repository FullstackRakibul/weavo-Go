import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Pipilika module shell — a minimal outlet host. All real views are
 * lazy-loaded child routes rendered inside the <router-outlet>.
 */
@Component({
  selector: 'app-pipilika',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet></router-outlet>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PipilikaComponent {}
