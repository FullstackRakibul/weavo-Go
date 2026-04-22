/**
 * Auth Module Models
 *
 * Matches the backend DTOs:
 *   LoginRequestDto  → POST /auth/login body
 *   LoginResponseDto → ApiResponseDto<LoginResponseDto>.Data
 */

export interface LoginRequest {
  email?: string;
  employeeId?: string;
  password: string;
}

/**
 * Real API response from /auth/login
 * {
 *   "token": "...",
 *   "expiresAt": "2026-04-20T17:13:35.3718565Z",
 *   "userId": "2e477e06-e973-40dd-be6b-a9256bb53ba6",
 *   "name": "System Administrator",
 *   "email": "admin@calcifer.local",
 *   "employeeId": "EMP-0001",
 *   "roles": ["SUPERADMIN"],
 *   "unitRoles": []
 * }
 */
export interface LoginResponseDto {
  token: string;
  expiresAt: string;
  userId: string;
  name: string;
  email: string;
  employeeId: string;
  roles: string[];
  unitRoles: string[];
}

/**
 * JWT Token payload extracted from the token
 */
export interface JwtPayload {
  sub: string; // userId
  email: string;
  name: string;
  emp_id: string;
  role: string; // Single role from JWT
  exp: number; // Unix timestamp
  iat: number; // Unix timestamp
  iss: string; // Issuer
  aud: string; // Audience
  jti: string; // JWT ID
}
