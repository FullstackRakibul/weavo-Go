/**
 * Administration Module — Service Barrel Export
 *
 * AdministrationService is the single API layer for all RBAC endpoints.
 * RbacApiService is deprecated — use AdministrationService instead.
 */
export { AdministrationService } from './administration.service';

// @deprecated — kept for backward compat, use AdministrationService
export { RbacApiService } from './rbac-api.service';
