// ============================================================
//  RepositoryBase.cs
//  EF Core implementation of IRepository<T>.
//  Audit fields (CreatedBy/UpdatedBy/DeletedBy) and the DB action
//  log are filled by AuditSaveChangesInterceptor — repositories
//  only deal with querying and tracking entities.
// ============================================================

using System.Linq.Expressions;
using Calcifer.Api.DbContexts;
using Calcifer.Api.DbContexts.Common;
using Calcifer.Api.Rbac.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Shared.Repositories
{
	public abstract class RepositoryBase<TEntity> : IRepository<TEntity> where TEntity : class
	{
		protected readonly CalciferAppDbContext Db;
		protected readonly DbSet<TEntity> Set;

		protected RepositoryBase(CalciferAppDbContext db)
		{
			Db = db;
			Set = db.Set<TEntity>();
		}

		public virtual async Task<TEntity?> GetByIdAsync(object id, CancellationToken ct = default)
			=> await Set.FindAsync([id], ct);

		public virtual Task<List<TEntity>> GetAllAsync(CancellationToken ct = default)
			=> Set.AsNoTracking().ToListAsync(ct);

		public virtual async Task<PaginatedResponse<TEntity>> GetPagedAsync(
			int page, int pageSize, Expression<Func<TEntity, bool>>? filter = null, CancellationToken ct = default)
		{
			page = Math.Max(page, 1);
			pageSize = Math.Clamp(pageSize, 1, 200);

			var query = Set.AsNoTracking();
			if (filter != null) query = query.Where(filter);

			var total = await query.CountAsync(ct);
			var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

			return new PaginatedResponse<TEntity>(items, total, page, pageSize,
				(int)Math.Ceiling(total / (double)pageSize));
		}

		public virtual Task<List<TEntity>> FindAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken ct = default)
			=> Set.AsNoTracking().Where(predicate).ToListAsync(ct);

		public virtual Task<bool> ExistsAsync(Expression<Func<TEntity, bool>> predicate, CancellationToken ct = default)
			=> Set.AnyAsync(predicate, ct);

		public virtual async Task AddAsync(TEntity entity, CancellationToken ct = default)
			=> await Set.AddAsync(entity, ct);

		public virtual void Update(TEntity entity)
			=> Set.Update(entity);

		public virtual void Remove(TEntity entity)
		{
			if (entity is AuditBase audited)
			{
				audited.IsDeleted = true;
				Set.Update(entity);
			}
			else
			{
				Set.Remove(entity);
			}
		}

		public virtual Task<int> SaveChangesAsync(CancellationToken ct = default)
			=> Db.SaveChangesAsync(ct);
	}
}
