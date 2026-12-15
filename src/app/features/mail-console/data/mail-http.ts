import { HttpBackend, HttpClient, HttpEvent, HttpHandler, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environment';
import { AuthService } from '../../../core/auth/services/auth.service';
import { MailMockBackend } from './mail-mock.backend';

/** Adds the WeavoGo login token, and nothing else. */
class BearerHandler extends HttpHandler {
  constructor(
    private readonly next: HttpHandler,
    private readonly token: () => string | null,
  ) {
    super();
  }

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const token = this.token();
    return this.next.handle(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
  }
}

/**
 * The two HttpClients Mail Console uses. Both are built on `HttpBackend`,
 * so the app's `authInterceptor` never sees these calls:
 *
 * - `client` calls mail-api exactly as a client app does: no Authorization
 *   header, and a `401 token_invalid` must not sign the user out.
 * - `admin` calls the admin proxy with the user's login token, added here.
 *   A 401 from the proxy then shows the screen's load error instead of
 *   logging the user out (the interceptor would).
 *
 * With `environment.mailConsole.mockApi` both go to an in-memory stand-in.
 */
@Injectable({ providedIn: 'root' })
export class MailHttp {
  private readonly auth = inject(AuthService);
  private readonly backend: HttpHandler = environment.mailConsole.mockApi
    ? new MailMockBackend()
    : inject(HttpBackend);

  readonly isMock = environment.mailConsole.mockApi;
  readonly client = new HttpClient(this.backend);
  readonly admin = new HttpClient(new BearerHandler(this.backend, () => this.auth.getToken()));
}
