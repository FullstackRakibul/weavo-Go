import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError, map, catchError, tap } from 'rxjs';
import { delay } from 'rxjs/operators';
import { UserProfile } from '../../../shared/components/header/types';
import { HttpService, ApiResponse } from '../../services/api/http.service';
import { API_ENDPOINTS } from '../../constants/api-endpoints.const';
import { LoginResponseDto, LoginRequest } from '../models/auth.models';
import { environment } from '../../../../environments/environment';

// Mock user for development (used when mockApi is enabled)
const MOCK_USER: UserProfile = {
  name: 'Rahajul Amin Shuvo',
  role: 'Super Admin',
  roles: ['Super Administrator', 'HR Manager', 'Payroll Approver'],
  units: ['Head Office', 'Unit-2 Wash Plant', 'Unit-3 Knitting'],
  directPermissions: [
    'Override Payroll Lock',
    'Emergency System Shutdown',
    'Audit Log Export',
    'Manual Journal Entry',
  ],
  jobTitle: 'Chief Technology Officer',
  email: 'rabbi.admin@weavogo.com',
  image:
    'https://media.licdn.com/dms/image/v2/D5603AQG5iTd4ceH4XA/profile-displayphoto-shrink_200_200/profile-displayphoto-shrink_200_200/0/1729789521184?e=1773273600&v=beta&t=sPD8qRGq3vjsoHK0tSkAJWxafIAK8t7VIDNM-K0mP7Q',
  employeeId: 'EMP-0001',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly httpService = inject(HttpService);
  private readonly router = inject(Router);

  private readonly TOKEN_KEY = 'weavo_auth_token';
  private readonly REFRESH_TOKEN_KEY = 'weavo_refresh_token';
  private readonly USER_KEY = 'weavo_user';

  // Authentication state
  private isAuthenticatedSignal = signal<boolean>(this.hasToken());
  readonly isAuthenticated = this.isAuthenticatedSignal.asReadonly();

  private currentUserSignal = signal<UserProfile>(this.loadUser());
  readonly currentUser = this.currentUserSignal.asReadonly();

  // ─── Token Management ──────────────────────────────────────────

  private hasToken(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  private loadUser(): UserProfile {
    const userJson = localStorage.getItem(this.USER_KEY);
    return userJson ? JSON.parse(userJson) : MOCK_USER;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  // ─── Login ─────────────────────────────────────────────────────

  /**
   * Authenticate user against the backend API.
   *
   * Backend returns:
   *   200 OK → ApiResponseDto<LoginResponseDto> { Status: true, Message: "...", Data: { token, user } }
   *   401    → Results.Unauthorized()
   *
   * When mockApi is enabled, skips the HTTP call and returns mock data.
   */
  login(email: string, password: string): Observable<UserProfile> {
    // ── Mock mode for development ──
    if (environment.features.mockApi) {
      if (
        (email === 'admin@weavogo.com' && password === 'p@ssword') ||
        (email === 'EMP-0001' && password === 'p@ssword')
      ) {
        const user = MOCK_USER;
        localStorage.setItem(this.TOKEN_KEY, 'mock-jwt-token');
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this.isAuthenticatedSignal.set(true);
        this.currentUserSignal.set(user);
        return of(user).pipe(delay(800));
      }
      return throwError(() => new Error('Invalid credentials'));
    }

    // ── Real API call ──
    const body: LoginRequest = { email, password };

    return this.httpService
      .postRaw<LoginResponseDto>(API_ENDPOINTS.AUTH.LOGIN, body)
      .pipe(
        map((response: ApiResponse<LoginResponseDto>) => {
          if (!response.status) {
            throw new Error(response.message || 'Login failed');
          }

          const loginData = response.data;

          // Store tokens
          localStorage.setItem(this.TOKEN_KEY, loginData.token);
          if (loginData.refreshToken) {
            localStorage.setItem(this.REFRESH_TOKEN_KEY, loginData.refreshToken);
          }

          // Map LoginResponseDto.user → UserProfile
          const userProfile: UserProfile = {
            name: loginData.user.name,
            email: loginData.user.email,
            role: loginData.user.role,
            roles: loginData.user.roles ?? [],
            units: loginData.user.units ?? [],
            directPermissions: loginData.user.directPermissions ?? [],
            jobTitle: loginData.user.jobTitle ?? '',
            image: loginData.user.image ?? '',
            employeeId: loginData.user.employeeId ?? '',
          };

          // Persist user info & update signals
          localStorage.setItem(this.USER_KEY, JSON.stringify(userProfile));
          this.isAuthenticatedSignal.set(true);
          this.currentUserSignal.set(userProfile);

          return userProfile;
        }),
        catchError((err) => {
          const message =
            err?.error?.message || err?.message || 'Authentication failed. Please try again.';
          return throwError(() => new Error(message));
        })
      );
  }

  // ─── Logout ────────────────────────────────────────────────────

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.isAuthenticatedSignal.set(false);
    this.currentUserSignal.set(MOCK_USER);
    this.router.navigate(['/login']);
  }

  // ─── Token Refresh ─────────────────────────────────────────────

  /**
   * Refresh the access token using the stored refresh token.
   * Returns an Observable that emits the new token string.
   */
  refreshToken(): Observable<string> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }

    return this.httpService
      .postRaw<LoginResponseDto>(
        API_ENDPOINTS.AUTH.REFRESH_TOKEN,
        { refreshToken }
      )
      .pipe(
        map((response: ApiResponse<LoginResponseDto>) => {
          if (!response.status) {
            throw new Error('Token refresh failed');
          }

          const loginData = response.data;
          localStorage.setItem(this.TOKEN_KEY, loginData.token);
          if (loginData.refreshToken) {
            localStorage.setItem(this.REFRESH_TOKEN_KEY, loginData.refreshToken);
          }

          return loginData.token;
        }),
        catchError((err) => {
          // Refresh failed — force logout
          this.logout();
          return throwError(() => err);
        })
      );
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