import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertTriangle,
  Check,
  LucideAngularModule,
  RotateCcw,
  Upload,
  X,
} from 'lucide-angular';
import { environment } from '../../../../environment';
import { ExactBytesPipe, FileSizePipe } from '../../../shared/pipes/format.pipes';
import { nameWithoutExtension, sanitizeFolder, sanitizeName } from '../data/ftp-names';
import { FtpStore, UploadTask } from '../data/ftp.store';
import { FtpKind, KIND_ACCEPT, KIND_EXT, KIND_LABEL, acceptsFile } from '../data/ftp.models';
import { CopyButtonComponent } from './copy-button.component';
import { KIND_ICON } from './file-thumb.component';
import { BodyPortalDirective } from './overlay';

interface StagedFile {
  key: string;
  file: File;
  name: string;
  oversize: boolean;
  previewUrl?: string;
}

const SINGULAR: Readonly<Record<FtpKind, string>> = { image: 'image', pdf: 'PDF', video: 'video' };

@Component({
  selector: 'ftp-upload-dialog',
  standalone: true,
  imports: [A11yModule, FormsModule, LucideAngularModule, CopyButtonComponent, FileSizePipe, ExactBytesPipe],
  hostDirectives: [BodyPortalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6',
    '(keydown.escape)': 'requestClose()',
  },
  template: `
    <div class="absolute inset-0 bg-black/30 dark:bg-black/50" (click)="requestClose()" aria-hidden="true"></div>
    <section
      cdkTrapFocus
      [cdkTrapFocusAutoCapture]="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ftp-upload-title"
      (click)="$event.stopPropagation()"
      class="relative flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-xl border border-border bg-background text-foreground sm:rounded-xl"
    >
      <header class="flex items-center gap-3 border-b border-border px-5 py-3.5">
        <h2 id="ftp-upload-title" class="flex-1 text-[15px] font-semibold">Upload {{ kindLabel() }}</h2>
        <button
          type="button"
          aria-label="Close upload dialog"
          title="Close (Esc)"
          (click)="requestClose()"
          class="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <lucide-icon [img]="XIcon" class="h-4 w-4" />
        </button>
      </header>

      <div class="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        @if (offline()) {
          <p class="rounded-md border border-amber-600/30 bg-amber-100 px-3 py-2 text-[13px] text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
            You're offline. Uploads are paused until the connection is back.
          </p>
        }

        <!-- Drop zone -->
        <div
          role="button"
          tabindex="0"
          [attr.aria-label]="'Choose ' + kindLabel().toLowerCase() + ' to upload, or drop them here'"
          (click)="picker.click()"
          (keydown.enter)="picker.click()"
          (keydown.space)="$event.preventDefault(); picker.click()"
          (dragover)="onDragOver($event)"
          (dragleave)="dragging.set(false)"
          (drop)="onDrop($event)"
          [class]="
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
            (dragging() ? 'border-foreground/40 bg-muted' : 'border-border hover:bg-muted/50')
          "
        >
          <lucide-icon [img]="UploadIcon" class="h-5 w-5 text-muted-foreground" />
          <p class="text-[14px] font-medium">Drop {{ kindLabel().toLowerCase() }} here, or click to choose</p>
          <p class="text-[12px] text-muted-foreground">{{ acceptHint() }}</p>
          <input #picker type="file" multiple class="hidden" [accept]="acceptAttr()" (change)="onPicked(picker)" />
        </div>

        @if (rejected().length) {
          <p class="text-[13px] text-rose-700 dark:text-rose-300" role="alert">
            Skipped {{ rejected().length }} file{{ rejected().length > 1 ? 's' : '' }} that
            {{ rejected().length > 1 ? "aren't" : "isn't" }} {{ singular() === 'image' ? 'an image' : 'a ' + singular() }}:
            {{ rejected().join(', ') }}
          </p>
        }

        <!-- Shared fields -->
        @if (kind() === 'image') {
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block sm:col-span-2">
              <span class="mb-1 block text-[13px] font-medium">Folder</span>
              <input
                list="ftp-known-folders"
                [ngModel]="folder()"
                (ngModelChange)="folder.set($event)"
                (blur)="folder.set(cleanFolder(folder()))"
                placeholder="e.g. style-photos"
                class="h-9 w-full rounded-md border border-input bg-background px-3 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <datalist id="ftp-known-folders">
                @for (f of knownFolders(); track f) {
                  <option [value]="f"></option>
                }
              </datalist>
              <span class="mt-1 block text-[12px] text-muted-foreground">Pick a folder or type a new name. New folders are created on upload.</span>
            </label>
            <label class="block">
              <span class="mb-1 block text-[13px] font-medium">Author</span>
              <input
                [ngModel]="author()"
                (ngModelChange)="author.set($event)"
                class="h-9 w-full rounded-md border border-input bg-background px-3 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label class="block">
              <span class="mb-1 block text-[13px] font-medium">Description <span class="font-normal text-muted-foreground">(optional)</span></span>
              <input
                [ngModel]="description()"
                (ngModelChange)="description.set($event)"
                class="h-9 w-full rounded-md border border-input bg-background px-3 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>
        }
        @if (kind() === 'video') {
          <p class="text-[13px] text-muted-foreground">The server gives each video its own stored name. You'll get the link once the upload finishes.</p>
        }

        <!-- Staged files -->
        @if (staged().length) {
          <ul class="divide-y divide-border rounded-lg border border-border">
            @for (s of staged(); track s.key) {
              <li class="flex items-center gap-3 px-3 py-2.5">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
                  @if (s.previewUrl) {
                    <img [src]="s.previewUrl" alt="" class="h-full w-full object-cover" />
                  } @else {
                    <lucide-icon [img]="kindIcon()" class="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  }
                </span>
                <div class="min-w-0 flex-1">
                  @if (kind() === 'video') {
                    <p class="truncate text-[13px] font-medium" [title]="s.file.name">{{ s.file.name }}</p>
                  } @else {
                    <label class="sr-only" [attr.for]="'ftp-name-' + s.key">{{ kind() === 'pdf' ? 'Stored file name' : 'File name' }} for {{ s.file.name }}</label>
                    <div class="flex items-center">
                      <input
                        [id]="'ftp-name-' + s.key"
                        [ngModel]="s.name"
                        (ngModelChange)="rename(s.key, $event)"
                        (blur)="rename(s.key, clean(s.name))"
                        class="h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <span class="pl-1.5 text-[12px] text-muted-foreground">.{{ ext(s.file.name) }}</span>
                    </div>
                  }
                  <p class="mt-0.5 text-[12px] text-muted-foreground">
                    <span class="tabular-nums" [title]="s.file.size | exactBytes">{{ s.file.size | fileSize }}</span>
                    @if (s.oversize) {
                      <span class="ml-1.5 inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
                        <lucide-icon [img]="WarnIcon" class="h-3 w-3" /> Over {{ warnBytes | fileSize }}, may be slow or rejected
                      </span>
                    }
                  </p>
                </div>
                <button
                  type="button"
                  [attr.aria-label]="'Remove ' + s.file.name"
                  title="Remove"
                  (click)="unstage(s.key)"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <lucide-icon [img]="XIcon" class="h-4 w-4" />
                </button>
              </li>
            }
          </ul>
        }

        <!-- Queue -->
        @if (queue().length) {
          <div>
            <div class="mb-2 flex items-center justify-between">
              <h3 class="text-[13px] font-medium">{{ queueSummary() }}</h3>
              @if (finishedCount()) {
                <button type="button" (click)="store.clearFinished()" class="text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline cursor-pointer">
                  Clear finished
                </button>
              }
            </div>
            <ul class="divide-y divide-border rounded-lg border border-border" aria-live="polite">
              @for (u of queue(); track u.id) {
                <li class="flex items-center gap-3 px-3 py-2.5">
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
                    @if (u.previewUrl) {
                      <img [src]="u.previewUrl" alt="" class="h-full w-full object-cover" />
                    } @else {
                      <lucide-icon [img]="iconFor(u.kind)" class="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    }
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[13px] font-medium" [title]="u.item?.name ?? u.file.name">{{ u.item?.name ?? u.file.name }}</p>
                    @switch (u.status) {
                      @case ('uploading') {
                        <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" [attr.aria-valuenow]="pct(u)" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Uploading ' + u.file.name">
                          <div class="h-full rounded-full bg-foreground transition-[width] duration-200" [style.width.%]="pct(u)"></div>
                        </div>
                        <p class="mt-1 text-[12px] tabular-nums text-muted-foreground">{{ pct(u) }}% of {{ u.file.size | fileSize }}</p>
                      }
                      @case ('queued') {
                        <p class="text-[12px] text-muted-foreground">Waiting…</p>
                      }
                      @case ('done') {
                        <p class="flex items-center gap-1 text-[12px] text-emerald-700 dark:text-emerald-400">
                          <lucide-icon [img]="CheckIcon" class="h-3 w-3" /> Uploaded
                          @if (u.item?.folder && u.kind === 'image') { <span class="text-muted-foreground">to {{ u.item?.folder }}</span> }
                        </p>
                      }
                      @case ('error') {
                        <p class="text-[12px] text-rose-700 dark:text-rose-300">{{ u.error }}</p>
                      }
                      @case ('cancelled') {
                        <p class="text-[12px] text-muted-foreground">Cancelled</p>
                      }
                    }
                  </div>
                  @switch (u.status) {
                    @case ('done') {
                      @if (u.item) {
                        <ftp-copy-button [value]="u.item.publicUrl" text="Copy link" />
                      }
                    }
                    @case ('error') {
                      <button type="button" [attr.aria-label]="'Retry ' + u.file.name" title="Retry" [disabled]="offline()" (click)="store.retry(u.id)" class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                        <lucide-icon [img]="RetryIcon" class="h-3.5 w-3.5" /> Retry
                      </button>
                    }
                    @case ('cancelled') {
                      <button type="button" [attr.aria-label]="'Retry ' + u.file.name" title="Retry" [disabled]="offline()" (click)="store.retry(u.id)" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                        <lucide-icon [img]="RetryIcon" class="h-4 w-4" />
                      </button>
                    }
                    @default {
                      <button type="button" [attr.aria-label]="'Cancel upload of ' + u.file.name" title="Cancel" (click)="store.cancel(u.id)" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                        <lucide-icon [img]="XIcon" class="h-4 w-4" />
                      </button>
                    }
                  }
                </li>
              }
            </ul>
          </div>
        }
      </div>

      <footer class="border-t border-border px-5 py-3">
        @if (confirmingClose()) {
          <div class="flex flex-wrap items-center gap-2" role="alert">
            <p class="flex-1 text-[13px]">{{ store.activeUploads() }} upload{{ store.activeUploads() > 1 ? 's are' : ' is' }} still running. Closing cancels {{ store.activeUploads() > 1 ? 'them' : 'it' }}.</p>
            <button type="button" (click)="confirmingClose.set(false)" class="h-9 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">Keep uploading</button>
            <button type="button" (click)="forceClose()" class="h-9 rounded-md bg-rose-700 px-3 text-[13px] font-medium text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">Cancel uploads and close</button>
          </div>
        } @else {
          <div class="flex items-center justify-end gap-2">
            @if (blockReason(); as reason) {
              <p class="mr-auto text-[12px] text-muted-foreground">{{ reason }}</p>
            }
            <button type="button" (click)="requestClose()" class="h-9 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
              {{ queue().length ? 'Done' : 'Cancel' }}
            </button>
            <button
              type="button"
              [disabled]="!!blockReason()"
              (click)="start()"
              class="h-9 rounded-md bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
            >
              Upload{{ staged().length > 1 ? ' ' + staged().length + ' files' : '' }}
            </button>
          </div>
        }
      </footer>
    </section>
  `,
})
export class UploadDialogComponent implements OnInit {
  protected readonly store = inject(FtpStore);

