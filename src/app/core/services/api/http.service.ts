// http.service.ts
import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from '@angular/common/http';
import { Observable, throwError, map } from 'rxjs';
import { catchError, retry, timeout } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

/**
 * Matches backend ApiResponseDto<T>:
 *   { Status = true, Message = "...", Data = response }
 *
 * Supports both PascalCase (.NET serialization) and camelCase (JS conventions).
 */
export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;

  // PascalCase variants from .NET backend
  Status?: boolean;
  Message?: string;
  Data?: T;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
  timestamp: string;
  path: string;
}

@Injectable({
  providedIn: 'root',
})
export class HttpService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/${environment.apiVersion}`;
  private readonly defaultTimeout = environment.timeout;
  private readonly retryAttempts = environment.retryAttempts;

  /**
   * Normalize response from backend — handles both PascalCase and camelCase keys
   */
  private normalize<T>(response: ApiResponse<T>): { status: boolean; message: string; data: T } {
    return {
      status: response.Status ?? response.status ?? false,
      message: response.Message ?? response.message ?? '',
      data: (response.Data ?? response.data) as T,
    };
  }

  /**
   * Unwrap ApiResponse and return only the data payload.
   * Throws if backend returned status = false.
   */
  private unwrap<T>(response: ApiResponse<T>): T {
    const normalized = this.normalize(response);
    if (!normalized.status) {
      throw new Error(normalized.message || 'Request failed');
    }
    return normalized.data;
  }

  /**
   * Resolve the final request URL.
   * Absolute endpoints (starting with http/https) are used verbatim — this lets
   * feature services target a different host (e.g. environment.pipilikaApiUrl)
   * while still routing through this wrapper's retry/timeout/error pipeline.
   * Relative endpoints are prefixed with the default `${apiUrl}/${apiVersion}` base.
   */
  private resolveUrl(endpoint: string): string {
    return /^https?:\/\//i.test(endpoint) ? endpoint : `${this.baseUrl}${endpoint}`;
  }

  /**
   * Build HttpParams from a plain object (convenience helper)
   */
  private buildParams(params?: Record<string, unknown> | HttpParams): HttpParams | undefined {
    if (!params) return undefined;
    if (params instanceof HttpParams) return params;

    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return httpParams;
  }

  /**
   * GET request - returns unwrapped data directly
   */
  get<T>(endpoint: string, params?: Record<string, unknown> | HttpParams): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(this.resolveUrl(endpoint), {
        params: this.buildParams(params),
      })
      .pipe(
        timeout(this.defaultTimeout),
        retry(this.retryAttempts),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * POST request - returns unwrapped data directly
   */
  post<T>(
    endpoint: string,
    body: unknown,
    options?: object
  ): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(this.resolveUrl(endpoint), body, options)
      .pipe(
        timeout(this.defaultTimeout),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * PUT request - returns unwrapped data directly
   */
  put<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(this.resolveUrl(endpoint), body)
      .pipe(
        timeout(this.defaultTimeout),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * PATCH request - returns unwrapped data directly
   */
  patch<T>(endpoint: string, body: unknown): Observable<T> {
    return this.http
      .patch<ApiResponse<T>>(this.resolveUrl(endpoint), body)
      .pipe(
        timeout(this.defaultTimeout),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * DELETE request - returns unwrapped data directly
   */
  delete<T>(endpoint: string): Observable<T> {
    return this.http
      .delete<ApiResponse<T>>(this.resolveUrl(endpoint))
      .pipe(
        timeout(this.defaultTimeout),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * Upload file - returns unwrapped data directly
   */
  upload<T>(
    endpoint: string,
    file: File,
    additionalData?: Record<string, unknown>
  ): Observable<T> {
    const formData = new FormData();
    formData.append('file', file);
    if (additionalData) {
      Object.keys(additionalData).forEach((key) => {
        const value = additionalData[key];
        if (value !== undefined && value !== null) {
          formData.append(key, value instanceof Blob ? value : String(value));
        }
      });
    }
    return this.http
      .post<ApiResponse<T>>(this.resolveUrl(endpoint), formData)
      .pipe(
        timeout(this.defaultTimeout * 2),
        map(response => this.unwrap(response)),
        catchError(this.handleError)
      );
  }

  /**
   * Download file - returns Blob directly (no ApiResponse wrapper)
   */
  download(endpoint: string, params?: Record<string, unknown> | HttpParams): Observable<Blob> {
    return this.http
      .get(this.resolveUrl(endpoint), {
        params: this.buildParams(params),
        responseType: 'blob',
      })
      .pipe(
        timeout(this.defaultTimeout * 2),
        catchError(this.handleError)
      );
  }

  /**
   * Get raw ApiResponse (if you need metadata like status, message)
   */
  getRaw<T>(
    endpoint: string,
    params?: Record<string, unknown> | HttpParams
  ): Observable<ApiResponse<T>> {
    return this.http
      .get<ApiResponse<T>>(this.resolveUrl(endpoint), {
        params: this.buildParams(params),
      })
      .pipe(
        timeout(this.defaultTimeout),
        retry(this.retryAttempts),
        map(response => {
          const normalized = this.normalize(response);
          return {
            status: normalized.status,
            message: normalized.message,
            data: normalized.data,
          };
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Post and get raw ApiResponse (for login, etc.)
   */
  postRaw<T>(
    endpoint: string,
    body: unknown,
    options?: object
  ): Observable<ApiResponse<T>> {
    return this.http
      .post<ApiResponse<T>>(this.resolveUrl(endpoint), body, options)
      .pipe(
        timeout(this.defaultTimeout),
        map(response => {
          const normalized = this.normalize(response);
          return {
            status: normalized.status,
            message: normalized.message,
            data: normalized.data,
          };
        }),
        catchError(this.handleError)
      );
  }

  /**
   * Global error handler
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred!';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Client Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Server Error: ${error.status} - ${error.message}`;

      // Log error for debugging (only in development)
      if (!environment.production && environment.features.logging) {
        console.error('[API Error]', {
          status: error.status,
          message: error.message,
          url: error.url,
          error: error.error,
        });
      }
    }

    return throwError(
      () =>
        ({
          statusCode: error.status,
          message: errorMessage,
          error: error.error?.error || error.error?.Message || 'Internal Server Error',
          timestamp: new Date().toISOString(),
          path: error.url || '',
        } as ApiError)
    );
  }
}
