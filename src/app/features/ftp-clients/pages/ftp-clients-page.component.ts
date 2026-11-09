import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { fromEvent, merge } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronRight,
  Download,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  Link2,
  List,
  LucideAngularModule,
  RefreshCw,
  Search,
  Upload,
  WifiOff,
  X,
} from 'lucide-angular';
import { PageHeaderService } from '../../../core/services/page-header.service';
import { AuthService } from '../../../core/auth/services/auth.service';
import { DhakaDatePipe, ExactBytesPipe, FileSizePipe, RelativeDatePipe } from '../../../shared/pipes/format.pipes';
import { formatBytes } from '../../../shared/utils/format';
import { sanitizeFolder } from '../data/ftp-names';
import { FtpStore } from '../data/ftp.store';
import {
  FTP_KINDS,
  FtpFolder,
  FtpItem,
  FtpKind,
  FtpSortKey,
  KIND_LABEL,
  fileTypeLabel,
  isFtpKind,
} from '../data/ftp.models';
import { CopyButtonComponent } from '../ui/copy-button.component';
import { DetailsDrawerComponent } from '../ui/details-drawer.component';
import { FileTableComponent, FtpRowAction, ROW_MENU } from '../ui/file-table.component';
import { FileThumbComponent, FOLDER_ICON, KIND_ICON } from '../ui/file-thumb.component';
import { FtpFeedbackService } from '../ui/ftp-feedback.service';
import { FtpMenuComponent, FtpMenuItem } from '../ui/overlay';
import { ToastOutletComponent } from '../ui/toast-outlet.component';
import { UploadDialogComponent } from '../ui/upload-dialog.component';

type ImageView = 'grid' | 'table';

const SORT_LABEL: Readonly<Record<FtpSortKey, string>> = { name: 'Name', date: 'Last modified', size: 'Size' };

@Component({
  selector: 'app-ftp-clients-page',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    CopyButtonComponent,
    DetailsDrawerComponent,
    FileTableComponent,
    FileThumbComponent,
    FtpMenuComponent,
    ToastOutletComponent,
    UploadDialogComponent,
    FileSizePipe,
    ExactBytesPipe,
    RelativeDatePipe,
    DhakaDatePipe,
  ],
  providers: [FtpStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ftp-clients-page.component.html',
})
export class FtpClientsPageComponent implements OnInit, OnDestroy {
  protected readonly store = inject(FtpStore);
  private readonly feedback = inject(FtpFeedbackService);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly kinds = FTP_KINDS;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly sortKeys: readonly FtpSortKey[] = ['date', 'name', 'size'];
  protected readonly sortLabel = SORT_LABEL;
  protected readonly cardMenu = ROW_MENU;
  protected readonly folderIcon = FOLDER_ICON;

  // ── UI state ──────────────────────────────────────────────────
  protected readonly offline = signal(!navigator.onLine);
  protected readonly uploadOpen = signal(false);
  protected readonly detailsItem = signal<FtpItem | null>(null);
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly imageView = signal<ImageView>(readImageView());
  protected readonly folderPrompt = signal(false);
  protected readonly folderDraft = signal('');
  protected readonly searchDraft = signal('');

  protected readonly defaultAuthor = computed(() => this.auth.currentUser()?.name ?? '');
  protected readonly kind = this.store.activeKind;
  protected readonly folder = this.store.activeFolder;
  /** Images tab without a folder open = folder overview. */
  protected readonly showFolders = computed(() => this.kind() === 'image' && !this.folder());
  protected readonly filteredFolders = computed<FtpFolder[]>(() => {
    const q = this.store.query().trim().toLowerCase();
    return q ? this.store.folders().filter((f) => f.name.toLowerCase().includes(q)) : this.store.folders();
  });
  protected readonly knownFolderNames = computed(() => this.store.folders().map((f) => f.name));
  protected readonly selectedItems = computed(() =>
    this.store.filtered().filter((i) => this.selected().has(i.id)),
  );
  protected readonly folderPath = computed(() => (this.folder() ? `Resources/${this.folder()}` : ''));
  protected readonly loadingFolder = computed(() => this.store.folderState() === 'loading');

  protected readonly overflowMenu = computed<FtpMenuItem[]>(() => {
    const items: FtpMenuItem[] = [];
    if (this.kind() === 'image') items.push({ id: 'open-folder', label: 'Open folder by name', icon: FolderOpen });
    if (this.folder()) items.push({ id: 'refresh', label: 'Reload folder', icon: RefreshCw });
    if (this.store.filtered().length) items.push({ id: 'copy-all', label: 'Copy all links', icon: Link2 });
    return items;
  });

  protected readonly Icons = {
    chevron: ChevronRight,
    search: Search,
    grid: LayoutGrid,
    list: List,
    upload: Upload,
    folderPlus: FolderPlus,
    offline: WifiOff,
    x: X,
    asc: ArrowUpNarrowWide,
    desc: ArrowDownWideNarrow,
    link: Link2,
    download: Download,
  };

