// ============================================================
//  MailSession.cs  —  one client session (the JWT "sid")
//  Several may run at once. The session secret is stored only
//  as a salted SHA-256 hash. Not audited: see SkippedTypes in
//  AuditSaveChangesInterceptor.
// ============================================================

using System.ComponentModel.DataAnnotations;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailSession
	{
		[Key]
		public int Id { get; set; }

		/// <summary>Public session ID, carried as the JWT "sid" claim.</summary>
		[MaxLength(40)]
		public string SessionId { get; set; } = string.Empty;

		public int MailClientId { get; set; }
		public MailClient MailClient { get; set; } = null!;

		[MaxLength(128)]
		public string ProfileName { get; set; } = string.Empty;

		[MaxLength(32)]
		public byte[] SecretHash { get; set; } = [];

		[MaxLength(16)]
		public byte[] SecretSalt { get; set; } = [];

		public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

		public DateTime ExpiresAt { get; set; }

		/// <summary>Set when an admin ends the session, or the client is disabled or revoked.</summary>
		public DateTime? EndedAt { get; set; }
	}
}
