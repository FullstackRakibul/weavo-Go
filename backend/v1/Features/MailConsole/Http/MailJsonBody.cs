// ============================================================
//  MailJsonBody.cs  —  reads a client route's JSON body by hand
//  Client routes check headers BEFORE reading the body, so the
//  body is not bound by minimal APIs (binding runs before the
//  handler). Field errors use the request's field names.
//  No body at all is allowed where every field is optional.
// ============================================================

using System.Text.Json;
using Calcifer.Api.Features.MailConsole.Dtos;

namespace Calcifer.Api.Features.MailConsole.Http
{
	public static class MailJsonBody
	{
		private const int MaxSessionBodyBytes = 16 * 1024;

		private static readonly JsonDocumentOptions DocumentOptions = new() { MaxDepth = 16 };

		/// <summary>Body of POST /session: { profile?, lifetimeSeconds? }.</summary>
		public static async Task<MailResult<SessionRequest>> ReadSessionAsync(HttpRequest request, CancellationToken ct = default)
		{
			var hasBody = request.ContentLength > 0
				|| (request.ContentLength == null && request.Headers.TransferEncoding.Count > 0);
			if (!hasBody)
				return MailResult<SessionRequest>.Ok(SessionRequest.Empty, "No body.");

			if (!request.HasJsonContentType())
				return MailResult<SessionRequest>.Fail(new MailError(StatusCodes.Status415UnsupportedMediaType,
					MailErrorCodes.UnsupportedMediaType, "Send the body as application/json."));

			if (request.ContentLength > MaxSessionBodyBytes)
				return MailResult<SessionRequest>.Fail(new MailError(StatusCodes.Status413PayloadTooLarge,
					MailErrorCodes.Validation, "The session request is too large."));

			JsonDocument document;
			try
			{
				document = await JsonDocument.ParseAsync(request.Body, DocumentOptions, ct);
			}
			catch (JsonException)
			{
				return MailResult<SessionRequest>.Fail(new MailError(StatusCodes.Status400BadRequest,
					MailErrorCodes.Validation, "The request body could not be read. Send valid JSON."));
			}

			using (document)
			{
				var root = document.RootElement;
				if (root.ValueKind != JsonValueKind.Object)
					return MailResult<SessionRequest>.Fail(MailError.Validation("body", "Send a JSON object."));

				var errors = new Dictionary<string, string[]>();
				string? profile = null;
				var lifetimeGiven = false;
				int? lifetime = null;

				foreach (var property in root.EnumerateObject())
				{
					// Field names as the frontend writes them; JSON is case-sensitive here.
					switch (property.Name)
					{
						case "profile":
							if (property.Value.ValueKind == JsonValueKind.String)
								profile = property.Value.GetString();
							else if (property.Value.ValueKind != JsonValueKind.Null)
								errors["profile"] = ["Must be a profile name."];
							break;

						case "lifetimeSeconds":
							if (property.Value.ValueKind == JsonValueKind.Null)
								break;
							lifetimeGiven = true;
							if (property.Value.ValueKind == JsonValueKind.Number && property.Value.TryGetInt32(out var seconds))
								lifetime = seconds;
							break;
					}
				}

				if (errors.Count > 0)
					return MailResult<SessionRequest>.Fail(MailError.Validation(errors, "The session request is not valid."));

				return MailResult<SessionRequest>.Ok(new SessionRequest(profile, lifetimeGiven, lifetime), "Body read.");
			}
		}
	}
}
