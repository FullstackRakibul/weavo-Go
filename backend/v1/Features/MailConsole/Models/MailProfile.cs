// ============================================================
//  MailProfile.cs  —  a Database Mail profile clients may use
//  ProfileName must match a profile in msdb. Each profile signs
//  its own session JWTs with JwtIssuer and a secret encrypted by
//  the mail-only Data Protection provider. The secret is never
//  returned by the API.
// ============================================================

using System.ComponentModel.DataAnnotations;
using Calcifer.Api.DbContexts.Common;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailProfile : AuditBase
	{
		[Key]
		public int Id { get; set; }

		/// <summary>Database Mail profile name (sysname). Unique among live profiles.</summary>
		[MaxLength(128)]
		public string ProfileName { get; set; } = string.Empty;

		[MaxLength(400)]
		public string UsedFor { get; set; } = string.Empty;

		/// <summary>';'-separated addresses added as BCC to every mail sent with this profile.</summary>
		[MaxLength(4000)]
		public string AlwaysBcc { get; set; } = string.Empty;

		[MaxLength(200)]
		public string JwtIssuer { get; set; } = string.Empty;

		/// <summary>Data Protection output. Null until a secret is set.</summary>
		public string? JwtSecretEncrypted { get; set; }

		public int DefaultLifetimeSeconds { get; set; } = 900;

		public int MaxLifetimeSeconds { get; set; } = 3600;

		public ICollection<MailClientProfile> Clients { get; set; } = [];
	}
}
