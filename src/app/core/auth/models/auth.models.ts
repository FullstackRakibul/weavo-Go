/**
 * Auth Module Models
 *
 * Matches the backend DTOs:
 *   LoginRequestDto  → POST /auth/login body
 *   LoginResponseDto → ApiResponseDto<LoginResponseDto>.Data
 */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  user: LoginUserInfo;
}

export interface LoginUserInfo {
  id: string;
  name: string;
  email: string;
  role: string;
  roles?: string[];
  units?: string[];
  directPermissions?: string[];
  jobTitle?: string;
  image?: string;
  employeeId?: string;
}
