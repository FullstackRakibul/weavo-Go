import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environment';
import { MailHttp } from './mail-http';
import {
  CreateTemplateRequest,
  DbMailProfile,
  DeliverySettings,
  DeliverySettingsUpdate,
  DeliveryTestResult,
  IssueClientRequest,
  IssuedCredentials,
  MailClient,
  MailTemplate,
  MailTemplateSummary,
  RenderRequest,
  RenderResult,
  SaveDraftRequest,
  UpdateClientRequest,
} from './mail-console.models';

/**
 * Admin routes, through the proxy at `adminBaseUrl`. The double `mail` in
 * the full path (`/api/oddity/mail/mail/admin/...`) is intended: the first
 * is the proxy prefix.
 */
@Injectable({ providedIn: 'root' })
export class MailAdminService {
  private readonly http = inject(MailHttp).admin;
  private readonly base = `${environment.mailConsole.adminBaseUrl}/mail/admin`;

  // ── Clients ────────────────────────────────────────────────────
  listClients(): Observable<MailClient[]> {
    return this.http.get<MailClient[]>(`${this.base}/clients`);
  }
  issueClient(body: IssueClientRequest): Observable<IssuedCredentials> {
    return this.http.post<IssuedCredentials>(`${this.base}/clients`, body);
  }
  updateClient(clientId: string, body: UpdateClientRequest): Observable<MailClient> {
    return this.http.put<MailClient>(`${this.base}/clients/${enc(clientId)}`, body);
  }
  revokeClient(clientId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/clients/${enc(clientId)}`);
  }
  rotateToken(clientId: string): Observable<IssuedCredentials> {
    return this.http.post<IssuedCredentials>(`${this.base}/clients/${enc(clientId)}/rotate-token`, {});
  }
  rotateSecret(clientId: string): Observable<IssuedCredentials> {
    return this.http.post<IssuedCredentials>(`${this.base}/clients/${enc(clientId)}/rotate-secret`, {});
  }

  // ── Templates ──────────────────────────────────────────────────
  listTemplates(): Observable<MailTemplateSummary[]> {
    return this.http.get<MailTemplateSummary[]>(`${this.base}/templates`);
  }
  createTemplate(body: CreateTemplateRequest): Observable<MailTemplate> {
    return this.http.post<MailTemplate>(`${this.base}/templates`, body);
  }
  getTemplate(key: string): Observable<MailTemplate> {
    return this.http.get<MailTemplate>(`${this.base}/templates/${enc(key)}`);
  }
  saveDraft(key: string, body: SaveDraftRequest): Observable<MailTemplate> {
    return this.http.put<MailTemplate>(`${this.base}/templates/${enc(key)}/draft`, body);
  }
  publish(key: string): Observable<MailTemplate> {
    return this.http.post<MailTemplate>(`${this.base}/templates/${enc(key)}/publish`, {});
  }
  cloneTemplate(key: string, body: CreateTemplateRequest): Observable<MailTemplate> {
    return this.http.post<MailTemplate>(`${this.base}/templates/${enc(key)}/clone`, body);
  }
  render(key: string, body: RenderRequest): Observable<RenderResult> {
    return this.http.post<RenderResult>(`${this.base}/templates/${enc(key)}/render`, body);
  }

  // ── Delivery ───────────────────────────────────────────────────
  getDelivery(): Observable<DeliverySettings> {
    return this.http.get<DeliverySettings>(`${this.base}/delivery`);
  }
  saveDelivery(body: DeliverySettingsUpdate): Observable<DeliverySettings> {
    return this.http.put<DeliverySettings>(`${this.base}/delivery`, body);
  }
  testDelivery(): Observable<DeliveryTestResult> {
    return this.http.post<DeliveryTestResult>(`${this.base}/delivery/test`, {});
  }
  listProfiles(): Observable<DbMailProfile[]> {
    return this.http.get<DbMailProfile[]>(`${this.base}/delivery/profiles`);
  }
  saveProfiles(profiles: DbMailProfile[]): Observable<DbMailProfile[]> {
    return this.http.put<DbMailProfile[]>(`${this.base}/delivery/profiles`, profiles);
  }
}

function enc(segment: string): string {
  return encodeURIComponent(segment);
}
