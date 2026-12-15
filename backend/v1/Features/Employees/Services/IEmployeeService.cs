using Calcifer.Api.Features.Employees.Dtos;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Features.Employees.Services
{
	/// <summary>
	/// Business rules for the Employee feature.
	/// Talks to IEmployeeRepository only — never to DbContext directly.
	/// </summary>
	public interface IEmployeeService
	{
		Task<PaginatedResponse<EmployeeDto>> GetPagedAsync(int page, int pageSize, string? search, CancellationToken ct = default);
		Task<EmployeeDto?> GetByIdAsync(int id, CancellationToken ct = default);
		Task<EmployeeDto?> GetByUserIdAsync(string userId, CancellationToken ct = default);
		Task<(bool Success, string Message, EmployeeDto? Data)> CreateAsync(CreateEmployeeDto dto, CancellationToken ct = default);
		Task<(bool Success, string Message, EmployeeDto? Data)> UpdateAsync(int id, UpdateEmployeeDto dto, CancellationToken ct = default);
		Task<(bool Success, string Message)> DeleteAsync(int id, CancellationToken ct = default);
	}
}
