/**
 * ══════════════════════════════════════════════════════════════════
 * ADMINISTRATION MODULE — Shell Component
 *
 * Pure pass-through shell. No internal navigation bar.
 * Each page within administration is opened as a separate tab
 * via the sidebar navigation.
 *
 * This component can be safely removed without affecting the rest
 * of the application — microservice-style isolation.
 * ══════════════════════════════════════════════════════════════════
 */
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-administration',
  standalone: true,
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col h-full w-full overflow-hidden">
      <div class="flex-1 overflow-hidden">
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`:host { display: block; height: 100%; }`]
})
export class AdministrationComponent {}