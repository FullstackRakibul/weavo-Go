import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../../environment';
import { MailHttp } from './mail-http';
import { ClientCredentials, JsonObject, SessionRequest } from './mail-console.models';

/** A client API response, success or failure, as plain data. */
export interface RawResponse {
  status: number;
  contentType: string | null;
  headers: HttpHeaders | null;
  body: unknown;
}

/** What a send or status call needs from a session. Memory only. */
export interface SessionAuth {
  clientId: string;
  secret: string;
  accessToken: string;
}

/**
 * The client API, called the way a client app calls it:
 *
 * 1. `POST /mail/session` with X-Client-Id + X-Client-Token
 * 2. `POST /mail/send` with X-Client-Id + X-Client-Secret + the mail JWT
 * 3. `GET /mail/messages/{id}` with X-Client-Id + the mail JWT
 * 4. `POST /mail/session/close` with X-Client-Id + X-Client-Secret + the mail JWT
 *
 * No app interceptors (see MailHttp). Values are passed per call and never
 * stored here. Empty values are left out, so a missing header can be tested.
 */
@Injectable({ providedIn: 'root' })
export class MailClientService {
  private readonly http = inject(MailHttp).client;
  readonly baseUrl = environment.mailConsole.apiBaseUrl.replace(/\/$/, '');
  readonly sessionUrl = `${this.baseUrl}/mail/session`;
  readonly sendUrl = `${this.baseUrl}/mail/send`;
  readonly closeUrl = `${this.baseUrl}/mail/session/close`;

  statusUrl(messageId: string): string {
    return `${this.baseUrl}/mail/messages/${encodeURIComponent(messageId)}`;
  }

  openSession(credentials: ClientCredentials, body: SessionRequest): Observable<RawResponse> {
    const headers = headersOf({ 'X-Client-Id': credentials.clientId, 'X-Client-Token': credentials.token });
    return this.http
      .post(this.sessionUrl, body, { headers, observe: 'response' })
      .pipe(map(toRaw), catchError(errorToRaw));
  }

  /**
   * JSON without files; multipart with files: a `mail` text field holding the
   * JSON and one `files` part per file. The browser sets the multipart
   * Content-Type and boundary, so it is never set by hand.
   */
  send(auth: SessionAuth, mail: JsonObject, files: readonly File[]): Observable<RawResponse> {
    const headers = headersOf({
      'X-Client-Id': auth.clientId,
      'X-Client-Secret': auth.secret,
      Authorization: auth.accessToken ? `Bearer ${auth.accessToken}` : '',
    });
    let body: JsonObject | FormData = mail;
    if (files.length) {
      const form = new FormData();
      form.append('mail', JSON.stringify(mail));
      for (const f of files) form.append('files', f, f.name);
      body = form;
    }
    return this.http.post(this.sendUrl, body, { headers, observe: 'response' }).pipe(map(toRaw), catchError(errorToRaw));
  }

  /** Ends the session: its secret and JWT stop working at once. */
  closeSession(auth: SessionAuth): Observable<RawResponse> {
    const headers = headersOf({
      'X-Client-Id': auth.clientId,
      'X-Client-Secret': auth.secret,
      Authorization: auth.accessToken ? `Bearer ${auth.accessToken}` : '',
    });
    return this.http.post(this.closeUrl, null, { headers, observe: 'response' }).pipe(map(toRaw), catchError(errorToRaw));
  }

  status(auth: Pick<SessionAuth, 'clientId' | 'accessToken'>, messageId: string): Observable<RawResponse> {
    const headers = headersOf({
      'X-Client-Id': auth.clientId,
      Authorization: auth.accessToken ? `Bearer ${auth.accessToken}` : '',
    });
    return this.http
      .get(this.statusUrl(messageId), { headers, observe: 'response' })
      .pipe(map(toRaw), catchError(errorToRaw));
  }
}

function headersOf(values: Record<string, string>): HttpHeaders {
  let headers = new HttpHeaders();
  for (const [name, value] of Object.entries(values)) if (value) headers = headers.set(name, value);
  return headers;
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