  readonly kind = input.required<FtpKind>();
  readonly knownFolders = input<readonly string[]>([]);
  readonly initialFolder = input<string | null>(null);
  readonly defaultAuthor = input('');
  readonly offline = input(false);
  readonly closed = output<void>();

  protected readonly warnBytes = environment.ftpUploadWarnBytes;

  protected readonly staged = signal<StagedFile[]>([]);
  protected readonly rejected = signal<string[]>([]);
  protected readonly dragging = signal(false);
  protected readonly folder = signal('');
  protected readonly author = signal('');
  protected readonly description = signal('');
  protected readonly confirmingClose = signal(false);
  /** Upload tasks started from this dialog session. */
  private readonly sessionIds = signal<ReadonlySet<string>>(new Set());

  protected readonly kindLabel = computed(() => KIND_LABEL[this.kind()]);
  protected readonly singular = computed(() => SINGULAR[this.kind()]);
  protected readonly kindIcon = computed(() => KIND_ICON[this.kind()]);
  protected readonly acceptAttr = computed(() => [...KIND_ACCEPT[this.kind()], ...KIND_EXT[this.kind()].map((e) => '.' + e)].join(','));
  protected readonly acceptHint = computed(() => {
    const k = this.kind();
    const types = k === 'image' ? 'JPEG, PNG, GIF, WebP, SVG' : k === 'pdf' ? 'PDF only' : 'MP4, WebM, MOV, MKV';
    return `${types}. Several files at once is fine.`;
  });

