using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Interface.Employee
{
    public interface IEmployeeViewDirectoryService
    {
        /// <summary>
        /// Returns vw_EmployeeInfo ⋈ vw_EmployeeContact rows. With no filters, returns all;
        /// otherwise narrows by EmpCode / Phone / PABX / Email.
        /// Paged, ordered by EmpCode (default page size 50).
        /// </summary>
        Task<PaginatedResponse<EmployeeViewDirectoryDto>> GetAsync(EmployeeDirectoryQuery query, CancellationToken ct = default);
    }
}
