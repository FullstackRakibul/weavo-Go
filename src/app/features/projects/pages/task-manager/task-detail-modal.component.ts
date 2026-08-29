/**
 * ══════════════════════════════════════════════════════════════════
 * TASK DETAIL MODAL — Fully‑editable, solid-background, custom‑dropdown
 *
 * Layout: left column (title, description, subtasks, attachments)
 * + right sidebar (status, priority, due date, assignee, owner).
 * Portal'd into <body> for z-index isolation.
 *
 * All backgrounds are SOLID (no transparency). Every field is inline‑
 * editable. Status / priority / assignee use custom dropdown panels
 * instead of native <select> elements.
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
import {
  LucideAngularModule,
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  Download,
  Expand,
  MoreHorizontal,
  Paperclip,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-angular';
import { LucideIconType } from '../../../../core/models/module.model';
import { PRIORITY_CLASS, STATUS_ICON, formatDueDate } from '../../models/task-ui.const';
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
  pdf: 'PDF',
  jpg: 'JPG',
  png: 'PNG',
  doc: 'DOC',
  other: 'FILE',
};

const STATUSES: readonly TaskStatus[] = ['todo', 'in-progress', 'review', 'done'];
const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

/** Badge colours per status — solid backgrounds */
const STATUS_BADGE: Record<TaskStatus, string> = {
  'todo':        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  'in-progress': 'bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-300',
  'review':      'bg-violet-100 text-violet-600 dark:bg-violet-900/60 dark:text-violet-300',
  'done':        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300',
};

/** Badge colours per priority — solid backgrounds */
const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low:    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-300',
  high:   'bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-300',
  urgent: 'bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300',
};

/** Dot colours per priority */
const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: 'bg-slate-400',
  medium: 'bg-blue-500',
  high: 'bg-amber-500',
  urgent: 'bg-rose-500',
};

/** Dot colours per status */
const STATUS_DOT: Record<TaskStatus, string> = {
  'todo': 'bg-slate-400',
  'in-progress': 'bg-blue-500',
  'review': 'bg-violet-500',
  'done': 'bg-emerald-500',
};

/** Minimum swipe distance (px) to trigger close */
const SWIPE_THRESHOLD = 80;

