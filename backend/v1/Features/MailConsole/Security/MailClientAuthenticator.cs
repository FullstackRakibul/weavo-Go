// ============================================================
//  MailClientAuthenticator.cs  —  who is calling a client route
//  Reads only headers, so every check runs before the body is
//  read. Stops at the first failure.
//    Session : client → token
//              (the profile is in the body; MailSessionService
//               checks it next)
//    Send    : client → JWT → secret → profile
//    Status  : client → JWT          (rate and message: phase 5)
//    Close   : client → JWT → secret (a closed session passes,
//              so closing twice answers 200)
//
//  JWT check:
//    - kid picks ONE profile; a missing or unknown kid is
//      jwt_invalid. Keys of other profiles are never tried.
//    - signature, HS256, issuer and audience, then lifetime:
//      jwt_expired only for an otherwise valid token.
//    - sub must equal X-Client-Id; the sid session must belong to
//      this client and profile.
//    - a session closed by the app or ended by an admin is
//      session_closed (except on close itself).
//  Profile check on send: the client must STILL have the JWT's
//  profile. An admin can remove it while a session runs.
//
//  Never logs the token, secret or JWT; failures are logged with
//  the error code and client ID only.
// ============================================================

using System.Text.RegularExpressions;
using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Features.MailConsole.Repositories;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Features.MailConsole.Security
{
	/// <summary>The credential headers of a client call.</summary>
	public record MailCredentials(string? ClientId, string? Token, string? Secret, string? BearerToken)
	{
		public const string ClientIdHeader = "X-Client-Id";
		public const string TokenHeader = "X-Client-Token";
		public const string SecretHeader = "X-Client-Secret";

		/// <summary>Reads the headers. A header sent more than once counts as missing.</summary>
		public static MailCredentials From(HttpRequest request)
		{
			static string? Single(HttpRequest r, string name)
				=> r.Headers.TryGetValue(name, out var values) && values.Count == 1 && !string.IsNullOrWhiteSpace(values[0])
					? values[0]!.Trim()
					: null;

			string? bearer = null;
			var authorization = Single(request, "Authorization");
			if (authorization != null && authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
				bearer = authorization["Bearer ".Length..].Trim();

			return new MailCredentials(
				Single(request, ClientIdHeader),
				Single(request, TokenHeader),
				Single(request, SecretHeader),
				string.IsNullOrEmpty(bearer) ? null : bearer);
		}
	}

	/// <summary>A checked caller. Profile and SessionId are set after a JWT check.</summary>
	public record MailCaller(
		int MailClientId,
		string ClientId,
		string DefaultProfile,
		IReadOnlyList<string> Profiles,
		int RatePerMinute,
		int RecipientsPerMinute,
		string? Profile = null,
		string? SessionId = null);

	public interface IMailClientAuthenticator
	{
		/// <summary>POST /session: client → token.</summary>
		Task<MailResult<MailCaller>> CheckForSessionAsync(MailCredentials credentials, CancellationToken ct = default);

		/// <summary>POST /send: client → JWT → secret → profile.</summary>
		Task<MailResult<MailCaller>> CheckForSendAsync(MailCredentials credentials, CancellationToken ct = default);

		/// <summary>GET /messages/{id}: client → JWT.</summary>
		Task<MailResult<MailCaller>> CheckForStatusAsync(MailCredentials credentials, CancellationToken ct = default);

		/// <summary>POST /session/close: client → JWT → secret. An already closed session passes.</summary>
		Task<MailResult<MailCaller>> CheckForCloseAsync(MailCredentials credentials, CancellationToken ct = default);
	}

	public sealed partial class MailClientAuthenticator : IMailClientAuthenticator
	{
		private const int MaxClientIdLength = 40;

		private readonly IMailClientRepository _clients;
		private readonly IMailProfileRepository _profiles;
		private readonly MailJwtService _jwt;
		private readonly MailSecretProtector _protector;
		private readonly ILogWriter _logger;

		public MailClientAuthenticator(
			IMailClientRepository clients,
			IMailProfileRepository profiles,
			MailJwtService jwt,
			MailSecretProtector protector,
			ILogWriter logger)
		{
			_clients = clients;
			_profiles = profiles;
			_jwt = jwt;
			_protector = protector;
			_logger = logger;
		}

		public async Task<MailResult<MailCaller>> CheckForSessionAsync(MailCredentials credentials, CancellationToken ct = default)
		{
			const string operation = "Mail session";

			var client = await CheckClientAsync(credentials, operation, ct);
			if (client.Error != null)
				return MailResult<MailCaller>.Fail(client.Error);

			var record = client.Record!;
			if (!MailSecretHasher.Verify(credentials.Token, record.TokenHash, record.TokenSalt))
				return await FailAsync(operation, credentials,
					Unauthorized(MailErrorCodes.TokenInvalid, "The client token does not match."));

			return MailResult<MailCaller>.Ok(ToCaller(record), "Client checked.");
		}

		public async Task<MailResult<MailCaller>> CheckForSendAsync(MailCredentials credentials, CancellationToken ct = default)
		{
			const string operation = "Mail send";

			var client = await CheckClientAsync(credentials, operation, ct);
			if (client.Error != null)
				return MailResult<MailCaller>.Fail(client.Error);

			var jwt = await CheckJwtAsync(client.Record!, credentials, operation, ct);
			if (jwt.Error != null)
				return MailResult<MailCaller>.Fail(jwt.Error);

			var session = jwt.Session!;
			if (!MailSecretHasher.Verify(credentials.Secret, session.SecretHash, session.SecretSalt))
				return await FailAsync(operation, credentials,
					Unauthorized(MailErrorCodes.SecretInvalid, "The secret does not belong to this JWT's session."));

			// The admin may have removed the profile from the client after the session started.
			var profile = jwt.Caller!.Profile!;
			if (!client.Record!.Profiles.Contains(profile, StringComparer.Ordinal))
				return await FailAsync(operation, credentials, MailError.Forbidden(MailErrorCodes.ProfileNotAllowed,
					$"Profile '{profile}' is no longer allowed for this client. Start a session with an allowed profile."));

			return MailResult<MailCaller>.Ok(jwt.Caller, "Client checked.");
		}

		public async Task<MailResult<MailCaller>> CheckForStatusAsync(MailCredentials credentials, CancellationToken ct = default)
		{
			const string operation = "Mail status";

			var client = await CheckClientAsync(credentials, operation, ct);
			if (client.Error != null)
				return MailResult<MailCaller>.Fail(client.Error);

			var jwt = await CheckJwtAsync(client.Record!, credentials, operation, ct);
			return jwt.Error != null
				? MailResult<MailCaller>.Fail(jwt.Error)
				: MailResult<MailCaller>.Ok(jwt.Caller!, "Client checked.");
		}

		public async Task<MailResult<MailCaller>> CheckForCloseAsync(MailCredentials credentials, CancellationToken ct = default)
		{
			const string operation = "Mail session close";

			var client = await CheckClientAsync(credentials, operation, ct);
			if (client.Error != null)
				return MailResult<MailCaller>.Fail(client.Error);

			var jwt = await CheckJwtAsync(client.Record!, credentials, operation, ct, allowClosed: true);
			if (jwt.Error != null)
				return MailResult<MailCaller>.Fail(jwt.Error);

			var session = jwt.Session!;
			if (!MailSecretHasher.Verify(credentials.Secret, session.SecretHash, session.SecretSalt))
				return await FailAsync(operation, credentials,
					Unauthorized(MailErrorCodes.SecretInvalid, "The secret does not belong to this JWT's session."));

			return MailResult<MailCaller>.Ok(jwt.Caller!, "Client checked.");
		}

		// ── Steps ────────────────────────────────────────────────

		private sealed record ClientStep(MailClientAuthRecord? Record, MailError? Error);

		private sealed record JwtStep(MailCaller? Caller, MailSession? Session, MailError? Error);

		/// <summary>Check 1: a live, enabled client with this exact ID.</summary>
		private async Task<ClientStep> CheckClientAsync(MailCredentials credentials, string operation, CancellationToken ct)
		{
			var clientId = credentials.ClientId;
			MailClientAuthRecord? record = null;

			if (clientId != null && clientId.Length <= MaxClientIdLength)
				record = await _clients.GetAuthRecordAsync(clientId, ct);

			if (record is { Enabled: true })
				return new ClientStep(record, null);

			var error = Unauthorized(MailErrorCodes.ClientUnknown, "Unknown or disabled client.");
			await LogFailureAsync(operation, credentials, error);
			return new ClientStep(null, error);
		}

		/// <summary>Check 2: the JWT, then its session.</summary>
		private async Task<JwtStep> CheckJwtAsync(MailClientAuthRecord client, MailCredentials credentials, string operation,
			CancellationToken ct, bool allowClosed = false)
		{
			async Task<JwtStep> Fail(MailError error)
			{
				await LogFailureAsync(operation, credentials, error);
				return new JwtStep(null, null, error);
			}

			static MailError Invalid(string message) => Unauthorized(MailErrorCodes.JwtInvalid, message);

			if (credentials.BearerToken == null)
				return await Fail(Invalid("Missing Authorization: Bearer <JWT>."));

			// Read kid and alg without trusting them, to pick the one profile to check against.
			var header = _jwt.ReadHeader(credentials.BearerToken);
			if (header == null)
				return await Fail(Invalid("Not a signed JWT."));

			if (!string.Equals(header.Algorithm, MailJwtService.Algorithm, StringComparison.Ordinal))
				return await Fail(Invalid("The JWT must be signed with HS256."));

			if (header.KeyId == null)
				return await Fail(Invalid("The JWT has no kid. It must name the profile."));

			var profile = await _profiles.GetByNameAsync(header.KeyId, ct);
			if (profile == null)
				return await Fail(Invalid("The JWT names no known profile in kid."));

			if (!_protector.TryUnprotect(profile.JwtSecretEncrypted, out var jwtSecret))
				return await Fail(await SecretUnreadableAsync(profile.ProfileName));

			var now = DateTime.UtcNow;
			var check = await _jwt.ValidateAsync(credentials.BearerToken, profile.ProfileName, profile.JwtIssuer, jwtSecret, now);
			switch (check.Outcome)
			{
				case MailJwtOutcome.Expired:
					return await Fail(Unauthorized(MailErrorCodes.JwtExpired, check.Reason));
				case MailJwtOutcome.Invalid:
					return await Fail(Invalid(check.Reason));
			}

			var claims = check.Claims!;
			if (!string.Equals(claims.Subject, client.ClientId, StringComparison.Ordinal))
				return await Fail(Invalid("This JWT belongs to another client."));

			var session = await _clients.GetSessionAsync(claims.SessionId, ct);
			if (session == null
				|| session.MailClientId != client.Id
				|| !string.Equals(session.ProfileName, claims.Profile, StringComparison.Ordinal))
				return await Fail(Invalid("The JWT's session does not exist for this client."));

			// Closed by the app (POST /session/close) or ended by an admin (end-sessions, new profile key).
			if (session.EndedAt != null && !allowClosed)
				return await Fail(Unauthorized(MailErrorCodes.SessionClosed,
					"This session is closed. Start a new session."));

			if (now > session.ExpiresAt + MailJwtService.ClockSkew)
				return await Fail(Unauthorized(MailErrorCodes.JwtExpired, "The JWT has expired. Start a new session."));

			var caller = ToCaller(client) with { Profile = claims.Profile, SessionId = claims.SessionId };
			return new JwtStep(caller, session, null);
		}

		// ── Helpers ──────────────────────────────────────────────

		private static MailCaller ToCaller(MailClientAuthRecord record) => new(
			record.Id,
			record.ClientId,
			record.DefaultProfile,
			record.Profiles,
			record.RatePerMinute,
			record.RecipientsPerMinute);

		private static MailError Unauthorized(string code, string message)
			=> new(StatusCodes.Status401Unauthorized, code, message);

		/// <summary>A server problem, not the caller's: 503, and an error in the log.</summary>
		private async Task<MailError> SecretUnreadableAsync(string profileName)
		{
			await _logger.LogErrorAsync(
				$"The JWT secret of mail profile '{profileName}' is missing or cannot be decrypted. Enter it again in Delivery.");

			return new MailError(StatusCodes.Status503ServiceUnavailable, MailErrorCodes.MailUnavailable,
				$"Profile '{profileName}' cannot be used right now. An administrator must enter its JWT secret again.");
		}

		private async Task<MailResult<MailCaller>> FailAsync(string operation, MailCredentials credentials, MailError error)
		{
			await LogFailureAsync(operation, credentials, error);
			return MailResult<MailCaller>.Fail(error);
		}

		// Code and client ID only. The client ID is echoed only when it looks like one.
		private Task LogFailureAsync(string operation, MailCredentials credentials, MailError error)
		{
			var clientId = credentials.ClientId != null && ClientIdPattern().IsMatch(credentials.ClientId)
				? credentials.ClientId
				: "(none or not a client ID)";

			return _logger.LogValidationAsync(operation, error.Code, $"ClientId: {clientId}");
		}

		[GeneratedRegex("^[A-Za-z0-9_]{1,40}$")]
		private static partial Regex ClientIdPattern();
	}
}
