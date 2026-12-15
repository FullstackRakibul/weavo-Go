// ============================================================
//  IRepository.cs
//  Generic data-access contract shared by every feature repository.
//  Feature repositories extend it with their own queries:
//
//    public interface IEmployeeRepository : IRepository<Employee>
//    {
//        Task<Employee?> GetByCodeAsync(string code);
//    }
// ============================================================

using System.Linq.Expressions;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Shared.Repositories
{
	public interface IRepository<TEntity> where TEntity : class
	{
		Task<TEntity?> GetByIdAsync(object id, CancellationToken ct = default);
		Task<List<TEntity>> GetAllAsync(CancellationToken ct = default);
		Task<PaginatedResponse<TEntity>> GetPagedAsync(int page, int pageSize, Expression<Func<TEntity, bool>>? filter = null, CancellationToken ct = default);
		Task<List<TEntity>> FindAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken ct = default);
		Task<bool> ExistsAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken ct = default);

		Task AddAsync(TEntity entity, CancellationToken ct = default);
		void Update(TEntity entity);

		/// <summary>Soft-deletes entities that inherit AuditBase, hard-deletes the rest.</summary>
		void Remove(TEntity entity);

		Task<int> SaveChangesAsync(CancellationToken ct = default);
	}
}
