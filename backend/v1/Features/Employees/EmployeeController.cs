// ============================================================
//  EmployeeController.cs  —  MVC controller sample
//  Same feature as EmployeeEndpoints.cs, written as a controller.
//  [Authorize] → must be logged in.
//  [RequirePermission] → RbacAuthorizationFilter (registered globally
//  in Program.cs) checks Module:Resource:Action.
// ============================================================

using Calcifer.Api.AuthHandler.Filters;
using Calcifer.Api.Features.Employees.Dtos;
using Calcifer.Api.Features.Employees.Services;
using Calcifer.Api.Rbac.DTOs;
using Calcifer.Api.Rbac.Enums;
using Calcifer.Api.Rbac.Extensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Calcifer.Api.Features.Employees
{
	[Route("api/v1/employees")]
	[ApiController]
	[Authorize]
	[Tags("Employees (Controller sample)")]
	public class EmployeeController : ControllerBase
	{
		private readonly IEmployeeService _service;

		public EmployeeController(IEmployeeService service) => _service = service;

		[HttpGet]
		[RequirePermission(RbacModule.HCM, "Employee", RbacAction.Read)]
		public async Task<IActionResult> GetAll(int page = 1, int pageSize = 20, string? search = null, CancellationToken ct = default)
		{
			// EMPLOYEE role can only see their own record (self-scope)
			if (User.IsInRole(DefaultRoles.Employee))
			{
				var self = await _service.GetByUserIdAsync(User.GetUserId()!, ct);
				return Ok(ApiResponse.Success(self, "Own employee record"));
			}

			return Ok(ApiResponse.Success(await _service.GetPagedAsync(page, pageSize, search, ct), "Employees retrieved"));
		}

		[HttpGet("{id:int}")]
		[RequirePermission(RbacModule.HCM, "Employee", RbacAction.Read)]
		public async Task<IActionResult> GetById(int id, CancellationToken ct)
		{
			var employee = await _service.GetByIdAsync(id, ct);
			return employee == null
				? NotFound(ApiResponse.Error("Employee not found."))
				: Ok(ApiResponse.Success(employee, "Employee retrieved"));
		}

		[HttpPost]
		[RequirePermission(RbacModule.HCM, "Employee", RbacAction.Create)]
		public async Task<IActionResult> Create([FromBody] CreateEmployeeDto dto, CancellationToken ct)
		{
			var (success, message, data) = await _service.CreateAsync(dto, ct);
			return success
				? CreatedAtAction(nameof(GetById), new { id = data!.Id }, ApiResponse.Success(data, message))
				: BadRequest(ApiResponse.Error(message));
		}

		[HttpPut("{id:int}")]
		[RequirePermission(RbacModule.HCM, "Employee", RbacAction.Update)]
		public async Task<IActionResult> Update(int id, [FromBody] UpdateEmployeeDto dto, CancellationToken ct)
		{
			var (success, message, data) = await _service.UpdateAsync(id, dto, ct);
			return success ? Ok(ApiResponse.Success(data, message)) : NotFound(ApiResponse.Error(message));
		}

		[HttpDelete("{id:int}")]
		[RequirePermission(RbacModule.HCM, "Employee", RbacAction.Delete)]
		public async Task<IActionResult> Delete(int id, CancellationToken ct)
		{
			var (success, message) = await _service.DeleteAsync(id, ct);
			return success ? Ok(ApiResponse.Success(message)) : NotFound(ApiResponse.Error(message));
		}
	}
}
