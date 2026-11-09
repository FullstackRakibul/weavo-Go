import { Injectable, InjectionToken, inject } from '@angular/core';
import { FtpItem, FtpKind } from './ftp.models';

/**
 * Listing source for files the server cannot list itself.
 *
 * The Swagger contract (as of 2026-11-09) has no list endpoint for PDFs,
 * videos or image folders. Until it does, we remember what this browser
 * uploaded. Swap the provider for an API-backed one when endpoints land.
 */
export interface FtpRegistry {
  /** True when results only cover this browser (drives the empty-state note). */
  readonly isLocalOnly: boolean;
  list(kind?: FtpKind): FtpItem[];
  record(item: FtpItem): void;
  knownFolders(): string[];
  rememberFolder(name: string): void;
}

export interface FtpRegistryEntry {
  item: FtpItem;
  uploadedAt: string;
}

interface RegistryFileV1 {
  version: 1;
  entries: FtpRegistryEntry[];
  folders: string[];
}

const STORAGE_KEY = 'ftp-clients.registry.v1';
const MAX_ENTRIES = 1000;

@Injectable({ providedIn: 'root' })
export class LocalFtpRegistryService implements FtpRegistry {
  readonly isLocalOnly = true;

  list(kind?: FtpKind): FtpItem[] {
    const { entries } = this.read();
    return entries.map((e) => e.item).filter((i) => !kind || i.kind === kind);
  }

  record(item: FtpItem): void {
    const file = this.read();
    const entries = file.entries.filter((e) => e.item.id !== item.id);
    entries.unshift({ item, uploadedAt: new Date().toISOString() });
    const folders = item.kind === 'image' && item.folder ? addFolder(file.folders, item.folder) : file.folders;
    this.write({ version: 1, entries: entries.slice(0, MAX_ENTRIES), folders });
  }

  knownFolders(): string[] {
    return this.read().folders;
  }

  rememberFolder(name: string): void {
    const file = this.read();
    this.write({ ...file, folders: addFolder(file.folders, name) });
  }

  private read(): RegistryFileV1 {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty();
      const parsed: unknown = JSON.parse(raw);
      if (!isRegistryV1(parsed)) return empty();
      return parsed;
    } catch {
      return empty();
    }
  }

  private write(file: RegistryFileV1): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(file));
    } catch {
      /* quota exceeded / private mode — listing just won't persist */
    }
  }
}

export const FTP_REGISTRY = new InjectionToken<FtpRegistry>('FTP_REGISTRY', {
  providedIn: 'root',
  factory: () => inject(LocalFtpRegistryService),
});

function empty(): RegistryFileV1 {
  return { version: 1, entries: [], folders: [] };
}

function addFolder(folders: string[], name: string): string[] {
  const clean = name.trim();
  if (!clean || folders.some((f) => f.toLowerCase() === clean.toLowerCase())) return folders;
  return [...folders, clean].sort((a, b) => a.localeCompare(b));
}

function isRegistryV1(value: unknown): value is RegistryFileV1 {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<RegistryFileV1>;
  return v.version === 1 && Array.isArray(v.entries) && Array.isArray(v.folders);
}
