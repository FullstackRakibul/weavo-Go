using Calcifer.Api.AuthHandler.Filters;
using Calcifer.Api.AuthHandler.MinimalApis;
using Calcifer.Api.Features.Employees;
using Calcifer.Api.Features.MailConsole;
using Calcifer.Api.MinimalApis.EmployeeApis;
using Calcifer.Api.MinimalApis.PublicApis;
using Calcifer.Api.MinimalApis.PublicApis.UsageExamples;
using Calcifer.Api.Rbac.MinimalApis;
using Calcifer.Api.Helper.LogWriter;

namespace Calcifer.Api.Middleware
{
	public static class MiddlewareDependencyInversion
	{
		public static WebApplication ApplyAppMiddleware(this WebApplication app)
		{
			app.UseHttpsRedirection();
			app.UseAuthentication();
			app.UseAuthorization();
			return app;
		}

		public static WebApplication ApplicationMinimalApis(this WebApplication app)
		{
			// ── Public routes (no auth required) ─────────────────────────
			var publicApi = app.MapGroup("/api/v1");
			publicApi.WithTags("Public");
			publicApi.MapIdentityApis();  // login, register — no auth filter here
			publicApi.RegisterCommonStatusApis();  // Common Status API (public read)

			// ── Authenticated routes (with auth filter) ──────────────────
			var api = app.MapGroup("/api/v1")
						 .AddEndpointFilter<AuthorizationFilter>();

			// ── Public CRUD (existing) ────────────────────────────────────
			api.MapPublicCrudApi();

			// ── Administration APIs (RBAC Admin Module) ────────────────────
			var adminGroup = api.MapGroup("/rbac/administration");
			var logger = app.Services.GetRequiredService<ILogWriter>();
			adminGroup.RegisterAdministrationApis(logger);

			// ── Finance/Payroll APIs ────────────────────────────────────────
			api.FinancePayrollApis();

			// ── Features ─────────────────────────────────────────────────
			api.MapEmployeeApis();
			api.MapEmployeeViewDirectoryApis();

			// ── Mail Console: own groups under /api/v1/mail, NOT on `api` ──
			// (its AuthorizationFilter needs a WeavoGo login; client apps use mail JWTs)
			app.MapMailConsoleApis();

			// ── Future module APIs go here ────────────────────────────────
			// api.RegisterHcmApis();
			// api.RegisterInventoryApis();

			return app;
		}
	}
}