import {
  Component, Input, Output, EventEmitter,
  ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, signal, computed
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Check, Bell, Settings, Search, X, Archive,
  BellOff, ShieldCheck, Megaphone, CheckCircle2
} from 'lucide-angular';
import { AppNotification, Announcement } from './types';
import { NotificationItemComponent } from './notification-item.component';

type FilterTab = 'all' | 'unread' | 'actionable' | 'announcements';

function getTimeGroup(timestamp: number): string {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const yesterdayStart = new Date(todayStart.getTime() - 86400000);
  const now = Date.now();
  if (timestamp >= todayStart.getTime()) return 'Today';
  if (timestamp >= yesterdayStart.getTime()) return 'Yesterday';
  if (now - timestamp < 7 * 86400000) return 'This Week';
  return 'Earlier';
}

function groupNotifications(notifications: AppNotification[]): { label: string; items: AppNotification[] }[] {
  const order = ['Today', 'Yesterday', 'This Week', 'Earlier'];
  const groups: Record<string, AppNotification[]> = {};
  for (const n of notifications) {
    const g = getTimeGroup(n.timestamp);
    if (!groups[g]) groups[g] = [];
    groups[g].push(n);
  }
  return order.filter(g => groups[g]?.length).map(label => ({
    label, items: groups[label].sort((a, b) => b.timestamp - a.timestamp)
  }));
}