  constructor() {
    // URL → state (initial load, refresh, back/forward).
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const kindParam = params.get('kind');
      const kind: FtpKind = isFtpKind(kindParam) ? kindParam : 'image';
      const folder = kind === 'image' ? params.get('folder')?.trim() || null : null;
      const q = params.get('q') ?? '';
      if (kind !== this.store.activeKind()) this.store.activeKind.set(kind);
      if (q !== this.store.query()) {
        this.store.query.set(q);
        this.searchDraft.set(q);
      }
      if (folder !== this.store.activeFolder()) {
        if (folder) this.store.openFolder(folder);
        else this.store.closeFolder();
      }
    });

    // State → URL.
    effect(() => {
      const kind = this.kind();
      const folder = this.folder();
      const q = this.store.query().trim();
      untracked(() =>
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { kind, folder: kind === 'image' ? folder : null, q: q || null },
          replaceUrl: true,
        }),
      );
    });

    // Header buttons follow tab + connectivity.
    effect(() => {
      const kind = this.kind();
      const offline = this.offline();
      untracked(() =>
        this.pageHeader.setHeader({
          buttons: [
            ...(kind === 'image'
              ? [{ label: 'New folder', icon: FolderPlus, variant: 'secondary' as const, action: () => this.promptFolder() }]
              : []),
            { label: 'Upload', icon: Upload, variant: 'primary' as const, disabled: offline, action: () => this.openUpload() },
          ],
        }),
      );
    });

    // Selection only makes sense within the current view.
    effect(() => {
      this.kind();
      this.folder();
      untracked(() => this.selected.set(new Set()));
    });

    merge(fromEvent(window, 'online'), fromEvent(window, 'offline'))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.offline.set(!navigator.onLine));
  }

  ngOnInit(): void {
    this.pageHeader.setHeader({
      title: 'FTP Clients',
      description: 'Upload files to the file server and share their links',
    });
  }

  ngOnDestroy(): void {
    this.pageHeader.clearHeader();
  }

  // ── Navigation ────────────────────────────────────────────────

  protected setKind(kind: FtpKind): void {
    if (kind === this.kind()) return;
    this.store.closeFolder();
    this.store.activeKind.set(kind);
    this.clearSearch();
  }

  protected openFolder(name: string): void {
    this.clearSearch();
    this.store.openFolder(name);
  }

  protected backToFolders(): void {
    this.clearSearch();
    this.store.closeFolder();
  }

  protected onSearch(value: string): void {
    this.searchDraft.set(value);
    this.store.query.set(value);
  }

  protected clearSearch(): void {
    this.searchDraft.set('');
    this.store.query.set('');
  }

  protected setSort(key: FtpSortKey): void {
    const cur = this.store.sort();
    this.store.sort.set(
      cur.key === key ? { key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' },
    );
  }

  protected setImageView(view: ImageView): void {
    this.imageView.set(view);
    try {
      localStorage.setItem('ftp-clients.image-view', view);
    } catch {
      /* ignore */
    }
  }

  // ── Folder prompt ─────────────────────────────────────────────

  protected promptFolder(): void {
    this.folderDraft.set('');
    this.folderPrompt.set(true);
    queueMicrotask(() => document.getElementById('ftp-folder-input')?.focus());
  }

  protected submitFolder(): void {
    const name = sanitizeFolder(this.folderDraft());
    if (!name) return;
    this.folderPrompt.set(false);
    if (this.kind() !== 'image') this.store.activeKind.set('image');
    this.openFolder(name);
  }

  // ── Dialogs ───────────────────────────────────────────────────

  protected openUpload(): void {
    if (this.offline()) return;
    this.uploadOpen.set(true);
  }

  protected openDetails(item: FtpItem): void {
    this.detailsItem.set(item);
  }

  // ── Selection ─────────────────────────────────────────────────

  protected toggle(id: string): void {
    this.selected.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected toggleAll(): void {
    const ids = this.store.filtered().map((i) => i.id);
    const all = ids.length > 0 && ids.every((id) => this.selected().has(id));
    this.selected.set(all ? new Set() : new Set(ids));
  }

  protected clearSelection(): void {
    this.selected.set(new Set());
  }

  protected copySelected(): void {
    const items = this.selectedItems();
    void this.feedback.copy(
      items.map((i) => i.publicUrl).join('\n'),
      `${items.length} link${items.length > 1 ? 's' : ''} copied`,
    );
  }

  protected downloadSelected(): void {
    for (const item of this.selectedItems()) window.open(item.publicUrl, '_blank', 'noopener');
  }

  // ── Actions ───────────────────────────────────────────────────

  protected onRowAction(item: FtpItem, action: FtpRowAction | string): void {
    if (action === 'details') this.openDetails(item);
    else if (action === 'open') window.open(item.publicUrl, '_blank', 'noopener');
    else if (action === 'download') triggerDownload(item);
  }

  protected onOverflow(id: string): void {
    if (id === 'open-folder') this.promptFolder();
    else if (id === 'refresh' && this.folder()) this.store.loadFolder(this.folder()!);
    else if (id === 'copy-all') {
      const items = this.store.filtered();
      void this.feedback.copy(items.map((i) => i.publicUrl).join('\n'), `${items.length} links copied`);
    }
  }

  // ── View helpers ──────────────────────────────────────────────

  protected icon(kind: FtpKind) {
    return KIND_ICON[kind];
  }

  protected meta(item: FtpItem): string {
    return `${fileTypeLabel(item.name)}, ${formatBytes(item.size)}`;
  }

  protected folderMeta(f: FtpFolder): string {
    if (f.count === null) return 'Not opened yet';
    const files = `${f.count} image${f.count === 1 ? '' : 's'}`;
    return f.totalSize ? `${files}, ${formatBytes(f.totalSize)}` : files;
  }
}

function readImageView(): ImageView {
  try {
    return localStorage.getItem('ftp-clients.image-view') === 'table' ? 'table' : 'grid';
  } catch {
    return 'grid';
  }
}

function triggerDownload(item: FtpItem): void {
  const a = document.createElement('a');
  a.href = item.publicUrl;
  a.download = item.name;
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
}
