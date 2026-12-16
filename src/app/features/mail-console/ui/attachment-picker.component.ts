import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertCircle, LucideAngularModule, Paperclip, Upload, X } from 'lucide-angular';
import { MailConsoleStore } from '../data/mail-console.store';
import { ALLOWED_EXTENSIONS, cleanFileName, extensionOf, formatBytes, isAllowedAttachment } from '../lib/mail-attachments';
import { UI } from './mc-ui';

/**
 * Attachments for the API console: drag and drop or the file picker,
 * several files, name and size, remove. A type that is not allowed gets a
 * warning but can still be sent, because testing the 415 is the point.
 * Files live in the store's memory and leave with it.
 */
@Component({
  selector: 'mc-attachment-picker',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="text-xs font-medium text-foreground/80">
          Attachments <span class="font-normal text-muted-foreground">(optional · sent as multipart files parts)</span>
        </span>
        <span class="text-xs text-muted-foreground">{{ files().length }} file{{ files().length === 1 ? '' : 's' }} · {{ totalSize() }}</span>
      </div>

      @if (!enabled()) {
        <div [class]="ui.noteWarn" role="status">
          <lucide-icon [img]="Icons.warn" class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Attachments are not enabled on this server. You can still send files to see the error.
        </div>
      }

      <label
        for="mc-files"
        [class]="
          'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-4 py-5 text-center text-xs transition-colors ' +
          ui.focus +
          (dragging() ? ' border-blue-500 bg-blue-50/60 dark:bg-blue-500/10' : ' border-input hover:bg-muted/50')
        "
        (dragenter)="onDrag($event, true)"
        (dragover)="onDrag($event, true)"
        (dragleave)="onDrag($event, false)"
        (drop)="onDrop($event)"
      >
        <lucide-icon [img]="Icons.upload" class="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span class="font-medium text-foreground">Drop files here or choose files</span>
        <span class="text-muted-foreground">PDF, Word, Excel, PowerPoint or text: {{ allowedText }}</span>
      </label>
      <input id="mc-files" type="file" multiple class="sr-only" (change)="onPick($event)" />

      @if (files().length) {
        <ul class="divide-y divide-border rounded-lg border border-border text-xs">
          @for (f of files(); track $index) {
            @let ok = allowed(f);
            <li class="flex items-center justify-between gap-3 px-3 py-2">
              <span class="flex min-w-0 items-center gap-2">
                <lucide-icon [img]="ok ? Icons.clip : Icons.warn" [class]="'h-3.5 w-3.5 shrink-0 ' + (ok ? 'text-muted-foreground' : ui.warn)" aria-hidden="true" />
                <span class="min-w-0">
                  <span class="block truncate font-mono text-foreground" [title]="f.name">{{ name(f) }}</span>
                  @if (!ok) {
                    <span [class]="'block ' + ui.warn">.{{ ext(f) || '(no extension)' }} is not an allowed type; the API will refuse it.</span>
                  }
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-2">
                <span class="font-mono tabular-nums text-muted-foreground">{{ size(f) }}</span>
                <button type="button" [class]="ui.iconBtn + ' h-7 w-7'" [attr.aria-label]="'Remove ' + name(f)" (click)="store.removeFile($index)">
                  <lucide-icon [img]="Icons.x" class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class AttachmentPickerComponent {
  protected readonly store = inject(MailConsoleStore);
  protected readonly ui = UI;
  protected readonly Icons = { upload: Upload, clip: Paperclip, warn: AlertCircle, x: X };
  protected readonly allowedText = ALLOWED_EXTENSIONS.join(', ');

  protected readonly files = this.store.attachments;
  protected readonly dragging = signal(false);
  /** Unknown until the delivery settings load: no warning until then. */
  protected readonly enabled = computed(() => this.store.delivery().data?.attachmentsEnabled ?? true);
  protected readonly totalSize = computed(() => formatBytes(this.files().reduce((n, f) => n + f.size, 0)));

  protected onDrag(event: DragEvent, over: boolean): void {
    event.preventDefault();
    this.dragging.set(over);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const list = event.dataTransfer?.files;
    if (list?.length) this.store.addFiles(Array.from(list));
  }

  protected onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.store.addFiles(Array.from(input.files));
    // Lets the same file be picked again after removing it.
    input.value = '';
  }

  protected allowed(f: File): boolean {
    return isAllowedAttachment(f.name);
  }

  protected name(f: File): string {
    return cleanFileName(f.name);
  }

  protected ext(f: File): string {
    return extensionOf(f.name);
  }

  protected size(f: File): string {
    return formatBytes(f.size);
  }
}