  protected readonly queue = computed<UploadTask[]>(() => {
    const ids = this.sessionIds();
    return this.store.uploads().filter((u) => ids.has(u.id));
  });
  protected readonly finishedCount = computed(
    () => this.queue().filter((u) => u.status !== 'queued' && u.status !== 'uploading').length,
  );
  protected readonly queueSummary = computed(() => {
    const q = this.queue();
    const done = q.filter((u) => u.status === 'done').length;
    const failed = q.filter((u) => u.status === 'error').length;
    const active = q.filter((u) => u.status === 'uploading' || u.status === 'queued').length;
    if (active) return `Uploading ${q.length - active + 1} of ${q.length}`;
    if (failed && done) return `${done} uploaded, ${failed} failed`;
    if (failed) return `${failed} failed`;
    return `${done} uploaded`;
  });

  protected readonly blockReason = computed<string | null>(() => {
    if (this.offline()) return "You're offline";
    if (!this.staged().length) return null;
    if (this.kind() === 'image' && !sanitizeFolder(this.folder())) return 'Choose a folder';
    if (this.kind() !== 'video' && this.staged().some((s) => !sanitizeName(s.name))) return 'Every file needs a name';
    return null;
  });

  protected readonly XIcon = X;
  protected readonly UploadIcon = Upload;
  protected readonly CheckIcon = Check;
  protected readonly RetryIcon = RotateCcw;
  protected readonly WarnIcon = AlertTriangle;

