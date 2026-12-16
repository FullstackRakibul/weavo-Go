// ============================================================
//  MailTemplateVersion.cs  —  one published version of a template
//  (MailTemplateId, Version) is unique. Versions are never changed.
// ============================================================

using System.ComponentModel.DataAnnotations;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailTemplateVersion
	{
		[Key]
		public int Id { get; set; }

		public int MailTemplateId { get; set; }
		public MailTemplate MailTemplate { get; set; } = null!;

		public int Version { get; set; }

		[MaxLength(1000)]
		public string Subject { get; set; } = string.Empty;

		public string Html { get; set; } = string.Empty;

		public string Text { get; set; } = string.Empty;

		/// <summary>JSON array of { name, type, required, sample }.</summary>
		public string VariablesJson { get; set; } = "[]";

		public DateTime PublishedAt { get; set; } = DateTime.UtcNow;

		[MaxLength(450)]
		public string? PublishedBy { get; set; }
	}
}
