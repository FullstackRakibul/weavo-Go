import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { JwtUtils } from '../utils/jwt.utils';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);

  canActivate(): boolean | UrlTree {
    // Check if user is authenticated
    if (!this.authService.isAuthenticated()) {
      return this.router.parseUrl('/login');
    }

    // Get token from service
    const token = this.authService.getToken();

    // If no valid token, redirect to login
    if (!token || !JwtUtils.isTokenValid(token)) {
      this.authService.logout();
      return this.router.parseUrl('/login');
    }

    // Token is valid, allow access
    return true;
  }
}
