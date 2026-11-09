import { FolderImageDto, PdfUploadDataDto, VideoUploadDataDto } from './ftp.dto';
import { FtpItem, KIND_FOLDER } from './ftp.models';

/** Builds a download URL for a relative server path (the File controller's download endpoint). */
export function downloadUrlFor(baseUrl: string, serverPath: string): string {
  return `${baseUrl}/api/File/download?filePath=${encodeURIComponent(serverPath)}`;
}

/** Last segment of a server path: "Resources/a/b.jpeg" → "b.jpeg". */
export function baseName(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

/** Folder segment of an image path: "Resources/a/b.jpeg" → "a". */
export function folderFromImagePath(path: string): string | undefined {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 2] : undefined;
}

export function mapFolderImage(dto: FolderImageDto, folder: string): FtpItem {
  return {
    id: dto.dbPath,
    kind: 'image',
    name: dto.fileName,
    folder,
    serverPath: dto.dbPath,
    publicUrl: dto.fileDownloadUrl,
    size: dto.fileSize,
    modifiedAt: dto.lastModified,
    contentType: guessImageMime(dto.fileName),
  };
}

/**
 * The image upload endpoint only returns the stored path. Size, time and
 * original name come from the local File the user picked.
 */
export function mapImageUpload(
  baseUrl: string,
  resultPath: string,
  file: File,
  meta: { folder: string; description?: string; author?: string },
): FtpItem {
  return {
    id: resultPath,
    kind: 'image',
    name: baseName(resultPath),
    originalName: file.name,
    folder: folderFromImagePath(resultPath) ?? meta.folder,
    serverPath: resultPath,
    publicUrl: downloadUrlFor(baseUrl, resultPath),
    size: file.size,
    modifiedAt: new Date().toISOString(),
    contentType: file.type || guessImageMime(resultPath),
    description: meta.description || undefined,
    author: meta.author || undefined,
  };
}

export function mapPdfUpload(dto: PdfUploadDataDto): FtpItem {
  return {
    id: dto.filePath,
    kind: 'pdf',
    name: dto.storedFileName,
    originalName: dto.originalFileName,
    folder: KIND_FOLDER.pdf,
    serverPath: dto.filePath,
    publicUrl: dto.pdfUrl,
    size: dto.fileSize,
    modifiedAt: new Date().toISOString(),
    contentType: 'application/pdf',
  };
}

export function mapVideoUpload(dto: VideoUploadDataDto): FtpItem {
  return {
    id: dto.filePath,
    kind: 'video',
    name: dto.storedFileName,
    originalName: dto.originalFileName,
    folder: KIND_FOLDER.video,
    serverPath: dto.filePath,
    publicUrl: dto.videoUrl,
    size: dto.fileSize,
    modifiedAt: new Date().toISOString(),
    contentType: dto.contentType,
  };
}

function guessImageMime(name: string): string | undefined {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'gif':
      return 'image/gif';
    case 'webp':
      return 'image/webp';
    case 'svg':
      return 'image/svg+xml';
    case 'bmp':
      return 'image/bmp';
    default:
      return undefined;
  }
}
