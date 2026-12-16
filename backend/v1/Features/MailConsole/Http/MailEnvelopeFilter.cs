// ============================================================
//  MailEnvelopeFilter.cs  —  endpoint filter on both mail groups
//  - Rewrites the 401 / 403 bodies of RequireRbac (which use the
//    project's { status, message, errorCode } shape) into the
//    mail envelope. Group filters run outside endpoint filters,
//    so this sees RbacEndpointFilter's result.
//  - Turns an exception from a handler into a logged 500 envelope.
//    This runs before the production UseExceptionHandler, which
//    would otherwise turn the error into the fallback 404.
// ============================================================

using Calcifer.Api.Features.MailConsole.Dtos;

namespace Calcifer.Api.Features.MailConsole.Http
{
	/// <summary>Marks endpoints that belong to Mail Console (set on both route groups).</summary>
	public sealed class MailEndpointMetadata
	{
		public static readonly MailEndpointMetadata Instance = new();

		private MailEndpointMetadata() { }
	}

	public sealed class MailEnvelopeFilter : IEndpointFilter
	{
		public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
		{
			object? result;
			try
			{
				result = await next(context);
			}
			catch (OperationCanceledException) when (context.HttpContext.RequestAborted.IsCancellationRequested)
			{
				throw; // the caller went away; nothing to answer
			}
			catch (Exception ex)
			{
				return await MailEnvelopeMiddleware.UnhandledAsync(context.HttpContext, ex);
			}

			if (MailJsonResult.IsMailResult(result))
				return result;

			return result switch
			{
				IStatusCodeHttpResult { StatusCode: StatusCodes.Status401Unauthorized }
					=> MailResults.Error(StatusCodes.Status401Unauthorized, MailErrorCodes.Unauthorized,
						"Sign in to WeavoGo to use this route."),

				IStatusCodeHttpResult { StatusCode: StatusCodes.Status403Forbidden }
					=> MailResults.Error(StatusCodes.Status403Forbidden, MailErrorCodes.Forbidden,
						"You do not have permission for this Mail Console action."),

				_ => result
			};
		}
	}
}
