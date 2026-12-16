// ============================================================
//  MailConsoleOptions.cs  —  the "MailConsole" config section
//  Checked once at startup by MailConsoleState. A bad value does
//  not stop the API: the mail routes answer 503 mail_unavailable
//  and the rest of the API keeps working.
// ============================================================

namespace Calcifer.Api.Features.MailConsole
{
	public class MailConsoleOptions
	{
		public const string SectionName = "MailConsole";

		/// <summary>The only procedure names accepted for SendProcedure.</summary>
		public static readonly IReadOnlyList<string> AllowedSendProcedures = ["dbo.sp_send_dbmail", "msdb.dbo.sp_send_dbmail"];

		/// <summary>Called on CoreERP. See AllowedSendProcedures.</summary>
		public string SendProcedure { get; set; } = "dbo.sp_send_dbmail";

		/// <summary>
		/// Optional connection string name used only by DbMailRepository
		/// (e.g. a Windows-authentication connection for attachments).
		/// Empty = CoreERPDBContext.
		/// </summary>
		public string DispatchConnectionName { get; set; } = string.Empty;

		/// <summary>
		/// Folder for the mail-only Data Protection key ring. Required outside
		/// Development, and must be outside the site folder (publish deletes it).
		/// Development default: {ContentRoot}/App_Data/mail-keys.
		/// </summary>
		public string KeyRingPath { get; set; } = string.Empty;

		/// <summary>Wait before each retry. Its length + 1 is the maximum number of attempts.</summary>
		public int[] RetryDelaysSeconds { get; set; } = [30, 120, 600, 1800, 7200];

		public int StatusReadsPerMinute { get; set; } = 120;

		/// <summary>From this share of a limit, responses carry a mail_bombing warning.</summary>
		public int WarnAtPercent { get; set; } = 80;

		/// <summary>Days after a final state before a message body is cleared.</summary>
		public int BodyRetentionDays { get; set; } = 30;

		public MailAttachmentOptions Attachments { get; set; } = new();

		/// <summary>Returns every problem with these values; empty when valid.</summary>
		public IReadOnlyList<string> Validate()
		{
			var problems = new List<string>();

			if (!AllowedSendProcedures.Contains(SendProcedure, StringComparer.OrdinalIgnoreCase))
				problems.Add($"MailConsole:SendProcedure must be one of: {string.Join(", ", AllowedSendProcedures)}.");

			if (RetryDelaysSeconds is null || RetryDelaysSeconds.Length == 0 || RetryDelaysSeconds.Any(s => s < 1))
				problems.Add("MailConsole:RetryDelaysSeconds needs at least one value, each 1 or more.");

			if (StatusReadsPerMinute < 1)
				problems.Add("MailConsole:StatusReadsPerMinute must be 1 or more.");

			if (WarnAtPercent is < 1 or > 100)
				problems.Add("MailConsole:WarnAtPercent must be between 1 and 100.");

			if (BodyRetentionDays < 1)
				problems.Add("MailConsole:BodyRetentionDays must be 1 or more.");

			if (Attachments.Enabled && (string.IsNullOrWhiteSpace(Attachments.WritePath) || string.IsNullOrWhiteSpace(Attachments.SqlPath)))
				problems.Add("MailConsole:Attachments needs WritePath and SqlPath when Enabled is true.");

			return problems;
		}
	}

	public class MailAttachmentOptions
	{
		/// <summary>Off until a real test mail with a file has arrived.</summary>
		public bool Enabled { get; set; }

		/// <summary>Where the API writes files: a share on the SQL Server machine.</summary>
		public string WritePath { get; set; } = string.Empty;

		/// <summary>The same folder as SQL Server sees it (a local path).</summary>
		public string SqlPath { get; set; } = string.Empty;
	}
}
