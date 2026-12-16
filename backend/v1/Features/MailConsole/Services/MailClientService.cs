using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Features.MailConsole.Repositories;
using Calcifer.Api.Features.MailConsole.Security;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Features.MailConsole.Services
{
	public class MailClientService : IMailClientService
	{
		private const string Module = "MailConsole.Client";

		/// <summary>LastError of messages failed by a disable or revoke.</summary>
		public const string ClientDisabledError = "The client was disabled.";

		private const int DefaultRatePerMinute = 60;
		private const int DefaultRecipientsPerMinute = 500;
		private const int MaxRate = 100_000;

		private readonly IMailClientRepository _clients;
		private readonly IMailProfileRepository _profiles;
		private readonly ILogWriter _logger;

		public MailClientService(IMailClientRepository clients, IMailProfileRepository profiles, ILogWriter logger)
		{
			_clients = clients;
			_profiles = profiles;
			_logger = logger;
		}

		public Task<List<MailClientDto>> ListAsync(CancellationToken ct = default)
			=> _clients.ListAsync(DateTime.UtcNow, ct);

		public async Task<MailResult<IssuedCredentialsDto>> IssueAsync(IssueClientRequest request, CancellationToken ct = default)
		{
			var errors = new FieldErrors();

			var name = request.Name?.Trim() ?? string.Empty;
			var team = request.Team?.Trim() ?? string.Empty;
			ValidateName(name, errors);
			ValidateTeam(team, errors);

			var rate = request.RatePerMinute ?? DefaultRatePerMinute;
			var recipientsRate = request.RecipientsPerMinute ?? DefaultRecipientsPerMinute;
			ValidateRate("ratePerMinute", rate, errors);
			ValidateRate("recipientsPerMinute", recipientsRate, errors);

			var (profiles, defaultProfile) = await ResolveProfilesAsync(request.Profiles, request.DefaultProfile, errors, ct);

			if (errors.Any)
			{
				await _logger.LogValidationAsync("Issue mail client", "Invalid request", errors.Summary());
				return MailResult<IssuedCredentialsDto>.Fail(errors.ToError());
			}

			var clientId = await NewUnusedClientIdAsync(ct);
			var token = MailSecretHasher.NewToken();
			var (hash, salt) = MailSecretHasher.Hash(token);

			var client = new MailClient
			{
				ClientId = clientId,
				Name = name,
				Team = team,
				Enabled = true,
				TokenHash = hash,
				TokenSalt = salt,
				TokenLast4 = MailSecretHasher.Last4(token),
				DefaultProfile = defaultProfile!.ProfileName,
				RatePerMinute = rate,
				RecipientsPerMinute = recipientsRate,
				Profiles = profiles.Select(p => new MailClientProfile { MailProfileId = p.Id }).ToList()
			};

			await _clients.AddAsync(client, ct);
			await _clients.SaveChangesAsync(ct);

			// Never log the token.
			await _logger.LogActionAsync("Issue mail client", Module,
				$"ClientId: {clientId}, Name: {name}, Profiles: {string.Join(";", profiles.Select(p => p.ProfileName))}");

			return MailResult<IssuedCredentialsDto>.Ok(new IssuedCredentialsDto(clientId, token),
				"Client issued. Copy the token now: it is not shown again.");
		}

		public async Task<MailResult<MailClientDto>> UpdateAsync(string clientId, UpdateClientRequest request, CancellationToken ct = default)
		{
			var client = await _clients.GetByClientIdAsync(clientId, includeProfiles: true, ct);
			if (client == null)
				return MailResult<MailClientDto>.Fail(ClientNotFound());

			var errors = new FieldErrors();

			string? name = null, team = null;
			if (request.Name != null) ValidateName(name = request.Name.Trim(), errors);
			if (request.Team != null) ValidateTeam(team = request.Team.Trim(), errors);
			if (request.RatePerMinute is int rate) ValidateRate("ratePerMinute", rate, errors);
			if (request.RecipientsPerMinute is int recipientsRate) ValidateRate("recipientsPerMinute", recipientsRate, errors);

			// Profiles: the new list when given, else the current one. The default must be in it.
			List<MailProfile>? newProfiles = null;
			MailProfile? newDefault = null;
			if (request.Profiles != null)
			{
				(newProfiles, newDefault) = await ResolveProfilesAsync(
					request.Profiles, request.DefaultProfile ?? client.DefaultProfile, errors, ct);
			}
			else if (request.DefaultProfile != null)
			{
				newDefault = client.Profiles
					.Select(p => p.MailProfile)
					.FirstOrDefault(p => p.ProfileName.Equals(request.DefaultProfile.Trim(), StringComparison.OrdinalIgnoreCase));
				if (newDefault == null)
					errors.Add("defaultProfile", "The default profile must be one of the client's profiles.");
			}

			if (errors.Any)
			{
				await _logger.LogValidationAsync("Update mail client", "Invalid request", $"ClientId: {clientId}; {errors.Summary()}");
				return MailResult<MailClientDto>.Fail(errors.ToError());
			}

			if (name != null) client.Name = name;
			if (team != null) client.Team = team;
			if (request.RatePerMinute is int r) client.RatePerMinute = r;
			if (request.RecipientsPerMinute is int rr) client.RecipientsPerMinute = rr;
			if (newDefault != null) client.DefaultProfile = newDefault.ProfileName;

			if (newProfiles != null)
			{
				var wanted = newProfiles.Select(p => p.Id).ToHashSet();
				_clients.RemoveProfileLinks(client.Profiles.Where(l => !wanted.Contains(l.MailProfileId)).ToList());

				var current = client.Profiles.Select(l => l.MailProfileId).ToHashSet();
				foreach (var profile in newProfiles.Where(p => !current.Contains(p.Id)))
					client.Profiles.Add(new MailClientProfile { MailClientId = client.Id, MailProfileId = profile.Id });
			}

			var disabling = client.Enabled && request.Enabled == false;
			if (request.Enabled is bool enabled) client.Enabled = enabled;

			var message = "Client updated.";
			if (disabling)
			{
				var (ended, failed) = await SaveAndStopAsync(client, ct);
				message = $"Client disabled. {ended} session(s) ended; {failed} waiting message(s) failed.";
			}
			else
			{
				await _clients.SaveChangesAsync(ct);
			}

			await _logger.LogActionAsync("Update mail client", Module, $"ClientId: {clientId}. {message}");

			var dto = await _clients.GetDtoAsync(clientId, DateTime.UtcNow, ct);
			return MailResult<MailClientDto>.Ok(dto!, message);
		}

		public async Task<MailResult<object>> RevokeAsync(string clientId, CancellationToken ct = default)
		{
			var client = await _clients.GetByClientIdAsync(clientId, includeProfiles: false, ct);
			if (client == null)
				return MailResult<object>.Fail(ClientNotFound());

			client.Enabled = false;
			_clients.Remove(client); // soft delete: old messages keep their owner

			var (ended, failed) = await SaveAndStopAsync(client, ct);
			var message = $"Client revoked. {ended} session(s) ended; {failed} waiting message(s) failed.";

			await _logger.LogActionAsync("Revoke mail client", Module, $"ClientId: {clientId}. {message}");
			return new MailResult<object>(true, message, null);
		}

		public async Task<MailResult<IssuedCredentialsDto>> RotateTokenAsync(string clientId, CancellationToken ct = default)
		{
			var client = await _clients.GetByClientIdAsync(clientId, includeProfiles: false, ct);
			if (client == null)
				return MailResult<IssuedCredentialsDto>.Fail(ClientNotFound());

			var token = MailSecretHasher.NewToken();
			var (hash, salt) = MailSecretHasher.Hash(token);
			client.TokenHash = hash;
			client.TokenSalt = salt;
			client.TokenLast4 = MailSecretHasher.Last4(token);

			await _clients.SaveChangesAsync(ct);

			// Never log the token.
			await _logger.LogActionAsync("Rotate mail client token", Module, $"ClientId: {clientId}");

			return MailResult<IssuedCredentialsDto>.Ok(new IssuedCredentialsDto(clientId, token),
				"Token rotated. Copy it now: it is not shown again. Running sessions continue.");
		}

		public async Task<MailResult<EndSessionsResultDto>> EndSessionsAsync(string clientId, CancellationToken ct = default)
		{
			var client = await _clients.GetByClientIdAsync(clientId, includeProfiles: false, ct);
			if (client == null)
				return MailResult<EndSessionsResultDto>.Fail(ClientNotFound());

			var ended = await _clients.EndSessionsAsync(client.Id, DateTime.UtcNow, ct);

			await _logger.LogActionAsync("End mail client sessions", Module, $"ClientId: {clientId}, Ended: {ended}");
			return MailResult<EndSessionsResultDto>.Ok(new EndSessionsResultDto(ended), $"{ended} session(s) ended.");
		}

		// ── Helpers ──────────────────────────────────────────────

		/// <summary>
		/// Saves the client and, in the same transaction, ends its sessions and
		/// fails its Queued and Retrying messages. A message already being sent
		/// (Forwarding) cannot be stopped.
		/// </summary>
		private async Task<(int Ended, int Failed)> SaveAndStopAsync(MailClient client, CancellationToken ct)
		{
			var now = DateTime.UtcNow;

			await using var transaction = await _clients.BeginTransactionAsync(ct);
			await _clients.SaveChangesAsync(ct);
			var ended = await _clients.EndSessionsAsync(client.Id, now, ct);
			var failed = await _clients.FailWaitingMessagesAsync(client.Id, ClientDisabledError, now, ct);
			await transaction.CommitAsync(ct);

			return (ended, failed);
		}

		/// <summary>
		/// Checks the profile list and the default. Adds field errors; returns the
		/// profiles found and the default profile (null when invalid).
		/// </summary>
		private async Task<(List<MailProfile> Profiles, MailProfile? Default)> ResolveProfilesAsync(
			List<string>? requested, string? requestedDefault, FieldErrors errors, CancellationToken ct)
		{
			var names = (requested ?? [])
				.Where(n => !string.IsNullOrWhiteSpace(n))
				.Select(n => n.Trim())
				.Distinct(StringComparer.OrdinalIgnoreCase)
				.ToList();

			if (names.Count == 0)
			{
				errors.Add("profiles", "Choose at least one profile.");
				return ([], null);
			}

			var found = await _profiles.GetByNamesAsync(names, ct);
			var unknown = names.Where(n => !found.Any(p => p.ProfileName.Equals(n, StringComparison.OrdinalIgnoreCase))).ToList();
			if (unknown.Count > 0)
				errors.Add("profiles", $"Unknown profile: {string.Join(", ", unknown)}.");

			var defaultName = requestedDefault?.Trim();
			MailProfile? defaultProfile = null;
			if (string.IsNullOrEmpty(defaultName))
				errors.Add("defaultProfile", "Choose a default profile.");
			else
			{
				defaultProfile = found.FirstOrDefault(p => p.ProfileName.Equals(defaultName, StringComparison.OrdinalIgnoreCase));
				if (defaultProfile == null)
					errors.Add("defaultProfile", "The default profile must be one of the client's profiles.");
			}

			return (found, defaultProfile);
		}

		private async Task<string> NewUnusedClientIdAsync(CancellationToken ct)
		{
			// 62^10 values: a clash is very unlikely, but a revoked ID is never reused.
			for (var attempt = 0; attempt < 5; attempt++)
			{
				var candidate = MailSecretHasher.NewClientId();
				if (!await _clients.ClientIdUsedAsync(candidate, ct))
					return candidate;
			}

			throw new InvalidOperationException("Could not generate an unused mail client ID.");
		}

		private static void ValidateName(string name, FieldErrors errors)
		{
			if (name.Length == 0) errors.Add("name", "Name is required.");
			else if (name.Length > 200) errors.Add("name", "Name can be at most 200 characters.");
		}

		private static void ValidateTeam(string team, FieldErrors errors)
		{
			if (team.Length > 200) errors.Add("team", "Team can be at most 200 characters.");
		}

		private static void ValidateRate(string field, int value, FieldErrors errors)
		{
			if (value < 1 || value > MaxRate)
				errors.Add(field, $"Must be between 1 and {MaxRate}.");
		}

		private static MailError ClientNotFound()
			=> MailError.NotFound(MailErrorCodes.ClientNotFound, "Client not found.");
	}
}
