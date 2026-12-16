// ============================================================
//  MailMessageStatus.cs  —  queue states, stored as text
// ============================================================

namespace Calcifer.Api.Features.MailConsole.Models
{
	public enum MailMessageStatus
	{
		Queued,
		Forwarding,
		Accepted,
		Retrying,
		Failed
	}
}
