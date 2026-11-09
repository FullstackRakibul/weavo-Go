import { HttpClient, HttpEvent, HttpEventType, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map } from 'rxjs';
import { environment } from '../../../../environment';
import {
  ApiEnvelopeDto,
  FolderImagesResponseDto,
  ImageUploadResponseDto,
  PdfUploadDataDto,
  VideoUploadDataDto,
} from './ftp.dto';
import { mapFolderImage, mapImageUpload, mapPdfUpload, mapVideoUpload } from './ftp.mappers';
import { FtpItem } from './ftp.models';

/** Upload stream: progress ticks, then exactly one `done`. */
export type FtpUploadEvent =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'done'; item: FtpItem };

export interface ImageUploadMeta {
  folder: string;
  fileName: string;
  description?: string;
  author?: string;
}

/**
 * One method per file-server endpoint. Talks to `environment.ftpApiBaseUrl`
 * directly (not the WeavoGo `HttpService`, which is bound to the Calcifer API).
 */
@Injectable({ providedIn: 'root' })
export class FtpApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = environment.ftpApiBaseUrl;

  /** GET /api/File/folder-images */
  listFolderImages(folder: string): Observable<FtpItem[]> {
    const params = new HttpParams().set('fileFolderName', folder);
    return this.http
      .get<FolderImagesResponseDto>(`${this.baseUrl}/api/File/folder-images`, { params })
      .pipe(map((res) => (res.images ?? []).map((img) => mapFolderImage(img, res.folder || folder))));
  }

  /** POST /api/File/upload — fields: file, Location, FileName, Description, Author */
  uploadImage(file: File, meta: ImageUploadMeta): Observable<FtpUploadEvent> {
    const body = new FormData();
    body.append('file', file);
    body.append('Location', meta.folder);
    body.append('FileName', meta.fileName);
    if (meta.description) body.append('Description', meta.description);
    if (meta.author) body.append('Author', meta.author);
    return this.upload<ImageUploadResponseDto>(`${this.baseUrl}/api/File/upload`, body, (res) =>
      mapImageUpload(this.baseUrl, res.result, file, meta),
    );
  }

  /** POST /api/Pdf/upload — fields: File, StoredFileName */
  uploadPdf(file: File, storedFileName: string): Observable<FtpUploadEvent> {
    const body = new FormData();
    body.append('File', file);
    body.append('StoredFileName', storedFileName);
    return this.upload<ApiEnvelopeDto<PdfUploadDataDto>>(`${this.baseUrl}/api/Pdf/upload`, body, (res) =>
      mapPdfUpload(res.data),
    );
  }

  /** POST /api/Video/upload — field: file */
  uploadVideo(file: File): Observable<FtpUploadEvent> {
    const body = new FormData();
    body.append('file', file);
    return this.upload<ApiEnvelopeDto<VideoUploadDataDto>>(`${this.baseUrl}/api/Video/upload`, body, (res) =>
      mapVideoUpload(res.data),
    );
  }

  private upload<T>(url: string, body: FormData, toItem: (res: T) => FtpItem): Observable<FtpUploadEvent> {
    return this.http.post<T>(url, body, { reportProgress: true, observe: 'events' }).pipe(
      map((event: HttpEvent<T>): FtpUploadEvent | null => {
        if (event.type === HttpEventType.UploadProgress) {
          return { type: 'progress', loaded: event.loaded, total: event.total ?? 0 };
        }
        if (event.type === HttpEventType.Response) {
          if (!event.body) throw new Error('The server accepted the file but returned no details.');
          return { type: 'done', item: toItem(event.body) };
        }
        return null;
      }),
      filter((e): e is FtpUploadEvent => e !== null),
    );
  }
}
