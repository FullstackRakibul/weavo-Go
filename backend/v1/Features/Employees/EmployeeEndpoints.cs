// ============================================================
//  EmployeeEndpoints.cs  —  Minimal API sample
//  Mapped under the authenticated /api/v1 group in
//  MiddlewareDependencyInversion. Every endpoint declares its
//  permission with .RequireRbac(Module, Resource, Action).
// ============================================================

using Calcifer.Api.AuthHandler.Filters;
using Calcifer.Api.Features.Employees.Dtos;
using Calcifer.Api.Features.Employees.Services;
using Calcifer.Api.Rbac.DTOs;
using Calcifer.Api.Rbac.Enums;
using Calcifer.Api.Rbac.Extensions;
using System.Security.Claims;

namespace Calcifer.Api.Features.Employees
{
	public static class EmployeeEndpoints
	{
		private const string Resource = "Employee";

		public static RouteGroupBuilder MapEmployeeApis(this RouteGroupBuilder api)
		{
			var group = api.MapGroup("/hcm/employees")
						   .WithTags("Employees (Minimal API sample)")
						   .RequireAuthorization();

			group.MapGet("/", GetAll).RequireRbac(RbacModule.HCM, Resource, RbacAction.Read);
			group.MapGet("/{id:int}", GetById).RequireRbac(RbacModule.HCM, Resource, RbacAction.Read);
			group.MapPost("/", Create).RequireRbac(RbacModule.HCM, Resource, RbacAction.Create);
			group.MapPut("/{id:int}", Update).RequireRbac(RbacModule.HCM, Resource, RbacAction.Update);
			group.MapDelete("/{id:int}", Delete).RequireRbac(RbacModule.HCM, Resource, RbacAction.Delete);

			return api;
		}

		private static async Task<IResult> GetAll(IEmployeeService service, ClaimsPrincipal user,
			int page = 1, int pageSize = 20, string? search = null, CancellationToken ct = default)
		{
			// EMPLOYEE role can only see their own record (self-scope)
			if (user.IsInRole(DefaultRoles.Employee))
				return Results.Ok(ApiResponse.Success(await service.GetByUserIdAsync(user.GetUserId()!, ct), "Own employee record"));

			return Results.Ok(ApiResponse.Success(await service.GetPagedAsync(page, pageSize, search, ct), "Employees retrieved"));
		}

		private static async Task<IResult> GetById(int id, IEmployeeService service, CancellationToken ct)
		{
			var employee = await service.GetByIdAsync(id, ct);
			return employee == null
				? Results.NotFound(ApiResponse.Error("Employee not found."))
				: Results.Ok(ApiResponse.Success(employee, "Employee retrieved"));
		}

		private static async Task<IResult> Create(CreateEmployeeDto dto, IEmployeeService service, CancellationToken ct)
		{
			var (success, message, data) = await service.CreateAsync(dto, ct);
			return success
				? Results.Created($"/api/v1/hcm/employees/{data!.Id}", ApiResponse.Success(data, message))
				: Results.BadRequest(ApiResponse.Error(message));
		}

		private static async Task<IResult> Update(int id, UpdateEmployeeDto dto, IEmployeeService service, CancellationToken ct)
		{
			var (success, message, data) = await service.UpdateAsync(id, dto, ct);
			return success ? Results.Ok(ApiResponse.Success(data, message)) : Results.NotFound(ApiResponse.Error(message));
		}

		private static async Task<IResult> Delete(int id, IEmployeeService service, CancellationToken ct)
		{
			var (success, message) = await service.DeleteAsync(id, ct);
			return success ? Results.Ok(ApiResponse.Success(message)) : Results.NotFound(ApiResponse.Error(message));
		}
	}
}
