// ============================================================
//  MailAttachment.cs  —  one file attached to a message
//  StoredPath: where the API wrote the file (share path).
//  SqlPath   : the same file as SQL Server sees it (local path).
//  The file is deleted some hours after a final state; DeletedAt
//  records that. Not audited.
// ============================================================

using System.ComponentModel.DataAnnotations;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailAttachment
	{
		[Key]
		public long Id { get; set; }

		public long MailMessageId { get; set; }
		public MailMessage MailMessage { get; set; } = null!;

		/// <summary>1-based order in the request.</summary>
		public int Position { get; set; }

		/// <summary>Cleaned original name, as the recipient sees it.</summary>
		[MaxLength(255)]
		public string FileName { get; set; } = string.Empty;

		public long SizeBytes { get; set; }

		[MaxLength(1000)]
		public string StoredPath { get; set; } = string.Empty;

		[MaxLength(1000)]
		public string SqlPath { get; set; } = string.Empty;

		public DateTime? DeletedAt { get; set; }
	}
}