  ngOnInit(): void {
    this.folder.set(this.initialFolder() ?? '');
    this.author.set(this.defaultAuthor());
  }

  protected iconFor(kind: FtpKind) {
    return KIND_ICON[kind];
  }

  protected pct(u: UploadTask): number {
    return Math.round(u.progress * 100);
  }

  protected ext(name: string): string {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  }

  protected clean(name: string): string {
    return sanitizeName(name);
  }

  protected cleanFolder(name: string): string {
    return sanitizeFolder(name);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected onPicked(input: HTMLInputElement): void {
    this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  protected rename(key: string, name: string): void {
    this.staged.update((list) => list.map((s) => (s.key === key ? { ...s, name } : s)));
  }

  protected unstage(key: string): void {
    this.staged.update((list) => {
      const gone = list.find((s) => s.key === key);
      if (gone?.previewUrl) URL.revokeObjectURL(gone.previewUrl);
      return list.filter((s) => s.key !== key);
    });
  }

  protected start(): void {
    if (this.blockReason() || !this.staged().length) return;
    const kind = this.kind();
    const folder = sanitizeFolder(this.folder());
    const before = new Set(this.store.uploads().map((u) => u.id));
    this.store.enqueue(
      this.staged().map((s) => ({
        kind,
        file: s.file,
        image:
          kind === 'image'
            ? {
                folder,
                fileName: sanitizeName(s.name),
                description: this.description().trim() || undefined,
                author: this.author().trim() || undefined,
              }
            : undefined,
        pdfName: kind === 'pdf' ? sanitizeName(s.name) : undefined,
      })),
    );
    if (kind === 'image') this.store.rememberFolder(folder);
    const added = this.store.uploads().filter((u) => !before.has(u.id)).map((u) => u.id);
    this.sessionIds.update((ids) => new Set([...ids, ...added]));
    for (const s of this.staged()) if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
    this.staged.set([]);
    this.rejected.set([]);
  }

  protected requestClose(): void {
    if (this.queue().some((u) => u.status === 'uploading' || u.status === 'queued')) {
      this.confirmingClose.set(true);
      return;
    }
    this.forceClose();
  }

  protected forceClose(): void {
    for (const u of this.queue()) {
      if (u.status === 'uploading' || u.status === 'queued') this.store.cancel(u.id);
    }
    for (const s of this.staged()) if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
    this.closed.emit();
  }

  private addFiles(files: File[]): void {
    const ok: StagedFile[] = [];
    const bad: string[] = [];
    for (const file of files) {
      if (!acceptsFile(this.kind(), file)) {
        bad.push(file.name);
        continue;
      }
      ok.push({
        key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        name: nameWithoutExtension(file.name),
        oversize: file.size > this.warnBytes,
        previewUrl: this.kind() === 'image' ? URL.createObjectURL(file) : undefined,
      });
    }
    this.rejected.set(bad);
    this.staged.update((list) => [...list, ...ok]);
  }
}
