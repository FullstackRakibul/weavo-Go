import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Download, Eye, ExternalLink, Info, LucideAngularModule } from 'lucide-angular';
import {
  DhakaDatePipe,
  ExactBytesPipe,
  FileSizePipe,
  RelativeDatePipe,
} from '../../../shared/pipes/format.pipes';
import { formatBytes } from '../../../shared/utils/format';
import { FtpItem, fileTypeLabel } from '../data/ftp.models';
import { CopyButtonComponent } from './copy-button.component';
import { KIND_ICON } from './file-thumb.component';
import { FtpMenuComponent, FtpMenuItem } from './overlay';

export type FtpRowAction = 'details' | 'open' | 'download';

export const ROW_MENU: readonly FtpMenuItem[] = [
  { id: 'details', label: 'Details', icon: Info },
  { id: 'open', label: 'Open in new tab', icon: ExternalLink },
  { id: 'download', label: 'Download', icon: Download },
];

/**
 * "All files" table. A file-specific view rather than the shared DataGrid:
 * it needs inline Preview / copy-link buttons and a mobile list layout,
 * which DataGrid's HR-oriented cell kinds don't cover.
 */
@Component({
  selector: 'ftp-file-table',
  standalone: true,
  imports: [LucideAngularModule, CopyButtonComponent, FtpMenuComponent, FileSizePipe, ExactBytesPipe, RelativeDatePipe, DhakaDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- ≥640px: table -->
    <table class="hidden w-full table-fixed border-collapse text-[13px] sm:table">
      <thead>
        <tr class="border-b border-border text-left text-[12px] font-medium text-muted-foreground">
          <th class="w-10 py-2 pl-3 font-medium">
            <input
              type="checkbox"
              class="ftp-check"
              aria-label="Select all files"
              [checked]="allSelected()"
              [indeterminate]="someSelected()"
              (change)="toggleAll.emit()"
            />
          </th>
          <th class="py-2 pr-3 font-medium">Name</th>
          @if (showFolder()) {
            <th class="hidden w-40 py-2 pr-3 font-medium md:table-cell">Folder</th>
          }
          <th class="hidden w-40 py-2 pr-3 font-medium lg:table-cell">Last modified</th>
          <th class="w-24 py-2 pr-3 text-right font-medium">Size</th>
          <th class="w-[10.5rem] py-2 pr-3 text-right font-medium"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        @for (f of items(); track f.id) {
          <tr
            (click)="opened.emit(f)"
            [class]="'group cursor-pointer border-b border-border/70 transition-colors hover:bg-muted/50 ' + (selected().has(f.id) ? 'bg-muted/60' : '')"
          >
            <td class="py-2.5 pl-3" (click)="$event.stopPropagation()">
              <input type="checkbox" class="ftp-check" [attr.aria-label]="'Select ' + f.name" [checked]="selected().has(f.id)" (change)="toggle.emit(f.id)" />
            </td>
            <td class="py-2.5 pr-3">
              <div class="flex min-w-0 items-center gap-2.5">
                <lucide-icon [img]="icon(f)" class="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span class="truncate font-medium text-foreground" [title]="f.name">{{ f.name }}</span>
              </div>
            </td>
            @if (showFolder()) {
              <td class="hidden truncate py-2.5 pr-3 text-muted-foreground md:table-cell">{{ f.folder || '—' }}</td>
            }
            <td class="hidden py-2.5 pr-3 text-muted-foreground lg:table-cell" [title]="f.modifiedAt ? (f.modifiedAt | dhakaDate: 'datetime') : ''">
              {{ f.modifiedAt | relativeDate }}
            </td>
            <td class="py-2.5 pr-3 text-right tabular-nums text-muted-foreground" [title]="f.size | exactBytes">{{ f.size | fileSize }}</td>
            <td class="py-1.5 pr-2" (click)="$event.stopPropagation()">
              <div class="flex items-center justify-end gap-0.5">
                <button
                  type="button"
                  [attr.aria-label]="'Preview ' + f.name"
                  (click)="opened.emit(f)"
                  class="mr-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-[13px] font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <lucide-icon [img]="EyeIcon" class="h-3.5 w-3.5" /> Preview
                </button>
                <ftp-copy-button [value]="f.publicUrl" [label]="'Copy link to ' + f.name" />
                <ftp-menu [items]="menu" [label]="'More actions for ' + f.name" (picked)="act(f, $event)" />
              </div>
            </td>
          </tr>
        }
      </tbody>
    </table>

    <!-- <640px: list -->
    <ul class="divide-y divide-border sm:hidden">
      @for (f of items(); track f.id) {
        <li class="flex items-center gap-3 py-2.5" [class.bg-muted]="selected().has(f.id)">
          <input type="checkbox" class="ftp-check ml-1" [attr.aria-label]="'Select ' + f.name" [checked]="selected().has(f.id)" (change)="toggle.emit(f.id)" />
          <button type="button" class="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer" (click)="opened.emit(f)">
            <lucide-icon [img]="icon(f)" class="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <span class="min-w-0">
              <span class="block truncate text-[14px] font-medium">{{ f.name }}</span>
              <span class="block text-[12px] text-muted-foreground">{{ meta(f) }}</span>
            </span>
          </button>
          <ftp-copy-button [value]="f.publicUrl" [label]="'Copy link to ' + f.name" />
          <ftp-menu [items]="menu" [label]="'More actions for ' + f.name" (picked)="act(f, $event)" />
        </li>
      }
    </ul>
  `,
  styles: `
    .ftp-check {
      width: 15px;
      height: 15px;
      accent-color: var(--color-foreground);
      cursor: pointer;
      vertical-align: middle;
    }
  `,
})
export class FileTableComponent {
  readonly items = input.required<readonly FtpItem[]>();
  readonly selected = input.required<ReadonlySet<string>>();
  readonly showFolder = input(true);

  readonly opened = output<FtpItem>();
  readonly toggle = output<string>();
  readonly toggleAll = output<void>();
  readonly action = output<{ item: FtpItem; action: FtpRowAction }>();

  protected readonly menu = ROW_MENU;
  protected readonly EyeIcon = Eye;

  protected readonly allSelected = computed(
    () => this.items().length > 0 && this.items().every((i) => this.selected().has(i.id)),
  );
  protected readonly someSelected = computed(
    () => !this.allSelected() && this.items().some((i) => this.selected().has(i.id)),
  );

  protected icon(f: FtpItem) {
    return KIND_ICON[f.kind];
  }

  protected meta(f: FtpItem): string {
    const parts = [fileTypeLabel(f.name)];
    parts.push(formatBytes(f.size));
    if (f.folder && f.kind === 'image') parts.push(f.folder);
    return parts.join(', ');
  }

  protected act(item: FtpItem, id: string): void {
    this.action.emit({ item, action: id as FtpRowAction });
  }
}
