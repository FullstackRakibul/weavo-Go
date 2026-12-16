// ============================================================
//  MailEnvelopeMiddleware.cs  —  envelope for everything under
//  /api/v1/mail that no handler answered in the mail shape.
//  Placed after RequestLoggingMiddleware (so the final status is
//  logged) and after UseRouting (so the endpoint is known).
//    - Mail Console unavailable (key ring, options) → 503 mail_unavailable
//    - No mail endpoint matched → 404 not_found / 405 method_not_allowed
//    - Body could not be read (bad JSON, too large)  → 400 / 413 / 415
//    - Unhandled exception → 500 internal_error, logged with details;
//      the caller gets only a general message and the correlation ID
//    - Empty error responses → the envelope for that status
//  Other paths pass straight through.
// ============================================================

using Calcifer.Api.Features.MailConsole.Dtos;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Features.MailConsole.Http
{
	public sealed class MailEnvelopeMiddleware
	{
		public const string PathPrefix = "/api/v1/mail";

		private readonly RequestDelegate _next;

		public MailEnvelopeMiddleware(RequestDelegate next) => _next = next;

		public async Task InvokeAsync(HttpContext context, MailConsoleState state)
		{
			if (!context.Request.Path.StartsWithSegments(PathPrefix, StringComparison.OrdinalIgnoreCase))
			{
				await _next(context);
				return;
			}

			if (!state.Available)
			{
				await MailResults.Error(StatusCodes.Status503ServiceUnavailable, MailErrorCodes.MailUnavailable,
					"Mail Console is not available on this server. An administrator must fix its configuration.")
					.ExecuteAsync(context);
				return;
			}

			var endpoint = context.GetEndpoint();
			if (endpoint?.Metadata.GetMetadata<MailEndpointMetadata>() == null)
			{
				// Routing picks a "405 HTTP Method Not Supported" endpoint when only the method is wrong.
				var methodNotAllowed = endpoint?.DisplayName?.StartsWith("405", StringComparison.Ordinal) == true;
				await (methodNotAllowed
					? MailResults.Error(StatusCodes.Status405MethodNotAllowed, MailErrorCodes.MethodNotAllowed,
						$"{context.Request.Method} is not allowed on this route.")
					: MailResults.Error(StatusCodes.Status404NotFound, MailErrorCodes.NotFound,
						"There is no Mail Console route at this path.")).ExecuteAsync(context);
				return;
			}

			try
			{
				await _next(context);
			}
			catch (BadHttpRequestException ex) when (!context.Response.HasStarted)
			{
				await ForStatus(ex.StatusCode, BodyMessage(ex.StatusCode)).ExecuteAsync(context);
				return;
			}
			catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
			{
				throw; // the caller went away; nothing to answer
			}
			catch (Exception ex) when (!context.Response.HasStarted)
			{
				await (await UnhandledAsync(context, ex)).ExecuteAsync(context);
				return;
			}

			// An error status with nothing written yet (e.g. a binding failure): add the envelope.
			if (!context.Response.HasStarted && context.Response.StatusCode >= StatusCodes.Status400BadRequest)
				await ForStatus(context.Response.StatusCode, null).ExecuteAsync(context);
		}

		/// <summary>
		/// Logs an unhandled exception with its details and returns the 500 envelope,
		/// which carries only a general message and the correlation ID.
		/// </summary>
		public static async Task<IResult> UnhandledAsync(HttpContext context, Exception ex)
		{
			var correlationId = context.TraceIdentifier;
			var logger = context.RequestServices.GetRequiredService<ILogWriter>();
			await logger.LogErrorAsync($"Unhandled exception on {context.Request.Method} {context.Request.Path}", ex, correlationId);

			return MailResults.Error(StatusCodes.Status500InternalServerError, MailErrorCodes.InternalError,
				$"An unexpected error occurred. Quote correlation ID {correlationId} when you report it.");
		}

		private static IResult ForStatus(int statusCode, string? message) => statusCode switch
		{
			StatusCodes.Status400BadRequest => MailResults.Error(statusCode, MailErrorCodes.Validation, message ?? "The request is not valid."),
			StatusCodes.Status401Unauthorized => MailResults.Error(statusCode, MailErrorCodes.Unauthorized, message ?? "Authentication is required."),
			StatusCodes.Status403Forbidden => MailResults.Error(statusCode, MailErrorCodes.Forbidden, message ?? "Access denied."),
			StatusCodes.Status404NotFound => MailResults.Error(statusCode, MailErrorCodes.NotFound, message ?? "Not found."),
			StatusCodes.Status405MethodNotAllowed => MailResults.Error(statusCode, MailErrorCodes.MethodNotAllowed, message ?? "Method not allowed."),
			StatusCodes.Status413PayloadTooLarge => MailResults.Error(statusCode, MailErrorCodes.Validation, message ?? "The request is too large."),
			StatusCodes.Status415UnsupportedMediaType => MailResults.Error(statusCode, MailErrorCodes.UnsupportedMediaType, message ?? "Send the body as application/json."),
			>= StatusCodes.Status500InternalServerError => MailResults.Error(statusCode, MailErrorCodes.InternalError, message ?? "An unexpected error occurred."),
			_ => MailResults.Error(statusCode, MailErrorCodes.Validation, message ?? "The request could not be processed.")
		};

		private static string BodyMessage(int statusCode) => statusCode switch
		{
			StatusCodes.Status413PayloadTooLarge => "The request is too large.",
			StatusCodes.Status415UnsupportedMediaType => "Send the body as application/json.",
			_ => "The request body could not be read. Send valid JSON."
		};
	}
}
