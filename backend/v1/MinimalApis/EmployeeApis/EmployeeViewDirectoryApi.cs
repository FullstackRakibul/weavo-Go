// ============================================================
//  EmployeeViewDirectoryApi.cs
//
//  Route map:
//      GET /employees/view-directory                  — all rows
//      GET /employees/view-directory?empCode=&name=&phone=&pabx=&email=
//                                                     — filtered (AND-ed)
//      &page=1&pageSize=50                            — paging (defaults; max 500)
// ============================================================

using Calcifer.Api.DbContexts.DTOs.EmployeeDTO;
using Calcifer.Api.Helper.ApiResponse;
using Calcifer.Api.Interface.Employee;
using EmployeeViewPage = Calcifer.Api.Rbac.DTOs.PaginatedResponse<Calcifer.Api.DbContexts.DTOs.EmployeeDTO.EmployeeViewDirectoryDto>;

namespace Calcifer.Api.MinimalApis.EmployeeApis
{
    public static class EmployeeViewDirectoryApi
    {
        public static IEndpointRouteBuilder MapEmployeeViewDirectoryApis(this IEndpointRouteBuilder app)
        {
            var group = app.MapGroup("/employees")
                           .WithTags("Employee View Directory");

            group.MapGet("/view-directory", async (
                [AsParameters] EmployeeDirectoryQuery query,
                IEmployeeViewDirectoryService svc,
                CancellationToken ct) =>
            {
                var data = await svc.GetAsync(query, ct);
                return Results.Ok(ApiResponseDto<EmployeeViewPage>.Ok(data, $"{data.TotalCount} record(s) found"));
            })
            .WithName("GetEmployeeViewDirectory")
            .Produces<ApiResponseDto<EmployeeViewPage>>();

            return app;
        }
    }
}