@Component({
  selector: 'app-task-detail-modal',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, TitleCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <!-- Portal host — rendered into <body> via effect -->
      <div
        #portalHost
        class="task-detail-portal"
        role="dialog"
        aria-modal="true"
        aria-label="Task details"
        (click)="onBackdropClick($event)"
      >
        <!-- Backdrop — blocks all background interaction -->
        <div class="task-detail-backdrop" aria-hidden="true"></div>

        <!-- Modal container -->
        <div
          #modalContainer
          class="task-detail-modal"
          [class.task-detail-modal--expanded]="expanded()"
          [style.transform]="swipeTransform()"
          [style.transition]="swiping() ? 'none' : ''"
          (touchstart)="onTouchStart($event)"
          (touchmove)="onTouchMove($event)"
          (touchend)="onTouchEnd()"
          (click)="$event.stopPropagation()"
        >
          <!-- ═══ HEADER ═══ -->
          <header class="task-detail-header">
            <nav class="task-detail-breadcrumb" aria-label="Task breadcrumb">
              <span class="task-detail-breadcrumb-full">
                <span class="text-muted-foreground">Department</span>
                <lucide-icon [img]="ChevronRightIcon" [size]="12" class="text-muted-foreground/50" aria-hidden="true"></lucide-icon>
                <span class="text-muted-foreground">{{ projectName() }}</span>
                <lucide-icon [img]="ChevronRightIcon" [size]="12" class="text-muted-foreground/50" aria-hidden="true"></lucide-icon>
              </span>
              <span class="font-semibold text-foreground">Task Info</span>
            </nav>

            <div class="flex items-center gap-0.5">
              <button type="button" class="task-detail-header-btn" aria-label="More options" >
                <lucide-icon [img]="MoreIcon" [size]="16" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" class="task-detail-header-btn" aria-label="Copy task link">
                <lucide-icon [img]="CopyIcon" [size]="16" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" (click)="expanded.set(!expanded())" class="task-detail-header-btn task-detail-expand-btn"
                [attr.aria-label]="expanded() ? 'Collapse modal' : 'Expand modal'">
                <lucide-icon [img]="ExpandIcon" [size]="16" aria-hidden="true"></lucide-icon>
              </button>
              <button type="button" (click)="onClose()" class="task-detail-header-btn" aria-label="Close task details">
                <lucide-icon [img]="XIcon" [size]="16" aria-hidden="true"></lucide-icon>
              </button>
            </div>
          </header>

          <!-- Swipe indicator (mobile only) -->
          <div class="task-detail-swipe-handle" aria-hidden="true">
            <div class="task-detail-swipe-bar"></div>
          </div>

          <!-- ═══ BODY ═══ -->
          <div class="task-detail-body">
            <!-- LEFT COLUMN -->
            <div class="task-detail-left">
              <!-- Title block -->
              <div class="task-detail-title-block">
                <button
                  type="button"
                  class="task-detail-check-btn"
                  [class]="task()?.status === 'done' ? 'task-detail-check-btn--done' : ''"
                  (click)="toggleDone()"
                  [attr.aria-label]="task()?.status === 'done' ? 'Mark as incomplete' : 'Mark as complete'"
                  role="checkbox"
                  [attr.aria-checked]="task()?.status === 'done'"
                >
                  @if (task()?.status === 'done') {
                    <lucide-icon [img]="CheckIcon" [size]="14" aria-hidden="true"></lucide-icon>
                  }
                </button>
                <div class="flex-1 min-w-0">
                  <input
                    type="text"
                    class="task-detail-title-input"
                    [ngModel]="task()?.title ?? ''"
                    (ngModelChange)="titleChange.emit({ taskId: task()!.id, value: $event })"
                    placeholder="Task title"
                    aria-label="Task title"
                  />
                  <!-- Editable description textarea -->
                  <textarea
                    class="task-detail-description"
                    [ngModel]="task()?.description ?? ''"
                    (ngModelChange)="descriptionChange.emit({ taskId: task()!.id, value: $event })"
                    placeholder="Add a description for this task…"
                    aria-label="Task description"
                    rows="2"
                  ></textarea>
                </div>
              </div>

              <!-- ── Subtasks ── -->
              <section class="mb-5">
                <button
                  type="button"
                  class="task-detail-section-toggle"
                  (click)="subtasksOpen.set(!subtasksOpen())"
                  [attr.aria-expanded]="subtasksOpen()"
                  aria-controls="subtask-list"
                >
                  <span class="text-sm font-semibold text-foreground">Subtasks</span>
                  <lucide-icon
                    [img]="ChevronDownIcon" [size]="16"
                    class="text-muted-foreground transition-transform"
                    [class]="!subtasksOpen() ? 'rotate-[-90deg]' : ''"
                    aria-hidden="true"
                  ></lucide-icon>
                </button>

                @if (subtasksOpen()) {
                  <div id="subtask-list" class="flex flex-col gap-1">
                    @for (sub of subtasks(); track sub.id) {
                      <div class="task-detail-subtask-row">
                        <button
                          type="button"
                          class="task-detail-subtask-check"
                          [class]="sub.completed ? 'task-detail-subtask-check--done' : ''"
                          (click)="toggleSubtask(sub.id)"
                          [attr.aria-label]="sub.completed ? 'Uncheck subtask' : 'Check subtask'"
                          role="checkbox"
                          [attr.aria-checked]="sub.completed"
                        >
                          @if (sub.completed) {
                            <lucide-icon [img]="CheckIcon" [size]="12" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                        <!-- Editable subtask text -->
                        <input
                          type="text"
                          class="task-detail-subtask-input"
                          [class]="sub.completed ? 'line-through opacity-50' : ''"
                          [ngModel]="sub.text"
                          (ngModelChange)="updateSubtaskText(sub.id, $event)"
                          [attr.aria-label]="'Subtask: ' + sub.text"
                        />
                        <button
                          type="button"
                          class="task-detail-subtask-delete"
                          (click)="removeSubtask(sub.id)"
                          [attr.aria-label]="'Delete subtask: ' + sub.text"
                        >
                          <lucide-icon [img]="XIcon" [size]="13" aria-hidden="true"></lucide-icon>
                        </button>
                      </div>
                    }
                    <button type="button" class="task-detail-add-btn" (click)="addSubtask()" aria-label="Add subtask">
                      <lucide-icon [img]="PlusIcon" [size]="14" aria-hidden="true"></lucide-icon>
                      Add Subtask
                    </button>
                  </div>
                }
              </section>

              <!-- ── Attachments ── -->
              <section>
                <button
                  type="button"
                  class="task-detail-section-toggle"
                  (click)="attachmentsOpen.set(!attachmentsOpen())"
                  [attr.aria-expanded]="attachmentsOpen()"
                  aria-controls="attachment-list"
                >
                  <span class="text-sm font-semibold text-foreground">Attachments</span>
                  <lucide-icon
                    [img]="ChevronDownIcon" [size]="16"
                    class="text-muted-foreground transition-transform"
                    [class]="!attachmentsOpen() ? 'rotate-[-90deg]' : ''"
                    aria-hidden="true"
                  ></lucide-icon>
                </button>

                @if (attachmentsOpen()) {
                  <div id="attachment-list" class="flex flex-col gap-2">
                    @for (file of attachments(); track file.id) {
                      <div class="task-detail-attachment-row">
                        <div class="task-detail-file-badge" [class]="fileTypeColor(file.type)">
                          <span class="text-[9px] font-bold uppercase tracking-wider">{{ fileTypeLabel(file.type) }}</span>
                        </div>
                        <div class="flex-1 min-w-0">
                          <p class="text-sm font-medium text-foreground truncate">{{ file.name }}</p>
                          <p class="text-[11px] text-muted-foreground">{{ file.size }}</p>
                        </div>
                        <div class="flex gap-0.5">
                          <button type="button" class="task-detail-icon-btn" aria-label="Download attachment">
                            <lucide-icon [img]="DownloadIcon" [size]="15" aria-hidden="true"></lucide-icon>
                          </button>
                          <button type="button" class="task-detail-icon-btn" (click)="removeAttachment(file.id)"
                            [attr.aria-label]="'Remove ' + file.name">
                            <lucide-icon [img]="XIcon" [size]="15" aria-hidden="true"></lucide-icon>
                          </button>
                        </div>
                      </div>
                    }
                    <button type="button" class="task-detail-add-btn" (click)="triggerFilePicker()" aria-label="Add attachment">
                      <lucide-icon [img]="PlusIcon" [size]="14" aria-hidden="true"></lucide-icon>
                      Add attachment
                    </button>
                    <!-- Hidden file input for attachment picker -->
                    <input #fileInput type="file" class="hidden" (change)="onFileSelected($event)" aria-hidden="true" />
                  </div>
                }
              </section>
            </div>

            <!-- ═══════════ RIGHT COLUMN (properties) ═══════════ -->
            <aside class="task-detail-right">

              <!-- ── Status (custom dropdown) ── -->
              <div class="task-detail-field">
                <label class="task-detail-field-label">Status</label>
                <div class="task-detail-dropdown-host">
                  <button type="button" class="task-detail-dropdown-trigger" (click)="toggleDropdown('status')"
                    [attr.aria-expanded]="activeDropdown() === 'status'" aria-haspopup="listbox" aria-label="Select status">
                    <span class="task-detail-badge" [class]="statusBadgeClass()">
                      {{ statusLabel(task()?.status ?? 'todo') }}
                    </span>
                    <lucide-icon [img]="ChevronDownIcon" [size]="14" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'status') {
                    <div class="task-detail-dropdown-panel" role="listbox" aria-label="Status options">
                      @for (s of statuses; track s) {
                        <button type="button" class="task-detail-dropdown-item" role="option"
                          [attr.aria-selected]="task()?.status === s"
                          [class.task-detail-dropdown-item--active]="task()?.status === s"
                          (click)="selectStatus(s)">
                          <span class="task-detail-dot" [class]="statusDot(s)"></span>
                          <span>{{ statusLabel(s) }}</span>
                          @if (task()?.status === s) {
                            <lucide-icon [img]="CheckIcon" [size]="14" class="ml-auto text-primary" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- ── Priority (custom dropdown) ── -->
              <div class="task-detail-field">
                <label class="task-detail-field-label">Priority</label>
                <div class="task-detail-dropdown-host">
                  <button type="button" class="task-detail-dropdown-trigger" (click)="toggleDropdown('priority')"
                    [attr.aria-expanded]="activeDropdown() === 'priority'" aria-haspopup="listbox" aria-label="Select priority">
                    <span class="task-detail-badge" [class]="priorityBadgeClass()">
                      {{ (task()?.priority ?? 'medium') | titlecase }}
                    </span>
                    <lucide-icon [img]="ChevronDownIcon" [size]="14" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'priority') {
                    <div class="task-detail-dropdown-panel" role="listbox" aria-label="Priority options">
                      @for (p of priorities; track p) {
                        <button type="button" class="task-detail-dropdown-item" role="option"
                          [attr.aria-selected]="task()?.priority === p"
                          [class.task-detail-dropdown-item--active]="task()?.priority === p"
                          (click)="selectPriority(p)">
                          <span class="task-detail-dot" [class]="priorityDot(p)"></span>
                          <span>{{ p | titlecase }}</span>
                          @if (task()?.priority === p) {
                            <lucide-icon [img]="CheckIcon" [size]="14" class="ml-auto text-primary" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- ── Due Date (native date input) ── -->
              <div class="task-detail-field">
                <label class="task-detail-field-label">Due Date</label>
                <div class="task-detail-date-wrap">
                  <lucide-icon [img]="CalendarIcon" [size]="15" class="text-muted-foreground shrink-0" aria-hidden="true"></lucide-icon>
                  <input
                    type="date"
                    class="task-detail-date-input"
                    [ngModel]="task()?.dueDate ?? ''"
                    (ngModelChange)="onDueDateChange($event)"
                    aria-label="Due date"
                  />
                </div>
              </div>

              <!-- ── Assignee (searchable dropdown) ── -->
              <div class="task-detail-field">
                <label class="task-detail-field-label">Assignee</label>
                <div class="task-detail-dropdown-host">
                  <button type="button" class="task-detail-dropdown-trigger" (click)="toggleDropdown('assignee')"
                    [attr.aria-expanded]="activeDropdown() === 'assignee'" aria-haspopup="listbox" aria-label="Select assignee">
                    @if (assignee(); as member) {
                      <span class="task-detail-assignee-chip">
                        <span class="task-detail-avatar" [class]="member.accent">{{ member.initials }}</span>
                        <span class="text-sm font-medium text-foreground">{{ member.name }}</span>
                      </span>
                    } @else {
                      <span class="flex items-center gap-2">
                        <lucide-icon [img]="UserIcon" [size]="15" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                        <span class="text-sm text-muted-foreground">Unassigned</span>
                      </span>
                    }
                    <lucide-icon [img]="ChevronDownIcon" [size]="14" class="text-muted-foreground ml-auto" aria-hidden="true"></lucide-icon>
                  </button>
                  @if (activeDropdown() === 'assignee') {
                    <div class="task-detail-dropdown-panel task-detail-dropdown-panel--wide" role="listbox" aria-label="Assignee options">
                      <!-- Search bar -->
                      <div class="task-detail-dropdown-search">
                        <lucide-icon [img]="SearchIcon" [size]="14" class="text-muted-foreground shrink-0" aria-hidden="true"></lucide-icon>
                        <input
                          type="text"
                          class="task-detail-dropdown-search-input"
                          placeholder="Search members…"
                          [ngModel]="memberSearch()"
                          (ngModelChange)="memberSearch.set($event)"
                          aria-label="Search team members"
                        />
                      </div>
                      <!-- Clear option -->
                      @if (task()?.assigneeId) {
                        <button type="button" class="task-detail-dropdown-item task-detail-dropdown-item--clear" (click)="clearAssignee()">
                          <lucide-icon [img]="XIcon" [size]="14" class="text-muted-foreground" aria-hidden="true"></lucide-icon>
                          <span class="text-muted-foreground">Unassign</span>
                        </button>
                      }
                      <!-- Member list -->
                      @for (member of filteredMembers(); track member.id) {
                        <button type="button" class="task-detail-dropdown-item" role="option"
                          [attr.aria-selected]="task()?.assigneeId === member.id"
                          [class.task-detail-dropdown-item--active]="task()?.assigneeId === member.id"
                          (click)="selectAssignee(member.id)">
                          <span class="task-detail-avatar task-detail-avatar--sm" [class]="member.accent">{{ member.initials }}</span>
                          <div class="flex flex-col min-w-0">
                            <span class="text-sm font-medium text-foreground truncate">{{ member.name }}</span>
                            <span class="text-[11px] text-muted-foreground truncate">{{ member.role }}</span>
                          </div>
                          @if (task()?.assigneeId === member.id) {
                            <lucide-icon [img]="CheckIcon" [size]="14" class="ml-auto text-primary shrink-0" aria-hidden="true"></lucide-icon>
                          }
                        </button>
                      }
                      @if (filteredMembers().length === 0) {
                        <div class="task-detail-dropdown-empty">No members found</div>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- ── Owner ── -->
              <div class="task-detail-field">
                <label class="task-detail-field-label">Owner</label>
                <div class="flex items-center min-h-11">
                  @if (owner(); as ownerMember) {
                    <span class="task-detail-assignee-chip">
                      <span class="task-detail-avatar" [class]="ownerMember.accent">{{ ownerMember.initials }}</span>
                      <span class="text-sm font-medium text-foreground">{{ ownerMember.name }}</span>
                    </span>
                  } @else {
                    <span class="text-sm text-muted-foreground">No owner</span>
                  }
                </div>
              </div>
            </aside>
          </div>

          <!-- ═══ FOOTER ═══ -->
          <footer class="task-detail-footer">
            <button type="button" class="task-detail-cancel-btn" (click)="onClose()" aria-label="Cancel and close">
              Cancel
            </button>
            <button type="button" class="task-detail-save-btn" (click)="onSave()" [attr.aria-label]="isNewTask() ? 'Add task' : 'Save changes'">
              {{ isNewTask() ? 'Add' : 'Save' }}
            </button>
          </footer>
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host { display: contents; }

      /* ═══ PORTAL ═══ */
      .task-detail-portal {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        isolation: isolate;
      }

      /* ═══ BACKDROP — solid dark ═══ */
      .task-detail-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1;
        background: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
      }

      /* ═══ MODAL — solid card bg ═══ */
      .task-detail-modal {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        width: 94vw;
        max-width: 820px;
        max-height: 90dvh;
        border-radius: 1rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.03);
        overflow: hidden;
        animation: modalFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        will-change: transform, opacity;
      }

      .task-detail-modal--expanded {
        max-width: 95vw;
        width: 95vw;
        max-height: 95dvh;
      }

      /* ═══ HEADER ═══ */
      .task-detail-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem 1.25rem;
        border-bottom: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        flex-shrink: 0;
      }

      .task-detail-breadcrumb {
        display: flex;
        align-items: center;
        gap: 0.375rem;
        flex-wrap: wrap;
        font-size: 0.875rem;
      }

      .task-detail-breadcrumb-full {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
      }

      .task-detail-header-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 2.75rem;
        min-height: 2.75rem;
        padding: 0.375rem;
        border-radius: 0.375rem;
        border: none;
        background: transparent;
        color: hsl(var(--muted-foreground));
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }

      .task-detail-header-btn:hover {
        background: hsl(var(--muted));
        color: hsl(var(--foreground));
      }

      /* ═══ SWIPE HANDLE (mobile) ═══ */
      .task-detail-swipe-handle {
        display: none;
        justify-content: center;
        padding: 0.5rem 0 0.25rem;
        flex-shrink: 0;
        background: hsl(var(--card));
      }

      .task-detail-swipe-bar {
        width: 2.5rem;
        height: 0.25rem;
        border-radius: 9999px;
        background: hsl(var(--muted-foreground));
        opacity: 0.35;
      }

      /* ═══ BODY ═══ */
      .task-detail-body {
        display: flex;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }

      .task-detail-left {
        flex: 1;
        min-width: 0;
        overflow-y: auto;
        padding: 1.5rem;
        border-right: 1px solid hsl(var(--border));
        background: hsl(var(--card));
      }

      .task-detail-right {
        width: 15rem;
        flex-shrink: 0;
        overflow-y: auto;
        padding: 1.5rem;
        background: hsl(var(--background));
      }

      /* ═══ TITLE BLOCK — solid muted bg ═══ */
      .task-detail-title-block {
        display: flex;
        gap: 0.875rem;
        align-items: flex-start;
        padding: 1.25rem;
        border-radius: 0.75rem;
        background: hsl(var(--muted));
        margin-bottom: 1.5rem;
      }

      .task-detail-title-input {
        width: 100%;
        font-size: 1.125rem;
        font-weight: 600;
        color: hsl(var(--foreground));
        background: transparent;
        border: none;
        outline: none;
        padding: 0;
      }

      .task-detail-title-input::placeholder {
        color: hsl(var(--muted-foreground));
        opacity: 0.6;
      }

      /* ═══ EDITABLE DESCRIPTION ═══ */
      .task-detail-description {
        width: 100%;
        margin-top: 0.5rem;
        font-size: 0.875rem;
        line-height: 1.5;
        color: hsl(var(--foreground));
        background: transparent;
        border: none;
        outline: none;
        padding: 0;
        resize: vertical;
        min-height: 2.5rem;
        font-family: inherit;
      }

      .task-detail-description::placeholder {
        color: hsl(var(--muted-foreground));
        opacity: 0.6;
      }

      /* ═══ CHECK BUTTON ═══ */
      .task-detail-check-btn {
        width: 1.625rem;
        height: 1.625rem;
        min-width: 1.625rem;
        min-height: 2.75rem;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 0.375rem;
        border: 2px solid hsl(var(--border));
        background: hsl(var(--background));
        cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease;
      }

      .task-detail-check-btn:hover { border-color: hsl(var(--primary)); }
      .task-detail-check-btn--done {
        background: hsl(var(--primary)) !important;
        border-color: hsl(var(--primary)) !important;
        color: hsl(var(--primary-foreground)) !important;
      }

      /* ═══ SECTION TOGGLE ═══ */
      .task-detail-section-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        min-height: 2.75rem;
        padding: 0.5rem 0;
        border: none;
        border-bottom: 1px solid hsl(var(--border));
        background: transparent;
        margin-bottom: 0.75rem;
        text-align: left;
        cursor: pointer;
      }

      /* ═══ SUBTASK ROW ═══ */
      .task-detail-subtask-row {
        display: flex;
        align-items: center;
        gap: 0.625rem;
        padding: 0.25rem 0.5rem;
        min-height: 2.75rem;
        border-radius: 0.5rem;
        transition: background 0.1s ease;
      }

      .task-detail-subtask-row:hover {
        background: hsl(var(--muted));
      }

      .task-detail-subtask-check {
        width: 1.25rem;
        height: 1.25rem;
        min-width: 1.25rem;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 0.25rem;
        border: 2px solid hsl(var(--border));
        background: hsl(var(--background));
        cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease;
        flex-shrink: 0;
      }

      .task-detail-subtask-check:hover { border-color: hsl(var(--primary)); }
      .task-detail-subtask-check--done {
        background: hsl(var(--primary)) !important;
        border-color: hsl(var(--primary)) !important;
        color: hsl(var(--primary-foreground)) !important;
      }

      .task-detail-subtask-input {
        flex: 1;
        min-width: 0;
        font-size: 0.875rem;
        color: hsl(var(--foreground));
        background: transparent;
        border: none;
        outline: none;
        padding: 0.25rem 0;
      }

      .task-detail-subtask-delete {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 2rem;
        min-height: 2rem;
        border-radius: 0.25rem;
        border: none;
        background: transparent;
        color: hsl(var(--muted-foreground));
        cursor: pointer;
        opacity: 0;
        transition: opacity 0.1s ease, color 0.1s ease, background 0.1s ease;
      }

      .task-detail-subtask-row:hover .task-detail-subtask-delete { opacity: 1; }
      .task-detail-subtask-delete:hover { color: hsl(var(--destructive)); background: hsl(var(--muted)); }

      /* ═══ ATTACHMENT ROW — solid bg ═══ */
      .task-detail-attachment-row {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.625rem;
        border-radius: 0.5rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--background));
        min-height: 2.75rem;
        transition: border-color 0.15s ease;
      }

      .task-detail-attachment-row:hover { border-color: hsl(var(--primary)); }

      .task-detail-file-badge {
        width: 2.25rem;
        height: 2.25rem;
        min-width: 2.25rem;
        border-radius: 0.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .task-detail-icon-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 2.25rem;
        min-height: 2.25rem;
        padding: 0.25rem;
        border-radius: 0.375rem;
        border: none;
        background: transparent;
        color: hsl(var(--muted-foreground));
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }

      .task-detail-icon-btn:hover {
        background: hsl(var(--muted));
        color: hsl(var(--foreground));
      }

      .task-detail-add-btn {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.75rem;
        padding: 0.25rem 0;
        font-size: 0.875rem;
        color: hsl(var(--muted-foreground));
        background: transparent;
        border: none;
        cursor: pointer;
        transition: color 0.15s ease;
      }

      .task-detail-add-btn:hover { color: hsl(var(--foreground)); }

      /* ═══ FIELD COMPONENTS ═══ */
      .task-detail-field {
        margin-bottom: 1.25rem;
      }

      .task-detail-field:last-child { margin-bottom: 0; }

      .task-detail-field-label {
        display: block;
        font-size: 0.75rem;
        font-weight: 600;
        color: hsl(var(--muted-foreground));
        margin-bottom: 0.375rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      /* ═══ CUSTOM DROPDOWN ═══ */
      .task-detail-dropdown-host {
        position: relative;
      }

      .task-detail-dropdown-trigger {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        width: 100%;
        min-height: 2.75rem;
        padding: 0.375rem 0.75rem;
        border-radius: 0.5rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        cursor: pointer;
        transition: border-color 0.15s ease;
      }

      .task-detail-dropdown-trigger:hover {
        border-color: hsl(var(--primary));
      }

      .task-detail-dropdown-panel {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        right: 0;
        z-index: 50;
        border-radius: 0.5rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        box-shadow: 0 8px 30px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06);
        padding: 0.25rem;
        animation: dropdownFadeIn 0.15s ease;
        max-height: 16rem;
        overflow-y: auto;
      }

      .task-detail-dropdown-panel--wide {
        min-width: 14rem;
        right: auto;
      }

      .task-detail-dropdown-item {
        display: flex;
        align-items: center;
        gap: 0.625rem;
        width: 100%;
        min-height: 2.5rem;
        padding: 0.375rem 0.625rem;
        border-radius: 0.375rem;
        border: none;
        background: transparent;
        font-size: 0.875rem;
        color: hsl(var(--foreground));
        cursor: pointer;
        transition: background 0.1s ease;
        text-align: left;
      }

      .task-detail-dropdown-item:hover {
        background: hsl(var(--muted));
      }

      .task-detail-dropdown-item--active {
        background: hsl(var(--muted));
        font-weight: 500;
      }

      .task-detail-dropdown-item--clear {
        border-bottom: 1px solid hsl(var(--border));
        border-radius: 0.375rem 0.375rem 0 0;
        margin-bottom: 0.25rem;
      }

      .task-detail-dropdown-empty {
        padding: 1rem 0.75rem;
        text-align: center;
        font-size: 0.8125rem;
        color: hsl(var(--muted-foreground));
      }

      /* Dropdown search bar */
      .task-detail-dropdown-search {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 0.625rem;
        border-bottom: 1px solid hsl(var(--border));
        margin-bottom: 0.25rem;
      }

      .task-detail-dropdown-search-input {
        flex: 1;
        min-width: 0;
        font-size: 0.875rem;
        color: hsl(var(--foreground));
        background: transparent;
        border: none;
        outline: none;
        padding: 0;
      }

      .task-detail-dropdown-search-input::placeholder {
        color: hsl(var(--muted-foreground));
        opacity: 0.6;
      }

      /* Dot indicator */
      .task-detail-dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 9999px;
        flex-shrink: 0;
      }

      /* Badge */
      .task-detail-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.25rem 0.625rem;
        border-radius: 0.375rem;
        font-size: 0.75rem;
        font-weight: 600;
      }

      /* ═══ DATE INPUT ═══ */
      .task-detail-date-wrap {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.75rem;
        padding: 0.375rem 0.75rem;
        border-radius: 0.5rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        transition: border-color 0.15s ease;
      }

      .task-detail-date-wrap:focus-within {
        border-color: hsl(var(--primary));
      }

      .task-detail-date-input {
        flex: 1;
        font-size: 0.875rem;
        font-weight: 500;
        color: hsl(var(--foreground));
        background: transparent;
        border: none;
        outline: none;
        cursor: pointer;
      }

      .task-detail-date-input::-webkit-calendar-picker-indicator {
        cursor: pointer;
        opacity: 0.5;
      }

      /* ═══ ASSIGNEE CHIP ═══ */
      .task-detail-assignee-chip {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }

      .task-detail-avatar {
        width: 1.625rem;
        height: 1.625rem;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.5625rem;
        font-weight: 700;
        border: 1px solid transparent;
        flex-shrink: 0;
      }

      .task-detail-avatar--sm {
        width: 1.5rem;
        height: 1.5rem;
        font-size: 0.5rem;
      }

      /* ═══ FOOTER — solid bg ═══ */
      .task-detail-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.75rem;
        padding: 1rem 1.25rem;
        border-top: 1px solid hsl(var(--border));
        background: hsl(var(--card));
        flex-shrink: 0;
      }

      .task-detail-cancel-btn {
        padding: 0.5rem 1.25rem;
        min-height: 2.75rem;
        border-radius: 0.375rem;
        border: 1px solid hsl(var(--border));
        background: hsl(var(--background));
        font-size: 0.875rem;
        font-weight: 500;
        color: hsl(var(--foreground));
        cursor: pointer;
        transition: background 0.15s ease;
      }

      .task-detail-cancel-btn:hover { background: hsl(var(--muted)); }

      .task-detail-save-btn {
        padding: 0.5rem 1.5rem;
        min-height: 2.75rem;
        border-radius: 0.375rem;
        border: none;
        background: hsl(var(--primary));
        font-size: 0.875rem;
        font-weight: 600;
        color: hsl(var(--primary-foreground));
        cursor: pointer;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        transition: opacity 0.15s ease;
      }

      .task-detail-save-btn:hover { opacity: 0.9; }

      /* ═══ ANIMATIONS ═══ */
      @keyframes modalFadeIn {
        from { opacity: 0; transform: translateY(16px) scale(0.98); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      @keyframes dropdownFadeIn {
        from { opacity: 0; transform: translateY(-4px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      /* ═══ MOBILE (≤ 700px) — full screen, stacked ═══ */
      @media (max-width: 700px) {
        .task-detail-portal { align-items: stretch; justify-content: stretch; }

        .task-detail-modal {
          width: 100vw; max-width: 100vw;
          height: 100dvh; max-height: 100dvh;
          border-radius: 0; border: none;
          animation: modalSlideUpMobile 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .task-detail-modal--expanded { max-width: 100vw; width: 100vw; max-height: 100dvh; }
        .task-detail-backdrop { background: rgba(0,0,0,0.6); }
        .task-detail-swipe-handle { display: flex; }
        .task-detail-expand-btn { display: none; }

        .task-detail-body { flex-direction: column; overflow-y: auto; }
        .task-detail-left { border-right: none; border-bottom: 1px solid hsl(var(--border)); padding: 1rem; flex: none; overflow-y: visible; }
        .task-detail-right { width: 100%; padding: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; overflow-y: visible; }
        .task-detail-field { margin-bottom: 0; }
        .task-detail-header { padding: 0.625rem 1rem; }
        .task-detail-footer { padding: 0.75rem 1rem; }

        .task-detail-dropdown-panel { position: fixed; top: auto; bottom: 0; left: 0; right: 0; border-radius: 1rem 1rem 0 0; max-height: 50dvh; animation: sheetSlideUp 0.2s ease; }
        .task-detail-dropdown-panel--wide { min-width: auto; }
      }

      @media (max-width: 400px) {
        .task-detail-right { grid-template-columns: 1fr; }
      }

      @media (max-width: 480px) {
        .task-detail-breadcrumb-full { display: none; }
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

  /** Which dropdown is currently open: null = none */
  readonly activeDropdown = signal<'status' | 'priority' | 'assignee' | null>(null);

  /** Assignee search term */
  readonly memberSearch = signal('');

  readonly statuses = STATUSES;
  readonly priorities = PRIORITIES;

  // Swipe state
  readonly swiping = signal(false);
  private touchStartY = 0;
  private touchDeltaY = 0;
  private readonly _swipeOffset = signal(0);
  readonly swipeTransform = computed(() => {
    const offset = this._swipeOffset();
    return offset > 0 ? `translateY(${offset}px)` : '';
  });

  // Cleanup
  private keydownUnlisten: (() => void) | null = null;
  private clickOutsideUnlisten: (() => void) | null = null;
  private portalMoved = false;

  // ── Demo subtasks ──────────────────────────────────────────────
  readonly subtasks = signal<Subtask[]>([
    { id: 'st-1', text: 'Create wireframes for the following onboarding screens: App launch intro, user sign-up, and main feature introduction.', completed: true },
    { id: 'st-2', text: 'Specify the user actions and transitions between each onboarding screen. This could involve taps, swipes, or form submissions.', completed: true },
    { id: 'st-3', text: 'Write brief descriptions or microcopy for each onboarding screen that guides the user through the app\'s core functionalities.', completed: true },
  ]);

  // ── Demo attachments ───────────────────────────────────────────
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

  readonly owner = computed(() => {
    const t = this.task();
    if (!t) return null;
    if (t.assigneeId) return this.board.memberById(t.assigneeId) ?? null;
    const project = this.board.projectById(t.projectId);
    if (project?.memberIds.length) return this.board.memberById(project.memberIds[0]) ?? null;
    return null;
  });

  readonly formattedDueDate = computed(() => {
    const t = this.task();
    if (!t) return 'No date';
    const d = new Date(`${t.dueDate}T00:00:00`);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  });

  readonly isNewTask = computed(() => this.task()?.title === 'Untitled task');

  readonly statusBadgeClass = computed((): string => {
    const s = this.task()?.status ?? 'todo';
    return STATUS_BADGE[s];
  });

  readonly priorityBadgeClass = computed((): string => {
    const p = this.task()?.priority ?? 'medium';
    return PRIORITY_BADGE[p];
  });

  /** Filtered members for the searchable assignee dropdown */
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
          if (this.activeDropdown()) {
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

      if (this.keydownUnlisten) {
        this.keydownUnlisten();
        this.keydownUnlisten = null;
      }

      if (this.portalMoved && this.portalHost?.nativeElement) {
        try {
          this.elRef.nativeElement.appendChild(this.portalHost.nativeElement);
        } catch {
          // Element may already be removed
        }
        this.portalMoved = false;
      }

      // Reset dropdown / search state
      this.activeDropdown.set(null);
      this.memberSearch.set('');
    }
  });

  ngAfterViewInit(): void {
    // Portal handled reactively via the effect
  }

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
    if (els.length === 0) return;

    const first = els[0];
    const last = els[els.length - 1];
    first.focus();

    portal.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (this.document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (this.document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  BACKDROP / CLICK OUTSIDE
  // ═══════════════════════════════════════════════════════════════

  onBackdropClick(event: MouseEvent): void {
    // Only close if clicking directly on the portal (backdrop area)
    if ((event.target as HTMLElement).classList.contains('task-detail-portal') ||
        (event.target as HTMLElement).classList.contains('task-detail-backdrop')) {
      this.onClose();
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  SWIPE TO CLOSE
  // ═══════════════════════════════════════════════════════════════

  onTouchStart(event: TouchEvent): void {
    this.touchStartY = event.touches[0].clientY;
    this.touchDeltaY = 0;
    this.swiping.set(true);
  }

  onTouchMove(event: TouchEvent): void {
    this.touchDeltaY = event.touches[0].clientY - this.touchStartY;
    if (this.touchDeltaY > 0) {
      this._swipeOffset.set(this.touchDeltaY);
    }
  }

  onTouchEnd(): void {
    this.swiping.set(false);
    if (this.touchDeltaY > SWIPE_THRESHOLD) {
      this.onClose();
    }
    this._swipeOffset.set(0);
    this.touchDeltaY = 0;
  }

  // ═══════════════════════════════════════════════════════════════
  //  DROPDOWN MANAGEMENT
  // ═══════════════════════════════════════════════════════════════

  toggleDropdown(name: 'status' | 'priority' | 'assignee'): void {
    if (this.activeDropdown() === name) {
      this.activeDropdown.set(null);
      this.memberSearch.set('');
    } else {
      this.activeDropdown.set(name);
      this.memberSearch.set('');
    }
  }

  selectStatus(status: TaskStatus): void {
    const t = this.task();
    if (!t) return;
    this.statusChange.emit({ taskId: t.id, status });
    this.activeDropdown.set(null);
  }

  selectPriority(priority: TaskPriority): void {
    const t = this.task();
    if (!t) return;
    this.priorityChange.emit({ taskId: t.id, priority });
    this.activeDropdown.set(null);
  }

  selectAssignee(memberId: string): void {
    const t = this.task();
    if (!t) return;
    this.assigneeChange.emit({ taskId: t.id, memberId });
    this.activeDropdown.set(null);
    this.memberSearch.set('');
  }

  clearAssignee(): void {
    const t = this.task();
    if (!t) return;
    this.assigneeChange.emit({ taskId: t.id, memberId: null });
    this.activeDropdown.set(null);
    this.memberSearch.set('');
  }

  onDueDateChange(date: string): void {
    const t = this.task();
    if (!t || !date) return;
    this.dueDateChange.emit({ taskId: t.id, dueDate: date });
  }

  // ═══════════════════════════════════════════════════════════════
  //  HELPERS
  // ═══════════════════════════════════════════════════════════════

  statusLabel(status: TaskStatus): string {
    return STATUS_LABELS[status];
  }

  statusDot(status: TaskStatus): string {
    return STATUS_DOT[status];
  }

  priorityDot(priority: TaskPriority): string {
    return PRIORITY_DOT[priority];
  }

  fileTypeColor(type: string): string {
    return FILE_TYPE_COLORS[type] ?? FILE_TYPE_COLORS['other'];
  }

  fileTypeLabel(type: string): string {
    return FILE_TYPE_LABELS[type] ?? FILE_TYPE_LABELS['other'];
  }

  // ═══════════════════════════════════════════════════════════════
  //  MODAL LIFECYCLE
  // ═══════════════════════════════════════════════════════════════

  onClose(): void {
    this.open.set(false);
    this.closed.emit();
  }

  onSave(): void {
    this.open.set(false);
    this.closed.emit();
  }

  // ═══════════════════════════════════════════════════════════════
  //  TASK MUTATIONS
  // ═══════════════════════════════════════════════════════════════

  toggleDone(): void {
    const t = this.task();
    if (!t) return;
    this.statusChange.emit({ taskId: t.id, status: t.status === 'done' ? 'todo' : 'done' });
  }

  // ── Subtasks ───────────────────────────────────────────────────

  toggleSubtask(id: string): void {
    this.subtasks.update(list =>
      list.map(s => (s.id === id ? { ...s, completed: !s.completed } : s))
    );
  }

  updateSubtaskText(id: string, text: string): void {
    this.subtasks.update(list =>
      list.map(s => (s.id === id ? { ...s, text } : s))
    );
  }

  addSubtask(): void {
    this.subtasks.update(list => [
      ...list,
      { id: `st-${Date.now()}`, text: '', completed: false },
    ]);
  }

  removeSubtask(id: string): void {
    this.subtasks.update(list => list.filter(s => s.id !== id));
  }

  // ── Attachments ────────────────────────────────────────────────

  removeAttachment(id: string): void {
    this.attachments.update(list => list.filter(a => a.id !== id));
  }

  triggerFilePicker(): void {
    this.fileInput?.nativeElement?.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files?.length) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'other';
      const type = (['pdf', 'jpg', 'png', 'doc'].includes(ext) ? ext : 'other') as Attachment['type'];
      const sizeKb = (file.size / 1024).toFixed(2);

      this.attachments.update(list => [
        ...list,
        { id: `att-${Date.now()}-${i}`, name: file.name, size: `${sizeKb}KB`, type },
      ]);
    }

    // Reset input so the same file can be picked again
    input.value = '';
  }
}