import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy,
  signal, computed, AfterViewChecked, ElementRef, ViewChild, OnChanges, SimpleChanges,
  inject, OnInit, OnDestroy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule, Sparkles, X, Send, Plus, ArrowLeft, Search,
  CheckCircle2, MessageCircle, MoreHorizontal, Trash2, Pin, PinOff,
  Lightbulb, AlertTriangle, HelpCircle, BookOpen, Wrench, Copy, Check, RotateCcw,
  Loader2, Square
} from 'lucide-angular';
import { Subject, takeUntil, finalize } from 'rxjs';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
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

const AI_MODEL_STORAGE_KEY = 'ai_model';
const PREFERRED_MODEL = 'qwen2.5-coder:latest';

// ─── Helpers ──────────────────────────────────────────────────────
const now = Date.now();
const hour = 3600000;
const day = 86400000;

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < day) return `${Math.floor(diff / day)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

const QUICK_SUGGESTIONS = [
  { text: 'How to submit a leave request?', category: 'how-to' as TicketCategory },
  { text: 'What is the overtime policy?', category: 'policy' as TicketCategory },
  { text: 'Report a system bug', category: 'issue' as TicketCategory },
  { text: 'How to generate payroll report?', category: 'how-to' as TicketCategory },
];

// ─── Markdown Rendering (assistant messages only) ─────────────────
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Custom renderer: fenced code blocks become a styled, copyable container.
// The copy button carries the raw code in a data attribute; a delegated click
// handler on the message container reads it (Angular can't bind into innerHTML).
const markdownRenderer = new marked.Renderer();
markdownRenderer.code = ({ text, lang }: { text: string; lang?: string }): string => {
  const language = (lang || '').trim();
  const label = language || 'code';
  const escaped = escapeHtml(text);
  const encoded = encodeURIComponent(text);
  return (
    `<div class="ai-code-block group/code relative my-2 rounded-lg border border-border/40 bg-zinc-900 dark:bg-zinc-950 overflow-hidden">` +
      `<div class="flex items-center justify-between px-3 py-1.5 border-b border-white/10">` +
        `<span class="text-[10px] font-medium text-zinc-400 uppercase tracking-wide">${escapeHtml(label)}</span>` +
        `<button type="button" class="ai-code-copy inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer" ` +
          `data-code="${encoded}" aria-label="Copy code">Copy</button>` +
      `</div>` +
      `<pre class="overflow-x-auto px-3 py-2.5 text-[12px] leading-relaxed"><code class="font-mono text-zinc-100">${escaped}</code></pre>` +
    `</div>`
  );
};
markdownRenderer.codespan = ({ text }: { text: string }): string =>
  `<code class="rounded bg-muted px-1 py-0.5 text-[12px] font-mono text-foreground">${escapeHtml(text)}</code>`;

marked.setOptions({ renderer: markdownRenderer, gfm: true, breaks: true });

/** Parse assistant markdown to sanitized HTML. Synchronous (no async tokens). */
function renderAssistantMarkdown(content: string): string {
  const raw = marked.parse(content, { async: false }) as string;
  return DOMPurify.sanitize(raw, {
    ADD_ATTR: ['data-code', 'aria-label', 'type'],
  });
}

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
                    class="cursor-pointer"
                    [class]="'w-7 h-7 flex items-center justify-center rounded-lg transition-colors cursor-pointer ' +
                      (showSearch() ? 'bg-muted text-foreground' : 'hover:bg-muted/60 text-muted-foreground hover:text-foreground')"
                    aria-label="Toggle search" [attr.aria-expanded]="showSearch()">
                    <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                  <button (click)="goNew()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg bg-foreground text-background hover:opacity-80 transition-opacity cursor-pointer"
                    aria-label="New question">
                    <lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                  <button (click)="onClose.emit()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors ml-0.5 cursor-pointer"
                    aria-label="Close panel">
                    <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
                  </button>
                </div>
              </div>

              <!-- Model Selector + Connection Status -->
              <div class="mb-2 flex items-center gap-1.5">
                @if (aiModels().length > 0) {
                  <select [ngModel]="selectedModel()" (ngModelChange)="onModelChange($event)"
                    aria-label="Select AI model"
                    class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-border/60 bg-muted/30 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring/30 cursor-pointer">
                    @for (m of aiModels(); track m) {
                      <option [value]="m">{{ m }}</option>
                    }
                  </select>
                }
                <span class="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-muted-foreground"
                  role="status">
                  @switch (connection()) {
                    @case ('online') {
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>Chat is alive</span>
                    }
                    @case ('connecting') {
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      <span>Connecting…</span>
                    }
                    @case ('offline') {
                      <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                      <span>Offline</span>
                    }
                  }
                </span>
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
                    [class]="'px-2.5 py-1.5 text-[11px] border-b-2 transition-colors capitalize cursor-pointer ' +
                      (filterStatus() === s ? 'border-foreground text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground')">
                    {{ s === 'all' ? 'All' : statusConfig[s]?.label ?? s }}
                    <span class="ml-1 text-[10px] text-muted-foreground/60">{{ counts()[s] }}</span>
                  </button>
                }
              </div>
            </div>

            <!-- Ticket List -->
            <div class="flex-1 overflow-y-auto min-h-0">
              @if (isLoadingList()) {
                <div class="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <lucide-icon [img]="Loader2Icon" class="w-5 h-5 text-muted-foreground/50 animate-spin"></lucide-icon>
                  <p class="text-[12px] text-muted-foreground/60 mt-2">Loading conversations…</p>
                </div>
              } @else if (filteredTickets().length === 0) {
                <div class="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div class="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                    <lucide-icon [img]="MessageCircleIcon" class="w-5 h-5 text-muted-foreground/40"></lucide-icon>
                  </div>
                  <p class="text-[13px] text-muted-foreground font-medium">No tickets found</p>
                  <p class="text-[11px] text-muted-foreground/60 mt-1">
                    {{ searchQuery ? 'Try a different search term' : 'Start a new conversation with AI' }}
                  </p>
                  <button (click)="goNew()"
                    class="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-[12px] font-medium hover:opacity-80 transition-opacity cursor-pointer">
                    <lucide-icon [img]="PlusIcon" class="w-3 h-3"></lucide-icon>
                    New Question
                  </button>
                </div>
              } @else {
                <div class="py-1">
                  @for (ticket of filteredTickets(); track ticket.id) {
                    <div class="relative group">
                      <button (click)="openTicket(ticket)"
                        class="w-full text-left px-3 py-2.5 hover:bg-muted/30 transition-colors border-b border-border/20 cursor-pointer">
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
                          class="w-6 h-6 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-muted/60 text-muted-foreground transition-all cursor-pointer"
                          aria-label="Ticket options" [attr.aria-expanded]="contextMenu() === ticket.id">
                          <lucide-icon [img]="MoreHorizontalIcon" class="w-3.5 h-3.5"></lucide-icon>
                        </button>
                        @if (contextMenu() === ticket.id) {
                          <div class="absolute right-0 top-7 w-36 bg-background border border-border/60 rounded-xl shadow-xl py-1 z-10 animate-in fade-in zoom-in-95 duration-150">
                            <button (click)="togglePin(ticket.id); $event.stopPropagation()"
                              class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer">
                              <lucide-icon [img]="ticket.pinned ? PinOffIcon : PinIcon" class="w-3 h-3"></lucide-icon>
                              {{ ticket.pinned ? 'Unpin' : 'Pin to top' }}
                            </button>
                            @if (ticket.status !== 'closed') {
                              <button (click)="closeTicket(ticket.id); $event.stopPropagation()"
                                class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer">
                                <lucide-icon [img]="CheckCircle2Icon" class="w-3 h-3"></lucide-icon>
                                Close ticket
                              </button>
                            }
                            @if (ticket.status === 'closed') {
                              <button (click)="reopenTicket(ticket.id); $event.stopPropagation()"
                                class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer">
                                <lucide-icon [img]="RotateCcwIcon" class="w-3 h-3"></lucide-icon>
                                Reopen
                              </button>
                            }
                            <div class="h-px bg-border/40 my-0.5"></div>
                            <button (click)="archiveTicket(ticket.id); $event.stopPropagation()"
                              class="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors cursor-pointer">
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
                class="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-foreground text-background text-[12px] font-medium hover:opacity-80 transition-opacity cursor-pointer">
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
                  class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Back to list">
                  <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4"></lucide-icon>
                </button>
                <div class="flex-1">
                  <h3 class="text-[13px] font-semibold text-foreground">New Question</h3>
                  <p class="text-[11px] text-muted-foreground">Ask anything about WeavoGo or report an issue</p>
                </div>
                <button (click)="onClose.emit()"
                  class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Close panel">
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
                    [class]="'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] border transition-all duration-150 cursor-pointer ' +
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
                    class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] text-left text-muted-foreground hover:text-foreground hover:bg-muted/40 border border-transparent hover:border-border/30 transition-all group cursor-pointer">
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
                <button (click)="sendMessage()" [disabled]="isSendDisabled()"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground text-background disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 transition-opacity shrink-0 mb-0.5 cursor-pointer"
                  aria-label="Send message">
                  <lucide-icon [img]="SendIcon" class="w-3.5 h-3.5"></lucide-icon>
                </button>
              </div>
              @if (!selectedModel()) {
                <p class="text-[10px] text-amber-600 dark:text-amber-400 mt-1.5">No model selected — waiting for AI backend.</p>
              }
            </div>
          }

          <!-- ══════════════ CHAT VIEW ══════════════ -->
          @case ('chat') {
            @if (activeTicket(); as ticket) {
              <!-- Chat Header -->
              <div class="shrink-0 border-b border-border/40">
                <div class="flex items-center gap-2 px-3 py-2.5">
                  <button (click)="goList()"
                    class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    aria-label="Back to list">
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
                      <span class="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground" role="status">
                        @switch (connection()) {
                          @case ('online') { <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> }
                          @case ('connecting') { <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> }
                          @case ('offline') { <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span> }
                        }
                      </span>
                    </div>
                    <p class="text-xs font-semibold text-foreground truncate mt-0.5">{{ ticket.title }}</p>
                  </div>
                  <div class="flex items-center gap-0.5">
                    @if (ticket.status !== 'closed') {
                      <button (click)="closeTicket(ticket.id)"
                        class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Close ticket" aria-label="Close ticket">
                        <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    } @else {
                      <button (click)="reopenTicket(ticket.id)"
                        class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Reopen ticket" aria-label="Reopen ticket">
                        <lucide-icon [img]="RotateCcwIcon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    }
                    <button (click)="onClose.emit()"
                      class="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      aria-label="Close panel">
                      <lucide-icon [img]="XIcon" class="w-4 h-4"></lucide-icon>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Messages -->
              <div #chatContainer class="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
                @if (isLoadingThread()) {
                  <div class="flex flex-col items-center justify-center py-8">
                    <lucide-icon [img]="Loader2Icon" class="w-5 h-5 text-muted-foreground/50 animate-spin"></lucide-icon>
                  </div>
                }
                @for (msg of messages(); track msg.id) {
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
                        <div [class]="'rounded-xl px-3 py-2 text-[13px] min-w-0 ' +
                          (msg.role === 'user'
                            ? 'bg-foreground text-background'
                            : 'bg-muted/60 text-foreground border border-border/30')"
                          style="line-height:1.5">
                          @if (msg.role === 'ai') {
                            @if (msg.content === '' && isStreaming()) {
                              <!-- Thinking dots live INSIDE the streaming bubble -->
                              <div class="flex items-center gap-1 py-0.5">
                                <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:0ms"></div>
                                <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:150ms"></div>
                                <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style="animation-delay:300ms"></div>
                              </div>
                            } @else {
                              <div class="ai-markdown" (click)="onRenderedClick($event)" [innerHTML]="renderMarkdown(msg.content)"></div>
                            }
                          } @else {
                            <span class="whitespace-pre-wrap wrap-break-word">{{ msg.content }}</span>
                          }
                        </div>
                      </div>
                      <!-- Timestamp + Copy -->
                      <div [class]="'flex items-center gap-1.5 mt-1 px-8 ' + (msg.role === 'user' ? 'justify-end' : 'justify-start')">
                        <span class="text-[10px] text-muted-foreground/60">{{ msg.timestamp }}</span>
                        @if (msg.role === 'ai') {
                          <button (click)="copyMessage(msg)"
                            class="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 flex items-center justify-center rounded hover:bg-muted/60 text-muted-foreground cursor-pointer"
                            aria-label="Copy message">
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

                <div #messagesEnd></div>
              </div>

              <!-- Input (active tickets only) -->
              @if (ticket.status !== 'closed') {
                <div class="shrink-0 border-t border-border/40 p-3">
                  <div class="flex items-end gap-2">
                    <div class="flex-1">
                      <textarea #chatInput [(ngModel)]="inputText" (keydown)="onKeyDown($event)"
                        [disabled]="isStreaming()"
                        placeholder="Ask a follow-up..." rows="1"
                        class="w-full resize-none rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-ring/30 transition-colors"
                        style="min-height:36px;max-height:100px;line-height:1.5">
                      </textarea>
                    </div>
                    @if (isStreaming()) {
                      <button (click)="stopStreaming()"
                        class="w-8 h-8 flex items-center justify-center rounded-xl bg-muted text-foreground hover:opacity-80 transition-opacity shrink-0 cursor-pointer"
                        aria-label="Stop generating">
                        <lucide-icon [img]="SquareIcon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    } @else {
                      <button (click)="sendMessage()" [disabled]="isSendDisabled()"
                        class="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground text-background disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-80 transition-opacity shrink-0 cursor-pointer"
                        aria-label="Send message">
                        <lucide-icon [img]="SendIcon" class="w-3.5 h-3.5"></lucide-icon>
                      </button>
                    }
                  </div>
                </div>
              } @else {
                <div class="shrink-0 border-t border-border/40 px-3 py-2.5 bg-muted/20">
                  <div class="flex items-center justify-center gap-2 text-[12px] text-muted-foreground">
                    <lucide-icon [img]="CheckCircle2Icon" class="w-3.5 h-3.5"></lucide-icon>
                    <span>This ticket is closed.</span>
                    <button (click)="reopenTicket(ticket.id)" class="text-foreground underline underline-offset-2 hover:no-underline font-medium cursor-pointer">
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
  readonly Loader2Icon = Loader2;
  readonly SquareIcon = Square;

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
  private readonly sanitizer = inject(DomSanitizer);

  /** Cache of rendered markdown, keyed by raw content, so unchanged bubbles aren't re-parsed. */
  private readonly markdownCache = new Map<string, SafeHtml>();

  // ─── State ────────────────────────────────────────────────────
  readonly tickets = signal<AITicket[]>([]);
  readonly activeTicket = signal<AITicket | null>(null);
  /** Single source of truth for the currently open chat thread. */
  readonly messages = signal<AIMessage[]>([]);
  readonly isStreaming = signal(false);
  readonly view = signal<'list' | 'new' | 'chat'>('list');
  readonly showSearch = signal(false);
  readonly filterStatus = signal<'all' | TicketStatus>('all');
  readonly selectedCategory = signal<TicketCategory>('knowledge');
  readonly contextMenu = signal<string | null>(null);
  readonly copiedId = signal<number | null>(null);
  readonly isLoadingList = signal(false);
  readonly isLoadingThread = signal(false);

  // ─── AI Backend State ──────────────────────────────────────────
  readonly aiModels = signal<string[]>([]);
  readonly selectedModel = signal<string>('');
  readonly connection = signal<'connecting' | 'online' | 'offline'>('connecting');
  /** Backend conversation ID for the currently open thread (undefined = not yet created) */
  private currentConversationId?: number;
  private aiAuthenticated = false;
  private readonly destroy$ = new Subject<void>();
  private streamSub?: { unsubscribe(): void };

  inputText = '';
  searchQuery = '';

  private shouldScrollToBottom = false;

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

  /** Not a computed(): depends on inputText, a plain (ngModel-bound) property, not a signal. */
  isSendDisabled(): boolean {
    return this.isStreaming() || !this.selectedModel() || !this.inputText.trim();
  }

  // ─── Lifecycle ────────────────────────────────────────────────
  ngOnInit(): void {
    const savedModel = localStorage.getItem(AI_MODEL_STORAGE_KEY);
    if (savedModel) this.selectedModel.set(savedModel);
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
      this.currentConversationId = undefined;
    }
    // Re-init when panel opens (in case backend became available)
    if (changes['isOpen'] && changes['isOpen'].currentValue) {
      if (!this.aiAuthenticated) {
        this.initAiBackend();
      } else {
        this.loadAiConversations();
      }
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
    this.connection.set('connecting');
    this.aiAuthService.ensureAuthenticated()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.aiAuthenticated = true;
          this.loadAiModels();
          this.loadAiConversations();
        },
        error: (err) => {
          console.warn('[Ask AI] Auto-auth failed:', err);
          this.connection.set('offline');
        },
      });
  }

  private loadAiModels(): void {
    this.aiChatService.listModels()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (models) => {
          this.aiModels.set(models);
          if (models.length) {
            const preferred = models.includes(PREFERRED_MODEL) ? PREFERRED_MODEL : models[0];
            if (!this.selectedModel() || !models.includes(this.selectedModel())) {
              this.onModelChange(preferred);
            }
            this.connection.set('online');
          } else {
            this.connection.set('offline');
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.warn('[Ask AI] Failed to load models:', err);
          this.connection.set('offline');
          this.cdr.markForCheck();
        },
      });
  }

  onModelChange(model: string): void {
    this.selectedModel.set(model);
    localStorage.setItem(AI_MODEL_STORAGE_KEY, model);
  }

  private loadAiConversations(): void {
    this.isLoadingList.set(true);
    this.aiChatService.listConversations()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (convos) => {
          this.tickets.set(convos.map(c => this.mapConversationToTicket(c)));
          this.isLoadingList.set(false);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.warn('[Ask AI] Failed to load conversations:', err);
          this.isLoadingList.set(false);
          this.cdr.markForCheck();
        },
      });
  }

  /** Map a backend AiConversation into the local AITicket format */
  private mapConversationToTicket(conv: AiConversation): AITicket {
    const messages: AIMessage[] = (conv.messages || []).map((m, i) => ({
      id: i + 1,
      role: m.role === 'assistant' ? 'ai' as const : 'user' as const,
      content: m.content,
      timestamp: new Date(conv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    return {
      id: String(conv.id),
      title: conv.title || 'AI Conversation',
      category: 'knowledge',
      status: messages.length && messages[messages.length - 1].role === 'ai' ? 'answered' : 'open',
      messages,
      createdAt: conv.createdAt,
      updatedAt: conv.createdAt,
    };
  }

  // ─── Message thread helpers (single source of truth) ───────────
  private addMessage(msg: AIMessage): void {
    this.messages.update(list => [...list, msg]);
  }

  private appendToLast(token: string): void {
    this.messages.update(list => {
      if (!list.length) return list;
      const copy = [...list];
      const last = copy[copy.length - 1];
      copy[copy.length - 1] = { ...last, content: last.content + token };
      return copy;
    });
  }

  private setThread(msgs: AIMessage[]): void {
    this.messages.set([...msgs]);
  }

  private resetThread(): void {
    this.messages.set([]);
  }

  // ─── Navigation ───────────────────────────────────────────────
  goList() {
    this.view.set('list');
    this.activeTicket.set(null);
    this.resetThread();
    this.inputText = '';
    this.currentConversationId = undefined;
    this.loadAiConversations();
  }

  goNew() {
    this.view.set('new');
    this.resetThread();
    this.inputText = '';
    this.selectedCategory.set('knowledge');
    this.currentConversationId = undefined;
  }

  openTicket(ticket: AITicket) {
    this.activeTicket.set({ ...ticket });
    this.setThread(ticket.messages);
    this.view.set('chat');
    this.inputText = '';
    this.isStreaming.set(false);
    this.shouldScrollToBottom = true;

    const convId = Number(ticket.id);
    if (!isNaN(convId)) {
      this.currentConversationId = convId;
      this.isLoadingThread.set(true);
      this.aiChatService.getConversation(convId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (conv) => {
            const full = this.mapConversationToTicket(conv);
            this.activeTicket.set(full);
            this.setThread(full.messages);
            this.tickets.update(ts => ts.map(t => t.id === full.id ? full : t));
            this.isLoadingThread.set(false);
            this.shouldScrollToBottom = true;
            this.cdr.markForCheck();
          },
          error: (err) => {
            console.warn('[Ask AI] Failed to load conversation:', err);
            this.isLoadingThread.set(false);
            this.cdr.markForCheck();
          },
        });
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────
  onSearchChange(v: string) { this.searchQuery = v; }

  previewContent(content: string): string {
    if (!content) return '';
    return content.split('\n')[0].replace(/\*\*/g, '').substring(0, 80);
  }

  /** Render an assistant message's markdown to sanitized, cached SafeHtml. */
  renderMarkdown(content: string): SafeHtml {
    const cached = this.markdownCache.get(content);
    if (cached) return cached;
    const safe = this.sanitizer.bypassSecurityTrustHtml(renderAssistantMarkdown(content));
    // Bound the cache: while streaming, every intermediate content string is a
    // distinct key, so evict the oldest entry once we exceed the cap.
    if (this.markdownCache.size >= 200) {
      const oldest = this.markdownCache.keys().next().value;
      if (oldest !== undefined) this.markdownCache.delete(oldest);
    }
    this.markdownCache.set(content, safe);
    return safe;
  }

  /**
   * Delegated click handler for the rendered markdown container.
   * Handles the copy buttons injected into fenced code blocks.
   */
  onRenderedClick(event: MouseEvent): void {
    const target = (event.target as HTMLElement)?.closest('.ai-code-copy') as HTMLElement | null;
    if (!target) return;
    event.preventDefault();
    const code = decodeURIComponent(target.getAttribute('data-code') || '');
    navigator.clipboard.writeText(code).catch(() => { });
    const original = target.textContent;
    target.textContent = 'Copied';
    setTimeout(() => { target.textContent = original; }, 1500);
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

    const convId = Number(id);
    if (!isNaN(convId)) {
      this.aiChatService.deleteConversation(convId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.tickets.update(ts => ts.filter(t => t.id !== id));
            if (this.activeTicket()?.id === id) {
              this.goList();
            }
          },
          error: (err) => console.warn('[Ask AI] Failed to delete conversation:', err),
        });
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

  stopStreaming(): void {
    this.streamSub?.unsubscribe();
    this.isStreaming.set(false);
  }

  // ─── Send ─────────────────────────────────────────────────────
  sendMessage() {
    const text = this.inputText.trim();
    if (!text || !this.selectedModel() || this.isStreaming()) return;

    const userMsg: AIMessage = {
      id: Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const cat = this.selectedCategory();
    const currentView = this.view();

    if (currentView === 'new') {
      // Create a local placeholder ticket; the backend conversation ID
      // arrives via conversationId$ once the first message is sent.
      const tempId = `pending-${Date.now()}`;
      const newTicket: AITicket = {
        id: tempId,
        title: text.length > 60 ? text.substring(0, 57) + '...' : text,
        category: cat,
        status: 'open',
        messages: [userMsg],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.tickets.update(ts => [newTicket, ...ts]);
      this.activeTicket.set({ ...newTicket });
      this.resetThread();
      this.addMessage(userMsg);
      this.view.set('chat');
      this.inputText = '';
      this.currentConversationId = undefined;
      this.requestAIResponse(tempId, text);
    } else {
      // Append to existing ticket's thread
      const at = this.activeTicket();
      if (!at) return;
      this.addMessage(userMsg);
      this.activeTicket.set({ ...at, status: 'open', updatedAt: new Date().toISOString() });
      this.inputText = '';
      this.shouldScrollToBottom = true;
      this.requestAIResponse(at.id, text);
    }
  }

  /** Request a real AI response via streaming from the RabbitIC backend. */
  private requestAIResponse(ticketId: string, userText: string): void {
    this.addMessage({
      id: Date.now() + 1,
      role: 'ai',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    this.isStreaming.set(true);
    this.shouldScrollToBottom = true;

    const { stream$, conversationId$ } = this.aiChatService.sendMessage(
      userText,
      this.selectedModel(),
      this.currentConversationId
    );

    // Listen for the backend conversation ID (for new conversations)
    conversationId$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (convId) => {
        if (convId !== null && this.currentConversationId === undefined) {
          this.currentConversationId = convId;
          const newTicketId = String(convId);
          this.tickets.update(ts => ts.map(t =>
            t.id === ticketId ? { ...t, id: newTicketId } : t
          ));
          const at = this.activeTicket();
          if (at?.id === ticketId) {
            this.activeTicket.set({ ...at, id: newTicketId });
          }
          ticketId = newTicketId;
        }
      },
      error: (err) => console.warn('[Ask AI] Failed to get conversation ID:', err),
    });

    const sub = stream$.pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        this.isStreaming.set(false);
        this.syncActiveTicketFromThread(ticketId, 'answered');
        this.shouldScrollToBottom = true;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (token) => {
        this.appendToLast(token);
        this.shouldScrollToBottom = true;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('[Ask AI] Stream error:', err);
        const list = this.messages();
        const last = list[list.length - 1];
        if (last?.role === 'ai' && !last.content) {
          this.appendToLast(`⚠ ${err.message || 'Connection error. Please try again.'}`);
        }
        this.isStreaming.set(false);
        this.cdr.markForCheck();
      },
    });

    this.streamSub = sub;
  }

  /** Sync the ticket list/active ticket metadata with the current thread once streaming settles. */
  private syncActiveTicketFromThread(ticketId: string, status: TicketStatus): void {
    const msgs = this.messages();
    const updatedAt = new Date().toISOString();
    const at = this.activeTicket();
    if (at) this.activeTicket.set({ ...at, id: ticketId, messages: msgs, status, updatedAt });
    this.tickets.update(ts => ts.map(t => t.id === ticketId ? { ...t, messages: msgs, status, updatedAt } : t));
  }

  private scrollToBottom() {
    try {
      this.messagesEndRef?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch { /* noop */ }
  }
}
