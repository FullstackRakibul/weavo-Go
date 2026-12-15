// ============================================================
//  RequestLoggingMiddleware.cs
//  Writes one "Api" log line for every request:
//  method, path, status code, duration, user, IP, correlation ID.
//  Runs after UseAuthentication so the user is known, and before
//  UseAuthorization so 401/403 responses are logged too.
// ============================================================

using System.Diagnostics;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Middleware
{
	public class RequestLoggingMiddleware
	{
		private static readonly string[] SkippedPrefixes = ["/swagger", "/favicon.ico"];

		private readonly RequestDelegate _next;
		private readonly ILogWriter _logger;

		public RequestLoggingMiddleware(RequestDelegate next, ILogWriter logger)
		{
			_next = next;
			_logger = logger;
		}

		public async Task InvokeAsync(HttpContext context)
		{
			var path = context.Request.Path.Value ?? string.Empty;
			if (SkippedPrefixes.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
			{
				await _next(context);
				return;
			}

			// Echo the correlation ID so clients can quote it when reporting a problem
			context.Response.Headers["X-Correlation-Id"] = context.TraceIdentifier;

			var stopwatch = Stopwatch.StartNew();
			try
			{
				await _next(context);
				stopwatch.Stop();
				await _logger.LogApiCallAsync(path, context.Request.Method, context.Response.StatusCode, stopwatch.ElapsedMilliseconds);
			}
			catch (Exception ex)
			{
				stopwatch.Stop();
				await _logger.LogApiCallAsync(path, context.Request.Method, StatusCodes.Status500InternalServerError, stopwatch.ElapsedMilliseconds);
				await _logger.LogErrorAsync($"Unhandled exception on {context.Request.Method} {path}", ex);
				throw;
			}
		}
	}
}
