import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { UserProfile } from '../../../shared/components/header/types';

// Mock user for demonstration (replace with real API call)
const MOCK_USER: UserProfile = {
  // name: 'Rahajul Amin Shuvo',
  // role: 'Super Administrator',
  // roles: ['Super Administrator', 'HR Manager', 'Payroll Approver'],
  // units: ['Head Office', 'Apparel Unit-1', 'Washing Plant'],
  // directPermissions: ['Approve Capex > 50k', 'Override Attendance Lock', 'View Sensitive Salaries'],
  // jobTitle: 'Senior Manager',
  // email: 'shuvo.it@hameemgroup.com',
  // image: 'assets/images/user.png',
  // employeeId: '001548',
  name: 'Rahajul Amin Shuvo',
  role: 'Super Admin',
  roles: ['Super Administrator', 'HR Manager', 'Payroll Approver'],
  units: ['Head Office', 'Unit-2 Wash Plant', 'Unit-3 Knitting'],
  directPermissions: ['Override Payroll Lock', 'Emergency System Shutdown', 'Audit Log Export', 'Manual Journal Entry'],
  jobTitle: 'Chief Technology Officer',
  email: 'rabbi.admin@weavogo.com',
  image: 'https://media.licdn.com/dms/image/v2/D5603AQG5iTd4ceH4XA/profile-displayphoto-shrink_200_200/profile-displayphoto-shrink_200_200/0/1729789521184?e=1773273600&v=beta&t=sPD8qRGq3vjsoHK0tSkAJWxafIAK8t7VIDNM-K0mP7Q',
  employeeId: 'EMP-0001',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'weavo_auth_token';
  private readonly USER_KEY = 'weavo_user';

  // Authentication state
  private isAuthenticatedSignal = signal<boolean>(this.hasToken());
  readonly isAuthenticated = this.isAuthenticatedSignal.asReadonly();

  private currentUserSignal = signal<UserProfile | typeof MOCK_USER>(this.loadUser());
  readonly currentUser = this.currentUserSignal.asReadonly();

  constructor(private router: Router) { }

  private hasToken(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  private loadUser(): UserProfile | typeof MOCK_USER {
    const userJson = localStorage.getItem(this.USER_KEY);
    return userJson ? JSON.parse(userJson) : MOCK_USER;
  }

  login(email: string, password: string): Observable<UserProfile> {
    // Simulate API call – replace with real HTTP request
    if (email === 'admin@weavogo.com' && password === 'p@ssword') {
      const user = MOCK_USER;
      // Store token (mock)
      localStorage.setItem(this.TOKEN_KEY, 'mock-jwt-token');
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      this.isAuthenticatedSignal.set(true);
      this.currentUserSignal.set(user);
      return of(user).pipe(delay(800));
    }
    return throwError(() => new Error('Invalid credentials'));
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.isAuthenticatedSignal.set(false);
    this.currentUserSignal.set(MOCK_USER);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }
}