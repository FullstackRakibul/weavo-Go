// ============================================================
//  MailEnvelope.cs  —  the one response shape of /api/v1/mail
//    { "statusCode": 200, "message": "...", "data": { ... } }
//  statusCode always equals the HTTP status. On error, data is
//    { "code": "...", "errors"?: { field: [msg] }, "retryAfterSeconds"?: n }
//  This is NOT the project's ApiResponseDto ({ status, ... });
//  it is used for Mail Console routes only.
// ============================================================

using System.Text.Json.Serialization;

namespace Calcifer.Api.Features.MailConsole.Dtos
{
	public record MailEnvelope<T>(int StatusCode, string Message, T? Data);

	public record MailErrorData(
		string Code,
		[property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyDictionary<string, string[]>? Errors = null,
		[property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? RetryAfterSeconds = null);

	/// <summary>Every error code a mail route can return.</summary>
	public static class MailErrorCodes
	{
		// 401
		public const string ClientUnknown = "client_unknown";
		public const string TokenInvalid = "token_invalid";
		public const string JwtInvalid = "jwt_invalid";
		public const string JwtExpired = "jwt_expired";
		public const string SecretInvalid = "secret_invalid";
		public const string SessionClosed = "session_closed";      // closed by the app, or ended by an admin
		public const string Unauthorized = "unauthorized";          // admin routes: no WeavoGo login

		// 403
		public const string ProfileNotAllowed = "profile_not_allowed";
		public const string Forbidden = "forbidden";                // admin routes: missing permission
		public const string TemplateFixed = "template_fixed";

		// 404
		public const string NotFound = "not_found";
		public const string ClientNotFound = "client_not_found";
		public const string TemplateNotFound = "template_not_found";
		public const string MessageNotFound = "message_not_found";

		// 400 / 405 / 409 / 415 / 429
		public const string Validation = "validation";
		public const string MethodNotAllowed = "method_not_allowed";
		public const string UnsupportedMediaType = "unsupported_media_type";
		public const string Conflict = "conflict";
		public const string ProfileInUse = "profile_in_use";
		public const string AttachmentTypeNotAllowed = "attachment_type_not_allowed";
		public const string MailBombing = "mail_bombing";

		// 5xx
		public const string InternalError = "internal_error";
		public const string MailUnavailable = "mail_unavailable";
	}

	/// <summary>A failed outcome: HTTP status, error code, message and optional field errors.</summary>
	public record MailError(
		int StatusCode,
		string Code,
		string Message,
		IReadOnlyDictionary<string, string[]>? Errors = null,
		int? RetryAfterSeconds = null)
	{
		public static MailError Validation(IReadOnlyDictionary<string, string[]> errors, string message = "The request is not valid.")
			=> new(StatusCodes.Status400BadRequest, MailErrorCodes.Validation, message, errors);

		public static MailError Validation(string field, string error)
			=> Validation(new Dictionary<string, string[]> { [field] = [error] }, error);

		public static MailError NotFound(string code, string message)
			=> new(StatusCodes.Status404NotFound, code, message);

		public static MailError Conflict(string code, string message)
			=> new(StatusCodes.Status409Conflict, code, message);

		public static MailError Forbidden(string code, string message)
			=> new(StatusCodes.Status403Forbidden, code, message);
	}

	/// <summary>
	/// Service result. Same idea as the project's (Success, Message, Data) tuples,
	/// plus the error, which mail routes need for their status and code.
	/// </summary>
	public record MailResult<T>(bool Success, string Message, T? Data, MailError? Error = null)
	{
		public static MailResult<T> Ok(T data, string message) => new(true, message, data);

		public static MailResult<T> Fail(MailError error) => new(false, error.Message, default, error);
	}

	/// <summary>Builds mail responses. Endpoints, the filter and the middleware all use it.</summary>
	public static class MailResults
	{
		public static IResult Ok<T>(T? data, string message, int statusCode = StatusCodes.Status200OK, bool noStore = false)
			=> new MailJsonResult(statusCode, new MailEnvelope<T>(statusCode, message, data), noStore, null);

		public static IResult Error(MailError error)
			=> new MailJsonResult(
				error.StatusCode,
				new MailEnvelope<MailErrorData>(error.StatusCode, error.Message,
					new MailErrorData(error.Code, error.Errors, error.RetryAfterSeconds)),
				noStore: false,
				error.RetryAfterSeconds);

		public static IResult Error(int statusCode, string code, string message)
			=> Error(new MailError(statusCode, code, message));

		/// <summary>Success → envelope with data; failure → error envelope.</summary>
		public static IResult From<T>(MailResult<T> result, int successStatusCode = StatusCodes.Status200OK, bool noStore = false)
			=> result.Success
				? Ok(result.Data, result.Message, successStatusCode, noStore)
				: Error(result.Error ?? new MailError(StatusCodes.Status400BadRequest, MailErrorCodes.Validation, result.Message));
	}

	/// <summary>JSON envelope result that can also set Retry-After and Cache-Control: no-store.</summary>
	public sealed class MailJsonResult : IResult, IStatusCodeHttpResult
	{
		private readonly object _envelope;
		private readonly bool _noStore;
		private readonly int? _retryAfterSeconds;

		public MailJsonResult(int statusCode, object envelope, bool noStore, int? retryAfterSeconds)
		{
			StatusCode = statusCode;
			_envelope = envelope;
			_noStore = noStore;
			_retryAfterSeconds = retryAfterSeconds;
		}

		public int StatusCode { get; }

		int? IStatusCodeHttpResult.StatusCode => StatusCode;

		/// <summary>True for envelopes this feature built; the filter leaves them alone.</summary>
		public static bool IsMailResult(object? result) => result is MailJsonResult;

		public Task ExecuteAsync(HttpContext httpContext)
		{
			var response = httpContext.Response;
			response.StatusCode = StatusCode;

			if (_noStore)
			{
				response.Headers.CacheControl = "no-store";
				response.Headers.Pragma = "no-cache";
			}

			if (_retryAfterSeconds is int seconds)
				response.Headers.RetryAfter = seconds.ToString(System.Globalization.CultureInfo.InvariantCulture);

			return response.WriteAsJsonAsync(_envelope, _envelope.GetType());
		}
	}
}
