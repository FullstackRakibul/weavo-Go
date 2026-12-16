using Calcifer.Api.Features.MailConsole.Dtos;

namespace Calcifer.Api.Features.MailConsole.Services
{
	/// <summary>
	/// Database Mail profiles and delivery settings (admin side).
	/// JWT secrets are write-only: stored encrypted, never returned.
	/// </summary>
	public interface IMailProfileService
	{
		Task<List<MailProfileDto>> ListAsync(CancellationToken ct = default);

		/// <summary>
		/// Replaces the whole list. Leaving out jwtSecret keeps the stored one.
		/// Removing a profile that a live client uses is refused (409), naming the clients.
		/// </summary>
		Task<MailResult<List<MailProfileDto>>> SaveAllAsync(List<MailProfileUpdate>? profiles, CancellationToken ct = default);

		DeliverySettingsDto GetDeliverySettings();
	}
}
