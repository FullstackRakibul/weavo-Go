import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucideAngularModule, ShieldOff } from 'lucide-angular';
import { UI } from '../ui/mc-ui';

@Component({
  selector: 'app-mail-no-access',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="ui.card + ' flex items-start gap-3 p-6'">
      <lucide-icon [img]="Icon" class="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
      <div class="space-y-1">
        <h3 class="text-sm font-semibold text-foreground">You don't have access to Mail Console.</h3>
        <p class="text-xs text-muted-foreground">
          It issues credentials that can send company mail, so only administrators can open it. Ask
          IT for access.
        </p>
      </div>
    </div>
  `,
})
export class MailNoAccessComponent {
  protected readonly ui = UI;
  protected readonly Icon = ShieldOff;
}
