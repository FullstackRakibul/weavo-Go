namespace Calcifer.Api.DbContexts.DTOs.EmployeeDTO
{
    // Response row — mirrors the column list selected from vw_MegaMaster
    public class EmployeeDirectoryDto
    {
        public string EmpCode { get; set; } = string.Empty;
        public string? Name { get; set; }
        public string DesignationName { get; set; } = string.Empty;
        public string DepartmentName { get; set; } = string.Empty;
        public string? JobLocationName { get; set; }
        public DateTime? JoiningDate { get; set; }
        public string EmpStatusName { get; set; } = string.Empty;
        public string? EmailOffice { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Mobile { get; set; }
        public string? PABX { get; set; }
    }

    // Query-string filters — all optional; supplied filters are AND-ed together
    public class EmployeeDirectoryQuery
    {
        public const int DefaultPageSize = 50;
        public const int MaxPageSize = 500;

        public string? EmpCode { get; set; }
        public string? Name { get; set; }
        public string? Phone { get; set; }
        public string? Pabx { get; set; }
        public string? Email { get; set; }

        // Nullable so [AsParameters] treats them as optional; defaults applied in the service
        public int? Page { get; set; }
        public int? PageSize { get; set; }
    }
}
