import { JwtPayload } from '../models/auth.models';

/**
 * JWT Utility - Decode and validate JWT tokens
 */
export class JwtUtils {
  /**
   * Decode JWT token without verification (client-side only)
   * Returns null if token is invalid
   */
  static decodeToken(token: string): JwtPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      // Decode the payload (second part)
      const decodedStr = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decodedStr) as JwtPayload;
    } catch {
      console.error('[JWT] Failed to decode token');
      return null;
    }
  }

  /**
   * Check if token is expired
   * Returns true if token is expired, false otherwise
   */
  static isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return true;

    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp <= currentTime;
  }

  /**
   * Get remaining time in seconds before token expires
   * Returns -1 if token is invalid or already expired
   */
  static getTokenExpiryTime(token: string): number {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return -1;

    const currentTime = Math.floor(Date.now() / 1000);
    const remainingTime = payload.exp - currentTime;

    return Math.max(remainingTime, 0);
  }

  /**
   * Check if token is valid (not expired, properly formatted)
   */
  static isTokenValid(token: string): boolean {
    if (!token || typeof token !== 'string') return false;
    return !this.isTokenExpired(token);
  }

  /**
   * Check if token will expire soon (within 5 minutes)
   */
  static isTokenExpiringSoon(token: string, thresholdSeconds = 300): boolean {
    const remainingTime = this.getTokenExpiryTime(token);
    return remainingTime > 0 && remainingTime <= thresholdSeconds;
  }

  /**
   * Extract email from token
   */
  static getTokenEmail(token: string): string | null {
    const payload = this.decodeToken(token);
    return payload?.email || null;
  }

  /**
   * Extract user ID from token
   */
  static getTokenUserId(token: string): string | null {
    const payload = this.decodeToken(token);
    return payload?.sub || null;
  }

  /**
   * Extract roles from token
   */
  static getTokenRole(token: string): string | null {
    const payload = this.decodeToken(token);
    return payload?.role || null;
  }

  /**
   * Extract employee ID from token
   */
  static getTokenEmployeeId(token: string): string | null {
    const payload = this.decodeToken(token);
    return payload?.emp_id || null;
  }

  /**
   * Get expiry time as Date
   */
  static getTokenExpiryDate(token: string): Date | null {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return null;
    return new Date(payload.exp * 1000);
  }
}
