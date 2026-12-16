using Calcifer.Api.AuthHandler.Configuration;
using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Features.MailConsole.Repositories;
using Calcifer.Api.Features.MailConsole.Security;
using Calcifer.Api.Helper.LogWriter;
using Microsoft.Extensions.Options;

namespace Calcifer.Api.Features.MailConsole.Services
{
	public class MailProfileService : IMailProfileService
	{
		private const string Module = "MailConsole.Profile";

		private const int MinSecretLength = 32;
		private const int MaxSecretLength = 512;
		private const int MinLifetimeSeconds = 60;
		private const int MaxLifetimeSeconds = 86_400;

		private readonly IMailProfileRepository _profiles;
		private readonly MailSecretProtector _protector;
		private readonly MailConsoleOptions _options;
		private readonly JwtSettings _calciferJwt;
		private readonly ILogWriter _logger;

		public MailProfileService(
			IMailProfileRepository profiles,
			MailSecretProtector protector,
			IOptions<MailConsoleOptions> options,
			IOptions<JwtSettings> calciferJwt,
			ILogWriter logger)
		{
			_profiles = profiles;
			_protector = protector;
			_options = options.Value;
			_calciferJwt = calciferJwt.Value;
			_logger = logger;
		}

		public Task<List<MailProfileDto>> ListAsync(CancellationToken ct = default)
			=> _profiles.ListAsync(ct);

		public DeliverySettingsDto GetDeliverySettings()
			=> new(_options.RetryDelaysSeconds, _options.Attachments.Enabled);

