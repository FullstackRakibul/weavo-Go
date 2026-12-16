// ============================================================
//  MailConsoleRegistration.cs  —  wiring for Mail Console
//    AddMailConsole      DI: options, key ring, repositories, services
//                        (called from DependencyInversion, "Features")
//    UseMailConsole      startup check + MailEnvelopeMiddleware
//                        (called from Program, after RequestLogging)
//    MapMailConsoleApis  the mail route groups
//                        (called from MiddlewareDependencyInversion)
//  Both groups live OUTSIDE the shared /api/v1 group: its
//  AuthorizationFilter expects a WeavoGo login and its own
//  response shape.
// ============================================================

using Calcifer.Api.Features.MailConsole.Http;
using Calcifer.Api.Features.MailConsole.Repositories;
using Calcifer.Api.Features.MailConsole.Security;
using Calcifer.Api.Features.MailConsole.Services;

namespace Calcifer.Api.Features.MailConsole
{
	public static class MailConsoleRegistration
	{
		public static IServiceCollection AddMailConsole(this IServiceCollection services, IConfiguration configuration)
		{
			services.Configure<MailConsoleOptions>(configuration.GetSection(MailConsoleOptions.SectionName));

			// Singletons: built once; problems are logged at startup.
			services.AddSingleton<MailSecretProtector>();
			services.AddSingleton<MailConsoleState>();
			services.AddSingleton<MailJwtService>();

			services.AddScoped<IMailClientRepository, MailClientRepository>();
			services.AddScoped<IMailProfileRepository, MailProfileRepository>();

			services.AddScoped<IMailClientService, MailClientService>();
			services.AddScoped<IMailProfileService, MailProfileService>();
			services.AddScoped<IMailSessionService, MailSessionService>();
			services.AddScoped<IMailClientAuthenticator, MailClientAuthenticator>();

			return services;
		}

		public static WebApplication UseMailConsole(this WebApplication app)
		{
			// Check the options and the key ring now, so problems are in the log at
			// startup. A problem never stops the API; mail routes then answer 503.
			_ = app.Services.GetRequiredService<MailConsoleState>();

			app.UseMiddleware<MailEnvelopeMiddleware>();
			return app;
		}

		public static WebApplication MapMailConsoleApis(this WebApplication app)
		{
			var admin = app.MapGroup(MailEnvelopeMiddleware.PathPrefix + "/admin")
						   .WithTags("Mail Console (admin)")
						   .WithMetadata(MailEndpointMetadata.Instance)
						   .AddEndpointFilter<MailEnvelopeFilter>();
			admin.MapMailAdminApis();

			// Client routes: no WeavoGo login; MailClientAuthenticator checks the caller.
			var client = app.MapGroup(MailEnvelopeMiddleware.PathPrefix)
							.WithTags("Mail Console (client)")
							.WithMetadata(MailEndpointMetadata.Instance)
							.AddEndpointFilter<MailEnvelopeFilter>();
			client.MapMailClientApis();

			return app;
		}
	}
}