@Component({
  selector: 'app-notifications-panel',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, NotificationItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div class="fixed inset-0 md:absolute md:inset-auto md:top-full md:right-0 md:mt-2 md:w-96 md:rounded-xl
                  flex flex-col bg-background border border-border shadow-2xl z-100 h-full md:h-auto md:max-h-[calc(100vh-100px)]
                  animate-in fade-in slide-in-from-bottom-3 md:slide-in-from-top-2 duration-200">

        <!-- Header -->
        <div class="shrink-0 border-b border-border/60">
          <div class="flex items-center justify-between px-3 py-2.5 md:px-4 md:py-3">
            <div class="flex items-center gap-2">
              <h2 class="text-xs md:text-sm font-bold tracking-tight text-foreground">Notifications</h2>
              @if (unreadCount() > 0) {
                <span class="text-[9px] md:text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full tabular-nums">
                  {{ unreadCount() }}
                </span>
              }
            </div>
            <div class="flex items-center gap-1">
              <button
                (click)="markAllAsRead()"
                class="text-[10px] md:text-[11px] font-medium text-muted-foreground hover:text-foreground px-2 py-1 rounded-md
                       hover:bg-muted/60 transition-colors md:hidden"
              >
                Mark read
              </button>
              <button
                (click)="onClose.emit()"
                class="p-1 md:hidden text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              >
                <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
              </button>
              <button
                (click)="markAllAsRead()"
                class="hidden md:flex w-7 h-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                <lucide-icon [img]="CheckIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
              <button
                class="hidden md:flex w-7 h-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                <lucide-icon [img]="SettingsIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
            </div>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-1 px-2 py-1.5 md:px-3 md:py-2 bg-muted/20 border-b border-border/40
                     overflow-x-auto [scrollbar-width:none] shrink-0">
            @for (tab of tabs; track tab.key) {
              <button
                (click)="activeFilter = tab.key; filterNotifications()"
                [class]="'text-[11px] md:text-[12px] font-medium px-2.5 py-1 md:px-3 md:py-1.5 rounded-full transition-all shrink-0 cursor-pointer ' +
                  (activeFilter === tab.key
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50')"
              >
                <span class="flex items-center gap-1 leading-snug whitespace-nowrap">
                  @if (tab.key === 'announcements') {
                    <lucide-icon [img]="MegaphoneIcon" class="w-3 h-3"></lucide-icon>
                  }
                  {{ tab.label }}
                  @if (tab.key !== 'announcements' && counts()[tab.key] > 0) {
                    <span class="text-[9px] md:text-[10px] font-semibold tabular-nums">
                      {{ counts()[tab.key] }}
                    </span>
                  }
                  @if (tab.key === 'announcements') {
                    <span class="text-[9px] md:text-[10px] font-semibold">
                      {{ announcements.length }}
                    </span>
                  }
                </span>
              </button>
            }
          </div>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto min-h-0 bg-muted/20">
          @if (activeFilter !== 'announcements') {
            @if (grouped.length === 0) {
              <div class="flex flex-col items-center justify-center py-12 md:py-16 px-6 md:px-8 text-center">
                <div class="w-12 md:w-16 h-12 md:h-16 bg-muted rounded-2xl flex items-center justify-center mb-3 md:mb-4">
                  <lucide-icon [img]="getEmptyIcon()" class="w-6 md:w-8 h-6 md:h-8 opacity-20"></lucide-icon>
                </div>
                <h3 class="text-xs md:text-sm font-semibold text-foreground mb-1">{{ getEmptyTitle() }}</h3>
                <p class="text-[10px] md:text-xs text-muted-foreground max-w-45 leading-relaxed">{{ getEmptyDesc() }}</p>
              </div>
            } @else {
              @for (group of grouped; track group.label) {
                <div class="px-3 md:px-4 py-1 md:py-1.5 bg-muted/50 border-b border-border/50 sticky top-0 z-10">
                  <span class="text-[9px] md:text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {{ group.label === 'Pinned' ? '📌 Pinned' : group.label }}
                  </span>
                </div>
                @for (n of group.items; track n.id) {
                  <app-notification-item
                    [notification]="n"
                    [isExpanded]="expandedId === n.id"
                    (onMarkAsRead)="markAsRead($event)"
                    (onMarkAsUnread)="markAsUnread($event)"
                    (onTogglePin)="togglePin($event)"
                    (onArchive)="archiveNotification($event)"
                    (onDelete)="deleteNotification($event)"
                    (onAction)="handleAction($event.id, $event.action)"
                    (onToggleExpand)="expandedId = expandedId === n.id ? null : n.id"
                  ></app-notification-item>
                }
              }
            }
          } @else {
            <div class="px-3 md:px-4 py-2 md:py-3 bg-indigo-50/50 border-b border-indigo-100 text-[10px] md:text-xs text-indigo-700 flex items-start gap-2">
              <lucide-icon [img]="MegaphoneIcon" class="w-3.5 md:w-4 h-3.5 md:h-4 shrink-0 mt-0.5"></lucide-icon>
              <p class="leading-relaxed">Official announcements from HR, Management, and Administration.</p>
            </div>
            @for (a of announcements; track a.id) {
              <div class="px-3 md:px-4 py-2 md:py-3 border-b border-border/50 hover:bg-accent/50 transition-colors">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex-1 min-w-0">
                    <h4 class="text-xs md:text-sm font-semibold text-foreground">{{ a.title }}</h4>
                    <p class="text-[10px] md:text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">{{ a.content }}</p>
                  </div>
                  <span class="text-[9px] md:text-[10px] text-muted-foreground whitespace-nowrap shrink-0 ml-2">{{ a.date }}</span>
                </div>
                <div class="flex items-center gap-2 mt-1.5 md:mt-2 text-[9px] md:text-[10px] text-muted-foreground">
                  <span>By {{ a.author }}</span>
                  <span class="w-1 h-1 rounded-full bg-muted-foreground/30"></span>
                  <span class="capitalize">{{ a.type }}</span>
                </div>
              </div>
            }
          }
        </div>

        <!-- Footer -->
        @if (activeFilter !== 'announcements') {
          <div class="shrink-0 border-t border-border px-3 md:px-4 py-2 md:py-2.5 flex items-center justify-between bg-muted/30">
            <button class="text-[10px] md:text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors
                          flex items-center gap-1 cursor-pointer">
              <lucide-icon [img]="ArchiveIcon" class="w-3 h-3"></lucide-icon>
              <span class="hidden md:inline">View Archived</span>
              <span class="md:hidden">Archived</span>
            </button>
            <button class="text-[10px] md:text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors
                          flex items-center gap-1 cursor-pointer">
              <lucide-icon [img]="BellOffIcon" class="w-3 h-3"></lucide-icon>
              <span class="hidden md:inline">Mute All</span>
              <span class="md:hidden">Mute</span>
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }
  `]
})
export class NotificationsPanelComponent implements OnInit, OnChanges {
  @Input() isOpen = false;
  @Input() notifications: AppNotification[] = [];
  @Input() announcements: Announcement[] = [];
  @Output() onClose = new EventEmitter<void>();
  @Output() onUnreadCountChange = new EventEmitter<number>();

  private notificationsList: AppNotification[] = [];
  activeFilter: FilterTab = 'all';
  searchQuery = '';
  readonly showSearch = signal(false);
  expandedId: number | null = null;
  grouped: { label: string; items: AppNotification[] }[] = [];

  readonly tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' }, { key: 'unread', label: 'Unread' },
    { key: 'actionable', label: 'Actionable' }, { key: 'announcements', label: 'Announcements' }
  ];

  readonly unreadCount = signal(0);
  readonly counts = signal<Record<string, number>>({ all: 0, unread: 0, actionable: 0, announcements: 0 });

  readonly CheckIcon = Check;
  readonly BellIcon = Bell;
  readonly SettingsIcon = Settings;
  readonly SearchIcon = Search;
  readonly XIcon = X;
  readonly ArchiveIcon = Archive;
  readonly BellOffIcon = BellOff;
  readonly ShieldCheckIcon = ShieldCheck;
  readonly MegaphoneIcon = Megaphone;
  readonly CheckCircle2Icon = CheckCircle2;

  ngOnInit() {
    this.notificationsList = [...this.notifications];
    this.updateCounts();
    this.filterNotifications();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['notifications'] && !changes['notifications'].firstChange) {
      this.notificationsList = [...this.notifications];
      this.updateCounts();
      this.filterNotifications();
    }
  }

  private updateCounts() {
    const active = this.notificationsList.filter(n => !n.archived);
    const c = {
      all: active.length,
      unread: active.filter(n => !n.read).length,
      actionable: active.filter(n => n.actionable && !n.actionTaken).length,
      announcements: this.announcements.length
    };
    this.counts.set(c);
    this.unreadCount.set(c.unread);
    this.onUnreadCountChange.emit(c.unread);
  }

  filterNotifications() {
    let list = this.notificationsList.filter(n => !n.archived);
    if (this.activeFilter === 'unread') list = list.filter(n => !n.read);
    if (this.activeFilter === 'actionable') list = list.filter(n => n.actionable && !n.actionTaken);
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(n =>
        n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q) || n.source?.toLowerCase().includes(q)
      );
    }
    const pinned = list.filter(n => n.pinned);
    const unpinned = list.filter(n => !n.pinned);
    const pinnedGroup = pinned.length ? [{ label: 'Pinned', items: pinned }] : [];
    this.grouped = [...pinnedGroup, ...groupNotifications(unpinned)];
  }

  markAsRead(id: number) { this.mutate(id, n => ({ ...n, read: true })); }
  markAsUnread(id: number) { this.mutate(id, n => ({ ...n, read: false })); }
  togglePin(id: number) { this.mutate(id, n => ({ ...n, pinned: !n.pinned })); }
  archiveNotification(id: number) { this.mutate(id, n => ({ ...n, archived: true, read: true })); }
  deleteNotification(id: number) {
    this.notificationsList = this.notificationsList.filter(n => n.id !== id);
    this.updateCounts(); this.filterNotifications();
  }
  markAllAsRead() {
    this.notificationsList = this.notificationsList.map(n => ({ ...n, read: true }));
    this.updateCounts(); this.filterNotifications();
  }
  handleAction(id: number, action: 'approved' | 'rejected') {
    this.mutate(id, n => ({ ...n, actionTaken: action, read: true }));
    this.expandedId = null;
  }

  private mutate(id: number, fn: (n: AppNotification) => AppNotification) {
    this.notificationsList = this.notificationsList.map(n => n.id === id ? fn(n) : n);
    this.updateCounts(); this.filterNotifications();
  }

  getEmptyIcon() {
    if (this.searchQuery) return this.SearchIcon;
    if (this.activeFilter === 'unread') return this.CheckCircle2Icon;
    if (this.activeFilter === 'actionable') return this.ShieldCheckIcon;
    return this.BellIcon;
  }
  getEmptyTitle(): string {
    if (this.searchQuery) return 'No results found';
    if (this.activeFilter === 'unread') return 'All caught up!';
    if (this.activeFilter === 'actionable') return 'No pending actions';
    return 'No notifications';
  }
  getEmptyDesc(): string {
    if (this.searchQuery) return `No notifications match "${this.searchQuery}".`;
    if (this.activeFilter === 'unread') return 'You have no unread notifications.';
    if (this.activeFilter === 'actionable') return 'All actionable items have been addressed.';
    return "We'll notify you when something needs your attention.";
  }
}
