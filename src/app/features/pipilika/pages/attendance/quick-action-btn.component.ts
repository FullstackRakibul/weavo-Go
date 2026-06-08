import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { LucideAngularModule, Send, Clock, CreditCard, UserCog, Download, RefreshCw, LogIn, LogOut } from 'lucide-angular';
import { LucideIconType } from '../../../../core/models/module.model';

type ActionIcon = 'Send' | 'Clock' | 'CreditCard' | 'UserCog' | 'Download' | 'RefreshCw' | 'LogIn' | 'LogOut';

@Component({
  selector: 'app-pl-quick-action-btn',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [disabled]="disabled"
      (click)="onClick.emit()"
      class="flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-muted/20 transition-all group shadow-sm h-full w-full disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div class="w-8 h-8 rounded-full bg-muted/40 flex items-center justify-center group-hover:bg-primary/10 group-hover:scale-105 transition-all duration-200 border border-border/50">
        <lucide-icon [img]="getIcon()" [size]="14" strokeWidth="1.5" [class.animate-spin]="spinning" class="text-muted-foreground group-hover:text-primary transition-colors"></lucide-icon>
      </div>
      <span class="text-[10px] font-medium text-foreground text-center leading-tight group-hover:text-primary transition-colors line-clamp-1">{{ label }}</span>
    </button>
  `,
})
export class PlQuickActionBtnComponent {
  @Input() icon: ActionIcon = 'Send';
  @Input() label = '';
  @Input() disabled = false;
  @Input() spinning = false;
  @Output() onClick = new EventEmitter<void>();

  readonly SendIcon = Send;
  readonly ClockIcon = Clock;
  readonly CreditCardIcon = CreditCard;
  readonly UserCogIcon = UserCog;
  readonly DownloadIcon = Download;
  readonly RefreshCwIcon = RefreshCw;
  readonly LogInIcon = LogIn;
  readonly LogOutIcon = LogOut;

  getIcon(): LucideIconType {
    const map: Record<ActionIcon, LucideIconType> = {
      Send: this.SendIcon,
      Clock: this.ClockIcon,
      CreditCard: this.CreditCardIcon,
      UserCog: this.UserCogIcon,
      Download: this.DownloadIcon,
      RefreshCw: this.RefreshCwIcon,
      LogIn: this.LogInIcon,
      LogOut: this.LogOutIcon,
    };
    return map[this.icon] ?? this.SendIcon;
  }
}
