// ============================================================
//  MailTemplate.cs  —  a mail template with an optional draft
//  The Draft* fields hold unpublished content; DraftSavedAt is
//  null when there is no draft. Published content lives in
//  MailTemplateVersion. Fixed (system) templates cannot be
//  edited or published from the API.
// ============================================================

using System.ComponentModel.DataAnnotations;
using Calcifer.Api.DbContexts.Common;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailTemplate : AuditBase
	{
		[Key]
		public int Id { get; set; }

		/// <summary>e.g. "sys.incident". Unique among live templates.</summary>
		[MaxLength(100)]
		public string TemplateKey { get; set; } = string.Empty;

		[MaxLength(200)]
		public string Name { get; set; } = string.Empty;

		[MaxLength(1000)]
		public string Description { get; set; } = string.Empty;

		public bool IsFixed { get; set; }

		public int? PublishedVersion { get; set; }

		/// <summary>Subject source. May be longer than 255; the rendered subject is checked at send.</summary>
		[MaxLength(1000)]
		public string? DraftSubject { get; set; }

		public string? DraftHtml { get; set; }

		public string? DraftText { get; set; }

		/// <summary>JSON array of { name, type, required, sample }.</summary>
		public string? DraftVariablesJson { get; set; }

		public DateTime? DraftSavedAt { get; set; }

		public ICollection<MailTemplateVersion> Versions { get; set; } = [];
	}
}
