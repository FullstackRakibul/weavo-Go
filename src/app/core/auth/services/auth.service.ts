import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, throwError, map, catchError } from 'rxjs';
import { UserProfile } from '../../../shared/components/header/types';
import { HttpService, ApiResponse } from '../../services/api/http.service';
import { API_ENDPOINTS } from '../../constants/api-endpoints.const';
import { LoginResponseDto, LoginRequest } from '../models/auth.models';
import { JwtUtils } from '../utils/jwt.utils';
import { TabService } from '../../services/tab.service';

/**
 * Raised when the backend issues a token whose `exp` claim is already in the
 * past. Carries the expiry date so the UI can show exactly when it lapsed.
 */
export class TokenExpiredError extends Error {
  constructor(readonly expiredAt: Date | null) {
    super('The server issued an expired session token.');
    this.name = 'TokenExpiredError';
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly httpService = inject(HttpService);
  private readonly router = inject(Router);
  private readonly tabService = inject(TabService);

  private readonly TOKEN_KEY = 'weavo_auth_token';
  private readonly USER_KEY = 'weavo_user';
  private readonly EXPIRY_KEY = 'weavo_token_expiry';

  // Authentication state
  private isAuthenticatedSignal = signal<boolean>(this.hasValidToken());
  readonly isAuthenticated = this.isAuthenticatedSignal.asReadonly();

  private currentUserSignal = signal<UserProfile | null>(this.loadUser());
  readonly currentUser = this.currentUserSignal.asReadonly();

  // ─── Token Management ──────────────────────────────────────────

  /**
   * Check if a valid, non-expired token exists
   */
  private hasValidToken(): boolean {
    const token = localStorage.getItem(this.TOKEN_KEY);
    if (!token) return false;
    return JwtUtils.isTokenValid(token);
  }

  /**
   * Load user profile from localStorage
   */
  private loadUser(): UserProfile | null {
    const userJson = localStorage.getItem(this.USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  }

  /**
   * Get the current auth token
   */
  getToken(): string | null {
    const token = localStorage.getItem(this.TOKEN_KEY);
    // Return only if valid
    return token && JwtUtils.isTokenValid(token) ? token : null;
  }

  /**
   * Get token expiry date
   */
  getTokenExpiry(): Date | null {
    const token = localStorage.getItem(this.TOKEN_KEY);
    return token ? JwtUtils.getTokenExpiryDate(token) : null;
  }

  /**
   * Check if token is expiring soon (within 5 minutes)
   */
  isTokenExpiringSoon(): boolean {
    const token = localStorage.getItem(this.TOKEN_KEY);
    return token ? JwtUtils.isTokenExpiringSoon(token, 300) : false;
  }

  // ─── Login ─────────────────────────────────────────────────────

  /**
   * Authenticate user against the backend API.
   *
   * Backend returns:
   *   200 OK → ApiResponseDto<LoginResponseDto> {
   *     status: true,
   *     message: "Login successful.",
   *     data: {
   *       token: "eyJ...",
   *       expiresAt: "2026-04-20T17:13:35Z",
   *       userId: "...",
   *       name: "System Administrator",
   *       email: "admin@calcifer.local",
   *       employeeId: "EMP-0001",
   *       roles: ["SUPERADMIN"],
   *       unitRoles: []
   *     }
   *   }
   */
  login(identifier: string, password: string, method: 'email' | 'employee_id' = 'email'): Observable<UserProfile> {
    const body: LoginRequest = method === 'email'
      ? { email: identifier, password }
      : { employeeId: identifier, password };

    return this.httpService
      .postRaw<LoginResponseDto>(API_ENDPOINTS.AUTH.LOGIN, body)
      .pipe(
        map((response: ApiResponse<LoginResponseDto>) => {
          if (!response.status) {
            throw new Error(response.message || 'Login failed');
          }

          const loginData = response.data;

          // Guard against a server-issued token that is already expired.
          // Without this the token is stored, isAuthenticated flips true, and
          // AuthGuard then silently bounces back to /login with no explanation.
          if (!JwtUtils.isTokenValid(loginData.token)) {
            const expiredAt = JwtUtils.getTokenExpiryDate(loginData.token);
            throw new TokenExpiredError(expiredAt);
          }

          // Store token and expiry
          localStorage.setItem(this.TOKEN_KEY, loginData.token);
          localStorage.setItem(this.EXPIRY_KEY, loginData.expiresAt);

          // Map LoginResponseDto → UserProfile
          const userProfile: UserProfile = {
            name: loginData.name,
            email: loginData.email,
            role: loginData.roles?.[0] || 'USER', // Primary role
            roles: loginData.roles || [],
            units: loginData.unitRoles || [],
            directPermissions: [],
            jobTitle: '',
            image: '',
            employeeId: loginData.employeeId,
          };

          // Persist user info & update signals
          localStorage.setItem(this.USER_KEY, JSON.stringify(userProfile));
          this.isAuthenticatedSignal.set(true);
          this.currentUserSignal.set(userProfile);

          return userProfile;
        }),
        catchError((err) => {
          // Preserve the typed error so the caller keeps the expiry date
          if (err instanceof TokenExpiredError) {
            return throwError(() => err);
          }
          const message =
            err?.error?.message || err?.message || 'Authentication failed. Please try again.';
          return throwError(() => new Error(message));
        })
      );
  }

  // ─── Logout ────────────────────────────────────────────────────

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.EXPIRY_KEY);
    this.isAuthenticatedSignal.set(false);
    this.currentUserSignal.set(null);

    // Clear persisted tab state so next login starts fresh
    this.tabService.clearPersistedState();

    this.router.navigate(['/login']);
  }

  // ─── Password Management ──────────────────────────────────────

  /**
   * Change the current user's password
   */
  changePassword(
    currentPassword: string,
    newPassword: string
  ): Observable<{ message: string }> {
    return this.httpService.post<{ message: string }>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      { currentPassword, newPassword }
    );
  }

  /**
   * Request password reset — sends reset link to email
   */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.httpService.post<{ message: string }>(
      API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
      { email }
    );
  }

  /**
   * Reset password using the reset token
   */
  resetPassword(
    token: string,
    newPassword: string
  ): Observable<{ message: string }> {
    return this.httpService.post<{ message: string }>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD,
      { token, newPassword }
    );
  }
}
