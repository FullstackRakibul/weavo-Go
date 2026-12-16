// ============================================================
//  MailConsoleState.cs  —  is Mail Console usable on this server?
//  Built once at startup from the options and the key ring.
//  When it is not available, MailEnvelopeMiddleware answers every
//  /api/v1/mail request with 503 mail_unavailable. The reasons are
//  logged at startup and never sent to callers.
// ============================================================

using Calcifer.Api.Features.MailConsole.Security;
using Microsoft.Extensions.Options;

namespace Calcifer.Api.Features.MailConsole
{
	public class MailConsoleState
	{
		public bool Available { get; }

		public IReadOnlyList<string> Problems { get; }

		public MailConsoleState(IOptions<MailConsoleOptions> options, MailSecretProtector protector, ILogger<MailConsoleState> logger)
		{
			var problems = new List<string>(options.Value.Validate());
			if (!protector.Available && protector.Problem != null)
				problems.Add(protector.Problem);

			Problems = problems;
			Available = problems.Count == 0;

			foreach (var problem in problems)
				logger.LogError("Mail Console is unavailable: {Problem}", problem);
		}
	}
}
