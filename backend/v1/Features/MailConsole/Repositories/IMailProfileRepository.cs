using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Shared.Repositories;

namespace Calcifer.Api.Features.MailConsole.Repositories
{
	/// <summary>
	/// Data access for Database Mail profiles. Remove() soft-deletes;
	/// removed profiles are hidden by the query filter.
	/// </summary>
	public interface IMailProfileRepository : IRepository<MailProfile>
	{
		/// <summary>Live profiles with their live-client count. Never includes the secret.</summary>
		Task<List<MailProfileDto>> ListAsync(CancellationToken ct = default);

		/// <summary>All live profiles, tracked.</summary>
		Task<List<MailProfile>> GetAllTrackedAsync(CancellationToken ct = default);

		/// <summary>Live profiles with these names (case-insensitive), not tracked.</summary>
		Task<List<MailProfile>> GetByNamesAsync(IReadOnlyCollection<string> names, CancellationToken ct = default);

		/// <summary>For each profile ID, the live clients using it, as "Name (clientId)".</summary>
		Task<Dictionary<int, List<string>>> ClientsUsingAsync(IReadOnlyCollection<int> profileIds, CancellationToken ct = default);

		/// <summary>A live profile by exact name, not tracked. Null when unknown.</summary>
		Task<MailProfile?> GetByNameAsync(string profileName, CancellationToken ct = default);

		/// <summary>Ends the running sessions of these profiles. Returns how many were ended.</summary>
		Task<int> EndSessionsAsync(IReadOnlyCollection<string> profileNames, DateTime now, CancellationToken ct = default);
	}
}
