import {
    Component, Input, Output, EventEmitter, ViewChild, ElementRef,
    ChangeDetectionStrategy, OnInit, OnChanges, SimpleChanges, AfterViewChecked
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    LucideAngularModule, Search, Send, Paperclip, Mic, X,
    User, AlertCircle, CheckCircle2, ArrowLeft, ShieldAlert
} from 'lucide-angular';
import { IssueTopic, Comment } from './types';

@Component({
    selector: 'app-messages-panel',
    standalone: true,
    imports: [FormsModule, LucideAngularModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    <!-- Backdrop -->
    @if (isOpen) {
      <div class="fixed inset-0 bg-black/20 backdrop-blur-sm z-[40]" (click)="onClose.emit()"></div>
    }

    <!-- Drawer -->
    @if (isOpen) {
      <div class="fixed inset-y-0 right-0 w-[450px] max-w-full flex flex-col bg-white shadow-2xl z-[45]
                  border-l border-gray-200">

        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50/60 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center">
              <lucide-icon [img]="ShieldAlertIcon" class="w-5 h-5 text-indigo-600"></lucide-icon>
            </div>
            <div>
              <h2 class="text-sm font-bold tracking-tight text-gray-800">Resolution Board</h2>
              <p class="text-[10px] text-gray-400">Order Exceptions & Holds</p>
            </div>
          </div>
          <button (click)="onClose.emit()"
            class="p-2 text-gray-400 hover:bg-red-50 hover:text-red-500 rounded-full transition-colors cursor-pointer">
            <lucide-icon [img]="XIcon" class="w-5 h-5"></lucide-icon>
          </button>
        </div>

        <!-- Main Content -->
        <div class="flex-1 relative overflow-hidden bg-white">

          <!-- LIST VIEW -->
          <div [class]="'absolute inset-0 flex flex-col transition-all duration-300 ' +
            (activeIssue ? '-translate-x-1/4 opacity-0 pointer-events-none' : 'translate-x-0 opacity-100')">

            <!-- Tabs & Search -->
            <div class="p-3 border-b border-gray-100 bg-white space-y-3">
              <div class="flex p-1 bg-gray-100 rounded-lg">
                <button (click)="filter = 'active'; filterIssues()"
                  [class]="'flex-1 text-xs font-medium py-1.5 rounded-md transition-all cursor-pointer ' +
                    (filter === 'active' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-400 hover:text-gray-700')">Active Holds</button>
                <button (click)="filter = 'resolved'; filterIssues()"
                  [class]="'flex-1 text-xs font-medium py-1.5 rounded-md transition-all cursor-pointer ' +
                    (filter === 'resolved' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-400 hover:text-gray-700')">Resolved</button>
              </div>
              <div class="relative group">
                <lucide-icon [img]="SearchIcon"
                  class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"></lucide-icon>
                <input type="text" [(ngModel)]="searchText" (ngModelChange)="filterIssues()"
                  placeholder="Search Order ID or Issue..."
                  class="w-full h-9 pl-10 pr-4 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800
                         placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-200" />
              </div>
            </div>

            <!-- Issue List -->
            <div class="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
              @if (filteredIssues.length > 0) {
                @for (issue of filteredIssues; track issue.id) {
                  <div (click)="activeIssue = issue"
                    [class]="'group flex flex-col gap-2 p-3 rounded-xl border border-gray-100 cursor-pointer transition-all hover:border-indigo-200 hover:shadow-sm ' +
                      (issue.unread ? 'bg-gray-50/50' : 'bg-white')">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-[10px] font-medium text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200">
                          {{ issue.orderId }}
                        </span>
                        <span [class]="'text-[10px] px-1.5 py-0.5 rounded-full border font-medium ' + getPriorityColor(issue.priority)">
                          {{ issue.priority.toUpperCase() }}
                        </span>
                      </div>
                      <span class="text-[10px] text-gray-400">{{ issue.lastUpdate }}</span>
                    </div>
                    <div>
                      <h4 [class]="'text-sm font-semibold text-gray-800 mb-0.5 ' + (issue.unread ? 'text-indigo-600' : '')">
                        {{ issue.title }}
                      </h4>
                      <div class="flex items-center gap-1.5 text-xs text-gray-400">
                        <lucide-icon [img]="UserIcon" class="w-3 h-3"></lucide-icon>
                        <span>{{ issue.department }}</span>
                        <span>•</span>
                        <span class="truncate max-w-[180px]">
                          {{ issue.comments[issue.comments.length - 1]?.content }}
                        </span>
                      </div>
                    </div>
                  </div>
                }
              } @else {
                <div class="flex flex-col items-center justify-center h-40 text-gray-400">
                  <lucide-icon [img]="CheckCircle2Icon" class="w-8 h-8 mb-2 opacity-20"></lucide-icon>
                  <p class="text-xs">No {{ filter }} issues found</p>
                </div>
              }
            </div>
          </div>

          <!-- DETAIL VIEW -->
          <div [class]="'absolute inset-0 flex flex-col bg-gray-100 transition-all duration-300 z-20 ' +
            (activeIssue ? 'translate-x-0' : 'translate-x-full')">

            <!-- Detail Header -->
            <div class="h-[60px] bg-white border-b border-gray-200 flex items-center px-3 shadow-sm shrink-0 z-30 justify-between">
              <div class="flex items-center gap-2 overflow-hidden">
                <button (click)="activeIssue = null"
                  class="p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 rounded-full transition-colors cursor-pointer">
                  <lucide-icon [img]="ArrowLeftIcon" class="w-5 h-5"></lucide-icon>
                </button>
                <div class="flex flex-col min-w-0">
                  <div class="flex items-center gap-2">
                    <h4 class="text-sm font-bold text-gray-800 truncate">{{ activeIssue?.orderId }}</h4>
                    <span [class]="'text-[9px] px-1.5 py-0.5 rounded-full border font-bold uppercase ' +
                      (activeIssue?.status === 'active' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200')">
                      {{ activeIssue?.status === 'active' ? 'ON HOLD' : 'RESOLVED' }}
                    </span>
                  </div>
                  <p class="text-[11px] text-gray-400 truncate">{{ activeIssue?.title }}</p>
                </div>
              </div>
              @if (activeIssue?.status === 'active') {
                <button (click)="handleResolveIssue()"
                  class="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs
                         font-medium rounded-full shadow-sm transition-all cursor-pointer active:scale-95">
                  <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                  <span>Resolve</span>
                </button>
              }
            </div>

            <!-- Chat Area -->
            <div class="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              <div class="flex justify-center my-4">
                <div class="bg-white text-[10px] px-4 py-2 rounded-lg shadow-sm text-center border border-gray-200 max-w-[80%]">
                  <p class="font-medium text-gray-700 mb-1">Topic: {{ activeIssue?.title }}</p>
                  <p class="text-gray-400">Order halted by {{ activeIssue?.department }}. All communication is recorded here.</p>
                </div>
              </div>

              @for (comment of activeIssue?.comments; track comment.id) {
                @if (comment.role === 'system') {
                  <div class="flex justify-center my-4">
                    <span class="bg-amber-50 text-amber-700 text-[10px] px-2 py-1 rounded border border-amber-200 font-medium flex items-center gap-1.5">
                      <lucide-icon [img]="AlertCircleIcon" class="w-3 h-3"></lucide-icon>
                      {{ comment.content }}
                    </span>
                  </div>
                } @else {
                  <div [class]="'flex flex-col max-w-[85%] group ' +
                    (comment.author === 'You' ? 'items-end self-end ml-auto' : 'items-start self-start')">
                    @if (comment.author !== 'You') {
                      <span class="text-[10px] text-gray-400 ml-1 mb-1">{{ comment.author }}</span>
                    }
                    <div [class]="'px-3 py-2 rounded-xl text-sm shadow-sm relative border ' +
                      (comment.author === 'You'
                        ? 'bg-emerald-50 rounded-tr-none text-gray-800 border-emerald-100'
                        : 'bg-white rounded-tl-none text-gray-800 border-gray-200')">
                      {{ comment.content }}
                      <div class="flex justify-end items-center gap-1 mt-1 select-none">
                        <span class="text-[10px] opacity-60">{{ comment.timestamp }}</span>
                        @if (comment.author === 'You') {
                          <lucide-icon [img]="CheckCircle2Icon" class="w-3 h-3 text-blue-500 opacity-80"></lucide-icon>
                        }
                      </div>
                    </div>
                  </div>
                }
              }
              <div #messagesEndRef></div>
            </div>

            <!-- Input Area -->
            @if (activeIssue?.status === 'active') {
              <div class="min-h-[60px] bg-white border-t border-gray-200 px-3 py-3 flex items-end gap-2 shrink-0 z-30">
                <button class="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 rounded-full mb-0.5 transition-colors cursor-pointer">
                  <lucide-icon [img]="PaperclipIcon" class="w-5 h-5"></lucide-icon>
                </button>
                <div class="flex-1 bg-gray-50 rounded-2xl min-h-[40px] px-4 py-2 flex items-center border border-gray-200 focus-within:border-indigo-200">
                  <input type="text" [(ngModel)]="inputText" (keydown.enter)="handleSendMessage()"
                    placeholder="Type a reply or updates..."
                    class="w-full bg-transparent border-none focus:ring-0 p-0 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none" />
                </div>
                @if (inputText) {
                  <button (click)="handleSendMessage()"
                    class="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-md mb-0.5
                           transition-all hover:scale-105 cursor-pointer active:scale-95">
                    <lucide-icon [img]="SendIcon" class="w-4 h-4"></lucide-icon>
                  </button>
                } @else {
                  <button class="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-400 hover:text-gray-700 rounded-full shadow-sm mb-0.5 transition-all cursor-pointer">
                    <lucide-icon [img]="MicIcon" class="w-5 h-5"></lucide-icon>
                  </button>
                }
              </div>
            } @else {
              <div class="p-4 bg-gray-50 border-t border-gray-200 text-center">
                <p class="text-xs text-gray-400 flex items-center justify-center gap-1.5">
                  <lucide-icon [img]="CheckCircle2Icon" class="w-4 h-4 text-emerald-600"></lucide-icon>
                  This issue has been resolved.
                </p>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
    styles: [`
    :host { display: contents; }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
  `]
})
export class MessagesPanelComponent implements OnInit, OnChanges, AfterViewChecked {
    @Input() isOpen = false;
    @Input() issues: IssueTopic[] = [];
    @Output() onClose = new EventEmitter<void>();

    @ViewChild('messagesEndRef') messagesEndRef!: ElementRef;

    issuesList: IssueTopic[] = [];
    activeIssue: IssueTopic | null = null;
    inputText = '';
    searchText = '';
    filter: 'active' | 'resolved' = 'active';
    filteredIssues: IssueTopic[] = [];

    readonly SearchIcon = Search;
    readonly SendIcon = Send;
    readonly PaperclipIcon = Paperclip;
    readonly MicIcon = Mic;
    readonly XIcon = X;
    readonly UserIcon = User;
    readonly AlertCircleIcon = AlertCircle;
    readonly CheckCircle2Icon = CheckCircle2;
    readonly ArrowLeftIcon = ArrowLeft;
    readonly ShieldAlertIcon = ShieldAlert;

    ngOnInit() {
        this.issuesList = [...this.issues];
        this.filterIssues();
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['issues'] && !changes['issues'].firstChange) {
            this.issuesList = [...this.issues];
            this.filterIssues();
        }
    }

    ngAfterViewChecked() {
        this.messagesEndRef?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    }

    filterIssues() {
        this.filteredIssues = this.issuesList.filter(issue => {
            const matchesSearch = issue.orderId.toLowerCase().includes(this.searchText.toLowerCase()) ||
                issue.title.toLowerCase().includes(this.searchText.toLowerCase());
            return matchesSearch && issue.status === this.filter;
        });
    }

    handleSendMessage() {
        if (!this.inputText.trim() || !this.activeIssue) return;
        const newComment: Comment = {
            id: Date.now(), author: 'You', role: 'user',
            content: this.inputText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const updated = {
            ...this.activeIssue,
            comments: [...this.activeIssue.comments, newComment],
            lastUpdate: 'Just now'
        };
        this.issuesList = this.issuesList.map(i => i.id === this.activeIssue!.id ? updated : i);
        this.activeIssue = updated;
        this.inputText = '';
    }

    handleResolveIssue() {
        if (!this.activeIssue) return;
        const resolveComment: Comment = {
            id: Date.now(), author: 'System', role: 'system',
            content: 'Issue marked as RESOLVED. Order execution resumed.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        const updated: IssueTopic = {
            ...this.activeIssue, status: 'resolved',
            comments: [...this.activeIssue.comments, resolveComment], lastUpdate: 'Just now'
        };
        this.issuesList = this.issuesList.map(i => i.id === this.activeIssue!.id ? updated : i);
        this.activeIssue = updated;
    }

    getPriorityColor(priority: string): string {
        const map: Record<string, string> = {
            high: 'text-red-600 bg-red-50 border-red-200',
            medium: 'text-amber-600 bg-amber-50 border-amber-200',
            low: 'text-blue-600 bg-blue-50 border-blue-200'
        };
        return map[priority] || 'text-gray-600 bg-gray-50 border-gray-200';
    }
}
