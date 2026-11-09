/**
 * Raw DTOs for the file server at `environment.ftpApiBaseUrl`.
 * Source: /swagger/v1/swagger.json (File, Pdf, Video controllers).
 * Field casing is the server's, not ours — keep it exact.
 */

/** POST /api/File/upload */
export interface ImageUploadResponseDto {
  /** e.g. "Resources/{folder}/{fileName}.{ext}" — extension may be normalised. */
  result: string;
}

/** GET /api/File/folder-images */
export interface FolderImagesResponseDto {
  folder: string;
  totalImages: number;
  images: FolderImageDto[];
}

export interface FolderImageDto {
  fileName: string;
  dbPath: string;
  /** Server disk path — never displayed. */
  actualFullPath?: string;
  fileSize: number;
  lastModified: string;
  fileDownloadUrl: string;
}

/** Common envelope for the Pdf / Video controllers. */
export interface ApiEnvelopeDto<T> {
  success?: boolean;
  message?: string;
  data: T;
}

/** POST /api/Pdf/upload → data */
export interface PdfUploadDataDto {
  originalFileName: string;
  storedFileName: string;
  filePath: string;
  pdfUrl: string;
  fileSize: number;
  historyFilePath?: string;
}

/** POST /api/Video/upload → data */
export interface VideoUploadDataDto {
  originalFileName: string;
  storedFileName: string;
  filePath: string;
  videoUrl: string;
  fileSize: number;
  contentType: string;
}
