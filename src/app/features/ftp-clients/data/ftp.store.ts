import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { FtpApiService, FtpUploadEvent, ImageUploadMeta } from './ftp-api.service';
import { FTP_REGISTRY } from './ftp-registry.service';
import { describeFtpError } from './ftp-errors';
import {
  FtpFolder,
  FtpFolderState,
  FtpItem,
  FtpKind,
  FtpSort,
} from './ftp.models';

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error' | 'cancelled';

export interface UploadTask {
  id: string;
  kind: FtpKind;
  file: File;
  /** Image: folder + name + description + author. PDF: name. Video: none. */
  image?: ImageUploadMeta;
  pdfName?: string;
  status: UploadStatus;
  /** 0–1 */
  progress: number;
  error?: string;
  item?: FtpItem;
  /** Local object URL for image thumbnails in the queue. */
  previewUrl?: string;
}

const CONCURRENCY = 2;

/**
 * Page-scoped state for FTP Clients (provided by FtpClientsPage).
 * The page mirrors kind/folder/query into the URL; the store owns the rest.
 */
@Injectable()
export class FtpStore {
  private readonly api = inject(FtpApiService);
  private readonly registry = inject(FTP_REGISTRY);

  // ── Inputs ────────────────────────────────────────────────────
  readonly activeKind = signal<FtpKind>('image');
  readonly activeFolder = signal<string | null>(null);
  readonly query = signal('');
  readonly sort = signal<FtpSort>({ key: 'date', dir: 'desc' });

  // ── Data ──────────────────────────────────────────────────────
  /** Files remembered by this browser (all kinds). */
  private readonly registryItems = signal<FtpItem[]>(this.registry.list());
  /** Folder name (lower-case) → images returned by the server. */
  private readonly folderCache = signal<ReadonlyMap<string, FtpItem[]>>(new Map());
  private readonly folderNames = signal<string[]>(this.registry.knownFolders());

  readonly folderState = signal<FtpFolderState>('idle');
  readonly folderError = signal<string | null>(null);
  readonly isLocalOnly = this.registry.isLocalOnly;

  // ── Upload queue ──────────────────────────────────────────────
  readonly uploads = signal<UploadTask[]>([]);
  private readonly running = new Map<string, Subscription>();

  /** Everything we know about, server results winning over registry copies. */
  readonly items = computed<FtpItem[]>(() => {
    const byId = new Map<string, FtpItem>();
    for (const item of this.registryItems()) byId.set(item.id, item);
    for (const list of this.folderCache().values()) {
      for (const item of list) {
        const local = byId.get(item.id);
        // Keep metadata only the upload knew (original name, description, author).
        byId.set(item.id, local ? { ...local, ...item, originalName: local.originalName, description: local.description, author: local.author } : item);
      }
    }
    return [...byId.values()];
  });

  readonly folders = computed<FtpFolder[]>(() => {
    const cache = this.folderCache();
    const images = this.items().filter((i) => i.kind === 'image');
    return this.folderNames().map((name) => {
      const key = name.toLowerCase();
      const loaded = cache.get(key);
      const inFolder = loaded ?? images.filter((i) => i.folder?.toLowerCase() === key);
      const lastModified = latest(inFolder);
      return {
        name,
        count: loaded ? loaded.length : inFolder.length || null,
        totalSize: inFolder.length ? inFolder.reduce((s, i) => s + i.size, 0) : loaded ? 0 : null,
        lastModified,
      };
    });
  });

  readonly activeFolderSummary = computed<FtpFolder | null>(() => {
    const name = this.activeFolder();
    if (!name) return null;
    return this.folders().find((f) => f.name.toLowerCase() === name.toLowerCase()) ?? null;
  });

  /** Items in the active tab (and folder, for images) before search/sort. */
  readonly scoped = computed<FtpItem[]>(() => {
    const kind = this.activeKind();
    const folder = this.activeFolder()?.toLowerCase();
    return this.items().filter(
      (i) => i.kind === kind && (kind !== 'image' || !folder || i.folder?.toLowerCase() === folder),
    );
  });

