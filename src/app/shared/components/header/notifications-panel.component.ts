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
      <div class="absolute top-full right-0 mt-2 w-[420px] max-h-[calc(100vh-80px)] rounded-xl border
                  border-gray-200 bg-white shadow-xl z-50 flex flex-col overflow-hidden origin-top-right">

        <!-- Header -->
        <div class="shrink-0 border-b border-gray-200">
          <div class="flex items-center justify-between px-4 py-3">
            <div class="flex items-center gap-2">
              <h2 class="text-[14px] font-semibold tracking-tight text-gray-800">Notifications</h2>
              @if (unreadCount() > 0) {
                <span class="text-[10px] font-semibold text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded-full tabular-nums">
                  {{ unreadCount() }}
                </span>
              }
            </div>
            <div class="flex items-center gap-1">
              <button
                (click)="showSearch.set(!showSearch())"
                [class]="'w-7 h-7 flex items-center justify-center rounded-md transition-colors cursor-pointer ' +
                  (showSearch() ? 'bg-gray-100 text-gray-800' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50')"
              >
                <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
              <button
                (click)="markAllAsRead()"
                class="w-7 h-7 flex items-center justify-center rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <lucide-icon [img]="CheckIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
              <button
                class="w-7 h-7 flex items-center justify-center rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <lucide-icon [img]="SettingsIcon" class="w-3.5 h-3.5"></lucide-icon>
              </button>
            </div>
          </div>

          <!-- Search -->
          @if (showSearch()) {
            <div class="px-4 pb-3">
              <div class="relative">
                <lucide-icon [img]="SearchIcon" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"></lucide-icon>
                <input
                  type="text"
                  [(ngModel)]="searchQuery"
                  (ngModelChange)="filterNotifications()"
                  placeholder="Search notifications..."
                  class="w-full h-8 pl-8 pr-8 text-[13px] bg-gray-50 border border-gray-200 rounded-lg text-gray-800
                         placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-200 transition-all"
                />
                @if (searchQuery) {
                  <button
                    (click)="searchQuery = ''; filterNotifications()"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    <lucide-icon [img]="XIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Tabs -->
          <div class="flex items-center gap-0 px-4 overflow-x-auto">
            @for (tab of tabs; track tab.key) {
              <button
                (click)="activeFilter = tab.key; filterNotifications()"
                [class]="'relative px-3 py-2 text-[12px] font-medium transition-colors shrink-0 cursor-pointer ' +
                  (activeFilter === tab.key ? 'text-gray-800' : 'text-gray-400 hover:text-gray-700')"
              >
                <span class="flex items-center gap-1.5 leading-snug">
                  @if (tab.key === 'announcements') {
                    <lucide-icon [img]="MegaphoneIcon" class="w-3 h-3"></lucide-icon>
                  }
                  {{ tab.label }}
                  @if (tab.key !== 'announcements' && counts()[tab.key] > 0) {
                    <span [class]="'text-[10px] tabular-nums px-1 py-0 rounded leading-snug ' +
                      (activeFilter === tab.key ? 'bg-gray-100 text-gray-700' : 'bg-gray-50 text-gray-400')">
                      {{ counts()[tab.key] }}
                    </span>
                  }
                  @if (tab.key === 'announcements') {
                    <span class="text-[10px] tabular-nums px-1 py-0 rounded leading-snug bg-emerald-100 text-emerald-700">
                      {{ announcements.length }}
                    </span>
                  }
                </span>
                @if (activeFilter === tab.key) {
                  <div class="absolute bottom-0 left-3 right-3 h-[2px] bg-gray-800 rounded-full"></div>
                }
              </button>
            }
          </div>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto min-h-0 bg-gray-50/30 custom-scrollbar">
          @if (activeFilter !== 'announcements') {
            @if (grouped.length === 0) {
              <div class="flex flex-col items-center justify-center py-16 px-8 text-center">
                <div class="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                  <lucide-icon [img]="getEmptyIcon()" class="w-8 h-8 opacity-20"></lucide-icon>
                </div>
                <h3 class="text-sm font-semibold text-gray-700 mb-1">{{ getEmptyTitle() }}</h3>
                <p class="text-xs text-gray-400 max-w-[200px] leading-relaxed">{{ getEmptyDesc() }}</p>
              </div>
            } @else {
              @for (group of grouped; track group.label) {
                <div class="px-4 py-1.5 bg-gray-50 border-b border-gray-100 sticky top-0 z-10">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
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
            <div class="px-4 py-3 bg-indigo-50/50 border-b border-indigo-100 text-xs text-indigo-700 flex items-start gap-2">
              <lucide-icon [img]="MegaphoneIcon" class="w-4 h-4 shrink-0 mt-0.5"></lucide-icon>
              <p class="leading-relaxed">Official announcements from HR, Management, and Administration.</p>
            </div>
            @for (a of announcements; track a.id) {
              <div class="px-4 py-3 border-b border-gray-100 hover:bg-gray-50/60">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h4 class="text-sm font-semibold text-gray-800">{{ a.title }}</h4>
                    <p class="text-xs text-gray-500 mt-1 leading-relaxed">{{ a.content }}</p>
                  </div>
                  <span class="text-[10px] text-gray-400 whitespace-nowrap shrink-0">{{ a.date }}</span>
                </div>
                <div class="flex items-center gap-2 mt-2 text-[10px] text-gray-400">
                  <span>By {{ a.author }}</span>
                  <span class="w-1 h-1 rounded-full bg-gray-300"></span>
                  <span class="capitalize">{{ a.type }}</span>
                </div>
              </div>
            }
          }
        </div>

        <!-- Footer -->
        @if (activeFilter !== 'announcements') {
          <div class="shrink-0 border-t border-gray-200 px-4 py-2.5 flex items-center justify-between bg-gray-50/50">
            <button class="text-[11px] font-medium text-gray-400 hover:text-gray-700 transition-colors flex items-center gap-1.5 cursor-pointer">
              <lucide-icon [img]="ArchiveIcon" class="w-3 h-3"></lucide-icon>
              View Archived
            </button>
            <button class="text-[11px] font-medium text-gray-400 hover:text-gray-700 transition-colors flex items-center gap-1.5 cursor-pointer">
              <lucide-icon [img]="BellOffIcon" class="w-3 h-3"></lucide-icon>
              Mute All
            </button>
          </div>
        }
      </div>
    }
  `,
    styles: [`
    :host { display: contents; }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #d1d5db; }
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
