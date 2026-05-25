import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import {
  LucideAngularModule, MailOpen, Bell, Pin, PinOff, Archive, Trash2,
  ThumbsUp, ThumbsDown, Eye, MoreHorizontal, CheckCircle2, XCircle,
  Package, ClipboardCheck, Users, DollarSign, Truck, Settings
} from 'lucide-angular';
import { AppNotification } from './types';

@Component({
  selector: 'app-notification-item',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [class]="'relative group border-b border-border transition-colors cursor-pointer ' +
        (!notification.read ? 'bg-blue-50/40 dark:bg-blue-200/20' : 'bg-background hover:bg-accent/30')"
      (click)="onItemClick()"
    >
      <!-- Unread indicator -->
      @if (!notification.read) {
        <div [class]="'absolute left-0 top-0 bottom-0 w-0.5 ' + getTypeIndicator(notification.type)"></div>
      }

      <div class="px-3 py-2.5 md:px-4 md:py-3">
        <div class="flex items-start gap-2 md:gap-3">
          <!-- Icon -->
          <div [class]="'mt-0.5 w-7 md:w-8 h-7 md:h-8 rounded-lg flex items-center justify-center shrink-0 ' + getIconBg(notification)">
            <lucide-icon [img]="getTypeIcon(notification)" [class]="getTypeIconClass(notification)"></lucide-icon>
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-1.5 md:gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1 flex-wrap">
                  <p [class]="'text-xs md:text-[13px] font-semibold truncate ' + (!notification.read ? 'text-foreground' : 'text-foreground/70')">
                    {{ notification.title }}
                  </p>
                  @if (notification.pinned) {
                    <lucide-icon [img]="PinIcon" class="w-3 h-3 text-amber-500 shrink-0"></lucide-icon>
                  }
                </div>
                <div class="text-[9px] md:text-[10px] text-muted-foreground/70 flex items-center gap-1.5 mt-0.5 leading-snug">
                  @if (notification.source) {
                    <span class="font-medium">{{ notification.source }}</span>
                  }
                  <span class="whitespace-nowrap">{{ notification.time }}</span>
                </div>
              </div>
              <button
                (click)="$event.stopPropagation(); onToggleExpand.emit()"
                class="flex-none w-6 h-6 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100
                       text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer"
              >
                <lucide-icon [img]="MoreHorizontalIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
            </div>

            <p class="text-[10px] md:text-[12px] text-muted-foreground/90 mt-1 line-clamp-2 leading-relaxed">
              {{ notification.description }}
            </p>

            <!-- Action Taken Badge -->
            @if (notification.actionTaken) {
              <div class="mt-1.5 md:mt-2">
                <span [class]="'inline-flex items-center gap-1 text-[9px] md:text-[10px] font-semibold px-2 py-0.5 rounded-full leading-snug ' +
                  (notification.actionTaken === 'approved'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-rose-100 text-rose-700')">
                  <lucide-icon [img]="notification.actionTaken === 'approved' ? CheckCircle2Icon : XCircleIcon" class="w-3 h-3"></lucide-icon>
                  {{ notification.actionTaken === 'approved' ? 'Approved' : 'Rejected' }}
                </span>
              </div>
            }

            <!-- Approval Action Buttons -->
            @if (notification.actionable && !notification.actionTaken) {
              <div class="grid grid-cols-2 md:flex md:items-center gap-1.5 md:gap-2 mt-1.5 md:mt-2.5">
                <button
                  (click)="$event.stopPropagation(); onAction.emit({ id: notification.id, action: 'approved' })"
                  class="h-6 md:h-7 px-2 md:px-3 text-[10px] md:text-[11px] font-semibold bg-primary text-primary-foreground rounded-md
                         hover:bg-primary/90 transition-all flex items-center justify-center md:justify-start gap-1 leading-snug cursor-pointer active:scale-95"
                >
                  <lucide-icon [img]="ThumbsUpIcon" class="w-3 h-3"></lucide-icon>
                  <span class="md:inline">Approve</span>
                </button>
                <button
                  (click)="$event.stopPropagation(); onAction.emit({ id: notification.id, action: 'rejected' })"
                  class="h-6 md:h-7 px-2 md:px-3 text-[10px] md:text-[11px] font-semibold bg-background text-foreground border border-border rounded-md
                         hover:bg-accent transition-all flex items-center justify-center md:justify-start gap-1 leading-snug cursor-pointer active:scale-95"
                >
                  <lucide-icon [img]="ThumbsDownIcon" class="w-3 h-3"></lucide-icon>
                  <span class="md:inline">Reject</span>
                </button>
                <button
                  (click)="$event.stopPropagation()"
                  class="col-span-2 md:col-span-1 h-6 md:h-7 px-2 md:px-2.5 text-[10px] md:text-[11px] font-medium text-muted-foreground border border-border rounded-md
                         hover:bg-accent hover:text-foreground transition-all flex items-center justify-center md:justify-start gap-1 leading-snug cursor-pointer"
                >
                  <lucide-icon [img]="EyeIcon" class="w-3 h-3"></lucide-icon>
                  <span class="md:inline">View</span>
                </button>
              </div>
            }
          </div>
        </div>

        <!-- Expanded Quick Actions -->
        @if (isExpanded) {
          <div class="mt-2 md:mt-2.5 ml-7 md:ml-11 flex items-center gap-1 flex-wrap">
            @if (!notification.read) {
              <button
                (click)="$event.stopPropagation(); onMarkAsRead.emit(notification.id)"
                class="h-5 md:h-6 px-1.5 md:px-2 text-[9px] md:text-[10px] font-medium rounded-md border border-border
                       text-muted-foreground hover:text-foreground hover:bg-accent transition-all flex items-center gap-1 cursor-pointer"
              >
                <lucide-icon [img]="MailOpenIcon" class="w-3 h-3"></lucide-icon>
                <span class="hidden md:inline">Mark as read</span>
                <span class="md:hidden">Read</span>
              </button>
            } @else {
              <button
                (click)="$event.stopPropagation(); onMarkAsUnread.emit(notification.id)"
                class="h-5 md:h-6 px-1.5 md:px-2 text-[9px] md:text-[10px] font-medium rounded-md border border-border
                       text-muted-foreground hover:text-foreground hover:bg-accent transition-all flex items-center gap-1 cursor-pointer"
              >
                <lucide-icon [img]="BellIcon" class="w-3 h-3"></lucide-icon>
                <span class="hidden md:inline">Mark as unread</span>
                <span class="md:hidden">Unread</span>
              </button>
            }
            <button
              (click)="$event.stopPropagation(); onTogglePin.emit(notification.id)"
              class="h-5 md:h-6 px-1.5 md:px-2 text-[9px] md:text-[10px] font-medium rounded-md border border-border
                     text-muted-foreground hover:text-foreground hover:bg-accent transition-all flex items-center gap-1 cursor-pointer"
            >
              <lucide-icon [img]="notification.pinned ? PinOffIcon : PinIcon" class="w-3 h-3"></lucide-icon>
              {{ notification.pinned ? 'Unpin' : 'Pin' }}
            </button>
            <button
              (click)="$event.stopPropagation(); onArchive.emit(notification.id)"
              class="h-5 md:h-6 px-1.5 md:px-2 text-[9px] md:text-[10px] font-medium rounded-md border border-border
                     text-muted-foreground hover:text-foreground hover:bg-accent transition-all flex items-center gap-1 cursor-pointer"
            >
              <lucide-icon [img]="ArchiveIcon" class="w-3 h-3"></lucide-icon>
              Archive
            </button>
            <button
              (click)="$event.stopPropagation(); onDelete.emit(notification.id)"
              class="h-5 md:h-6 px-1.5 md:px-2 text-[9px] md:text-[10px] font-medium rounded-md border border-rose-200
                     text-rose-600 hover:bg-rose-50 transition-all flex items-center gap-1 cursor-pointer"
            >
              <lucide-icon [img]="Trash2Icon" class="w-3 h-3"></lucide-icon>
              Remove
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`:host { display: block; }`]
})
export class NotificationItemComponent {
  @Input() notification!: AppNotification;
  @Input() isExpanded = false;
  @Output() onMarkAsRead = new EventEmitter<number>();
  @Output() onMarkAsUnread = new EventEmitter<number>();
  @Output() onTogglePin = new EventEmitter<number>();
  @Output() onArchive = new EventEmitter<number>();
  @Output() onDelete = new EventEmitter<number>();
  @Output() onAction = new EventEmitter<{ id: number; action: 'approved' | 'rejected' }>();
  @Output() onToggleExpand = new EventEmitter<void>();

  readonly MailOpenIcon = MailOpen;
  readonly BellIcon = Bell;
  readonly PinIcon = Pin;
  readonly PinOffIcon = PinOff;
  readonly ArchiveIcon = Archive;
  readonly Trash2Icon = Trash2;
  readonly ThumbsUpIcon = ThumbsUp;
  readonly ThumbsDownIcon = ThumbsDown;
  readonly EyeIcon = Eye;
  readonly MoreHorizontalIcon = MoreHorizontal;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly XCircleIcon = XCircle;

  onItemClick() {
    if (!this.notification.read) {
      this.onMarkAsRead.emit(this.notification.id);
    }
  }

  getTypeIcon(n: AppNotification): any {
    if (n.actionTaken === 'approved') return CheckCircle2;
    if (n.actionTaken === 'rejected') return XCircle;
    const map: Record<string, any> = {
      order: Package, quality: ClipboardCheck, hr: Users,
      inventory: Package, system: Settings, finance: DollarSign, shipping: Truck
    };
    return map[n.category] || Bell;
  }

  getTypeIconClass(n: AppNotification): string {
    if (n.actionTaken === 'approved') return 'w-4 h-4 text-emerald-500';
    if (n.actionTaken === 'rejected') return 'w-4 h-4 text-rose-500';
    const map: Record<string, string> = {
      order: 'text-blue-600', quality: 'text-amber-600', hr: 'text-violet-600',
      inventory: 'text-rose-600', system: 'text-gray-500', finance: 'text-emerald-600', shipping: 'text-cyan-600'
    };
    return `w-4 h-4 ${map[n.category] || 'text-blue-500'}`;
  }

  getTypeIndicator(type: string): string {
    const map: Record<string, string> = {
      warning: 'bg-amber-500', error: 'bg-rose-500', success: 'bg-emerald-500', approval: 'bg-violet-500'
    };
    return map[type] || 'bg-blue-500';
  }

  getIconBg(n: AppNotification): string {
    if (n.actionTaken === 'approved') return 'bg-emerald-50';
    if (n.actionTaken === 'rejected') return 'bg-rose-50';
    const map: Record<string, string> = {
      warning: 'bg-amber-50', error: 'bg-rose-50', success: 'bg-emerald-50', approval: 'bg-violet-50'
    };
    return map[n.type] || 'bg-blue-50';
  }
}
