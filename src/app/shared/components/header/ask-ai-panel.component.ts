import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy,
  signal, computed, AfterViewChecked, ElementRef, ViewChild, OnChanges, SimpleChanges,
  inject, OnInit, OnDestroy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Sparkles, X, Send, Plus, ArrowLeft, Search,
  CheckCircle2, MessageCircle, MoreHorizontal, Trash2, Pin, PinOff,
  Lightbulb, AlertTriangle, HelpCircle, BookOpen, Wrench, Copy, Check, RotateCcw
} from 'lucide-angular';
import { Subject, takeUntil, finalize } from 'rxjs';
import { AIMessage, AITicket, TicketStatus, TicketCategory } from './types';
import { AiChatService } from '../../../core/services/ai-chat.service';
import { AiAuthService } from '../../../core/services/ai-auth.service';
import { AiConversation } from '../../../core/models/ai-chat.models';

// ─── Types ───────────────────────────────────────────────────────
interface CatConfig { label: string; icon: any; color: string; bgColor: string; }
interface StatConfig { label: string; color: string; dot: string; }

// ─── Category Config ─────────────────────────────────────────────
const categoryConfig: Record<TicketCategory, CatConfig> = {
  knowledge: { label: 'Knowledge', icon: BookOpen, color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-50 dark:bg-blue-900/20' },
  issue: { label: 'Issue', icon: AlertTriangle, color: 'text-amber-600 dark:text-amber-400', bgColor: 'bg-amber-50 dark:bg-amber-900/20' },
  'how-to': { label: 'How-to', icon: Lightbulb, color: 'text-emerald-600 dark:text-emerald-400', bgColor: 'bg-emerald-50 dark:bg-emerald-900/20' },
  policy: { label: 'Policy', icon: HelpCircle, color: 'text-violet-600 dark:text-violet-400', bgColor: 'bg-violet-50 dark:bg-violet-900/20' },
  technical: { label: 'Technical', icon: Wrench, color: 'text-rose-600 dark:text-rose-400', bgColor: 'bg-rose-50 dark:bg-rose-900/20' },
};

const statusConfig: Record<TicketStatus, StatConfig> = {
  open: { label: 'Open', color: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
  answered: { label: 'Answered', color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  closed: { label: 'Closed', color: 'text-muted-foreground', dot: 'bg-muted-foreground/50' },
};

// ─── AI Responses ─────────────────────────────────────────────────
const AI_RESPONSES: Record<string, string[]> = {
  knowledge: [
    "Based on the company knowledge base, here's what I found:\n\nThe WeavoGo ERP system supports comprehensive module integration across HCM, Production, Quality, and Supply Chain. Each module is designed to work independently while sharing data through a centralized database.\n\nKey points:\n• All modules follow SOC-2 compliance standards\n• Data sync occurs in real-time across modules\n• Role-based access controls are enforced at the module level",
    "I've searched through the documentation and found the relevant information:\n\nOur standard operating procedures require all production orders to go through a 3-step approval workflow:\n1. Department Head approval\n2. Quality team verification\n3. Finance clearance for budget allocation\n\nEach step has a 24-hour SLA for response.",
  ],
  issue: [
    "I've analyzed the issue you reported. Here's my assessment:\n\n**Root Cause:** This appears to be related to a data synchronization delay between the Attendance module and HCM.\n\n**Recommended Fix:**\n1. Clear the browser cache and refresh the page\n2. If persistent, check the sync status in Admin → System Health\n3. Contact IT support if the issue continues beyond 30 minutes\n\n**Status:** This is a known intermittent issue being addressed in the next release.",
  ],
  'how-to': [
    "Here's a step-by-step guide:\n\n**Step 1:** Navigate to the module from the sidebar\n**Step 2:** Click on the relevant menu item\n**Step 3:** Use the action buttons in the Page Header to create or manage entries\n**Step 4:** Fill in the required fields in the form modal\n**Step 5:** Submit and verify the entry appears in the data table\n\n💡 **Pro tip:** You can use keyboard shortcuts (Ctrl+N) to quickly create new entries from any page.",
  ],
  policy: [
    "According to company policy (HR-POL-2024-012):\n\n**Leave Policy Summary:**\n• Annual Leave: 18 days per calendar year\n• Sick Leave: 14 days with medical certificate\n• Casual Leave: 10 days\n• Maternity Leave: 120 days (as per labor law)\n\n**Important Notes:**\n- Leave requests must be submitted 3 days in advance\n- Emergency leave requires manager approval within 24 hours\n- Unused annual leave can be carried forward (max 5 days)",
  ],
  technical: [
    "Here's the technical information you requested:\n\n**System Architecture:**\n• Frontend: Angular + TypeScript with Tailwind CSS\n• Backend: Node.js with RESTful APIs\n• Database: PostgreSQL with Supabase\n• Authentication: JWT with role-based access\n\n**API Rate Limits:**\n- Standard users: 100 requests/minute\n- Admin users: 500 requests/minute\n- Batch operations: 50 requests/minute\n\nFor integration requests, please submit a ticket to the IT department.",
  ],
};

function getAIResponse(category: TicketCategory): string {
  const responses = AI_RESPONSES[category] || AI_RESPONSES['knowledge'];
  return responses[Math.floor(Math.random() * responses.length)];
}

// ─── Mock Data ────────────────────────────────────────────────────
const now = Date.now();
const hour = 3600000;
const day = 86400000;

const INITIAL_TICKETS: AITicket[] = [
  {
    id: 'TKT-001', title: 'How to approve overtime requests?', category: 'how-to',
    status: 'answered', pinned: true,
    createdAt: new Date(now - 2 * hour).toISOString(),
    updatedAt: new Date(now - 1 * hour).toISOString(),
    messages: [
      { id: 1, role: 'user', content: 'How do I approve overtime requests for my team?', timestamp: new Date(now - 2 * hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      { id: 2, role: 'ai', content: "To approve overtime requests:\n\n1. Go to **HCM → Time & Attendance → Overtime Approvals**\n2. You'll see pending requests from your direct reports\n3. Review the details (date, hours, reason)\n4. Click **Approve** or **Reject** with comments\n\n💡 You can also bulk-approve using the checkbox selection.", timestamp: new Date(now - 2 * hour + 5000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ],
  },
  {
    id: 'TKT-002', title: 'Attendance sync error for Unit-3', category: 'issue',
    status: 'open',
    createdAt: new Date(now - 5 * hour).toISOString(),
    updatedAt: new Date(now - 3 * hour).toISOString(),
    messages: [
      { id: 1, role: 'user', content: 'The attendance data for Unit-3 is not syncing since yesterday. Several employees show missing entries.', timestamp: new Date(now - 5 * hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      { id: 2, role: 'ai', content: "I've detected a sync issue with Unit-3's biometric device.\n\n**Status:** The device went offline at 11:42 PM yesterday\n**Affected entries:** 47 employees\n\n**Immediate steps:**\n1. IT team has been notified automatically\n2. Manual attendance can be entered via HCM → Manual Entry\n3. Once the device is back online, data will auto-reconcile", timestamp: new Date(now - 5 * hour + 8000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      { id: 3, role: 'user', content: 'Yes, please generate the report and also notify the HR head.', timestamp: new Date(now - 3 * hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ],
  },
  {
    id: 'TKT-003', title: 'Company leave policy for 2026', category: 'policy',
    status: 'answered',
    createdAt: new Date(now - 1 * day).toISOString(),
    updatedAt: new Date(now - 1 * day + hour).toISOString(),
    messages: [
      { id: 1, role: 'user', content: 'What is the updated leave policy for 2026? Has anything changed from last year?', timestamp: new Date(now - 1 * day).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      { id: 2, role: 'ai', content: "Here's the 2026 Leave Policy update (HR-POL-2026-003):\n\n**Changes from 2025:**\n• Annual Leave increased from 16 to 18 days\n• New: 2 days \"Mental Health Leave\" added\n• Paternity Leave extended to 10 days\n\n**Unchanged:**\n• Sick Leave: 14 days\n• Casual Leave: 10 days\n• Maternity Leave: 120 days", timestamp: new Date(now - 1 * day + 6000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ],
  },
  {
    id: 'TKT-004', title: 'Production module data export format', category: 'technical',
    status: 'closed',
    createdAt: new Date(now - 3 * day).toISOString(),
    updatedAt: new Date(now - 2 * day).toISOString(),
    messages: [
      { id: 1, role: 'user', content: 'What export formats are supported in the Production module reports?', timestamp: new Date(now - 3 * day).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      { id: 2, role: 'ai', content: "The Production module supports the following export formats:\n\n• **PDF** — Formatted reports with charts\n• **Excel (.xlsx)** — Raw data with formulas\n• **CSV** — Plain data for integrations\n• **JSON** — API-compatible format\n\nTo export: Open any report → Click the **Export** button (top-right) → Select format.", timestamp: new Date(now - 3 * day + 4000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────
function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const QUICK_SUGGESTIONS = [
  { text: 'How to submit a leave request?', category: 'how-to' as TicketCategory },
  { text: 'What is the overtime policy?', category: 'policy' as TicketCategory },
  { text: 'Report a system bug', category: 'issue' as TicketCategory },
  { text: 'How to generate payroll report?', category: 'how-to' as TicketCategory },
];

// ─── Component ────────────────────────────────────────────────────
@Component({
  selector: 'app-ask-ai-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen) {
      <div class="fixed inset-0 z-100 flex flex-col bg-background/95 backdrop-blur-sm
                  sm:backdrop-blur-none sm:bg-background animate-in fade-in duration-200
                  sm:absolute sm:inset-auto sm:top-full sm:right-0 sm:mt-2 sm:w-105
                  sm:max-h-[calc(100vh-100px)] sm:rounded-lg sm:border sm:border-border/60
                  sm:shadow-2xl sm:origin-top-right ring-1 ring-black/5 max-h-[calc(100vh-2rem)]">

        @switch (view()) {

          <!-- ══════════════ LIST VIEW ══════════════ -->
          @case ('list') {
            <!-- Header -->
            <div class="shrink-0 pt-3 px-3 pb-0">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded-lg bg-foreground text-background flex items-center justify-center">
                    <lucide-icon [img]="SparklesIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </div>
                  <div>
                    <h3 class="text-[13px] font-semibold text-foreground">Ask AI</h3>
                    <p class="text-[10px] text-muted-foreground">Knowledge & Issue Assistant</p>
                  </div>
                </div>
                <div class="flex items-center gap-0.5">
                  <button (click)="showSearch.set(!showSearch())"
                    [class]="'w-7 h-7 flex items-center justify-center rounded-lg transition-colors ' +
                      (showSearch() ? 'bg-muted text-foreground' : 'hover:bg-muted/60 text-muted-foreground hover:text-foreground')">
                    <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                  <button (click)="goNew()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg bg-foreground text-background hover:opacity-80 transition-opacity">
                    <lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                  <button (click)="onClose.emit()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors ml-0.5">
                    <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
                  </button>
                </div>
              </div>

              <!-- Search Input -->
              @if (showSearch()) {
                <div class="mb-2">
                  <div class="relative">
                    <lucide-icon [img]="SearchIcon" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/50"></lucide-icon>
                    <input type="text" [(ngModel)]="searchQuery" (ngModelChange)="onSearchChange($event)"
                      placeholder="Search tickets..." autofocus
                      class="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border/60 bg-muted/30 text-[12px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring/30" />
                  </div>
                </div>
              }

              <!-- Filter Tabs -->
              <div class="flex gap-0.5 border-b border-border/40 -mx-3 px-3">
                @for (s of filterStatuses; track s) {
                  <button (click)="filterStatus.set(s)"
                    [class]="'px-2.5 py-1.5 text-[11px] border-b-2 transition-colors capitalize ' +
                      (filterStatus() === s ? 'border-foreground text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground')">
                    {{ s === 'all' ? 'All' : statusConfig[s]?.label ?? s }}
                    <span class="ml-1 text-[10px] text-muted-foreground/60">{{ counts()[s] }}</span>
                  </button>
                }
              </div>
            </div>

            <!-- Ticket List -->
            <div class="flex-1 overflow-y-auto min-h-0">
              @if (filteredTickets().length === 0) {
                <div class="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div class="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                    <lucide-icon [img]="MessageCircleIcon" class="w-5 h-5 text-muted-foreground/40"></lucide-icon>
                  </div>
                  <p class="text-[13px] text-muted-foreground font-medium">No tickets found</p>
                  <p class="text-[11px] text-muted-foreground/60 mt-1">
                    {{ searchQuery ? 'Try a different search term' : 'Start a new conversation with AI' }}
                  </p>
                  <button (click)="goNew()"
                    class="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-[12px] font-medium hover:opacity-80 transition-opacity">
                    <lucide-icon [img]="PlusIcon" class="w-3 h-3"></lucide-icon>
                    New Question
                  </button>
                </div>
              } @else {
                <div class="py-1">
                  @for (ticket of filteredTickets(); track ticket.id) {
                    <div class="relative group">
                      <button (click)="openTicket(ticket)"
                        class="w-full text-left px-3 py-2.5 hover:bg-muted/30 transition-colors border-b border-border/20">
                        <div class="flex items-start gap-2.5">
                          <!-- Category Icon -->
                          <div [class]="'shrink-0 w-7 h-7 rounded-lg flex items-center justify-center mt-0.5 ' + categoryConfig[ticket.category].bgColor">
                            <lucide-icon [img]="categoryConfig[ticket.category].icon" [class]="'w-3.5 h-3.5 ' + categoryConfig[ticket.category].color"></lucide-icon>
                          </div>
                          <!-- Content -->
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-1.5 mb-0.5">
                              @if (ticket.pinned) {
                                <lucide-icon [img]="PinIcon" class="w-2.5 h-2.5 text-muted-foreground/50 shrink-0"></lucide-icon>
                              }
                              <span class="text-[12px] font-semibold text-foreground truncate">{{ ticket.title }}</span>
                            </div>
                            <div class="flex items-center gap-1.5 mb-1">
                              <span class="text-[10px] text-muted-foreground/60">{{ ticket.id }}</span>
                              <span class="text-[10px] text-muted-foreground/30">·</span>
                              <span [class]="'inline-flex items-center gap-0.5 text-[10px] font-medium ' + statusConfig[ticket.status].color">
                                <span [class]="'w-1 h-1 rounded-full ' + statusConfig[ticket.status].dot"></span>
                                {{ statusConfig[ticket.status].label }}
                              </span>
                              <span class="text-[10px] text-muted-foreground/30">·</span>
                              <span class="text-[10px] text-muted-foreground/50">{{ timeAgo(ticket.updatedAt) }}</span>
                            </div>
                            <p class="text-[11px] text-muted-foreground/70 truncate">
                              {{ ticket.messages[ticket.messages.length - 1]?.role === 'ai' ? '✦ ' : '' }}{{ previewContent(ticket.messages[ticket.messages.length - 1]?.content ?? '') }}
                            </p>
                          </div>
                          <!-- Count -->
                          <div class="shrink-0 flex items-center gap-0.5 text-muted-foreground/40 mt-1">
                            <lucide-icon [img]="MessageCircleIcon" class="w-3 h-3"></lucide-icon>
                            <span class="text-[10px]">{{ ticket.messages.length }}</span>
                          </div>
                        </div>
                      </button>

                      <!-- Context Menu -->
                      <div class="absolute top-2 right-2">
                        <button (click)="toggleContextMenu($event, ticket.id)"
                          class="w-6 h-6 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-muted/60 text-muted-foreground transition-all">
                          <lucide-icon [img]="MoreHorizontalIcon" class="w-3.5 h-3.5"></lucide-icon>
                        </button>
                        @if (contextMenu() === ticket.id) {
                          <div class="absolute right-0 top-7 w-36 bg-background border border-border/60 rounded-xl shadow-xl py-1 z-10 animate-in fade-in zoom-in-95 duration-150">
                            <button (click)="togglePin(ticket.id); $event.stopPropagation()"
                              class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                              <lucide-icon [img]="ticket.pinned ? PinOffIcon : PinIcon" class="w-3 h-3"></lucide-icon>
                              {{ ticket.pinned ? 'Unpin' : 'Pin to top' }}
                            </button>
                            @if (ticket.status !== 'closed') {
                              <button (click)="closeTicket(ticket.id); $event.stopPropagation()"
                                class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                                <lucide-icon [img]="CheckCircle2Icon" class="w-3 h-3"></lucide-icon>
                                Close ticket
                              </button>
                            }
                            @if (ticket.status === 'closed') {
                              <button (click)="reopenTicket(ticket.id); $event.stopPropagation()"
                                class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                                <lucide-icon [img]="RotateCcwIcon" class="w-3 h-3"></lucide-icon>
                                Reopen
                              </button>
                            }
                            <div class="h-px bg-border/40 my-0.5"></div>
                            <button (click)="archiveTicket(ticket.id); $event.stopPropagation()"
                              class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors">
                              <lucide-icon [img]="Trash2Icon" class="w-3 h-3"></lucide-icon>
                              Delete
                            </button>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Footer -->
            <div class="shrink-0 border-t border-border/40 px-3 py-2">
              <button (click)="goNew()"
                class="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-foreground text-background text-[12px] font-medium hover:opacity-80 transition-opacity">
                <lucide-icon [img]="SparklesIcon" class="w-3.5 h-3.5"></lucide-icon>
                Ask a new question
              </button>
            </div>
          }

          <!-- ══════════════ NEW TICKET VIEW ══════════════ -->
          @case ('new') {
            <!-- Header -->
            <div class="shrink-0 border-b border-border/40">
              <div class="flex items-center gap-2 px-3 py-2.5">
                <button (click)="goList()"
                  class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors">
                  <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4"></lucide-icon>
                </button>
                <div class="flex-1">
                  <h3 class="text-[13px] font-semibold text-foreground">New Question</h3>
                  <p class="text-[11px] text-muted-foreground">Ask anything about WeavoGo or report an issue</p>
                </div>
                <button (click)="onClose.emit()"
                  class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors">
                  <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
                </button>
              </div>
            </div>

            <!-- Category -->
            <div class="shrink-0 px-3 pt-3 pb-2">
              <label class="text-[11px] font-medium text-muted-foreground mb-1.5 block">Category</label>
              <div class="flex flex-wrap gap-1.5">
                @for (cat of categoryKeys; track cat) {
                  <button (click)="selectedCategory.set(cat)"
                    [class]="'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] border transition-all duration-150 ' +
                      (selectedCategory() === cat
                        ? categoryConfig[cat].bgColor + ' ' + categoryConfig[cat].color + ' border-current/20 font-semibold'
                        : 'bg-transparent border-border/40 text-muted-foreground hover:bg-muted/40 hover:text-foreground')">
                    <lucide-icon [img]="categoryConfig[cat].icon" class="w-3 h-3"></lucide-icon>
                    {{ categoryConfig[cat].label }}
                  </button>
                }
              </div>
            </div>

            <!-- Quick Suggestions -->
            <div class="shrink-0 px-3 pb-2">
              <label class="text-[11px] font-medium text-muted-foreground mb-1.5 block">Quick suggestions</label>
              <div class="space-y-1">
                @for (s of quickSuggestions; track s.text) {
                  <button (click)="applySuggestion(s)"
                    class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] text-left text-muted-foreground hover:text-foreground hover:bg-muted/40 border border-transparent hover:border-border/30 transition-all group">
                    <lucide-icon [img]="MessageCircleIcon" class="w-3 h-3 shrink-0 text-muted-foreground/50 group-hover:text-foreground/60"></lucide-icon>
                    <span>{{ s.text }}</span>
                  </button>
                }
              </div>
            </div>

            <div class="flex-1"></div>

            <!-- Input -->
            <div class="shrink-0 border-t border-border/40 p-3">
              <div class="flex items-end gap-2">
                <div class="flex-1">
                  <textarea #newInput [(ngModel)]="inputText" (keydown)="onKeyDown($event)"
                    placeholder="Type your question here..." rows="2"
                    class="w-full resize-none rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring/30 transition-colors"
                    style="min-height:56px;max-height:120px;line-height:1.5">
                  </textarea>
                </div>
                <button (click)="sendMessage()" [disabled]="!inputText.trim()"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground text-background disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 transition-opacity shrink-0 mb-0.5">
                  <lucide-icon [img]="SendIcon" class="w-3.5 h-3.5"></lucide-icon>
                </button>
              </div>
            </div>
          }

          <!-- ══════════════ CHAT VIEW ══════════════ -->
          @case ('chat') {
            @if (activeTicket(); as ticket) {
              <!-- Chat Header -->
              <div class="shrink-0 border-b border-border/40">
                <div class="flex items-center gap-2 px-3 py-2.5">
                  <button (click)="goList()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors">
                    <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4"></lucide-icon>
                  </button>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[10px] font-medium text-muted-foreground/70">{{ ticket.id }}</span>
                      <span [class]="'inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-medium ' + categoryConfig[ticket.category].bgColor + ' ' + categoryConfig[ticket.category].color">
                        <lucide-icon [img]="categoryConfig[ticket.category].icon" class="w-2.5 h-2.5"></lucide-icon>
                        {{ categoryConfig[ticket.category].label }}
                      </span>
                      <span [class]="'inline-flex items-center gap-1 text-[10px] font-medium ' + statusConfig[ticket.status].color">
                        <span [class]="'w-1.5 h-1.5 rounded-full ' + statusConfig[ticket.status].dot"></span>
                        {{ statusConfig[ticket.status].label }}
                      </span>
                    </div>
                    <p class="text-xs font-semibold text-foreground truncate mt-0.5">{{ ticket.title }}</p>
                  </div>
                  <div class="flex items-center gap-0.5">
                    @if (ticket.status !== 'closed') {
                      <button (click)="closeTicket(ticket.id)"
                        class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                        title="Close ticket">
                        <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    } @else {
                      <button (click)="reopenTicket(ticket.id)"
                        class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                        title="Reopen ticket">
                        <lucide-icon [img]="RotateCcwIcon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    }
                    <button (click)="onClose.emit()"
                      class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors">
                      <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Messages -->
              <div #chatContainer class="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
                @for (msg of ticket.messages; track msg.id) {
                  <div [class]="'flex ' + (msg.role === 'user' ? 'justify-end' : 'justify-start')">
                    <div class="group relative max-w-[85%]">
                      <div [class]="'flex items-start gap-2 ' + (msg.role === 'user' ? 'flex-row-reverse' : '')">
                        <!-- Avatar -->
                        <div [class]="'shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5 ' +
                          (msg.role === 'ai' ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground')">
                          @if (msg.role === 'ai') {
                            <lucide-icon [img]="SparklesIcon" class="w-3 h-3"></lucide-icon>
                          } @else {
                            <span class="text-[10px] font-semibold">You</span>
                          }
                        </div>
                        <!-- Bubble -->
                        <div [class]="'rounded-xl px-3 py-2 text-[13px] ' +
                          (msg.role === 'user'
                            ? 'bg-foreground text-background'
                            : 'bg-muted/60 text-foreground border border-border/30')"
                          style="line-height:1.5">
                          @for (line of formatLines(msg.content); track $index) {
                            @if ($index > 0) { <br> }
                            @for (part of line; track $index) {
                              @if (part.bold) { <strong>{{ part.text }}</strong> }
                              @else { <span>{{ part.text }}</span> }
                            }
                          }
                        </div>
                      </div>
                      <!-- Timestamp + Copy -->
                      <div [class]="'flex items-center gap-1.5 mt-1 px-8 ' + (msg.role === 'user' ? 'justify-end' : 'justify-start')">
                        <span class="text-[10px] text-muted-foreground/60">{{ msg.timestamp }}</span>
                        @if (msg.role === 'ai') {
                          <button (click)="copyMessage(msg)"
                            class="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 flex items-center justify-center rounded hover:bg-muted/60 text-muted-foreground">
                            @if (copiedId() === msg.id) {
                              <lucide-icon [img]="CheckIcon" class="w-3 h-3 text-emerald-500"></lucide-icon>
                            } @else {
                              <lucide-icon [img]="CopyIcon" class="w-3 h-3"></lucide-icon>
                            }
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                }

                <!-- Typing Indicator -->
                @if (isTyping()) {
                  <div class="flex justify-start">
                    <div class="flex items-start gap-2">
                      <div class="shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5 bg-foreground text-background">
                        <lucide-icon [img]="SparklesIcon" class="w-3 h-3"></lucide-icon>
                      </div>
                      <div class="rounded-xl px-3 py-2.5 bg-muted/60 border border-border/30">
                        <div class="flex items-center gap-1">
                          <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:0ms"></div>
                          <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:150ms"></div>
                          <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:300ms"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                }
                <div #messagesEnd></div>
              </div>

              <!-- Input (active tickets only) -->
              @if (ticket.status !== 'closed') {
                <div class="shrink-0 border-t border-border/40 p-3">
                  <div class="flex items-end gap-2">
                    <div class="flex-1">
                      <textarea #chatInput [(ngModel)]="inputText" (keydown)="onKeyDown($event)"
                        [disabled]="isTyping()"
                        placeholder="Ask a follow-up..." rows="1"
                        class="w-full resize-none rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring/30 transition-colors"
                        style="min-height:36px;max-height:100px;line-height:1.5">
                      </textarea>
                    </div>
                    <button (click)="sendMessage()" [disabled]="!inputText.trim() || isTyping()"
                      class="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground text-background disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 transition-opacity shrink-0">
                      <lucide-icon [img]="SendIcon" class="w-3.5 h-3.5"></lucide-icon>
                    </button>
                  </div>
                </div>
              } @else {
                <div class="shrink-0 border-t border-border/40 px-3 py-2.5 bg-muted/20">
                  <div class="flex items-center justify-center gap-2 text-[12px] text-muted-foreground">
                    <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                    <span>This ticket is closed.</span>
                    <button (click)="reopenTicket(ticket.id)" class="text-foreground underline underline-offset-2 hover:no-underline font-medium">
                      Reopen
                    </button>
                  </div>
                </div>
              }
            }
          }
        }
      </div>
    }
  `,
  styles: [`:host { display: contents; }`]
})
export class AskAIPanelComponent implements OnInit, OnDestroy, AfterViewChecked, OnChanges {
  @Input() isOpen = false;
  @Output() onClose = new EventEmitter<void>();

  @ViewChild('messagesEnd') messagesEndRef?: ElementRef<HTMLDivElement>;
  @ViewChild('chatContainer') chatContainer?: ElementRef<HTMLDivElement>;

  // ─── Icons ────────────────────────────────────────────────────
  readonly SparklesIcon = Sparkles;
  readonly XIcon = X;
  readonly SendIcon = Send;
  readonly PlusIcon = Plus;
  readonly ArrowLeftIcon = ArrowLeft;
  readonly SearchIcon = Search;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly MessageCircleIcon = MessageCircle;
  readonly MoreHorizontalIcon = MoreHorizontal;
  readonly Trash2Icon = Trash2;
  readonly PinIcon = Pin;
  readonly PinOffIcon = PinOff;
  readonly CopyIcon = Copy;
  readonly CheckIcon = Check;
  readonly RotateCcwIcon = RotateCcw;

  // ─── Constants ────────────────────────────────────────────────
  readonly categoryConfig = categoryConfig;
  readonly statusConfig = statusConfig;
  readonly categoryKeys = Object.keys(categoryConfig) as TicketCategory[];
  readonly quickSuggestions = QUICK_SUGGESTIONS;
  readonly filterStatuses = ['all', 'open', 'answered', 'closed'] as const;
  readonly timeAgo = timeAgo;

  // ─── Injected Services ─────────────────────────────────────────
  private readonly aiChatService = inject(AiChatService);
  private readonly aiAuthService = inject(AiAuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  // ─── State ────────────────────────────────────────────────────
  readonly tickets = signal<AITicket[]>(INITIAL_TICKETS);
  readonly activeTicket = signal<AITicket | null>(null);
  readonly view = signal<'list' | 'new' | 'chat'>('list');
  readonly showSearch = signal(false);
  readonly isTyping = signal(false);
  readonly filterStatus = signal<'all' | TicketStatus>('all');
  readonly selectedCategory = signal<TicketCategory>('knowledge');
  readonly contextMenu = signal<string | null>(null);
  readonly copiedId = signal<number | null>(null);

  inputText = '';
  searchQuery = '';

  private shouldScrollToBottom = false;

  // ─── AI Backend State ──────────────────────────────────────────
  private aiModels: string[] = [];
  private selectedModel = '';
  private aiAuthenticated = false;
  private readonly destroy$ = new Subject<void>();
  /** Maps backend conversation IDs to local ticket IDs */
  private readonly convToTicket = new Map<number, string>();

  // ─── Computed ─────────────────────────────────────────────────
  readonly counts = computed(() => {
    const active = this.tickets().filter(t => !t.archived);
    return {
      all: active.length,
      open: active.filter(t => t.status === 'open').length,
      answered: active.filter(t => t.status === 'answered').length,
      closed: active.filter(t => t.status === 'closed').length,
    };
  });

  readonly filteredTickets = computed(() => {
    let list = this.tickets().filter(t => !t.archived);
    const fs = this.filterStatus();
    if (fs !== 'all') list = list.filter(t => t.status === fs);
    const q = this.searchQuery.toLowerCase().trim();
    if (q) list = list.filter(t =>
      t.id.toLowerCase().includes(q) ||
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
    return [...list.filter(t => t.pinned), ...list.filter(t => !t.pinned)];
  });

  // ─── Lifecycle ────────────────────────────────────────────────
  ngOnInit(): void {
    this.initAiBackend();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && !changes['isOpen'].currentValue) {
      this.view.set('list');
      this.activeTicket.set(null);
      this.searchQuery = '';
      this.showSearch.set(false);
      this.contextMenu.set(null);
      this.inputText = '';
    }
    // Re-init when panel opens (in case backend became available)
    if (changes['isOpen'] && changes['isOpen'].currentValue && !this.aiAuthenticated) {
      this.initAiBackend();
    }
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  // ─── AI Backend Init ──────────────────────────────────────────
  private initAiBackend(): void {
    this.aiAuthService.ensureAuthenticated()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.aiAuthenticated = true;
          this.loadAiModels();
          this.loadAiConversations();
        },
        error: (err) => {
          console.warn('[Ask AI] Auto-auth failed, using mock responses:', err);
        },
      });
  }

  private loadAiModels(): void {
    this.aiChatService.listModels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (models) => {
          this.aiModels = models;
          if (models.length) {
            this.selectedModel = models[0];
          }
        },
        error: (err) => console.warn('[Ask AI] Failed to load models:', err),
      });
  }

  private loadAiConversations(): void {
    this.aiChatService.listConversations()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (convos) => {
          const mapped = convos.map((c, i) => this.mapConversationToTicket(c, i));
          // Merge with existing mock tickets — backend conversations come first
          if (mapped.length > 0) {
            this.tickets.update(ts => {
              // Remove previously-mapped backend tickets, then prepend new ones
              const localOnly = ts.filter(t => !t.id.startsWith('AI-'));
              return [...mapped, ...localOnly];
            });
          }
          this.cdr.markForCheck();
        },
        error: (err) => console.warn('[Ask AI] Failed to load conversations:', err),
      });
  }

  /** Map a backend AiConversation into the local AITicket format */
  private mapConversationToTicket(conv: AiConversation, index: number): AITicket {
    const ticketId = `AI-${conv.id}`;
    this.convToTicket.set(conv.id, ticketId);

    const messages: AIMessage[] = (conv.messages || []).map((m, i) => ({
      id: i + 1,
      role: m.role === 'assistant' ? 'ai' as const : 'user' as const,
      content: m.content,
      timestamp: new Date(conv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    return {
      id: ticketId,
      title: conv.title || 'AI Conversation',
      category: 'knowledge',
      status: messages.some(m => m.role === 'ai') ? 'answered' : 'open',
      messages,
      createdAt: conv.createdAt,
      updatedAt: conv.createdAt,
    };
  }

  // ─── Navigation ───────────────────────────────────────────────
  goList() { this.view.set('list'); this.activeTicket.set(null); this.inputText = ''; }
  goNew() { this.view.set('new'); this.inputText = ''; this.selectedCategory.set('knowledge'); }

  openTicket(ticket: AITicket) {
    this.activeTicket.set({ ...ticket });
    this.view.set('chat');
    this.inputText = '';
    this.isTyping.set(false);
    this.shouldScrollToBottom = true;
  }

  // ─── Helpers ──────────────────────────────────────────────────
  onSearchChange(v: string) { this.searchQuery = v; }

  previewContent(content: string): string {
    if (!content) return '';
    return content.split('\n')[0].replace(/\*\*/g, '').substring(0, 80);
  }

  formatLines(content: string): Array<Array<{ text: string; bold: boolean }>> {
    return content.split('\n').map(line => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return parts.filter(p => p).map(p =>
        p.startsWith('**') && p.endsWith('**')
          ? { text: p.slice(2, -2), bold: true }
          : { text: p, bold: false }
      );
    });
  }

  applySuggestion(s: { text: string; category: TicketCategory }) {
    this.selectedCategory.set(s.category);
    this.inputText = s.text;
  }

  toggleContextMenu(e: MouseEvent, id: string) {
    e.stopPropagation();
    this.contextMenu.set(this.contextMenu() === id ? null : id);
  }

  copyMessage(msg: AIMessage) {
    navigator.clipboard.writeText(msg.content).catch(() => { });
    this.copiedId.set(msg.id);
    setTimeout(() => this.copiedId.set(null), 2000);
  }

  onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.sendMessage(); }
  }

  // ─── Ticket Actions ───────────────────────────────────────────
  togglePin(id: string) {
    this.tickets.update(ts => ts.map(t => t.id === id ? { ...t, pinned: !t.pinned } : t));
    this.contextMenu.set(null);
  }

  archiveTicket(id: string) {
    this.tickets.update(ts => ts.map(t => t.id === id ? { ...t, archived: true } : t));
    this.contextMenu.set(null);

    // Also delete from backend if it's a backend conversation
    if (id.startsWith('AI-')) {
      const convId = parseInt(id.replace('AI-', ''), 10);
      if (!isNaN(convId)) {
        this.aiChatService.deleteConversation(convId)
          .pipe(takeUntil(this.destroy$))
          .subscribe({ error: (err) => console.warn('[Ask AI] Failed to delete conversation:', err) });
      }
    }
  }

  closeTicket(id: string) {
    this.tickets.update(ts => ts.map(t => t.id === id ? { ...t, status: 'closed' } : t));
    const at = this.activeTicket();
    if (at?.id === id) this.activeTicket.set({ ...at, status: 'closed' });
    this.contextMenu.set(null);
  }

  reopenTicket(id: string) {
    this.tickets.update(ts => ts.map(t => t.id === id ? { ...t, status: 'open' } : t));
    const at = this.activeTicket();
    if (at?.id === id) this.activeTicket.set({ ...at, status: 'open' });
  }

  // ─── Send ─────────────────────────────────────────────────────
  sendMessage() {
    const text = this.inputText.trim();
    if (!text) return;

    const userMsg: AIMessage = {
      id: Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const cat = this.selectedCategory();
    const currentView = this.view();

    if (currentView === 'new') {
      // Create new ticket
      const newTicket: AITicket = {
        id: `TKT-${String(this.tickets().length + 1).padStart(3, '0')}`,
        title: text.length > 60 ? text.substring(0, 57) + '...' : text,
        category: cat,
        status: 'open',
        messages: [userMsg],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.tickets.update(ts => [newTicket, ...ts]);
      this.activeTicket.set({ ...newTicket });
      this.view.set('chat');
      this.inputText = '';
      this.requestAIResponse(newTicket.id, text);
    } else {
      // Append to existing ticket
      const at = this.activeTicket();
      if (!at) return;
      const updated: AITicket = {
        ...at,
        messages: [...at.messages, userMsg],
        status: 'open',
        updatedAt: new Date().toISOString(),
      };
      this.tickets.update(ts => ts.map(t => t.id === at.id ? updated : t));
      this.activeTicket.set(updated);
      this.inputText = '';
      this.shouldScrollToBottom = true;
      this.requestAIResponse(at.id, text);
    }
  }

  /**
   * Request a real AI response via streaming, falling back to
   * the mock simulateAIResponse if the backend is unavailable.
   */
  private requestAIResponse(ticketId: string, userText: string): void {
    // If not authenticated or no model available, fall back to mock
    if (!this.aiAuthenticated || !this.selectedModel) {
      this.simulateAIResponse(ticketId, this.resolveTicketCategory(ticketId));
      return;
    }

    // Resolve backend conversation ID (if this is a backend-tracked ticket)
    let backendConvId: number | undefined;
    if (ticketId.startsWith('AI-')) {
      backendConvId = parseInt(ticketId.replace('AI-', ''), 10);
      if (isNaN(backendConvId)) backendConvId = undefined;
    }

    // Create a placeholder assistant message for streaming
    const aiMsg: AIMessage = {
      id: Date.now() + 1,
      role: 'ai',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Add the empty assistant message to both ticket list and active ticket
    this.tickets.update(ts => ts.map(t =>
      t.id === ticketId
        ? { ...t, messages: [...t.messages, aiMsg], updatedAt: new Date().toISOString() }
        : t
    ));
    const currentActive = this.activeTicket();
    if (currentActive?.id === ticketId) {
      this.activeTicket.set({ ...currentActive, messages: [...currentActive.messages, aiMsg] });
    }

    this.isTyping.set(true);
    this.shouldScrollToBottom = true;

    try {
      const { stream$, conversationId$ } = this.aiChatService.sendMessage(
        userText,
        this.selectedModel,
        backendConvId
      );

      // Listen for the backend conversation ID (for new conversations)
      conversationId$.pipe(takeUntil(this.destroy$)).subscribe({
        next: (convId) => {
          if (convId !== null && !ticketId.startsWith('AI-')) {
            // Remap this local ticket to the backend conversation
            const newTicketId = `AI-${convId}`;
            this.convToTicket.set(convId, newTicketId);
            this.tickets.update(ts => ts.map(t =>
              t.id === ticketId ? { ...t, id: newTicketId } : t
            ));
            const at = this.activeTicket();
            if (at?.id === ticketId) {
              this.activeTicket.set({ ...at, id: newTicketId });
            }
            // Update ticketId reference for remaining stream processing
            // (closure captures the old ticketId, but we track via activeTicket)
          }
        },
        error: (err) => console.warn('[Ask AI] Failed to get conversation ID:', err),
      });

      // Stream tokens into the assistant message
      stream$.pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isTyping.set(false);
          // Mark ticket as answered
          const at = this.activeTicket();
          if (at) {
            this.tickets.update(ts => ts.map(t =>
              t.id === at.id ? { ...t, status: 'answered', updatedAt: new Date().toISOString() } : t
            ));
            this.activeTicket.set({ ...at, status: 'answered' });
          }
          this.shouldScrollToBottom = true;
          this.cdr.markForCheck();
        })
      ).subscribe({
        next: (token) => {
          // Append token to the last assistant message in the active ticket
          const at = this.activeTicket();
          if (!at) return;
          const msgs = [...at.messages];
          const lastMsg = msgs[msgs.length - 1];
          if (lastMsg?.role === 'ai') {
            msgs[msgs.length - 1] = { ...lastMsg, content: lastMsg.content + token };
            const updatedTicket = { ...at, messages: msgs };
            this.activeTicket.set(updatedTicket);
            this.tickets.update(ts => ts.map(t => t.id === at.id ? updatedTicket : t));
            this.shouldScrollToBottom = true;
            this.cdr.markForCheck();
          }
        },
        error: (err) => {
          console.error('[Ask AI] Stream error:', err);
          // Put error text in the assistant message
          const at = this.activeTicket();
          if (at) {
            const msgs = [...at.messages];
            const lastMsg = msgs[msgs.length - 1];
            if (lastMsg?.role === 'ai' && !lastMsg.content) {
              msgs[msgs.length - 1] = { ...lastMsg, content: `⚠ ${err.message || 'Connection error. Please try again.'}` };
              this.activeTicket.set({ ...at, messages: msgs });
              this.tickets.update(ts => ts.map(t => t.id === at.id ? { ...at, messages: msgs } : t));
            }
          }
          this.isTyping.set(false);
          this.cdr.markForCheck();
        },
      });
    } catch (err: any) {
      console.error('[Ask AI] Failed to send message:', err);
      this.simulateAIResponse(ticketId, this.resolveTicketCategory(ticketId));
    }
  }

  /** Resolve a ticket's category by its ID */
  private resolveTicketCategory(ticketId: string): TicketCategory {
    const ticket = this.tickets().find(t => t.id === ticketId);
    return ticket?.category || this.selectedCategory();
  }

  /** Fallback mock response (used when backend is unavailable) */
  private simulateAIResponse(ticketId: string, category: TicketCategory) {
    this.isTyping.set(true);
    this.shouldScrollToBottom = true;
    setTimeout(() => {
      const aiMsg: AIMessage = {
        id: Date.now() + 1,
        role: 'ai',
        content: getAIResponse(category),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      this.tickets.update(ts => ts.map(t =>
        t.id === ticketId
          ? { ...t, messages: [...t.messages, aiMsg], status: 'answered', updatedAt: new Date().toISOString() }
          : t
      ));
      const at = this.activeTicket();
      if (at?.id === ticketId) {
        this.activeTicket.set({ ...at, messages: [...at.messages, aiMsg], status: 'answered' });
      }
      this.isTyping.set(false);
      this.shouldScrollToBottom = true;
      this.cdr.markForCheck();
    }, 1500 + Math.random() * 1500);
  }

  private scrollToBottom() {
    try {
      this.messagesEndRef?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch { /* noop */ }
  }
}
