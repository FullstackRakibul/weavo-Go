/** UI-facing types for the FTP Clients module. DTOs live in `ftp.dto.ts`. */

export type FtpKind = 'image' | 'pdf' | 'video';

export const FTP_KINDS: readonly FtpKind[] = ['image', 'pdf', 'video'];

export interface FtpItem {
  /** Stable id: the server path. */
  id: string;
  kind: FtpKind;
  /** Stored file name with extension. */
  name: string;
  originalName?: string;
  /** Images: the folder name. PDFs → "Pdfs", videos → "Videos". */
  folder?: string;
  /** dbPath / filePath (relative, safe to show). */
  serverPath: string;
  /** fileDownloadUrl / pdfUrl / videoUrl. */
  publicUrl: string;
  /** Bytes. */
  size: number;
  /** ISO timestamp. */
  modifiedAt?: string;
  contentType?: string;
  description?: string;
  author?: string;
}

export type FtpSortKey = 'name' | 'date' | 'size';
export type FtpSortDir = 'asc' | 'desc';

export interface FtpSort {
  key: FtpSortKey;
  dir: FtpSortDir;
}

/** Image folder summary shown on the folder cards. */
export interface FtpFolder {
  name: string;
  /** Known count; `null` until the folder has been loaded from the server. */
  count: number | null;
  totalSize: number | null;
  lastModified?: string;
}

/** Folder load state for the Images tab. */
export type FtpFolderState = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

export const KIND_LABEL: Readonly<Record<FtpKind, string>> = {
  image: 'Images',
  pdf: 'PDFs',
  video: 'Videos',
};

export const KIND_FOLDER: Readonly<Record<Exclude<FtpKind, 'image'>, string>> = {
  pdf: 'Pdfs',
  video: 'Videos',
};

/** MIME types accepted per tab (also used for the file input `accept`). */
export const KIND_ACCEPT: Readonly<Record<FtpKind, readonly string[]>> = {
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/svg+xml'],
  pdf: ['application/pdf'],
  video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-matroska'],
};

/** Extension fallback when the browser reports no MIME type (common for .mkv/.mov). */
export const KIND_EXT: Readonly<Record<FtpKind, readonly string[]>> = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'],
  pdf: ['pdf'],
  video: ['mp4', 'webm', 'ogg', 'mov', 'mkv', 'm4v'],
};

export function acceptsFile(kind: FtpKind, file: File): boolean {
  if (file.type) return KIND_ACCEPT[kind].includes(file.type);
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return KIND_EXT[kind].includes(ext);
}

/** "JPEG", "PDF", "MP4"… from a file name. */
export function fileTypeLabel(name: string): string {
  const ext = name.includes('.') ? name.split('.').pop() ?? '' : '';
  return ext ? ext.toUpperCase() : 'File';
}

export function isFtpKind(value: string | null | undefined): value is FtpKind {
  return value === 'image' || value === 'pdf' || value === 'video';
}
