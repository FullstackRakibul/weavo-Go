// ============================================================
//  EmployeeDirectoryApi.cs
//
//  Route map:
//      GET /employees/directory                       — all ACTIVE employees
//      GET /employees/directory?empCode=&name=&phone=&pabx=&email=
//                                                     — filtered (AND-ed)
//      &page=1&pageSize=50                            — paging (defaults; max 500)
// ============================================================

using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.Helper.ApiResponse;
using Calcifer.Api.Interface.Employee;
using EmployeePage = Calcifer.Api.Rbac.DTOs.PaginatedResponse<Calcifer.Api.DbContexts.DTOs.EmployeeDTO.EmployeeDirectoryDto>;

namespace Calcifer.Api.MinimalApis.EmployeeApis
{
    public static class EmployeeDirectoryApi
    {
        public static IEndpointRouteBuilder MapEmployeeDirectoryApis(this IEndpointRouteBuilder app)
        {
            var group = app.MapGroup("/employees")
                           .WithTags("Employee Directory");

            group.MapGet("/directory", async (
                [AsParameters] EmployeeDirectoryQuery query,
                IEmployeeDirectoryService svc,
                CancellationToken ct) =>
            {
                var data = await svc.GetAsync(query, ct);
                return Results.Ok(ApiResponseDto<EmployeePage>.Ok(data, $"{data.TotalCount} record(s) found"));
            })
            .WithName("GetEmployeeDirectory")
            .Produces<ApiResponseDto<EmployeePage>>();

            return app;
        }
    }
}
