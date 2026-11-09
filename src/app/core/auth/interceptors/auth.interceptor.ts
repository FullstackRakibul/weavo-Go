import { inject } from '@angular/core';
import {
  HttpInterceptorFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../../environment';

/**
 * Auth Interceptor (Functional)
 *
 * Automatically:
 * - Injects Bearer token into all outgoing requests
 * - Handles 401 (Unauthorized) → logout + redirect to login
 * - Handles 403 (Forbidden) → logs warning
 *
 * Registered in app.config.ts via:
 *   provideHttpClient(withInterceptors([authInterceptor]))
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // RabbitIC AI backend manages its own bearer token (AiUserStore) — don't
  // overwrite it with the WeavoGo JWT.
  if (req.url.startsWith(environment.aiApiUrl)) {
    return next(req);
  }
  // The FTP file server is a separate service � never send it the WeavoGo
  // JWT, and never let its 401s log the user out of WeavoGo.
  if (req.url.startsWith(environment.ftpApiBaseUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  // Attach Bearer token if available
  const token = authService.getToken();
  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Token expired or invalid — force logout
        authService.logout();
        router.navigate(['/login']);
      } else if (error.status === 403) {
        // Forbidden — user doesn't have the required permission
        console.warn('[Auth Interceptor] Access forbidden (403)', error.url);
      }
      return throwError(() => error);
    })
  );
};
