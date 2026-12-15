using Calcifer.Api.Features.Employees.Dtos;
using Calcifer.Api.Features.Employees.Repositories;
using Calcifer.Api.Helper.Caching;
using Calcifer.Api.Helper.LogWriter;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Features.Employees.Services
{
	public class EmployeeService : IEmployeeService
	{
		private const string Module = "HCM.Employee";

		private readonly IEmployeeRepository _repository;
		private readonly ICacheService _cache;
		private readonly ILogWriter _logger;

		public EmployeeService(IEmployeeRepository repository, ICacheService cache, ILogWriter logger)
		{
			_repository = repository;
			_cache = cache;
			_logger = logger;
		}

		// TTL for "employee:*" keys comes from CacheSettings:Expirations:employee
		private static string CacheKey(int id) => $"employee:{id}";

		public async Task<PaginatedResponse<EmployeeDto>> GetPagedAsync(int page, int pageSize, string? search, CancellationToken ct = default)
		{
			var result = string.IsNullOrWhiteSpace(search)
				? await _repository.GetPagedAsync(page, pageSize, ct: ct)
				: await _repository.GetPagedAsync(page, pageSize,
					e => e.FullName.Contains(search) || e.EmployeeCode.Contains(search) || e.Email.Contains(search), ct);

			return new PaginatedResponse<EmployeeDto>(
				result.Items.Select(ToDto).ToList(), result.TotalCount, result.Page, result.PageSize, result.TotalPages);
		}

		public Task<EmployeeDto?> GetByIdAsync(int id, CancellationToken ct = default)
			=> _cache.GetOrCreateAsync(CacheKey(id), async () =>
			{
				var employee = await _repository.GetByIdAsync(id, ct);
				return employee == null ? null : ToDto(employee);
			}, ct: ct);

		public async Task<EmployeeDto?> GetByUserIdAsync(string userId, CancellationToken ct = default)
		{
			var employee = await _repository.GetByUserIdAsync(userId, ct);
			return employee == null ? null : ToDto(employee);
		}

		public async Task<(bool Success, string Message, EmployeeDto? Data)> CreateAsync(CreateEmployeeDto dto, CancellationToken ct = default)
		{
			if (await _repository.CodeExistsAsync(dto.EmployeeCode, ct))
			{
				await _logger.LogValidationAsync("Create employee", "Duplicate code", $"EmployeeCode: {dto.EmployeeCode}");
				return (false, $"Employee code '{dto.EmployeeCode}' already exists.", null);
			}

			var employee = new Employee
			{
				EmployeeCode = dto.EmployeeCode,
				FullName = dto.FullName,
				Email = dto.Email,
				Department = dto.Department,
				Designation = dto.Designation,
				UserId = dto.UserId
			};

			await _repository.AddAsync(employee, ct);
			await _repository.SaveChangesAsync(ct);

			await _logger.LogActionAsync("Create employee", Module, $"Id: {employee.Id}, Code: {employee.EmployeeCode}");
			return (true, "Employee created successfully.", ToDto(employee));
		}

		public async Task<(bool Success, string Message, EmployeeDto? Data)> UpdateAsync(int id, UpdateEmployeeDto dto, CancellationToken ct = default)
		{
			var employee = await _repository.GetByIdAsync(id, ct);
			if (employee == null)
				return (false, "Employee not found.", null);

			employee.FullName = dto.FullName;
			employee.Email = dto.Email;
			employee.Department = dto.Department;
			employee.Designation = dto.Designation;
			employee.IsActive = dto.IsActive;

			_repository.Update(employee);
			await _repository.SaveChangesAsync(ct);
			await _cache.RemoveAsync(CacheKey(id), ct);

			await _logger.LogActionAsync("Update employee", Module, $"Id: {id}");
			return (true, "Employee updated successfully.", ToDto(employee));
		}

		public async Task<(bool Success, string Message)> DeleteAsync(int id, CancellationToken ct = default)
		{
			var employee = await _repository.GetByIdAsync(id, ct);
			if (employee == null)
				return (false, "Employee not found.");

			_repository.Remove(employee);
			await _repository.SaveChangesAsync(ct);
			await _cache.RemoveAsync(CacheKey(id), ct);

			await _logger.LogActionAsync("Delete employee", Module, $"Id: {id}");
			return (true, "Employee deleted successfully.");
		}

		private static EmployeeDto ToDto(Employee e) => new(
			e.Id, e.EmployeeCode, e.FullName, e.Email, e.Department, e.Designation, e.UserId, e.IsActive, e.CreatedAt);
	}
}
