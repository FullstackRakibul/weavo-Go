namespace Calcifer.Api.DbContexts.DTOs.EmployeeDTO
{
    // Response row — vw_EmployeeInfo joined to vw_EmployeeContact on EmpID.
    // Search uses EmployeeDirectoryQuery (empCode / phone / pabx / email).
    public class EmployeeViewDirectoryDto
    {
        public string EmpCode { get; set; } = string.Empty;
        public long EmpID { get; set; }
        public string? Name { get; set; }
        public string? DesignationName { get; set; }
        public string? DepartmentName { get; set; }
        public string? JobLocationName { get; set; }
        public string? JoiningDate { get; set; }   // view exposes this as a string
        public string? EmpStatusName { get; set; }
        public string? EmailOffice { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Mobile { get; set; }
        public string? PABX { get; set; }
    }
}
