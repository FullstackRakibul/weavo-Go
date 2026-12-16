// ============================================================
//  MailMessage.cs  —  one queued mail
//  Status: Queued → Forwarding → Accepted | Retrying | Failed.
//  The worker claims a row by setting Forwarding, a new LeaseId
//  and LeaseUntil; every later update filters by LeaseId.
//  Body is cleared (BodyPurgedAt set) some days after a final
//  state. Not audited: bodies and recipient lists must never be
//  copied to AuditLogs or the text logs.
// ============================================================

using System.ComponentModel.DataAnnotations;

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailMessage
	{
		[Key]
		public long Id { get; set; }

		/// <summary>Public ID, "msg_" + 24 characters.</summary>
		[MaxLength(40)]
		public string MessageId { get; set; } = string.Empty;

		public int MailClientId { get; set; }
		public MailClient MailClient { get; set; } = null!;

		[MaxLength(128)]
		public string ProfileName { get; set; } = string.Empty;

		/// <summary>';'-separated, as sp_send_dbmail takes it (varchar(max)).</summary>
		public string Recipients { get; set; } = string.Empty;

		public string? CopyRecipients { get; set; }

		/// <summary>The profile's AlwaysBcc first, then the request's bcc.</summary>
		public string? BlindCopyRecipients { get; set; }

		public int RecipientCount { get; set; }

		[MaxLength(255)]
		public string Subject { get; set; } = string.Empty;

		/// <summary>Final HTML. Null after the retention period.</summary>
		public string? Body { get; set; }

		public DateTime? BodyPurgedAt { get; set; }

		[MaxLength(100)]
		public string? TemplateKey { get; set; }

		public int? TemplateVersion { get; set; }

		public MailMessageStatus Status { get; set; } = MailMessageStatus.Queued;

		/// <summary>Claims so far. Each claim adds 1.</summary>
		public int Attempts { get; set; }

		public DateTime NextAttemptAt { get; set; } = DateTime.UtcNow;

		public Guid? LeaseId { get; set; }

		public DateTime? LeaseUntil { get; set; }

		[MaxLength(2000)]
		public string? LastError { get; set; }

		/// <summary>Database Mail's mailitem_id, from sp_send_dbmail.</summary>
		public int? MailItemId { get; set; }

		public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

		public DateTime? FinishedAt { get; set; }

		public ICollection<MailAttachment> Attachments { get; set; } = [];
	}
}
