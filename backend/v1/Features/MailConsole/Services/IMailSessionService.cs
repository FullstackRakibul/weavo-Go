using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Security;

namespace Calcifer.Api.Features.MailConsole.Services
{
	/// <summary>
	/// Starts client sessions: a secret and a JWT signed with the profile's issuer and secret.
	/// The caller has already passed the client and token checks.
	/// </summary>
	public interface IMailSessionService
	{
		/// <summary>Profile check, lifetime, then a new session. The result is never logged.</summary>
		Task<MailResult<MailSessionDto>> StartAsync(MailCaller caller, SessionRequest request, CancellationToken ct = default);

		/// <summary>
		/// Closes the caller's session (from its JWT). Already closed is also a success.
		/// Queued mail is still sent; other sessions of the client are not touched.
		/// </summary>
		Task<MailResult<object?>> CloseAsync(MailCaller caller, CancellationToken ct = default);
	}
}
