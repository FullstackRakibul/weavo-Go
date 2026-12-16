using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Features.MailConsole.Repositories;
using Calcifer.Api.Features.MailConsole.Security;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Features.MailConsole.Services
{
	public class MailSessionService : IMailSessionService
	{
		private const string Module = "MailConsole.Session";

		/// <summary>Shortest session, whatever was asked.</summary>
		public const int MinLifetimeSeconds = 60;

		private readonly IMailClientRepository _clients;
		private readonly IMailProfileRepository _profiles;
		private readonly MailJwtService _jwt;
		private readonly MailSecretProtector _protector;
		private readonly ILogWriter _logger;

		public MailSessionService(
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

		public async Task<MailResult<MailSessionDto>> StartAsync(MailCaller caller, SessionRequest request, CancellationToken ct = default)
		{
			// ── Profile: the one asked for, or the client's default ──
			var asked = string.IsNullOrWhiteSpace(request.Profile) ? caller.DefaultProfile : request.Profile.Trim();

			// Names are matched like the database does (ignoring case); the JWT carries the stored name.
			var allowed = caller.Profiles.FirstOrDefault(p => string.Equals(p, asked, StringComparison.OrdinalIgnoreCase));
			var profile = allowed == null ? null : await _profiles.GetByNameAsync(allowed, ct);
			if (profile == null)
			{
				await _logger.LogValidationAsync("Mail session", MailErrorCodes.ProfileNotAllowed, $"ClientId: {caller.ClientId}");
				return MailResult<MailSessionDto>.Fail(MailError.Forbidden(MailErrorCodes.ProfileNotAllowed,
					$"Profile '{asked}' is not allowed for this client."));
			}

			// ── Lifetime: smaller of the request and the profile's maximum; at least 60 s ──
			if (request.LifetimeGiven && (request.LifetimeSeconds is not int wanted || wanted < 1))
				return MailResult<MailSessionDto>.Fail(MailError.Validation(
					new Dictionary<string, string[]> { ["lifetimeSeconds"] = ["Whole number of seconds."] },
					"The session request is not valid."));

			var requested = request.LifetimeSeconds ?? profile.DefaultLifetimeSeconds;
			var granted = Math.Max(MinLifetimeSeconds, Math.Min(requested, profile.MaxLifetimeSeconds));

			if (!_protector.TryUnprotect(profile.JwtSecretEncrypted, out var jwtSecret))
			{
				await _logger.LogErrorAsync(
					$"The JWT secret of mail profile '{profile.ProfileName}' is missing or cannot be decrypted. Enter it again in Delivery.");
				return MailResult<MailSessionDto>.Fail(new MailError(StatusCodes.Status503ServiceUnavailable,
					MailErrorCodes.MailUnavailable,
					$"Profile '{profile.ProfileName}' cannot be used right now. An administrator must enter its JWT secret again."));
			}

			// ── Session row, then the JWT ──
			// Whole seconds, so the stored expiry equals the JWT's exp.
			var now = DateTime.UtcNow;
			var issuedAt = new DateTime(now.Ticks - now.Ticks % TimeSpan.TicksPerSecond, DateTimeKind.Utc);
			var expiresAt = issuedAt.AddSeconds(granted);

			var secret = MailSecretHasher.NewSecret();
			var (hash, salt) = MailSecretHasher.Hash(secret);

			var session = new MailSession
			{
				SessionId = MailSecretHasher.NewSessionId(),
				MailClientId = caller.MailClientId,
				ProfileName = profile.ProfileName,
				SecretHash = hash,
				SecretSalt = salt,
				CreatedAt = issuedAt,
				ExpiresAt = expiresAt
			};

			await _clients.AddSessionAsync(session, ct);
			await _clients.SaveChangesAsync(ct);

			var accessToken = _jwt.Create(profile.ProfileName, profile.JwtIssuer, jwtSecret,
				caller.ClientId, session.SessionId, issuedAt, expiresAt);

			// Never log the secret, the JWT or the session ID (it is inside the JWT).
			await _logger.LogActionAsync("Start mail session", Module,
				$"ClientId: {caller.ClientId}, Profile: {profile.ProfileName}, LifetimeSeconds: {granted}");

			var capped = request.LifetimeSeconds is int value && value != granted;
			return MailResult<MailSessionDto>.Ok(
				new MailSessionDto(secret, accessToken, "Bearer", profile.ProfileName, granted, expiresAt),
				capped
					? $"Session started. Lifetime set to {granted} s by profile {profile.ProfileName}."
					: "Session started.");
		}

		public async Task<MailResult<object?>> CloseAsync(MailCaller caller, CancellationToken ct = default)
		{
			var closed = await _clients.CloseSessionAsync(caller.MailClientId, caller.SessionId!, DateTime.UtcNow, ct);

			if (closed == 0)
				return MailResult<object?>.Ok(null, "The session was already closed.");

			// The session ID is inside the JWT: not logged.
			await _logger.LogActionAsync("Close mail session", Module,
				$"ClientId: {caller.ClientId}, Profile: {caller.Profile}");

			return MailResult<object?>.Ok(null, "Session closed. Mail already queued is still sent.");
		}
	}
}
