// ============================================================
//  EmployeeViewDirectoryService.cs
//  Read-only directory over CoreERP.dbo.vw_EmployeeInfo
//  INNER JOIN dbo.vw_EmployeeContact ON EmpID.
//
//  Same performance approach as EmployeeDirectoryService:
//  DTO projection (13 columns only), AsNoTracking, and filters
//  added only when supplied.
// ============================================================

using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.DbContexts.ScaffoldModels;
using Calcifer.Api.Interface.Employee;
using Calcifer.Api.Rbac.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Services.EmployeeService
{
    public class EmployeeViewDirectoryService : IEmployeeViewDirectoryService
    {
        private readonly CoreERPContext _db;

        public EmployeeViewDirectoryService(CoreERPContext db)
        {
            _db = db;
        }

        public async Task<PaginatedResponse<EmployeeViewDirectoryDto>> GetAsync(EmployeeDirectoryQuery query, CancellationToken ct = default)
        {
            var q = from vwBase in _db.vw_EmployeeInfos.AsNoTracking()
                    join vwContact in _db.vw_EmployeeContacts.AsNoTracking()
                        on vwBase.EmpID equals vwContact.EmpID
                    select new { vwBase, vwContact };

            var empCode = query.EmpCode?.Trim();
            var name = query.Name?.Trim();
            var phone = query.Phone?.Trim();
            var pabx = query.Pabx?.Trim();
            var email = query.Email?.Trim();

            // EmpCode: prefix match (LIKE 'x%') — stays index-friendly
            if (!string.IsNullOrEmpty(empCode))
                q = q.Where(x => x.vwBase.EmpCode.StartsWith(empCode));

            // Name: contains match on the Name field only (LIKE '%x%')
            if (!string.IsNullOrEmpty(name))
                q = q.Where(x => x.vwBase.Name!.Contains(name));

            // Phone: matches either Phone or Mobile
            if (!string.IsNullOrEmpty(phone))
                q = q.Where(x => x.vwContact.Phone!.Contains(phone) || x.vwContact.Mobile!.Contains(phone));

            if (!string.IsNullOrEmpty(pabx))
                q = q.Where(x => x.vwContact.PABX!.Contains(pabx));

            // Email: matches either personal or office email
            if (!string.IsNullOrEmpty(email))
                q = q.Where(x => x.vwContact.Email!.Contains(email) || x.vwContact.EmailOffice!.Contains(email));

            // Defaults + clamp — guards against page=0, negative or huge page sizes
            var page = Math.Max(query.Page ?? 1, 1);
            var pageSize = query.PageSize is null or < 1
                ? EmployeeDirectoryQuery.DefaultPageSize
                : Math.Min(query.PageSize.Value, EmployeeDirectoryQuery.MaxPageSize);

            var totalCount = await q.CountAsync(ct);

            // Stable order is required for Skip/Take to page consistently
            var items = await q
                .OrderBy(x => x.vwBase.EmpCode)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(x => new EmployeeViewDirectoryDto
                {
                    EmpCode = x.vwBase.EmpCode,
                    EmpID = x.vwBase.EmpID,
                    Name = x.vwBase.Name,
                    DesignationName = x.vwBase.DesignationName,
                    DepartmentName = x.vwBase.DepartmentName,
                    JobLocationName = x.vwBase.JobLocationName,
                    JoiningDate = x.vwBase.JoiningDate,
                    EmpStatusName = x.vwBase.EmpStatusName,
                    EmailOffice = x.vwContact.EmailOffice,
                    Email = x.vwContact.Email,
                    Phone = x.vwContact.Phone,
                    Mobile = x.vwContact.Mobile,
                    PABX = x.vwContact.PABX
                })
                .ToListAsync(ct);

            return new PaginatedResponse<EmployeeViewDirectoryDto>(
                Items: items,
                TotalCount: totalCount,
                Page: page,
                PageSize: pageSize,
                TotalPages: (int)Math.Ceiling(totalCount / (double)pageSize)
            );
        }
    }
}