		public async Task<MailResult<List<MailProfileDto>>> SaveAllAsync(List<MailProfileUpdate>? profiles, CancellationToken ct = default)
		{
			if (profiles == null)
				return MailResult<List<MailProfileDto>>.Fail(MailError.Validation("profiles", "Send a JSON array of profiles."));

			var existing = await _profiles.GetAllTrackedAsync(ct);
			var byName = existing.ToDictionary(p => p.ProfileName, StringComparer.OrdinalIgnoreCase);

			var errors = new FieldErrors();
			var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
			var accepted = new List<(MailProfileUpdate Item, string Name, string AlwaysBcc, MailProfile? Existing)>();

			for (var i = 0; i < profiles.Count; i++)
			{
				var item = profiles[i];
				var at = $"[{i}]";

				if (item == null)
				{
					errors.Add(at, "Each entry must be a profile object.");
					continue;
				}

				var name = item.ProfileName?.Trim() ?? string.Empty;
				if (name.Length == 0) errors.Add($"{at}.profileName", "Profile name is required.");
				else if (name.Length > 128) errors.Add($"{at}.profileName", "Profile name can be at most 128 characters.");
				else if (name.IndexOfAny([';', ',', '\r', '\n']) >= 0) errors.Add($"{at}.profileName", "Profile name cannot contain ';', ',' or line breaks.");
				else if (!seen.Add(name)) errors.Add($"{at}.profileName", $"'{name}' appears more than once.");

				byName.TryGetValue(name, out var current);

				var usedFor = item.UsedFor?.Trim() ?? string.Empty;
				if (usedFor.Length > 400) errors.Add($"{at}.usedFor", "Can be at most 400 characters.");

				var bccList = MailAddressRules.SplitList(item.AlwaysBcc);
				var badBcc = MailAddressRules.Invalid(bccList);
				var alwaysBcc = MailAddressRules.Join(bccList) ?? string.Empty;
				if (badBcc.Count > 0) errors.Add($"{at}.alwaysBcc", $"Not a valid address: {string.Join(", ", badBcc)}.");
				else if (alwaysBcc.Length > 4000) errors.Add($"{at}.alwaysBcc", "Can be at most 4000 characters.");

				var issuer = item.JwtIssuer?.Trim() ?? string.Empty;
				if (issuer.Length == 0) errors.Add($"{at}.jwtIssuer", "JWT issuer is required.");
				else if (issuer.Length > 200) errors.Add($"{at}.jwtIssuer", "Can be at most 200 characters.");
				else if (issuer.Equals(_calciferJwt.Issuer, StringComparison.OrdinalIgnoreCase))
					errors.Add($"{at}.jwtIssuer", "Use an issuer different from the WeavoGo login issuer.");

				// The secret is never trimmed or logged.
				if (item.JwtSecret != null)
				{
					if (item.JwtSecret.Length < MinSecretLength) errors.Add($"{at}.jwtSecret", $"Must be at least {MinSecretLength} characters.");
					else if (item.JwtSecret.Length > MaxSecretLength) errors.Add($"{at}.jwtSecret", $"Can be at most {MaxSecretLength} characters.");
				}
				else if (current?.JwtSecretEncrypted == null)
				{
					errors.Add($"{at}.jwtSecret", $"A JWT secret of at least {MinSecretLength} characters is required.");
				}

				var defaultLifetime = item.DefaultLifetimeSeconds;
				var maxLifetime = item.MaxLifetimeSeconds;
				if (defaultLifetime is null || defaultLifetime < MinLifetimeSeconds)
					errors.Add($"{at}.defaultLifetimeSeconds", $"Must be at least {MinLifetimeSeconds}.");
				if (maxLifetime is null || maxLifetime > MaxLifetimeSeconds)
					errors.Add($"{at}.maxLifetimeSeconds", $"Must be at most {MaxLifetimeSeconds}.");
				else if (defaultLifetime is int d && maxLifetime < d)
					errors.Add($"{at}.maxLifetimeSeconds", "Must be at least the default lifetime.");

				accepted.Add((item, name, alwaysBcc, current));
			}

			if (errors.Any)
			{
				await _logger.LogValidationAsync("Save mail profiles", "Invalid request", errors.Summary());
				return MailResult<List<MailProfileDto>>.Fail(errors.ToError());
			}

			// Profiles left out of the list are removed — unless a live client uses them.
			var removed = existing.Where(p => !seen.Contains(p.ProfileName)).ToList();
			var inUse = await _profiles.ClientsUsingAsync(removed.Select(p => p.Id).ToList(), ct);
			if (inUse.Count > 0)
			{
				var detail = string.Join("; ", removed
					.Where(p => inUse.ContainsKey(p.Id))
					.Select(p => $"'{p.ProfileName}' is used by {string.Join(", ", inUse[p.Id])}"));

				return MailResult<List<MailProfileDto>>.Fail(MailError.Conflict(MailErrorCodes.ProfileInUse,
					$"Remove these profiles from their clients first. {detail}."));
			}

			// A new secret or issuer invalidates the profile's running JWTs at once
			// (each JWT check uses the current values). Their sessions are ended below,
			// so the clients' active-session counts stay true.
			var rekeyed = new List<string>();

			foreach (var (item, name, alwaysBcc, current) in accepted)
			{
				var profile = current ?? new MailProfile { ProfileName = name };
				if (current != null
					&& (item.JwtSecret != null || !string.Equals(current.JwtIssuer, item.JwtIssuer!.Trim(), StringComparison.Ordinal)))
					rekeyed.Add(current.ProfileName);

				profile.UsedFor = item.UsedFor?.Trim() ?? string.Empty;
				profile.AlwaysBcc = alwaysBcc;
				profile.JwtIssuer = item.JwtIssuer!.Trim();
				profile.DefaultLifetimeSeconds = item.DefaultLifetimeSeconds!.Value;
				profile.MaxLifetimeSeconds = item.MaxLifetimeSeconds!.Value;
				if (item.JwtSecret != null)
					profile.JwtSecretEncrypted = _protector.Protect(item.JwtSecret);

				if (current == null)
					await _profiles.AddAsync(profile, ct);
			}

			foreach (var profile in removed)
				_profiles.Remove(profile); // soft delete

			await _profiles.SaveChangesAsync(ct);

			// After the save: the JWTs no longer pass from this point, whatever happens here.
			var ended = await _profiles.EndSessionsAsync(
				rekeyed.Concat(removed.Select(p => p.ProfileName)).ToList(), DateTime.UtcNow, ct);

			// Names only; never secrets.
			await _logger.LogActionAsync("Save mail profiles", Module,
				$"Profiles: {string.Join(";", accepted.Select(a => a.Name))}; Removed: {string.Join(";", removed.Select(p => p.ProfileName))}; "
				+ $"New key or issuer: {string.Join(";", rekeyed)}; Sessions ended: {ended}");

			return MailResult<List<MailProfileDto>>.Ok(await _profiles.ListAsync(ct), "Profiles saved.");
		}
	}
}