  readonly filtered = computed<FtpItem[]>(() => {
    const q = this.query().trim().toLowerCase();
    const { key, dir } = this.sort();
    const list = q
      ? this.scoped().filter((i) =>
          [i.name, i.originalName, i.folder, i.description].some((v) => v?.toLowerCase().includes(q)),
        )
      : [...this.scoped()];
    const sign = dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      if (key === 'name') return sign * a.name.localeCompare(b.name, undefined, { numeric: true });
      if (key === 'size') return sign * (a.size - b.size);
      return sign * (ts(a.modifiedAt) - ts(b.modifiedAt));
    });
  });

  readonly recent = computed<FtpItem[]>(() =>
    [...this.scoped()]
      .sort((a, b) => ts(b.modifiedAt) - ts(a.modifiedAt))
      .slice(0, 6),
  );

  readonly counts = computed<Readonly<Record<FtpKind, number>>>(() => {
    const out: Record<FtpKind, number> = { image: 0, pdf: 0, video: 0 };
    for (const i of this.items()) out[i.kind]++;
    return out;
  });

  readonly activeUploads = computed(() =>
    this.uploads().filter((u) => u.status === 'queued' || u.status === 'uploading').length,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cancelAll();
      for (const u of this.uploads()) if (u.previewUrl) URL.revokeObjectURL(u.previewUrl);
    });
  }

  // ── Folders ───────────────────────────────────────────────────

  /** Loads a folder from the server and remembers its name. */
  openFolder(name: string): void {
    const clean = name.trim();
    if (!clean) return;
    this.activeFolder.set(clean);
    this.loadFolder(clean);
  }

  closeFolder(): void {
    this.activeFolder.set(null);
    this.folderState.set('idle');
    this.folderError.set(null);
  }

  loadFolder(name: string): void {
    this.folderState.set('loading');
    this.folderError.set(null);
    this.api.listFolderImages(name).subscribe({
      next: (images) => {
        this.setFolderCache(name, images);
        this.rememberFolder(name);
        if (this.activeFolder()?.toLowerCase() === name.toLowerCase()) {
          this.folderState.set('ready');
        }
      },
      error: (err: unknown) => {
        if (this.activeFolder()?.toLowerCase() !== name.toLowerCase()) return;
        // The server answers a missing folder with 500 + an IIS HTML page
        // (verified 2026-11-09), not 404. Treat both as "not found".
        const missing =
          err instanceof HttpErrorResponse &&
          (err.status === 404 || (err.status === 500 && typeof err.error === 'string'));
        if (missing) {
          this.folderState.set('not-found');
        } else {
          this.folderState.set('error');
          this.folderError.set(describeFtpError(err));
        }
      },
    });
  }

  rememberFolder(name: string): void {
    this.registry.rememberFolder(name);
    this.folderNames.set(this.registry.knownFolders());
  }

  private setFolderCache(name: string, images: FtpItem[]): void {
    this.folderCache.update((m) => new Map(m).set(name.toLowerCase(), images));
  }

  // ── Uploads ───────────────────────────────────────────────────

  enqueue(tasks: Omit<UploadTask, 'id' | 'status' | 'progress'>[]): void {
    const created: UploadTask[] = tasks.map((t) => ({
      ...t,
      id: `up-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      status: 'queued',
      progress: 0,
      previewUrl: t.kind === 'image' ? URL.createObjectURL(t.file) : undefined,
    }));
    this.uploads.update((list) => [...list, ...created]);
    this.pump();
  }

  cancel(id: string): void {
    this.running.get(id)?.unsubscribe();
    this.running.delete(id);
    this.patch(id, { status: 'cancelled' });
    this.pump();
  }

  retry(id: string): void {
    this.patch(id, { status: 'queued', progress: 0, error: undefined });
    this.pump();
  }

  cancelAll(): void {
    for (const [id, sub] of this.running) {
      sub.unsubscribe();
      this.patch(id, { status: 'cancelled' });
    }
    this.running.clear();
    this.uploads.update((list) =>
      list.map((u) => (u.status === 'queued' ? { ...u, status: 'cancelled' } : u)),
    );
  }

  /** Clears finished/cancelled rows (keeps running ones). */
  clearFinished(): void {
    this.uploads.update((list) => {
      const keep = list.filter((u) => u.status === 'queued' || u.status === 'uploading');
      for (const u of list) if (!keep.includes(u) && u.previewUrl) URL.revokeObjectURL(u.previewUrl);
      return keep;
    });
  }

  private pump(): void {
    while (this.running.size < CONCURRENCY) {
      const next = this.uploads().find((u) => u.status === 'queued');
      if (!next) return;
      this.start(next);
    }
  }

  private start(task: UploadTask): void {
    this.patch(task.id, { status: 'uploading', progress: 0 });
    const sub = this.request(task).subscribe({
      next: (event: FtpUploadEvent) => {
        if (event.type === 'progress') {
          const total = event.total || task.file.size || 1;
          // Hold at 99% until the server answers.
          this.patch(task.id, { progress: Math.min(0.99, event.loaded / total) });
        } else {
          this.onUploaded(task.id, event.item);
        }
      },
      error: (err: unknown) => {
        this.running.delete(task.id);
        this.patch(task.id, { status: 'error', error: describeFtpError(err) });
        this.pump();
      },
      complete: () => {
        this.running.delete(task.id);
        this.pump();
      },
    });
    // A synchronous error/complete may already have cleaned up.
    if (!sub.closed) this.running.set(task.id, sub);
  }

  private request(task: UploadTask) {
    if (task.kind === 'image' && task.image) return this.api.uploadImage(task.file, task.image);
    if (task.kind === 'pdf') return this.api.uploadPdf(task.file, task.pdfName ?? '');
    return this.api.uploadVideo(task.file);
  }

  private onUploaded(id: string, item: FtpItem): void {
    this.registry.record(item);
    this.registryItems.set(this.registry.list());
    if (item.kind === 'image' && item.folder) {
      this.folderNames.set(this.registry.knownFolders());
      const key = item.folder.toLowerCase();
      const cached = this.folderCache().get(key);
      if (cached) this.setFolderCache(item.folder, [item, ...cached.filter((c) => c.id !== item.id)]);
    }
    this.patch(id, { status: 'done', progress: 1, item });
  }

  private patch(id: string, changes: Partial<UploadTask>): void {
    this.uploads.update((list) => list.map((u) => (u.id === id ? { ...u, ...changes } : u)));
  }
}

function latest(items: FtpItem[]): string | undefined {
  let best: string | undefined;
  for (const i of items) if (i.modifiedAt && (!best || ts(i.modifiedAt) > ts(best))) best = i.modifiedAt;
  return best;
}

function ts(iso: string | undefined): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? 0 : t;
}
