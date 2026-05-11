import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpService } from '../../../core/services/api/http.service'; // assuming you have this wrapper
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.const';
import { OrganizationUnit } from '../../../core/models/organization-unit.model';

export interface OrgStats {
  legalEntities: number;
  locations: number;
  totalCapacity: number;
  calendars: number;
}

@Injectable({ providedIn: 'root' })
export class OrganizationService {
  private api = inject(HttpService);

  /**
   * Get all organization units
   */
  getOrganizationUnits(): Observable<OrganizationUnit[]> {
    return this.api.get<OrganizationUnit[]>(API_ENDPOINTS.ADMINISTRATION.ORG_UNITS);
  }

  /**
   * Get dashboard statistics (mock – replace with real API when available)
   */
  getDashboardStats(): Observable<OrgStats> {
    // TODO: Replace with actual endpoint when backend provides it
    return this.api.get<OrgStats>('/rbac/administration/org-stats');
  }

  /**
   * Mock stats (for development until backend is ready)
   */
  getMockStats(): OrgStats {
    return {
      legalEntities: 3,
      locations: 4,
      totalCapacity: 2740,
      calendars: 2,
    };
  }
}