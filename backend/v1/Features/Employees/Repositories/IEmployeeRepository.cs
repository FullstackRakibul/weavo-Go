using Calcifer.Api.Shared.Repositories;

namespace Calcifer.Api.Features.Employees.Repositories
{
	/// <summary>
	/// Data access for Employee. Generic CRUD comes from IRepository;
	/// add only Employee-specific queries here.
	/// </summary>
	public interface IEmployeeRepository : IRepository<Employee>
	{
		Task<Employee?> GetByUserIdAsync(string userId, CancellationToken ct = default);
		Task<bool> CodeExistsAsync(string employeeCode, CancellationToken ct = default);
	}
}
