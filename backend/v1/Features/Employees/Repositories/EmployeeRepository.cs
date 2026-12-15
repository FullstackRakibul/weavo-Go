using Calcifer.Api.DbContexts;
using Calcifer.Api.Shared.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Features.Employees.Repositories
{
	public class EmployeeRepository : RepositoryBase<Employee>, IEmployeeRepository
	{
		public EmployeeRepository(CalciferAppDbContext db) : base(db) { }

		public Task<Employee?> GetByUserIdAsync(string userId, CancellationToken ct = default)
			=> Set.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == userId, ct);

		public Task<bool> CodeExistsAsync(string employeeCode, CancellationToken ct = default)
			=> Set.AnyAsync(e => e.EmployeeCode == employeeCode, ct);
	}
}
