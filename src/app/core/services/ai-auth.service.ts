import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AiUserStore } from './ai-user.store';
import { AiLoginResponse } from '../models/ai-chat.models';

/**
 * AI Auth Service
 *
 * Handles authentication against the RabbitIC backend (/api/auth/login).
 * Uses HttpClient directly (NOT the existing HttpService which prepends
 * the WeavoGo base URL and wraps ApiResponseDto).
 */
@Injectable({ providedIn: 'root' })
export class AiAuthService {
  private readonly http = inject(HttpClient);
  private readonly userStore = inject(AiUserStore);
  private readonly aiApiUrl = environment.aiApiUrl;

  /**
   * Login to the RabbitIC backend.
   * Returns the login response and stores the token.
   */
  login(username: string, secret: string): Observable<AiLoginResponse> {
    return this.http
      .post<AiLoginResponse>(`${this.aiApiUrl}/auth/login`, { username, secret })
      .pipe(
        tap((res) => {
          this.userStore.setUser({ username: res.username, token: res.token });
        })
      );
  }

  /**
   * Ensure we have a valid AI token.
   * If already authenticated, returns immediately.
   * Otherwise, auto-logs in using environment defaults.
   */
  ensureAuthenticated(): Observable<AiLoginResponse> {
    const existing = this.userStore.currentUser;
    if (existing?.token) {
      // Already have a token — return a synthetic response
      return of({ username: existing.username, token: existing.token, created: false });
    }
    // Auto-login with configured defaults
    return this.login(environment.aiUsername, environment.aiSecret);
  }

  /** Clear the AI auth state */
  logout(): void {
    this.userStore.clearUser();
  }
}
