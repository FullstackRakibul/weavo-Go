export interface OrganizationUnit {
  id: number;
  code: string;
  name: string;
  description: string | null;
  parentId: number | null;
  isActive: boolean;
  level: string; // 'Root', 'Department', 'LegalEntity', etc.
  membersCount: number;
  createdDate: string;
  lastModified: string;
  children: OrganizationUnit[] | null;
}

export interface OrgUnitsResponse {
  status: boolean;
  message: string;
  data: OrganizationUnit[];
}