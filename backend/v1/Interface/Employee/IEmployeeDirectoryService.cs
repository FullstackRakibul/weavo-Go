using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Interface.Employee
{
    public interface IEmployeeDirectoryService
    {
        /// <summary>
        /// Returns ACTIVE employees from vw_MegaMaster. With no filters, returns all;
        /// otherwise narrows by EmpCode / Phone / PABX / Email.
        /// Paged, ordered by EmpCode (default page size 50).
        /// </summary>
        Task<PaginatedResponse<EmployeeDirectoryDto>> GetAsync(EmployeeDirectoryQuery query, CancellationToken ct = default);
    }
}
