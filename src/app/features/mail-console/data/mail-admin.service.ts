import { Injectable, inject } from '@angular/core';
import { Observable, OperatorFunction, map } from 'rxjs';
import { environment } from '../../../../environment';
import { MailHttp } from './mail-http';
import {
  CreateTemplateRequest,
  DbMailProfile,
  DbMailProfileUpdate,
  DeliverySettings,
  EndSessionsResult,
  IssueClientRequest,
  IssuedCredentials,
  MailClient,
  MailEnvelope,
  MailTemplate,
  MailTemplateSummary,
  RenderRequest,
  RenderResult,
  SaveDraftRequest,
  UpdateClientRequest,
} from './mail-console.models';

/**
 * Admin routes, `{apiBaseUrl}/mail/admin/...`, called with the WeavoGo login
 * token. Every response is a MailEnvelope; `unwrap` returns its `data`.
 */
@Injectable({ providedIn: 'root' })
export class MailAdminService {
  private readonly http = inject(MailHttp).admin;
  private readonly base = `${environment.mailConsole.apiBaseUrl.replace(/\/$/, '')}/mail/admin`;

  // ── Clients ────────────────────────────────────────────────────
  listClients(): Observable<MailClient[]> {
    return this.http.get<MailEnvelope<MailClient[]>>(`${this.base}/clients`).pipe(unwrap([]));
  }
  issueClient(body: IssueClientRequest): Observable<IssuedCredentials> {
    return this.http.post<MailEnvelope<IssuedCredentials>>(`${this.base}/clients`, body).pipe(unwrapRequired());
  }
  updateClient(clientId: string, body: UpdateClientRequest): Observable<MailClient> {
    return this.http.put<MailEnvelope<MailClient>>(`${this.base}/clients/${enc(clientId)}`, body).pipe(unwrapRequired());
  }
  revokeClient(clientId: string): Observable<null> {
    return this.http.delete<MailEnvelope<null>>(`${this.base}/clients/${enc(clientId)}`).pipe(unwrap(null));
  }
  rotateToken(clientId: string): Observable<IssuedCredentials> {
    return this.http
      .post<MailEnvelope<IssuedCredentials>>(`${this.base}/clients/${enc(clientId)}/rotate-token`, {})
      .pipe(unwrapRequired());
  }
  endSessions(clientId: string): Observable<EndSessionsResult | null> {
    return this.http
      .post<MailEnvelope<EndSessionsResult>>(`${this.base}/clients/${enc(clientId)}/end-sessions`, {})
      .pipe(unwrap(null));
  }

  // ── Templates ──────────────────────────────────────────────────
  listTemplates(): Observable<MailTemplateSummary[]> {
    return this.http.get<MailEnvelope<MailTemplateSummary[]>>(`${this.base}/templates`).pipe(unwrap([]));
  }
  createTemplate(body: CreateTemplateRequest): Observable<MailTemplate> {
    return this.http.post<MailEnvelope<MailTemplate>>(`${this.base}/templates`, body).pipe(unwrapRequired());
  }
  getTemplate(key: string): Observable<MailTemplate> {
    return this.http.get<MailEnvelope<MailTemplate>>(`${this.base}/templates/${enc(key)}`).pipe(unwrapRequired());
  }
  saveDraft(key: string, body: SaveDraftRequest): Observable<MailTemplate> {
    return this.http.put<MailEnvelope<MailTemplate>>(`${this.base}/templates/${enc(key)}/draft`, body).pipe(unwrapRequired());
  }
  publish(key: string): Observable<MailTemplate> {
    return this.http.post<MailEnvelope<MailTemplate>>(`${this.base}/templates/${enc(key)}/publish`, {}).pipe(unwrapRequired());
  }
  cloneTemplate(key: string, body: CreateTemplateRequest): Observable<MailTemplate> {
    return this.http.post<MailEnvelope<MailTemplate>>(`${this.base}/templates/${enc(key)}/clone`, body).pipe(unwrapRequired());
  }
  render(key: string, body: RenderRequest): Observable<RenderResult> {
    return this.http.post<MailEnvelope<RenderResult>>(`${this.base}/templates/${enc(key)}/render`, body).pipe(unwrapRequired());
  }

  // ── Delivery ───────────────────────────────────────────────────
  getDelivery(): Observable<DeliverySettings> {
    return this.http.get<MailEnvelope<DeliverySettings>>(`${this.base}/delivery`).pipe(unwrapRequired());
  }
  listProfiles(): Observable<DbMailProfile[]> {
    return this.http.get<MailEnvelope<DbMailProfile[]>>(`${this.base}/delivery/profiles`).pipe(unwrap([]));
  }
  saveProfiles(profiles: DbMailProfileUpdate[]): Observable<DbMailProfile[]> {
    return this.http.put<MailEnvelope<DbMailProfile[]>>(`${this.base}/delivery/profiles`, profiles).pipe(unwrap([]));
  }
}

/** The envelope's `data`, or `fallback` when it is null. */
function unwrap<T, F>(fallback: F): OperatorFunction<MailEnvelope<T>, T | F> {
  return map((env) => env?.data ?? fallback);
}

/** The envelope's `data`; a 2xx without data is a contract error. */
function unwrapRequired<T>(): OperatorFunction<MailEnvelope<T>, T> {
  return map((env) => {
    if (env?.data === null || env?.data === undefined) {
      throw new Error(`The mail API answered without data${env?.message ? `: ${env.message}` : '.'}`);
    }
    return env.data;
  });
}

function enc(segment: string): string {
  return encodeURIComponent(segment);
}
