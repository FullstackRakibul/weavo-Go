// ============================================================
//  MailClientEndpoints.cs  —  /api/v1/mail/*  (client systems)
//  Mapped on their own group, OUTSIDE the shared /api/v1 group:
//  callers have no WeavoGo login. They prove who they are with
//  X-Client-Id plus a token (session) or a secret and mail JWT
//  (send, status). A WeavoGo JWT is refused here: it has no kid
//  naming a mail profile, so it is jwt_invalid.
//  Headers are checked BEFORE the body is read.
//    POST /session         client → token → profile   (phase 3)
//    POST /session/close   client → JWT → secret       (phase 3)
//    POST /send            client → JWT → secret → profile → rate → mail   (phase 5)
//    GET  /messages/{id}   client → JWT → rate → message                   (phase 5)
// ============================================================

using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Http;
using Calcifer.Api.Features.MailConsole.Security;
using Calcifer.Api.Features.MailConsole.Services;

namespace Calcifer.Api.Features.MailConsole
{
	public static class MailClientEndpoints
	{
		public static RouteGroupBuilder MapMailClientApis(this RouteGroupBuilder mail)
		{
			mail.MapPost("/session", StartSession)
				.Accepts<SessionRequestBody>("application/json")
				.Produces<MailEnvelope<MailSessionDto>>()
				.Produces<MailEnvelope<MailErrorData>>(StatusCodes.Status401Unauthorized)
				.Produces<MailEnvelope<MailErrorData>>(StatusCodes.Status403Forbidden);

			mail.MapPost("/session/close", CloseSession)
				.Produces<MailEnvelope<object>>()
				.Produces<MailEnvelope<MailErrorData>>(StatusCodes.Status401Unauthorized);

			return mail;
		}

		/// <summary>Swagger only: the body is read by hand (see MailJsonBody).</summary>
		public record SessionRequestBody(string? Profile, int? LifetimeSeconds);

		private static async Task<IResult> StartSession(
			HttpContext http,
			IMailClientAuthenticator authenticator,
			IMailSessionService sessions,
			CancellationToken ct)
		{
			// 1. Headers: client → token.
			var caller = await authenticator.CheckForSessionAsync(MailCredentials.From(http.Request), ct);
			if (!caller.Success)
				return MailResults.From(caller);

			// 2. Body.
			var body = await MailJsonBody.ReadSessionAsync(http.Request, ct);
			if (!body.Success)
				return MailResults.From(body);

			// 3. Profile, lifetime, session. The answer holds the secret and JWT: never cached.
			return MailResults.From(await sessions.StartAsync(caller.Data!, body.Data!, ct), noStore: true);
		}

		/// <summary>Ends the JWT's session. 200 with data null, also when it was already closed. No body.</summary>
		private static async Task<IResult> CloseSession(
			HttpContext http,
			IMailClientAuthenticator authenticator,
			IMailSessionService sessions,
			CancellationToken ct)
		{
			var caller = await authenticator.CheckForCloseAsync(MailCredentials.From(http.Request), ct);
			if (!caller.Success)
				return MailResults.From(caller);

			return MailResults.From(await sessions.CloseAsync(caller.Data!, ct));
		}
	}
}
