using Calcifer.Api.DbContexts;
using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Shared.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Features.MailConsole.Repositories
{
	public class MailProfileRepository : RepositoryBase<MailProfile>, IMailProfileRepository
	{
		public MailProfileRepository(CalciferAppDbContext db) : base(db) { }

		// The MailClientProfile query filter hides links of revoked clients,
		// so ClientCount counts live clients only.
		public Task<List<MailProfileDto>> ListAsync(CancellationToken ct = default)
			=> Set.AsNoTracking()
				.OrderBy(p => p.ProfileName)
				.Select(p => new MailProfileDto(
					p.ProfileName,
					p.UsedFor,
					p.AlwaysBcc,
					p.JwtIssuer,
					p.JwtSecretEncrypted != null,
					p.DefaultLifetimeSeconds,
					p.MaxLifetimeSeconds,
					p.Clients.Count()))
				.ToListAsync(ct);

		public Task<List<MailProfile>> GetAllTrackedAsync(CancellationToken ct = default)
			=> Set.ToListAsync(ct);

		public async Task<List<MailProfile>> GetByNamesAsync(IReadOnlyCollection<string> names, CancellationToken ct = default)
		{
			if (names.Count == 0)
				return [];

			// Profile names follow the database collation (case-insensitive by default);
			// compare again in memory so the result does not depend on it.
			var rows = await Set.AsNoTracking().Where(p => names.Contains(p.ProfileName)).ToListAsync(ct);
			var wanted = new HashSet<string>(names, StringComparer.OrdinalIgnoreCase);
			return rows.Where(p => wanted.Contains(p.ProfileName)).ToList();
		}

		public async Task<Dictionary<int, List<string>>> ClientsUsingAsync(IReadOnlyCollection<int> profileIds, CancellationToken ct = default)
		{
			if (profileIds.Count == 0)
				return [];

			var links = await Db.MailClientProfiles.AsNoTracking()
				.Where(cp => profileIds.Contains(cp.MailProfileId))
				.Select(cp => new { cp.MailProfileId, cp.MailClient.Name, cp.MailClient.ClientId })
				.ToListAsync(ct);

			return links
				.GroupBy(l => l.MailProfileId)
				.ToDictionary(g => g.Key, g => g.OrderBy(l => l.Name).Select(l => $"{l.Name} ({l.ClientId})").ToList());
		}

		public async Task<MailProfile?> GetByNameAsync(string profileName, CancellationToken ct = default)
		{
			var profile = await Set.AsNoTracking().FirstOrDefaultAsync(p => p.ProfileName == profileName, ct);

			// kid and profile names are compared exactly, whatever the column collation.
			return profile != null && string.Equals(profile.ProfileName, profileName, StringComparison.Ordinal) ? profile : null;
		}

		// Ignores the query filters, so sessions of revoked clients are ended too.
		public Task<int> EndSessionsAsync(IReadOnlyCollection<string> profileNames, DateTime now, CancellationToken ct = default)
			=> profileNames.Count == 0
				? Task.FromResult(0)
				: Db.MailSessions.IgnoreQueryFilters()
					.Where(s => profileNames.Contains(s.ProfileName) && s.EndedAt == null && s.ExpiresAt > now)
					.ExecuteUpdateAsync(u => u.SetProperty(s => s.EndedAt, now), ct);
	}
}
