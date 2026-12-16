// ============================================================
//  MailClientProfile.cs  —  profiles a client may send with
//  Composite key (MailClientId, MailProfileId).
// ============================================================

namespace Calcifer.Api.Features.MailConsole.Models
{
	public class MailClientProfile
	{
		public int MailClientId { get; set; }
		public MailClient MailClient { get; set; } = null!;

		public int MailProfileId { get; set; }
		public MailProfile MailProfile { get; set; } = null!;
	}
}
