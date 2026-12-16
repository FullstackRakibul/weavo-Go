using Calcifer.Api.DbContexts;
using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Shared.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Calcifer.Api.Features.MailConsole.Repositories
{
	public class MailClientRepository : RepositoryBase<MailClient>, IMailClientRepository
	{
		public MailClientRepository(CalciferAppDbContext db) : base(db) { }

		public async Task<List<MailClientDto>> ListAsync(DateTime now, CancellationToken ct = default)
		{
			var rows = await Project(Set.AsNoTracking().OrderByDescending(c => c.CreatedAt), now).ToListAsync(ct);
			return rows.Select(AsUtc).ToList();
		}

		public async Task<MailClientDto?> GetDtoAsync(string clientId, DateTime now, CancellationToken ct = default)
		{
			var row = await Project(Set.AsNoTracking().Where(c => c.ClientId == clientId), now).FirstOrDefaultAsync(ct);
			return row == null ? null : AsUtc(row);
		}

		public Task<MailClient?> GetByClientIdAsync(string clientId, bool includeProfiles, CancellationToken ct = default)
		{
			var query = Set.Where(c => c.ClientId == clientId);
			if (includeProfiles)
				query = query.Include(c => c.Profiles).ThenInclude(p => p.MailProfile);

			return query.FirstOrDefaultAsync(ct);
		}

		public void RemoveProfileLinks(IEnumerable<MailClientProfile> links)
			=> Db.MailClientProfiles.RemoveRange(links);

		public Task<bool> ClientIdUsedAsync(string clientId, CancellationToken ct = default)
			=> Set.IgnoreQueryFilters().AnyAsync(c => c.ClientId == clientId, ct);

		// Bulk updates ignore the query filters: they must also reach a client
		// that is being revoked (soft-deleted) in the same transaction.
		public Task<int> EndSessionsAsync(int mailClientId, DateTime now, CancellationToken ct = default)
			=> Db.MailSessions.IgnoreQueryFilters()
				.Where(s => s.MailClientId == mailClientId && s.EndedAt == null && s.ExpiresAt > now)
				.ExecuteUpdateAsync(u => u.SetProperty(s => s.EndedAt, now), ct);

		public Task<int> FailWaitingMessagesAsync(int mailClientId, string error, DateTime now, CancellationToken ct = default)
			=> Db.MailMessages.IgnoreQueryFilters()
				.Where(m => m.MailClientId == mailClientId
						 && (m.Status == MailMessageStatus.Queued || m.Status == MailMessageStatus.Retrying))
				.ExecuteUpdateAsync(u => u
					.SetProperty(m => m.Status, MailMessageStatus.Failed)
					.SetProperty(m => m.LastError, error)
					.SetProperty(m => m.FinishedAt, now), ct);

		public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default)
			=> Db.Database.BeginTransactionAsync(ct);

		// ── Client checks and sessions ───────────────────────────

		public async Task<MailClientAuthRecord?> GetAuthRecordAsync(string clientId, CancellationToken ct = default)
		{
			var row = await Set.AsNoTracking()
				.Where(c => c.ClientId == clientId)
				.Select(c => new MailClientAuthRecord(
					c.Id,
					c.ClientId,
					c.Enabled,
					c.TokenHash,
					c.TokenSalt,
					c.DefaultProfile,
					c.RatePerMinute,
					c.RecipientsPerMinute,
					c.Profiles.Select(p => p.MailProfile.ProfileName).ToList()))
				.FirstOrDefaultAsync(ct);

			// The column collation may ignore case; client IDs are exact.
			return row != null && string.Equals(row.ClientId, clientId, StringComparison.Ordinal) ? row : null;
		}

		public async Task<MailSession?> GetSessionAsync(string sessionId, CancellationToken ct = default)
		{
			var session = await Db.MailSessions.AsNoTracking()
				.FirstOrDefaultAsync(s => s.SessionId == sessionId, ct);

			if (session == null || !string.Equals(session.SessionId, sessionId, StringComparison.Ordinal))
				return null;

			// Read back from datetime2 without a kind; these are UTC.
			session.CreatedAt = DateTime.SpecifyKind(session.CreatedAt, DateTimeKind.Utc);
			session.ExpiresAt = DateTime.SpecifyKind(session.ExpiresAt, DateTimeKind.Utc);
			if (session.EndedAt is DateTime ended)
				session.EndedAt = DateTime.SpecifyKind(ended, DateTimeKind.Utc);

			return session;
		}

		public async Task AddSessionAsync(MailSession session, CancellationToken ct = default)
			=> await Db.MailSessions.AddAsync(session, ct);

		// Only this session; "EndedAt == null" makes a second close change nothing.
		public Task<int> CloseSessionAsync(int mailClientId, string sessionId, DateTime now, CancellationToken ct = default)
			=> Db.MailSessions
				.Where(s => s.MailClientId == mailClientId && s.SessionId == sessionId && s.EndedAt == null)
				.ExecuteUpdateAsync(u => u.SetProperty(s => s.EndedAt, now), ct);

		private static IQueryable<MailClientDto> Project(IQueryable<MailClient> query, DateTime now)
			=> query.Select(c => new MailClientDto(
				c.ClientId,
				c.Name,
				c.Team,
				c.Enabled,
				c.TokenLast4,
				c.Profiles.Select(p => p.MailProfile.ProfileName).OrderBy(n => n).ToList(),
				c.DefaultProfile,
				c.RatePerMinute,
				c.RecipientsPerMinute,
				c.Sessions.Count(s => s.EndedAt == null && s.ExpiresAt > now),
				c.Sessions.Max(s => (DateTime?)s.CreatedAt),
				c.CreatedAt));

		// Aggregates bypass value converters, so mark the times as UTC here (JSON ends with "Z").
		private static MailClientDto AsUtc(MailClientDto dto) => dto with
		{
			CreatedAt = DateTime.SpecifyKind(dto.CreatedAt, DateTimeKind.Utc),
			LastUsedAt = dto.LastUsedAt is DateTime used ? DateTime.SpecifyKind(used, DateTimeKind.Utc) : null
		};
	}
}
