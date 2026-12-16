// ============================================================
//  MailAdminDtos.cs  —  bodies of /api/v1/mail/admin/*
//  JSON names (camelCase) match the frontend contract in
//  src/app/features/mail-console/data/mail-console.models.ts.
//  Secrets are write-only: tokens are returned once at issue or
//  rotate, and profile JWT secrets are never returned.
// ============================================================

namespace Calcifer.Api.Features.MailConsole.Dtos
{
	// ── Clients ──────────────────────────────────────────────────

	public record MailClientDto(
		string ClientId,
		string Name,
		string Team,
		bool Enabled,
		string TokenLast4,
		IReadOnlyList<string> Profiles,
		string DefaultProfile,
		int RatePerMinute,
		int RecipientsPerMinute,
		int ActiveSessions,
		DateTime? LastUsedAt,
		DateTime CreatedAt);

	public class IssueClientRequest
	{
		public string? Name { get; set; }
		public string? Team { get; set; }
		public int? RatePerMinute { get; set; }
		public int? RecipientsPerMinute { get; set; }
		public List<string>? Profiles { get; set; }
		public string? DefaultProfile { get; set; }
	}

	/// <summary>Every field is optional; a missing field keeps its value.</summary>
	public class UpdateClientRequest
	{
		public string? Name { get; set; }
		public string? Team { get; set; }
		public int? RatePerMinute { get; set; }
		public int? RecipientsPerMinute { get; set; }
		public List<string>? Profiles { get; set; }
		public string? DefaultProfile { get; set; }
		public bool? Enabled { get; set; }
	}

	/// <summary>Returned once, at issue and at token rotation.</summary>
	public record IssuedCredentialsDto(string ClientId, string Token);

	public record EndSessionsResultDto(int EndedSessions);

	// ── Delivery ─────────────────────────────────────────────────

	public record MailProfileDto(
		string ProfileName,
		string UsedFor,
		string AlwaysBcc,
		string JwtIssuer,
		bool JwtSecretSet,
		int DefaultLifetimeSeconds,
		int MaxLifetimeSeconds,
		int ClientCount);

	/// <summary>One profile in PUT /delivery/profiles. Leaving out jwtSecret keeps the stored one.</summary>
	public class MailProfileUpdate
	{
		public string? ProfileName { get; set; }
		public string? UsedFor { get; set; }
		public string? AlwaysBcc { get; set; }
		public string? JwtIssuer { get; set; }
		public string? JwtSecret { get; set; }
		public int? DefaultLifetimeSeconds { get; set; }
		public int? MaxLifetimeSeconds { get; set; }
	}

	public record DeliverySettingsDto(IReadOnlyList<int> RetryDelaysSeconds, bool AttachmentsEnabled);
}
