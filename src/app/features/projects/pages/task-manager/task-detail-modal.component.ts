/**
 * ══════════════════════════════════════════════════════════════════
 * TASK DETAIL MODAL — Compact, Tailwind‑first, PrimeNG DatePicker
 *
 * Layout: left column (title, description, subtasks, attachments)
 * + right sidebar (status, priority, due date, assignee, creator).
 * Portal'd into <body> for z-index isolation.
 *
 * Key design decisions:
 *  • All styling is Tailwind utility classes — no custom CSS classes
 *    except essential keyframe animations
 *  • PrimeNG DatePicker for due date selection
 *  • Compact vertical spacing (p-3, gap-2, mb-3)
 *  • Assignee = editable (searchable dropdown)
 *  • Created by = read-only (first project member / creator)
 *  • Subtask inputs with placeholder "Write a subtask…"
 *  • Attachment preview lightbox
 * ══════════════════════════════════════════════════════════════════
 */
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  output,
  Renderer2,
  signal,
  ViewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TitleCasePipe } from '@angular/common';
import { DatePicker } from 'primeng/datepicker';
import {
  LucideAngularModule,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Expand,
  Eye,
  MoreHorizontal,
  Paperclip,
  Plus,
  Search,
  Trash2,
  User,
  X,
  Calendar,
} from 'lucide-angular';
import { LucideIconType } from '../../../../core/models/module.model';
import {
  STATUS_LABELS,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../../models/task.model';
import { TaskBoardService } from '../../services/task-board.service';

interface Subtask {
  id: string;
  text: string;
  completed: boolean;
}

interface Attachment {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'jpg' | 'png' | 'doc' | 'other';
}

const FILE_TYPE_COLORS: Record<string, string> = {
  pdf: 'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400',
  jpg: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400',
  png: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
  doc: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
  other: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const FILE_TYPE_LABELS: Record<string, string> = {
  pdf: 'PDF', jpg: 'JPG', png: 'PNG', doc: 'DOC', other: 'FILE',
};

const STATUSES: readonly TaskStatus[] = ['todo', 'in-progress', 'review', 'done'];
const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

const STATUS_BADGE: Record<TaskStatus, string> = {
  'todo':        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  'in-progress': 'bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-300',
  'review':      'bg-violet-100 text-violet-600 dark:bg-violet-900/60 dark:text-violet-300',
  'done':        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low:    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-300',
  high:   'bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300',
  urgent: 'bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300',
};

const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: 'bg-slate-400', medium: 'bg-blue-500', high: 'bg-amber-500', urgent: 'bg-rose-500',
};

const STATUS_DOT: Record<TaskStatus, string> = {
  'todo': 'bg-slate-400', 'in-progress': 'bg-blue-500', 'review': 'bg-violet-500', 'done': 'bg-emerald-500',
};

const SWIPE_THRESHOLD = 80;

@Component({
  selector: 'app-task-detail-modal',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, TitleCasePipe, DatePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        #portalHost
        class="fixed inset-0 z-[99] flex items-center justify-center isolate"
        role="dialog"
        aria-modal="true"
        aria-label="Task details"
        (click)="onBackdropClick($event)"
      >
        <!-- Backdrop -->
        <div class="fixed inset-0 z-[1] bg-black/55 backdrop-blur-sm" aria-hidden="true"></div>

        <!-- Modal -->
        <div
          #modalContainer
          class="task-modal relative z-[2] flex flex-col w-[94vw] max-w-[820px] h-auto max-h-[90dvh] rounded-xl border border-border bg-card shadow-2xl overflow-hidden transition-all duration-300 will-change-transform"
          [class.!max-w-[96vw]]="expanded()"
          [class.!w-[96vw]]="expanded()"
          [class.!h-[96dvh]]="expanded()"
          [class.!max-h-[96dvh]]="expanded()"
          [style.transform]="swipeTransform()"
          [style.transition]="swiping() ? 'none' : ''"
          (touchstart)="onTouchStart($event)"
          (touchmove)="onTouchMove($event)"
          (touchend)="onTouchEnd()"
          (click)="$event.stopPropagation()"
        >
          <!-- ═══ HEADER ═══ -->
          <header class="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card shrink-0">
            <nav class="flex items-center gap-1.5 flex-wrap text-[13px]" aria-label="Task breadcrumb">
              <span class="hidden sm:inline-flex items-center gap-1.5">
                <span class="text-muted-foreground">Department</span>
                <lucide-icon [img]="ChevronRightIcon" [size]="11" class="text-muted-foreground/50" aria-hidden="true"></lucide-icon>
                <span class="text-muted-foreground">{{ projectName() }}</span>
                <lucide-icon [img]="ChevronRightIcon" [size]="11" class="text-muted-foreground/50" aria-hidden="true"></lucide-icon>
              </span>
              <span class="font-semibold text-foreground">Task Info</span>
            </nav>
            <div class="flex items-center gap-0.5">
              <button type="button" class="flex items-center justify-center w-8 h-8 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" aria-label="More options">
                <lucide-icon [img]="MoreIcon" [size]="15" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" class="flex items-center justify-center w-8 h-8 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" aria-label="Copy link">
                <lucide-icon [img]="CopyIcon" [size]="15" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" (click)="expanded.set(!expanded())" class="hidden sm:flex items-center justify-center w-8 h-8 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                [attr.aria-label]="expanded() ? 'Collapse' : 'Expand'">
                <lucide-icon [img]="ExpandIcon" [size]="15" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" (click)="onClose()" class="flex items-center justify-center w-8 h-8 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" aria-label="Close">
                <lucide-icon [img]="XIcon" [size]="15" aria-hidden="true"></lucide-icon>
              </button>
            </div>
          </header>

          <!-- Swipe handle (mobile) -->
          <div class="hidden max-sm:flex justify-center py-1.5 bg-card shrink-0" aria-hidden="true">
            <div class="w-10 h-1 rounded-full bg-muted-foreground/30"></div>
          </div>

          <!-- ═══ BODY ═══ -->
          <div class="flex flex-1 min-h-0 overflow-hidden max-sm:flex-col max-sm:overflow-y-auto">

            <!-- LEFT COLUMN -->
            <div class="flex-1 min-w-0 overflow-y-auto p-4 border-r border-border bg-card max-sm:border-r-0 max-sm:border-b max-sm:p-3 max-sm:flex-none max-sm:overflow-y-visible">

              <!-- Title + Description -->
              <div class="flex gap-3 items-start p-3.5 rounded-lg bg-muted mb-4">
                <button
                  type="button"
                  class="w-5 h-5 min-w-5 mt-0.5 flex items-center justify-center rounded border-2 border-border bg-background cursor-pointer transition-colors hover:border-primary"
                  [class.!bg-primary]="task()?.status === 'done'"
                  [class.!border-primary]="task()?.status === 'done'"
                  [class.!text-primary-foreground]="task()?.status === 'done'"
                  (click)="toggleDone()"
                  role="checkbox"
                  [attr.aria-checked]="task()?.status === 'done'"
                  [attr.aria-label]="task()?.status === 'done' ? 'Mark incomplete' : 'Mark complete'"
                >
                  @if (task()?.status === 'done') {
                    <lucide-icon [img]="CheckIcon" [size]="12" aria-hidden="true"></lucide-icon>
                  }
                </button>
                <div class="flex-1 min-w-0">
                  <input
                    type="text"
                    class="w-full text-base font-semibold text-foreground bg-transparent border-none outline-none p-0 placeholder:text-muted-foreground/50"
                    [ngModel]="task()?.title ?? ''"
                    (ngModelChange)="titleChange.emit({ taskId: task()!.id, value: $event })"
                    placeholder="Task title"
                    aria-label="Task title"
                  />
                  <textarea
                    class="w-full mt-1.5 text-sm text-foreground bg-transparent border-none outline-none p-0 resize-y min-h-[2rem] font-[inherit] leading-relaxed placeholder:text-muted-foreground/50"
                    [ngModel]="task()?.description ?? ''"
                    (ngModelChange)="descriptionChange.emit({ taskId: task()!.id, value: $event })"
                    placeholder="Add a description for this task…"
                    aria-label="Task description"
                    rows="2"
                  ></textarea>
                </div>
              </div>

              <!-- ── Subtasks ── -->
              <section class="mb-3">
                <button type="button"
                  class="flex items-center justify-between w-full min-h-9 py-1 border-b border-border bg-transparent mb-2 text-left cursor-pointer"
                  (click)="subtasksOpen.set(!subtasksOpen())"
                  [attr.aria-expanded]="subtasksOpen()" aria-controls="subtask-list">
                  <span class="text-[13px] font-semibold text-foreground">Subtasks</span>
                  <lucide-icon [img]="ChevronDownIcon" [size]="15"
                    class="text-muted-foreground transition-transform" [class.rotate-[-90deg]]="!subtasksOpen()" aria-hidden="true">
                  </lucide-icon>
                </button>

                @if (subtasksOpen()) {
                  <div id="subtask-list" class="flex flex-col gap-0.5">
                    @for (sub of subtasks(); track sub.id) {
                      <div class="group flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-muted transition-colors min-h-8">
                        <button type="button"
                          class="w-4 h-4 min-w-4 flex items-center justify-center rounded border-2 border-border bg-background cursor-pointer transition-colors hover:border-primary shrink-0"
                          [class.!bg-primary]="sub.completed"
                          [class.!border-primary]="sub.completed"
                          [class.!text-primary-foreground]="sub.completed"
                          (click)="toggleSubtask(sub.id)"
                          role="checkbox" [attr.aria-checked]="sub.completed"
                          [attr.aria-label]="sub.completed ? 'Uncheck' : 'Check'">
                          @if (sub.completed) {
                            <lucide-icon [img]="CheckIcon" [size]="10" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                        <input type="text"
                          class="flex-1 min-w-0 text-[13px] text-foreground bg-transparent border-none outline-none py-0.5 placeholder:text-muted-foreground/50"
                          [class.line-through]="sub.completed" [class.opacity-50]="sub.completed"
                          [ngModel]="sub.text"
                          (ngModelChange)="updateSubtaskText(sub.id, $event)"
                          placeholder="Write a subtask…"
                          [attr.aria-label]="'Subtask: ' + (sub.text || 'empty')"
                        />
                        <button type="button"
                          class="flex items-center justify-center w-6 h-6 rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-muted transition-all cursor-pointer"
                          (click)="removeSubtask(sub.id)"
                          [attr.aria-label]="'Delete subtask'">
                          <lucide-icon [img]="XIcon" [size]="12" aria-hidden="true"></lucide-icon>
                        </button>
                      </div>
                    }
                    <button type="button" class="flex items-center gap-1.5 min-h-8 py-1 text-[13px] text-muted-foreground hover:text-foreground bg-transparent border-none cursor-pointer transition-colors"
                      (click)="addSubtask()" aria-label="Add subtask">
                      <lucide-icon [img]="PlusIcon" [size]="13" aria-hidden="true"></lucide-icon>
                      Add Subtask
                    </button>
                  </div>
                }
              </section>

              <!-- ── Attachments ── -->
              <section>
                <button type="button"
                  class="flex items-center justify-between w-full min-h-9 py-1 border-b border-border bg-transparent mb-2 text-left cursor-pointer"
                  (click)="attachmentsOpen.set(!attachmentsOpen())"
                  [attr.aria-expanded]="attachmentsOpen()" aria-controls="attachment-list">
                  <span class="text-[13px] font-semibold text-foreground">Attachments</span>
                  <lucide-icon [img]="ChevronDownIcon" [size]="15"
                    class="text-muted-foreground transition-transform" [class.rotate-[-90deg]]="!attachmentsOpen()" aria-hidden="true">
                  </lucide-icon>
                </button>

                @if (attachmentsOpen()) {
                  <div id="attachment-list" class="flex flex-col gap-1.5">
                    @for (file of attachments(); track file.id) {
                      <div class="flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-border bg-background hover:border-primary transition-colors min-h-10">
                        <div class="w-8 h-8 min-w-8 rounded-md flex items-center justify-center" [class]="fileTypeColor(file.type)">
                          <span class="text-[8px] font-bold uppercase tracking-wider">{{ fileTypeLabel(file.type) }}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                          <p class="text-[13px] font-medium text-foreground truncate">{{ file.name }}</p>
                          <p class="text-[10px] text-muted-foreground">{{ file.size }}</p>
                        </div>
                        <div class="flex gap-0.5">
                          <button type="button" class="flex items-center justify-center w-7 h-7 rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                            (click)="previewAttachment(file)" aria-label="Preview attachment">
                            <lucide-icon [img]="EyeIcon" [size]="14" aria-hidden="true"></lucide-icon>
                          </button>
                          <button type="button" class="flex items-center justify-center w-7 h-7 rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer" aria-label="Download">
                            <lucide-icon [img]="DownloadIcon" [size]="14" aria-hidden="true"></lucide-icon>
                          </button>
                          <button type="button" class="flex items-center justify-center w-7 h-7 rounded text-muted-foreground hover:bg-muted hover:text-destructive transition-colors cursor-pointer"
                            (click)="removeAttachment(file.id)" [attr.aria-label]="'Remove ' + file.name">
                            <lucide-icon [img]="XIcon" [size]="14" aria-hidden="true"></lucide-icon>
                          </button>
                        </div>
                      </div>
                    }
                    <button type="button" class="flex items-center gap-1.5 min-h-8 py-1 text-[13px] text-muted-foreground hover:text-foreground bg-transparent border-none cursor-pointer transition-colors"
                      (click)="triggerFilePicker()" aria-label="Add attachment">
                      <lucide-icon [img]="PlusIcon" [size]="13" aria-hidden="true"></lucide-icon>
                      Add attachment
                    </button>
                    <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" aria-hidden="true" />
                  </div>
                }
              </section>
            </div>

            <!-- ═══ RIGHT COLUMN ═══ -->
            <aside class="w-64 shrink-0 overflow-y-auto p-3.5 bg-background max-sm:w-full max-sm:p-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2.5 max-sm:overflow-y-visible max-[400px]:grid-cols-1">

              <!-- Status -->
              <div class="mb-3 max-sm:mb-0">
                <label class="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Status</label>
                <div class="relative">
                  <button type="button"
                    class="flex items-center justify-between gap-1.5 w-full min-h-9 px-2.5 rounded-lg border border-border bg-card cursor-pointer hover:border-primary transition-colors"
                    (click)="toggleDropdown('status')" [attr.aria-expanded]="activeDropdown() === 'status'" aria-haspopup="listbox">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold" [class]="statusBadgeClass()">
                      {{ statusLabel(task()?.status ?? 'todo') }}
                    </span>
                    <lucide-icon [img]="ChevronDownIcon" [size]="13" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'status') {
                    <div class="dropdown-panel absolute top-[calc(100%+3px)] left-0 right-0 z-50 rounded-lg border border-border bg-card shadow-lg p-1 max-h-52 overflow-y-auto" role="listbox">
                      @for (s of statuses; track s) {
                        <button type="button" role="option"
                          class="flex items-center gap-2 w-full min-h-8 px-2 rounded text-[13px] text-foreground bg-transparent hover:bg-muted cursor-pointer transition-colors text-left"
                          [class.bg-muted]="task()?.status === s" [class.font-medium]="task()?.status === s"
                          [attr.aria-selected]="task()?.status === s" (click)="selectStatus(s)">
                          <span class="w-2 h-2 rounded-full shrink-0" [class]="statusDot(s)"></span>
                          {{ statusLabel(s) }}
                          @if (task()?.status === s) {
                            <lucide-icon [img]="CheckIcon" [size]="13" class="ml-auto text-primary" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Priority -->
              <div class="mb-3 max-sm:mb-0">
                <label class="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Priority</label>
                <div class="relative">
                  <button type="button"
                    class="flex items-center justify-between gap-1.5 w-full min-h-9 px-2.5 rounded-lg border border-border bg-card cursor-pointer hover:border-primary transition-colors"
                    (click)="toggleDropdown('priority')" [attr.aria-expanded]="activeDropdown() === 'priority'" aria-haspopup="listbox">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold" [class]="priorityBadgeClass()">
                      {{ (task()?.priority ?? 'medium') | titlecase }}
                    </span>
                    <lucide-icon [img]="ChevronDownIcon" [size]="13" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'priority') {
                    <div class="dropdown-panel absolute top-[calc(100%+3px)] left-0 right-0 z-50 rounded-lg border border-border bg-card shadow-lg p-1 max-h-52 overflow-y-auto" role="listbox">
                      @for (p of priorities; track p) {
                        <button type="button" role="option"
                          class="flex items-center gap-2 w-full min-h-8 px-2 rounded text-[13px] text-foreground bg-transparent hover:bg-muted cursor-pointer transition-colors text-left"
                          [class.bg-muted]="task()?.priority === p" [class.font-medium]="task()?.priority === p"
                          [attr.aria-selected]="task()?.priority === p" (click)="selectPriority(p)">
                          <span class="w-2 h-2 rounded-full shrink-0" [class]="priorityDot(p)"></span>
                          {{ p | titlecase }}
                          @if (task()?.priority === p) {
                            <lucide-icon [img]="CheckIcon" [size]="13" class="ml-auto text-primary" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Due Date (PrimeNG DatePicker) -->
              <div class="mb-3 max-sm:mb-0">
                <label class="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Due Date</label>
                <p-datepicker
                  [ngModel]="dueDateAsDate()"
                  (ngModelChange)="onDatePickerChange($event)"
                  dateFormat="dd M yy"
                  [showIcon]="true"
                  [iconDisplay]="'input'"
                  [showButtonBar]="true"
                  appendTo="body"
                  [styleClass]="'w-full !p-0'"
                  [inputStyleClass]="'!text-[13px] !min-h-9 !rounded-lg !border-border !bg-card !text-foreground !ring-0 !outline-0 !shadow-none'"
                  aria-label="Due date"
                />
              </div>

              <!-- <div class="mb-3 max-sm:mb-0">
              <label class=" text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Due Date</label>
              <p-datepicker
                [ngModel]="dueDateAsDate()"
                (ngModelChange)="onDatePickerChange($event)"
                dateFormat="dd M yy"
                [showIcon]="true"
                [iconDisplay]="'input'"
                [showButtonBar]="true"
                appendTo="body"
                [styleClass]="'w-full'"
                [inputStyleClass]="'!text-[13px] !min-h-9 !rounded-lg !border-border !bg-card !text-foreground'"
                aria-label="Due date"
              ></p-datepicker>
            </div> -->

              <!-- Assignee -->
              <div class="mb-3 max-sm:mb-0">
                <label class="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Assignee</label>
                <div class="relative">
                  <button type="button"
                    class="flex items-center justify-between gap-1.5 w-full min-h-9 px-2.5 rounded-lg border border-border bg-card cursor-pointer hover:border-primary transition-colors"
                    (click)="toggleDropdown('assignee')" [attr.aria-expanded]="activeDropdown() === 'assignee'" aria-haspopup="listbox">
                    @if (assignee(); as member) {
                      <span class="flex items-center gap-1.5">
                        <span class="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0" [class]="member.accent">{{ member.initials }}</span>
                        <span class="text-[13px] font-medium text-foreground truncate">{{ member.name }}</span>
                      </span>
                    } @else {
                      <span class="flex items-center gap-1.5">
                        <lucide-icon [img]="UserIcon" [size]="14" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                        <span class="text-[13px] text-muted-foreground">Unassigned</span>
                      </span>
                    }
                    <lucide-icon [img]="ChevronDownIcon" [size]="13" class="text-muted-foreground ml-auto shrink-0" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'assignee') {
                    <div class="dropdown-panel absolute top-[calc(100%+3px)] left-0 z-50 min-w-56 rounded-lg border border-border bg-card shadow-lg p-1 max-h-64 overflow-y-auto" role="listbox">
                      <!-- Search -->
                      <div class="flex items-center gap-1.5 px-2 py-1.5 border-b border-border mb-1">
                        <lucide-icon [img]="SearchIcon" [size]="13" class="text-muted-foreground shrink-0" aria-hidden="true"></lucide-icon>
                        <input type="text"
                          class="flex-1 min-w-0 text-[13px] text-foreground bg-transparent border-none outline-none placeholder:text-muted-foreground/50"
                          placeholder="Search members…" [ngModel]="memberSearch()" (ngModelChange)="memberSearch.set($event)" aria-label="Search members" />
                      </div>
                      @if (task()?.assigneeId) {
                        <button type="button" class="flex items-center gap-2 w-full min-h-8 px-2 rounded text-[13px] text-muted-foreground hover:bg-muted cursor-pointer transition-colors border-b border-border mb-1"
                          (click)="clearAssignee()">
                          <lucide-icon [img]="XIcon" [size]="13" aria-hidden="true"></lucide-icon>
                          Unassign
                        </button>
                      }
                      @for (member of filteredMembers(); track member.id) {
                        <button type="button" role="option"
                          class="flex items-center gap-2 w-full min-h-8 px-2 rounded text-left bg-transparent hover:bg-muted cursor-pointer transition-colors"
                          [class.bg-muted]="task()?.assigneeId === member.id"
                          [attr.aria-selected]="task()?.assigneeId === member.id"
                          (click)="selectAssignee(member.id)">
                          <span class="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0" [class]="member.accent">{{ member.initials }}</span>
                          <div class="flex flex-col min-w-0">
                            <span class="text-[13px] font-medium text-foreground truncate">{{ member.name }}</span>
                            <span class="text-[10px] text-muted-foreground truncate">{{ member.role }}</span>
                          </div>
                          @if (task()?.assigneeId === member.id) {
                            <lucide-icon [img]="CheckIcon" [size]="13" class="ml-auto text-primary shrink-0" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                      @if (filteredMembers().length === 0) {
                        <div class="py-3 px-2 text-center text-[12px] text-muted-foreground">No members found</div>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Created by (read-only) -->
              <div class="mb-3 max-sm:mb-0">
                <label class="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Created by</label>
                <div class="flex items-center min-h-9 px-2.5 rounded-lg bg-muted/50">
                  @if (creator(); as creatorMember) {
                    <span class="flex items-center gap-1.5">
                      <span class="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0" [class]="creatorMember.accent">{{ creatorMember.initials }}</span>
                      <span class="text-[13px] font-medium text-foreground">{{ creatorMember.name }}</span>
                    </span>
                  } @else {
                    <span class="text-[13px] text-muted-foreground">Unknown</span>
                  }
                </div>
              </div>

            </aside>
          </div>

          <!-- ═══ FOOTER ═══ -->
          <footer class="flex items-center justify-end gap-2.5 px-4 py-2.5 border-t border-border bg-card shrink-0">
            <button type="button"
              class="px-4 min-h-9 rounded-md border border-border bg-background text-[13px] font-medium text-foreground cursor-pointer hover:bg-muted transition-colors"
              (click)="onClose()">
              Cancel
            </button>
            <button type="button"
              class="px-5 min-h-9 rounded-md bg-primary text-[13px] font-semibold text-primary-foreground cursor-pointer hover:opacity-90 transition-opacity shadow-sm"
              (click)="onSave()">
              {{ isNewTask() ? 'Add' : 'Save' }}
            </button>
          </footer>
        </div>
      </div>

      <!-- ═══ ATTACHMENT PREVIEW LIGHTBOX ═══ -->
      @if (previewFile()) {
        <div class="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-sm" (click)="closePreview()">
          <div class="relative bg-card rounded-xl border border-border shadow-2xl max-w-lg w-[90vw] max-h-[80vh] overflow-hidden flex flex-col" (click)="$event.stopPropagation()">
            <header class="flex items-center justify-between px-4 py-2.5 border-b border-border">
              <span class="text-sm font-semibold text-foreground truncate">{{ previewFile()!.name }}</span>
              <button type="button" class="flex items-center justify-center w-7 h-7 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer" (click)="closePreview()" aria-label="Close preview">
                <lucide-icon [img]="XIcon" [size]="15" aria-hidden="true"></lucide-icon>
              </button>
            </header>
            <div class="flex-1 flex items-center justify-center p-6 overflow-auto">
              @if (previewFile()!.type === 'jpg' || previewFile()!.type === 'png') {
                <div class="flex flex-col items-center gap-3 text-center">
                  <div class="w-24 h-24 rounded-xl flex items-center justify-center" [class]="fileTypeColor(previewFile()!.type)">
                    <span class="text-2xl font-bold uppercase">{{ fileTypeLabel(previewFile()!.type) }}</span>
                  </div>
                  <p class="text-sm text-foreground font-medium">{{ previewFile()!.name }}</p>
                  <p class="text-xs text-muted-foreground">Image preview · {{ previewFile()!.size }}</p>
                </div>
              } @else if (previewFile()!.type === 'pdf') {
                <div class="flex flex-col items-center gap-3 text-center">
                  <div class="w-24 h-24 rounded-xl flex items-center justify-center" [class]="fileTypeColor('pdf')">
                    <span class="text-2xl font-bold uppercase">PDF</span>
                  </div>
                  <p class="text-sm text-foreground font-medium">{{ previewFile()!.name }}</p>
                  <p class="text-xs text-muted-foreground">PDF document · {{ previewFile()!.size }}</p>
                  <button class="mt-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity">Download PDF</button>
                </div>
              } @else {
                <div class="flex flex-col items-center gap-3 text-center">
                  <div class="w-24 h-24 rounded-xl flex items-center justify-center" [class]="fileTypeColor(previewFile()!.type)">
                    <span class="text-2xl font-bold uppercase">{{ fileTypeLabel(previewFile()!.type) }}</span>
                  </div>
                  <p class="text-sm text-foreground font-medium">{{ previewFile()!.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ fileTypeLabel(previewFile()!.type) }} file · {{ previewFile()!.size }}</p>
                  <button class="mt-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity">Download</button>
                </div>
              }
            </div>
          </div>
        </div>
      }
    }
  `,
  styles: [
    `
      :host { display: contents; }

      /* Only essential keyframe animations — everything else is Tailwind */
      .task-modal {
        animation: modalFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .dropdown-panel {
        animation: dropdownFadeIn 0.12s ease;
      }

      @keyframes modalFadeIn {
        from { opacity: 0; transform: translateY(16px) scale(0.98); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      @keyframes dropdownFadeIn {
        from { opacity: 0; transform: translateY(-3px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      /* Mobile: full-screen modal */
      @media (max-width: 640px) {
        .task-modal {
          width: 100vw !important;
          max-width: 100vw !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          border-radius: 0 !important;
          border: none !important;
          animation: modalSlideUpMobile 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .dropdown-panel {
          position: fixed !important;
          top: auto !important;
          bottom: 0 !important;
          left: 0 !important;
          right: 0 !important;
          border-radius: 1rem 1rem 0 0 !important;
          max-height: 50dvh !important;
          animation: sheetSlideUp 0.2s ease;
        }
      }

      @keyframes modalSlideUpMobile {
        from { opacity: 0; transform: translateY(100%); }
        to   { opacity: 1; transform: translateY(0); }
      }

      @keyframes sheetSlideUp {
        from { transform: translateY(100%); }
        to   { transform: translateY(0); }
      }
    `,
  ],
})
export class TaskDetailModalComponent implements AfterViewInit, OnDestroy {
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);
  private readonly elRef = inject(ElementRef);
  readonly board = inject(TaskBoardService);

  @ViewChild('portalHost') portalHost!: ElementRef<HTMLElement>;
  @ViewChild('modalContainer') modalContainer!: ElementRef<HTMLElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  readonly open = model<boolean>(false);
  readonly task = input<Task | null>(null);

  // ── Outputs ────────────────────────────────────────────────────
  readonly titleChange = output<{ taskId: string; value: string }>();
  readonly descriptionChange = output<{ taskId: string; value: string }>();
  readonly statusChange = output<{ taskId: string; status: TaskStatus }>();
  readonly priorityChange = output<{ taskId: string; priority: TaskPriority }>();
  readonly dueDateChange = output<{ taskId: string; dueDate: string }>();
  readonly assigneeChange = output<{ taskId: string; memberId: string | null }>();
  readonly deleteTask = output<string>();
  readonly closed = output<void>();

  // ── Icons ──────────────────────────────────────────────────────
  readonly CalendarIcon = Calendar;
  readonly CheckIcon = Check;
  readonly ChevronDownIcon = ChevronDown;
  readonly ChevronRightIcon = ChevronRight;
  readonly CopyIcon = Copy;
  readonly DownloadIcon = Download;
  readonly ExpandIcon = Expand;
  readonly EyeIcon = Eye;
  readonly MoreIcon = MoreHorizontal;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly TrashIcon = Trash2;
  readonly UserIcon = User;
  readonly XIcon = X;

  // ── State ──────────────────────────────────────────────────────
  readonly expanded = signal(false);
  readonly subtasksOpen = signal(true);
  readonly attachmentsOpen = signal(true);
  readonly activeDropdown = signal<'status' | 'priority' | 'assignee' | null>(null);
  readonly memberSearch = signal('');
  readonly previewFile = signal<Attachment | null>(null);

  readonly statuses = STATUSES;
  readonly priorities = PRIORITIES;

  // Swipe
  readonly swiping = signal(false);
  private touchStartY = 0;
  private touchDeltaY = 0;
  private readonly _swipeOffset = signal(0);
  readonly swipeTransform = computed(() => {
    const offset = this._swipeOffset();
    return offset > 0 ? `translateY(${offset}px)` : '';
  });

  private keydownUnlisten: (() => void) | null = null;
  private clickOutsideUnlisten: (() => void) | null = null;
  private portalMoved = false;

  // ── Demo subtasks ──────────────────────────────────────────────
  readonly subtasks = signal<Subtask[]>([
    { id: 'st-1', text: 'Create wireframes for the following onboarding screens: App launch intro, user sign-up, and main feature introduction.', completed: true },
    { id: 'st-2', text: 'Specify the user actions and transitions between each onboarding screen. This could involve taps, swipes, or form submissions.', completed: true },
    { id: 'st-3', text: 'Write brief descriptions or microcopy for each onboarding screen that guides the user through the app\'s core functionalities.', completed: true },
  ]);

  readonly attachments = signal<Attachment[]>([
    { id: 'att-1', name: 'Microcopy_Content.docx', size: '2.89KB', type: 'doc' },
    { id: 'att-2', name: 'Onboarding_Wireframes.pdf', size: '2.89KB', type: 'pdf' },
    { id: 'att-3', name: 'User_Flow_Diagram.png', size: '2.89KB', type: 'png' },
  ]);

  // ═══════════════════════════════════════════════════════════════
  //  COMPUTED
  // ═══════════════════════════════════════════════════════════════

  readonly projectName = computed(() => {
    const t = this.task();
    if (!t) return 'Project';
    return this.board.projectById(t.projectId)?.name ?? 'Project';
  });

  readonly assignee = computed(() => {
    const t = this.task();
    if (!t?.assigneeId) return null;
    return this.board.memberById(t.assigneeId) ?? null;
  });

  /** Creator = first member of the project (distinct from assignee) */
  readonly creator = computed(() => {
    const t = this.task();
    if (!t) return null;
    const project = this.board.projectById(t.projectId);
    if (project?.memberIds.length) return this.board.memberById(project.memberIds[0]) ?? null;
    return null;
  });

  readonly isNewTask = computed(() => this.task()?.title === 'Untitled task');

  /** Convert ISO date string to Date object for PrimeNG DatePicker */
  readonly dueDateAsDate = computed((): Date | null => {
    const t = this.task();
    if (!t?.dueDate) return null;
    return new Date(`${t.dueDate}T00:00:00`);
  });

  readonly statusBadgeClass = computed((): string => STATUS_BADGE[this.task()?.status ?? 'todo']);
  readonly priorityBadgeClass = computed((): string => PRIORITY_BADGE[this.task()?.priority ?? 'medium']);

  readonly filteredMembers = computed((): TeamMember[] => {
    const q = this.memberSearch().trim().toLowerCase();
    const all = this.board.members();
    if (!q) return all;
    return all.filter(m =>
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.initials.toLowerCase().includes(q)
    );
  });

  // ═══════════════════════════════════════════════════════════════
  //  PORTAL EFFECT
  // ═══════════════════════════════════════════════════════════════

  private readonly portalEffect = effect(() => {
    const isOpen = this.open();

    if (isOpen) {
      this.renderer.setStyle(this.document.body, 'overflow', 'hidden');

      this.keydownUnlisten = this.renderer.listen(this.document, 'keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (this.previewFile()) {
            this.previewFile.set(null);
          } else if (this.activeDropdown()) {
            this.activeDropdown.set(null);
          } else {
            this.onClose();
          }
        }
      });

      queueMicrotask(() => {
        if (this.portalHost?.nativeElement && !this.portalMoved) {
          this.document.body.appendChild(this.portalHost.nativeElement);
          this.portalMoved = true;
          this.trapFocus();
        }
      });
    } else {
      this.renderer.removeStyle(this.document.body, 'overflow');
      if (this.keydownUnlisten) { this.keydownUnlisten(); this.keydownUnlisten = null; }
      if (this.portalMoved && this.portalHost?.nativeElement) {
        try { this.elRef.nativeElement.appendChild(this.portalHost.nativeElement); } catch { /* noop */ }
        this.portalMoved = false;
      }
      this.activeDropdown.set(null);
      this.memberSearch.set('');
      this.previewFile.set(null);
    }
  });

  ngAfterViewInit(): void { /* portal handled via effect */ }

  ngOnDestroy(): void {
    this.renderer.removeStyle(this.document.body, 'overflow');
    if (this.keydownUnlisten) this.keydownUnlisten();
    if (this.clickOutsideUnlisten) this.clickOutsideUnlisten();
    if (this.portalMoved && this.portalHost?.nativeElement) {
      try { this.portalHost.nativeElement.remove(); } catch { /* noop */ }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  FOCUS TRAP
  // ═══════════════════════════════════════════════════════════════

  private trapFocus(): void {
    const portal = this.portalHost?.nativeElement;
    if (!portal) return;
    const sel = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const els = portal.querySelectorAll<HTMLElement>(sel);
    if (!els.length) return;
    const first = els[0]; const last = els[els.length - 1];
    first.focus();
    portal.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) { if (this.document.activeElement === first) { e.preventDefault(); last.focus(); } }
      else { if (this.document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  INTERACTIONS
  // ═══════════════════════════════════════════════════════════════

  onBackdropClick(event: MouseEvent): void {
    const el = event.target as HTMLElement;
    if (el === this.portalHost?.nativeElement || el.classList.contains('bg-black/55')) {
      this.onClose();
    }
  }

  onTouchStart(event: TouchEvent): void { this.touchStartY = event.touches[0].clientY; this.touchDeltaY = 0; this.swiping.set(true); }
  onTouchMove(event: TouchEvent): void { this.touchDeltaY = event.touches[0].clientY - this.touchStartY; if (this.touchDeltaY > 0) this._swipeOffset.set(this.touchDeltaY); }
  onTouchEnd(): void { this.swiping.set(false); if (this.touchDeltaY > SWIPE_THRESHOLD) this.onClose(); this._swipeOffset.set(0); this.touchDeltaY = 0; }

  // ═══════════════════════════════════════════════════════════════
  //  DROPDOWNS
  // ═══════════════════════════════════════════════════════════════

  toggleDropdown(name: 'status' | 'priority' | 'assignee'): void {
    this.activeDropdown.set(this.activeDropdown() === name ? null : name);
    this.memberSearch.set('');
  }

  selectStatus(status: TaskStatus): void { const t = this.task(); if (t) { this.statusChange.emit({ taskId: t.id, status }); } this.activeDropdown.set(null); }
  selectPriority(priority: TaskPriority): void { const t = this.task(); if (t) { this.priorityChange.emit({ taskId: t.id, priority }); } this.activeDropdown.set(null); }
  selectAssignee(memberId: string): void { const t = this.task(); if (t) { this.assigneeChange.emit({ taskId: t.id, memberId }); } this.activeDropdown.set(null); this.memberSearch.set(''); }
  clearAssignee(): void { const t = this.task(); if (t) { this.assigneeChange.emit({ taskId: t.id, memberId: null }); } this.activeDropdown.set(null); this.memberSearch.set(''); }

  /** PrimeNG DatePicker change — convert Date back to ISO string */
  onDatePickerChange(date: Date | null): void {
    const t = this.task();
    if (!t || !date) return;
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    this.dueDateChange.emit({ taskId: t.id, dueDate: iso });
  }

  // ═══════════════════════════════════════════════════════════════
  //  HELPERS
  // ═══════════════════════════════════════════════════════════════

  statusLabel(status: TaskStatus): string { return STATUS_LABELS[status]; }
  statusDot(status: TaskStatus): string { return STATUS_DOT[status]; }
  priorityDot(priority: TaskPriority): string { return PRIORITY_DOT[priority]; }
  fileTypeColor(type: string): string { return FILE_TYPE_COLORS[type] ?? FILE_TYPE_COLORS['other']; }
  fileTypeLabel(type: string): string { return FILE_TYPE_LABELS[type] ?? FILE_TYPE_LABELS['other']; }

  onClose(): void { this.open.set(false); this.closed.emit(); }
  onSave(): void { this.open.set(false); this.closed.emit(); }

  toggleDone(): void {
    const t = this.task();
    if (!t) return;
    this.statusChange.emit({ taskId: t.id, status: t.status === 'done' ? 'todo' : 'done' });
  }

  // ── Subtasks ───────────────────────────────────────────────────

  toggleSubtask(id: string): void { this.subtasks.update(l => l.map(s => s.id === id ? { ...s, completed: !s.completed } : s)); }
  updateSubtaskText(id: string, text: string): void { this.subtasks.update(l => l.map(s => s.id === id ? { ...s, text } : s)); }
  addSubtask(): void { this.subtasks.update(l => [...l, { id: `st-${Date.now()}`, text: '', completed: false }]); }
  removeSubtask(id: string): void { this.subtasks.update(l => l.filter(s => s.id !== id)); }

  // ── Attachments ────────────────────────────────────────────────

  removeAttachment(id: string): void { this.attachments.update(l => l.filter(a => a.id !== id)); }

  triggerFilePicker(): void { this.fileInput?.nativeElement?.click(); }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files?.length) return;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'other';
      const type = (['pdf', 'jpg', 'png', 'doc'].includes(ext) ? ext : 'other') as Attachment['type'];
      const sizeKb = (file.size / 1024).toFixed(2);
      this.attachments.update(l => [...l, { id: `att-${Date.now()}-${i}`, name: file.name, size: `${sizeKb}KB`, type }]);
    }
    input.value = '';
  }

  // ── Preview ────────────────────────────────────────────────────

  previewAttachment(file: Attachment): void { this.previewFile.set(file); }
  closePreview(): void { this.previewFile.set(null); }
}