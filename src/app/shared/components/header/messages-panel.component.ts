import {
  Component, Input, Output, EventEmitter, ViewChild, ElementRef,
  ChangeDetectionStrategy, OnInit, OnChanges, OnDestroy,
  SimpleChanges, AfterViewChecked, AfterViewInit, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Search, Send, Paperclip, Mic, X,
  User, AlertCircle, CheckCircle2, ArrowLeft, ShieldAlert
} from 'lucide-angular';

// Types
export interface Comment {
  id: number;
  author: string;
  role: 'user' | 'system';
  content: string;
  timestamp: string;
}

export interface IssueTopic {
  id: number;
  orderId: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  status: 'active' | 'resolved';
  department: string;
  lastUpdate: string;
  unread: boolean;
  comments: Comment[];
}

@Component({
  selector: 'app-messages-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './messages-panel.html',
  styles: [`
    :host {
      display: contents;
    }
  `]
})
export class MessagesPanelComponent
  implements OnInit, OnChanges, AfterViewInit, AfterViewChecked, OnDestroy {

  @Input() isOpen = false;
  @Input() issues: IssueTopic[] = [];
  @Output() onClose = new EventEmitter<void>();

  @ViewChild('messagesEndRef') messagesEndRef!: ElementRef;

  // Host element — portaled to <body> so the drawer escapes the header's
  // stacking context and renders above the sidebar/layout chrome.
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  // State
  issuesList: IssueTopic[] = [];
  activeIssue: IssueTopic | null = null;
  inputText = '';
  searchText = '';
  filter: 'active' | 'resolved' = 'active';
  filteredIssues: IssueTopic[] = [];

  // Icons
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
    this.initializeData();
  }

  ngAfterViewInit() {
    // Portal the host into <body> so `position: fixed` z-index competes at
    // the document root rather than being trapped inside <header>'s z-50.
    document.body.appendChild(this.hostEl.nativeElement);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['issues'] && !changes['issues'].firstChange) {
      this.initializeData();
    }

    if (changes['isOpen'] && changes['isOpen'].currentValue === true) {
      this.resetView();
    }

    if (changes['isOpen'] && changes['isOpen'].currentValue === false) {
      this.activeIssue = null;
      this.searchText = '';
      this.filter = 'active';
    }
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  ngOnDestroy() {
    this.hostEl.nativeElement.remove();
  }

  private initializeData(): void {
    this.issuesList = [...this.issues];
    this.filterIssues();
  }

  private resetView(): void {
    this.activeIssue = null;
    this.searchText = '';
    this.filter = 'active';
    this.filterIssues();
  }

  private scrollToBottom(): void {
    if (this.activeIssue && this.messagesEndRef?.nativeElement) {
      try {
        this.messagesEndRef.nativeElement.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        this.messagesEndRef.nativeElement.scrollIntoView();
      }
    }
  }

  filterIssues(): void {
    this.filteredIssues = this.issuesList.filter(issue => {
      const matchesSearch = this.searchText.trim() === '' ? true :
        issue.orderId.toLowerCase().includes(this.searchText.toLowerCase()) ||
        issue.title.toLowerCase().includes(this.searchText.toLowerCase());
      return matchesSearch && issue.status === this.filter;
    });
  }

  handleIssueClick(issue: IssueTopic): void {
    this.activeIssue = issue;
  }

  handleBack(): void {
    this.activeIssue = null;
  }

  handleSendMessage(): void {
    if (!this.inputText.trim() || !this.activeIssue) return;

    const newComment: Comment = {
      id: Date.now(),
      author: 'You',
      role: 'user',
      content: this.inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedIssue = {
      ...this.activeIssue,
      comments: [...this.activeIssue.comments, newComment],
      lastUpdate: 'Just now'
    };

    this.issuesList = this.issuesList.map(i => i.id === this.activeIssue!.id ? updatedIssue : i);
    this.activeIssue = updatedIssue;
    this.inputText = '';

    setTimeout(() => this.scrollToBottom(), 100);
  }

  handleResolveIssue(): void {
    if (!this.activeIssue) return;

    const resolveComment: Comment = {
      id: Date.now(),
      author: 'System',
      role: 'system',
      content: 'Issue marked as RESOLVED. Order execution resumed.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedIssue: IssueTopic = {
      ...this.activeIssue,
      status: 'resolved',
      comments: [...this.activeIssue.comments, resolveComment],
      lastUpdate: 'Just now'
    };

    this.issuesList = this.issuesList.map(i => i.id === this.activeIssue!.id ? updatedIssue : i);
    this.activeIssue = updatedIssue;
  }

  getPriorityColor(priority: string): string {
    const map: Record<string, string> = {
      high: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-950/40 dark:border-red-900/50',
      medium: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900/50',
      low: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:border-blue-900/50'
    };
    return map[priority] || 'text-gray-600 bg-gray-50 border-gray-200';
  }

  getStatusBadgeClass(status: string): string {
    return status === 'active'
      ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/50'
      : 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50';
  }
}
