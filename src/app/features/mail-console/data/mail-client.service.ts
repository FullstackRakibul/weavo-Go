import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../../environment';
import { MailHttp } from './mail-http';
import { ClientCredentials, JsonObject } from './mail-console.models';

/** A client API response, success or failure, as plain data. */
export interface RawResponse {
  status: number;
  contentType: string | null;
  headers: HttpHeaders | null;
  body: unknown;
}

/**
 * The client API, called the way a client app calls it: three X-Client-*
 * headers, no Authorization header, no app interceptors (see MailHttp).
 * Credentials are passed per call and never stored here.
 */
@Injectable({ providedIn: 'root' })
export class MailClientService {
  private readonly http = inject(MailHttp).client;
  readonly baseUrl = environment.mailConsole.apiBaseUrl.replace(/\/$/, '');
  readonly sendUrl = `${this.baseUrl}/mail/v1/send`;

  send(credentials: ClientCredentials, body: JsonObject): Observable<RawResponse> {
    return this.http
      .post(this.sendUrl, body, { headers: headersFor(credentials), observe: 'response' })
      .pipe(map(toRaw), catchError(errorToRaw));
  }

  /** Gap 6: the contract does not say which credentials this needs; we send the same three. */
  status(credentials: ClientCredentials, messageId: string): Observable<RawResponse> {
    return this.http
      .get(`${this.baseUrl}/mail/v1/messages/${encodeURIComponent(messageId)}`, {
        headers: headersFor(credentials),
        observe: 'response',
      })
      .pipe(map(toRaw), catchError(errorToRaw));
  }
}

function headersFor(c: ClientCredentials): HttpHeaders {
  return new HttpHeaders({
    'X-Client-Id': c.clientId,
    'X-Client-Token': c.token,
    'X-Client-Secret': c.secret,
  });
}

function toRaw(res: HttpResponse<unknown>): RawResponse {
  return { status: res.status, contentType: res.headers.get('Content-Type'), headers: res.headers, body: res.body };
}

function errorToRaw(err: unknown): Observable<RawResponse> {
  if (err instanceof HttpErrorResponse) {
    return of({
      status: err.status,
      contentType: err.headers?.get('Content-Type') ?? null,
      headers: err.headers ?? null,
      body: err.error instanceof ProgressEvent ? null : err.error,
    });
  }
  return of({ status: 0, contentType: null, headers: null, body: null });
}
