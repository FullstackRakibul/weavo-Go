import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { FileText, Film, Folder, Image, LucideAngularModule } from 'lucide-angular';
import { FtpKind } from '../data/ftp.models';

export const KIND_ICON = { image: Image, pdf: FileText, video: Film } as const;
export const FOLDER_ICON = Folder;

/**
 * Preview surface used by cards and the image grid.
 * Images load lazily with a skeleton; videos show their first frame
 * (`preload="metadata"`); PDFs and failures fall back to the type icon.
 */
@Component({
  selector: 'ftp-file-thumb',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block overflow-hidden bg-muted/60 dark:bg-muted/40' },
  template: `
    @if (showMedia()) {
      @if (!loaded()) {
        <div class="absolute inset-0 animate-pulse bg-muted" aria-hidden="true"></div>
      }
      @if (kind() === 'image') {
        <img
          [src]="src()"
          [alt]="alt()"
          loading="lazy"
          decoding="async"
          (load)="loaded.set(true)"
          (error)="failed.set(true)"
          [class]="'h-full w-full object-cover transition-opacity duration-200 ' + (loaded() ? 'opacity-100' : 'opacity-0')"
        />
      } @else {
        <video
          [src]="src() + '#t=0.1'"
          preload="metadata"
          muted
          playsinline
          tabindex="-1"
          aria-hidden="true"
          (loadeddata)="loaded.set(true)"
          (error)="failed.set(true)"
          [class]="'h-full w-full object-cover ' + (loaded() ? 'opacity-100' : 'opacity-0')"
        ></video>
        @if (loaded()) {
          <span class="absolute bottom-1.5 left-1.5 inline-flex h-5 w-5 items-center justify-center rounded bg-black/60 text-white">
            <lucide-icon [img]="FilmIcon" class="h-3 w-3" />
          </span>
        }
      }
    } @else {
      <div class="flex h-full w-full items-center justify-center">
        <lucide-icon [img]="icon()" class="h-8 w-8 text-slate-500 dark:text-slate-400" [strokeWidth]="1.5" />
      </div>
    }
  `,
})
export class FileThumbComponent {
  readonly kind = input.required<FtpKind>();
  readonly src = input<string>('');
  readonly alt = input<string>('');
  /** Videos only load a poster when asked (costly on long lists). */
  readonly poster = input(true);

  protected readonly loaded = signal(false);
  protected readonly failed = signal(false);
  protected readonly FilmIcon = Film;

  protected readonly icon = computed(() => KIND_ICON[this.kind()]);
  protected readonly showMedia = computed(
    () =>
      !!this.src() &&
      !this.failed() &&
      (this.kind() === 'image' || (this.kind() === 'video' && this.poster())),
  );
}
