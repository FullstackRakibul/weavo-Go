import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { environment } from '../../../environment';
import { AuthService } from '../../core/auth/services/auth.service';

/** True when the signed-in user has one of `mailConsole.allowedRoles`. */
export function canUseMailConsole(auth: AuthService): boolean {
  const allowed = new Set(environment.mailConsole.allowedRoles.map((r) => r.toUpperCase()));
  const roles = auth.currentUser()?.roles ?? [];
  return roles.some((r) => allowed.has(r.toUpperCase()));
}

/**
 * Mail Console issues credentials, so it is not open to every signed-in
 * user. WeavoGo has no frontend permission guard yet; this checks the login
 * roles. The admin API must enforce the same rule on its side.
 */
export const mailConsoleGuard: CanActivateChildFn = () => {
  if (canUseMailConsole(inject(AuthService))) return true;
  return inject(Router).parseUrl('/mail-console/no-access');
};
