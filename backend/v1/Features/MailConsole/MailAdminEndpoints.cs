// ============================================================
//  MailAdminEndpoints.cs  —  /api/v1/mail/admin/*  (WeavoGo admins)
//  Mapped on their own group (see MailConsoleRegistration), not on
//  the shared /api/v1 group. Every endpoint declares its permission
//  with .RequireRbac(Administration, "MailConsole", action). A mail
//  JWT cannot open these routes: it fails the WeavoGo JWT check
//  (other issuer, key and audience), so RequireRbac answers 401.
//  Responses use the mail envelope { statusCode, message, data }.
//  Templates are added in phase 4.
// ============================================================

using Calcifer.Api.AuthHandler.Filters;
using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Features.MailConsole.Services;
using Calcifer.Api.Rbac.Enums;

namespace Calcifer.Api.Features.MailConsole
{
	public static class MailAdminEndpoints
	{
		public const string Resource = "MailConsole";

		public static RouteGroupBuilder MapMailAdminApis(this RouteGroupBuilder admin)
		{
			// ── Clients ──────────────────────────────────────────
			admin.MapGet("/clients", ListClients).RequireRbac(RbacModule.Administration, Resource, RbacAction.Read);
			admin.MapPost("/clients", IssueClient).RequireRbac(RbacModule.Administration, Resource, RbacAction.Create);
			admin.MapPut("/clients/{id}", UpdateClient).RequireRbac(RbacModule.Administration, Resource, RbacAction.Update);
			admin.MapDelete("/clients/{id}", RevokeClient).RequireRbac(RbacModule.Administration, Resource, RbacAction.Delete);
			admin.MapPost("/clients/{id}/rotate-token", RotateToken).RequireRbac(RbacModule.Administration, Resource, RbacAction.Update);
			admin.MapPost("/clients/{id}/end-sessions", EndSessions).RequireRbac(RbacModule.Administration, Resource, RbacAction.Update);

			// ── Delivery ─────────────────────────────────────────
			admin.MapGet("/delivery", GetDelivery).RequireRbac(RbacModule.Administration, Resource, RbacAction.Read);
			admin.MapGet("/delivery/profiles", ListProfiles).RequireRbac(RbacModule.Administration, Resource, RbacAction.Read);
			admin.MapPut("/delivery/profiles", SaveProfiles).RequireRbac(RbacModule.Administration, Resource, RbacAction.Update);

			return admin;
		}

		// ── Clients ──────────────────────────────────────────────

		private static async Task<IResult> ListClients(IMailClientService service, CancellationToken ct)
		{
			var clients = await service.ListAsync(ct);
			return MailResults.Ok(clients, $"{clients.Count} client(s).");
		}

		private static async Task<IResult> IssueClient(IssueClientRequest request, IMailClientService service, CancellationToken ct)
			=> MailResults.From(await service.IssueAsync(request, ct), StatusCodes.Status201Created, noStore: true);

		private static async Task<IResult> UpdateClient(string id, UpdateClientRequest request, IMailClientService service, CancellationToken ct)
			=> MailResults.From(await service.UpdateAsync(id, request, ct));

		private static async Task<IResult> RevokeClient(string id, IMailClientService service, CancellationToken ct)
			=> MailResults.From(await service.RevokeAsync(id, ct));

		private static async Task<IResult> RotateToken(string id, IMailClientService service, CancellationToken ct)
			=> MailResults.From(await service.RotateTokenAsync(id, ct), noStore: true);

		private static async Task<IResult> EndSessions(string id, IMailClientService service, CancellationToken ct)
			=> MailResults.From(await service.EndSessionsAsync(id, ct));

		// ── Delivery ─────────────────────────────────────────────

		private static IResult GetDelivery(IMailProfileService service)
			=> MailResults.Ok(service.GetDeliverySettings(), "Delivery settings.");

		private static async Task<IResult> ListProfiles(IMailProfileService service, CancellationToken ct)
		{
			var profiles = await service.ListAsync(ct);
			return MailResults.Ok(profiles, $"{profiles.Count} profile(s).");
		}

		private static async Task<IResult> SaveProfiles(List<MailProfileUpdate> profiles, IMailProfileService service, CancellationToken ct)
			=> MailResults.From(await service.SaveAllAsync(profiles, ct));
	}
}
