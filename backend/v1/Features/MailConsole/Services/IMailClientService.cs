using Calcifer.Api.Features.MailConsole.Dtos;

namespace Calcifer.Api.Features.MailConsole.Services
{
	/// <summary>
	/// Business rules for mail clients (admin side).
	/// Talks to repositories only — never to a DbContext directly.
	/// </summary>
	public interface IMailClientService
	{
		Task<List<MailClientDto>> ListAsync(CancellationToken ct = default);

		/// <summary>Issues a client. The token is returned once and stored only as a hash.</summary>
		Task<MailResult<IssuedCredentialsDto>> IssueAsync(IssueClientRequest request, CancellationToken ct = default);

		/// <summary>Disabling ends all sessions and fails waiting messages.</summary>
		Task<MailResult<MailClientDto>> UpdateAsync(string clientId, UpdateClientRequest request, CancellationToken ct = default);

		/// <summary>Soft-deletes the client, ends all sessions and fails waiting messages.</summary>
		Task<MailResult<object>> RevokeAsync(string clientId, CancellationToken ct = default);

		/// <summary>New token. Running sessions continue; only new sessions need it.</summary>
		Task<MailResult<IssuedCredentialsDto>> RotateTokenAsync(string clientId, CancellationToken ct = default);

		Task<MailResult<EndSessionsResultDto>> EndSessionsAsync(string clientId, CancellationToken ct = default);
	}
}
