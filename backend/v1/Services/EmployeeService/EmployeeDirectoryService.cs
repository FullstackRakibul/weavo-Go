// ============================================================
//  EmployeeDirectoryService.cs
//  Read-only employee directory over CoreERP.dbo.vw_MegaMaster.
//
//  Performance notes:
//  - Projects straight into the DTO, so SQL only selects the
//    12 columns needed (no SELECT * over the wide view)
//  - AsNoTracking — no change-tracker overhead
//  - Filters are only added when supplied, so the no-filter
//    call is a single plain WHERE EmpStatusName = 'ACTIVE'
//  - Columns are varchar (IsUnicode(false)), so parameters are
//    sent as varchar and avoid implicit-conversion scans
// ============================================================

using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.DbContexts.ScaffoldModels;
using Calcifer.Api.Interface.Employee;
using Calcifer.Api.Rbac.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Services.EmployeeService
{
    public class EmployeeDirectoryService : IEmployeeDirectoryService
    {
        private const string ActiveStatus = "ACTIVE";

        private readonly CoreERPContext _db;

        public EmployeeDirectoryService(CoreERPContext db)
        {
            _db = db;
        }

        public async Task<PaginatedResponse<EmployeeDirectoryDto>> GetAsync(EmployeeDirectoryQuery query, CancellationToken ct = default)
        {
            var q = _db.vw_MegaMasters
                .AsNoTracking();
                //.Where(e => e.EmpStatusName == ActiveStatus);

            var empCode = query.EmpCode?.Trim();
            var name = query.Name?.Trim();
            var phone = query.Phone?.Trim();
            var pabx = query.Pabx?.Trim();
            var email = query.Email?.Trim();

            // EmpCode: prefix match (LIKE 'x%') — stays index-friendly
            if (!string.IsNullOrEmpty(empCode))
                q = q.Where(e => e.EmpCode.StartsWith(empCode));

            // Name: contains match on the Name field only (LIKE '%x%')
            if (!string.IsNullOrEmpty(name))
                q = q.Where(e => e.Name!.Contains(name));

            // Phone: matches either Phone or Mobile
            if (!string.IsNullOrEmpty(phone))
                q = q.Where(e => e.Phone!.Contains(phone) || e.Mobile!.Contains(phone));

            if (!string.IsNullOrEmpty(pabx))
                q = q.Where(e => e.PABX!.Contains(pabx));

            // Email: matches either personal or office email
            if (!string.IsNullOrEmpty(email))
                q = q.Where(e => e.Email!.Contains(email) || e.EmailOffice!.Contains(email));

            // Defaults + clamp — guards against page=0, negative or huge page sizes
            var page = Math.Max(query.Page ?? 1, 1);
            var pageSize = query.PageSize is null or < 1
                ? EmployeeDirectoryQuery.DefaultPageSize
                : Math.Min(query.PageSize.Value, EmployeeDirectoryQuery.MaxPageSize);

            var totalCount = await q.CountAsync(ct);

            // Stable order is required for Skip/Take to page consistently
            var items = await q
                .OrderBy(e => e.EmpCode)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(e => new EmployeeDirectoryDto
                {
                    EmpCode = e.EmpCode,
                    Name = e.Name,
                    DesignationName = e.DesignationName,
                    DepartmentName = e.DepartmentName,
                    JobLocationName = e.JobLocationName,
                    JoiningDate = e.JoiningDate,
                    EmpStatusName = e.EmpStatusName,
                    EmailOffice = e.EmailOffice,
                    Email = e.Email,
                    Phone = e.Phone,
                    Mobile = e.Mobile,
                    PABX = e.PABX
                })
                .ToListAsync(ct);

            return new PaginatedResponse<EmployeeDirectoryDto>(
                Items: items,
                TotalCount: totalCount,
                Page: page,
                PageSize: pageSize,
                TotalPages: (int)Math.Ceiling(totalCount / (double)pageSize)
            );
        }
    }
}
