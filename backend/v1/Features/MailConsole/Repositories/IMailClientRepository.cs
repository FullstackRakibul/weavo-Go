using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Shared.Repositories;
using Microsoft.EntityFrameworkCore.Storage;

namespace Calcifer.Api.Features.MailConsole.Repositories
{
	/// <summary>
	/// Data access for mail clients. Generic CRUD comes from IRepository;
	/// Remove() soft-deletes (revoke). Revoked clients are hidden by the query filter.
	/// </summary>
	public interface IMailClientRepository : IRepository<MailClient>
	{
		/// <summary>Live clients with profile names, active session count and last use.</summary>
		Task<List<MailClientDto>> ListAsync(DateTime now, CancellationToken ct = default);

		Task<MailClientDto?> GetDtoAsync(string clientId, DateTime now, CancellationToken ct = default);

		/// <summary>A live client, tracked, with its profile links when asked.</summary>
		Task<MailClient?> GetByClientIdAsync(string clientId, bool includeProfiles, CancellationToken ct = default);

		/// <summary>Deletes profile links (they are plain rows, not soft-deleted).</summary>
		void RemoveProfileLinks(IEnumerable<MailClientProfile> links);

		/// <summary>True when any client, revoked included, ever had this ID.</summary>
		Task<bool> ClientIdUsedAsync(string clientId, CancellationToken ct = default);

		/// <summary>Ends the client's running sessions. Returns how many were ended.</summary>
		Task<int> EndSessionsAsync(int mailClientId, DateTime now, CancellationToken ct = default);

		/// <summary>Fails the client's Queued and Retrying messages. Returns how many.</summary>
		Task<int> FailWaitingMessagesAsync(int mailClientId, string error, DateTime now, CancellationToken ct = default);

		Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default);

		// ── Client checks and sessions ───────────────────────────

		/// <summary>
		/// A live (not revoked) client by exact ID, with its live profile names, not tracked.
		/// Null when unknown. Disabled clients are returned; the caller decides.
		/// </summary>
		Task<MailClientAuthRecord?> GetAuthRecordAsync(string clientId, CancellationToken ct = default);

		/// <summary>A session by its ID (the JWT's sid), not tracked.</summary>
		Task<MailSession?> GetSessionAsync(string sessionId, CancellationToken ct = default);

		Task AddSessionAsync(MailSession session, CancellationToken ct = default);

		/// <summary>Sets EndedAt on one open session of this client. Returns 1, or 0 when it was already closed.</summary>
		Task<int> CloseSessionAsync(int mailClientId, string sessionId, DateTime now, CancellationToken ct = default);
	}
}
