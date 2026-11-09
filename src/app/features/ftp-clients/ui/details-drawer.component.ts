import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Download, ExternalLink, LucideAngularModule, X } from 'lucide-angular';
import {
  DhakaDatePipe,
  ExactBytesPipe,
  FileSizePipe,
  RelativeDatePipe,
} from '../../../shared/pipes/format.pipes';
import { FtpItem, fileTypeLabel } from '../data/ftp.models';
import { CopyButtonComponent } from './copy-button.component';
import { KIND_ICON } from './file-thumb.component';
import { BodyPortalDirective } from './overlay';

/** Right-side details panel with a large preview. Esc / backdrop closes; focus is trapped. */
@Component({
  selector: 'ftp-details-drawer',
  standalone: true,
  imports: [
    A11yModule,
    LucideAngularModule,
    CopyButtonComponent,
    FileSizePipe,
    ExactBytesPipe,
    RelativeDatePipe,
    DhakaDatePipe,
  ],
  hostDirectives: [BodyPortalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fixed inset-0 z-[80] flex justify-end', '(keydown.escape)': 'closed.emit()' },
  template: `
    @let f = item();
    <div class="ftp-fade absolute inset-0 bg-black/30 dark:bg-black/50" (click)="closed.emit()" aria-hidden="true"></div>
    <aside
      cdkTrapFocus
      [cdkTrapFocusAutoCapture]="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ftp-drawer-title"
      (click)="$event.stopPropagation()"
      class="ftp-slide relative flex h-full w-full max-w-[30rem] flex-col border-l border-border bg-background text-foreground"
    >
      <header class="flex items-center gap-3 border-b border-border px-5 py-3.5">
        <lucide-icon [img]="icon()" class="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
        <h2 id="ftp-drawer-title" class="min-w-0 flex-1 truncate text-[15px] font-semibold" [title]="f.name">
          {{ f.name }}
        </h2>
        <button
          type="button"
          aria-label="Close details"
          title="Close (Esc)"
          (click)="closed.emit()"
          class="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <lucide-icon [img]="XIcon" class="h-4 w-4" />
        </button>
      </header>

      <div class="flex-1 overflow-y-auto">
        <!-- Preview -->
        <div class="border-b border-border bg-muted/50 dark:bg-muted/30">
          @switch (f.kind) {
            @case ('image') {
              <img [src]="f.publicUrl" [alt]="f.name" class="mx-auto max-h-80 w-full object-contain" />
            }
            @case ('video') {
              <video [src]="f.publicUrl" controls preload="metadata" class="max-h-80 w-full bg-black"></video>
            }
            @case ('pdf') {
              @if (pdfUrl(); as url) {
                <iframe [src]="url" [title]="'Preview of ' + f.name" class="h-[22rem] w-full bg-white"></iframe>
              }
              <p class="px-5 py-2 text-[12px] text-muted-foreground">
                Preview blank?
                <a [href]="f.publicUrl" target="_blank" rel="noopener" class="font-medium text-foreground underline underline-offset-2">
                  Open the PDF in a new tab
                </a>
              </p>
            }
          }
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap gap-2 px-5 py-4">
          <ftp-copy-button [value]="f.publicUrl" text="Copy link" />
          <a
            [href]="f.publicUrl"
            target="_blank"
            rel="noopener"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <lucide-icon [img]="OpenIcon" class="h-4 w-4" /> Open
          </a>
          <a
            [href]="f.publicUrl"
            [attr.download]="f.name"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <lucide-icon [img]="DownloadIcon" class="h-4 w-4" /> Download
          </a>
        </div>

        <!-- Fields -->
        <dl class="grid grid-cols-[7.5rem_1fr] gap-x-4 gap-y-3 px-5 pb-6 text-[13px]">
          <dt class="text-muted-foreground">Name</dt>
          <dd class="min-w-0 break-all">{{ f.name }}</dd>

          <dt class="text-muted-foreground">Original name</dt>
          <dd class="min-w-0 break-all">{{ f.originalName || '—' }}</dd>

          <dt class="text-muted-foreground">Type</dt>
          <dd>{{ typeLabel() }}@if (f.contentType) {<span class="text-muted-foreground"> ({{ f.contentType }})</span>}</dd>

          <dt class="text-muted-foreground">Size</dt>
          <dd><span class="tabular-nums" [title]="f.size | exactBytes">{{ f.size | fileSize }}</span></dd>

          <dt class="text-muted-foreground">Folder</dt>
          <dd>{{ f.folder || '—' }}</dd>

          <dt class="text-muted-foreground">Modified</dt>
          <dd>
            @if (f.modifiedAt) {
              {{ f.modifiedAt | relativeDate }}
              <span class="block text-muted-foreground">{{ f.modifiedAt | dhakaDate: 'datetime' }} (Dhaka)</span>
            } @else {
              —
            }
          </dd>

          <dt class="text-muted-foreground">Author</dt>
          <dd>{{ f.author || '—' }}</dd>

          <dt class="text-muted-foreground">Description</dt>
          <dd class="whitespace-pre-line">{{ f.description || '—' }}</dd>

          <dt class="pt-1.5 text-muted-foreground">Server path</dt>
          <dd class="flex min-w-0 items-start gap-1">
            <code class="min-w-0 flex-1 break-all rounded bg-muted px-1.5 py-1 font-mono text-[12px]">{{ f.serverPath }}</code>
            <ftp-copy-button [value]="f.serverPath" icon="copy" label="Copy server path" toastMessage="Path copied" />
          </dd>

          <dt class="pt-1.5 text-muted-foreground">Public URL</dt>
          <dd class="flex min-w-0 items-start gap-1">
            <code class="min-w-0 flex-1 break-all rounded bg-muted px-1.5 py-1 font-mono text-[12px]">{{ f.publicUrl }}</code>
            <ftp-copy-button [value]="f.publicUrl" label="Copy public URL" />
          </dd>
        </dl>
      </div>
    </aside>
  `,
  styles: `
    .ftp-fade { animation: ftp-fade 160ms ease-out; }
    .ftp-slide { animation: ftp-slide 200ms cubic-bezier(0.2, 0.8, 0.2, 1); }
    @keyframes ftp-fade { from { opacity: 0; } }
    @keyframes ftp-slide { from { transform: translateX(24px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .ftp-fade, .ftp-slide { animation: none; } }
  `,
})
export class DetailsDrawerComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly item = input.required<FtpItem>();
  readonly closed = output<void>();

  protected readonly icon = computed(() => KIND_ICON[this.item().kind]);
  protected readonly typeLabel = computed(() => fileTypeLabel(this.item().name));
  /** Trusted: the URL comes from our own file server's response. */
  protected readonly pdfUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.item().publicUrl;
    return /^https?:\/\//i.test(url) ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  protected readonly XIcon = X;
  protected readonly OpenIcon = ExternalLink;
  protected readonly DownloadIcon = Download;
}
