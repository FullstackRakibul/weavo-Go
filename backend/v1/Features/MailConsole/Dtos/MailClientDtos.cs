// ============================================================
//  MailClientDtos.cs  —  shapes of the client routes
//    POST /api/v1/mail/session   → MailSessionDto
//  Names match src/app/features/mail-console/data/mail-console.models.ts.
//  Send and status DTOs are added in phase 5.
// ============================================================

namespace Calcifer.Api.Features.MailConsole.Dtos
{
	/// <summary>
	/// Body of POST /session, after reading. Both fields are optional.
	/// LifetimeGiven with a null LifetimeSeconds means the value was not a whole number.
	/// </summary>
	public record SessionRequest(string? Profile, bool LifetimeGiven, int? LifetimeSeconds)
	{
		public static readonly SessionRequest Empty = new(null, false, null);
	}

	/// <summary>
	/// data of POST /session. Returned once, with Cache-Control: no-store.
	/// Never logged: the secret and the JWT together allow sending mail.
	/// </summary>
	public record MailSessionDto(
		string Secret,
		string AccessToken,
		string TokenType,
		string Profile,
		int LifetimeSeconds,
		DateTime ExpiresAt);

	/// <summary>What the authenticator needs of a client. Never leaves the server.</summary>
	public record MailClientAuthRecord(
		int Id,
		string ClientId,
		bool Enabled,
		byte[] TokenHash,
		byte[] TokenSalt,
		string DefaultProfile,
		int RatePerMinute,
		int RecipientsPerMinute,
		IReadOnlyList<string> Profiles);
}
