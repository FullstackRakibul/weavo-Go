// ============================================================
//  MailClient.cs  —  an application allowed to send mail
//  Issued by a WeavoGo admin. The client token is stored only
//  as a salted SHA-256 hash; TokenLast4 is shown in the admin UI.
//  Revoke = soft delete (AuditBase.IsDeleted), so old messages
//  keep their owner. "Last used" is the latest session, not a
//  column, so the client row is not written on every call.
// ============================================================

using System.ComponentModel.DataAnnotations;
using Calcifer.Api.DbContexts.Common;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailClient : AuditBase
	{
		[Key]
		public int Id { get; set; }

		/// <summary>Public ID, "mc_" + 10 characters. Unique among live clients.</summary>
		[MaxLength(40)]
		public string ClientId { get; set; } = string.Empty;

		[MaxLength(200)]
		public string Name { get; set; } = string.Empty;

		[MaxLength(200)]
		public string Team { get; set; } = string.Empty;

		public bool Enabled { get; set; } = true;

		/// <summary>SHA-256 of salt + token (32 bytes).</summary>
		[MaxLength(32)]
		public byte[] TokenHash { get; set; } = [];

		/// <summary>Random salt (16 bytes).</summary>
		[MaxLength(16)]
		public byte[] TokenSalt { get; set; } = [];

		[MaxLength(4)]
		public string TokenLast4 { get; set; } = string.Empty;

		/// <summary>Database Mail profile used when a session names none.</summary>
		[MaxLength(128)]
		public string DefaultProfile { get; set; } = string.Empty;

		public int RatePerMinute { get; set; } = 60;

		public int RecipientsPerMinute { get; set; } = 500;

		public ICollection<MailClientProfile> Profiles { get; set; } = [];

		public ICollection<MailSession> Sessions { get; set; } = [];
	}
}
