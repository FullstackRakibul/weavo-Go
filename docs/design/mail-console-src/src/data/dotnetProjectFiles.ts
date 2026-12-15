export interface DotNetFileEntry {
  path: string;
  folder: string;
  language: 'csharp' | 'json' | 'xml' | 'dockerfile' | 'markdown';
  summary: string;
  content: string;
}

export const DOTNET_PROJECT_FILES: DotNetFileEntry[] = [
  {
    path: 'MailRelay.Api.csproj',
    folder: 'Root',
    language: 'xml',
    summary: '.NET 8 Web API project file using MailKit for true SMTP sender masking and Swagger OpenAPI.',
    content: `<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <RootNamespace>MailRelay.Api</RootNamespace>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);1591</NoWarn>
  </PropertyGroup>

  <ItemGroup>
    <!-- MailKit replaces legacy System.Net.Mail.SmtpClient and supports proper From/Sender masking -->
    <PackageReference Include="MailKit" Version="4.9.0" />
    <PackageReference Include="Microsoft.Extensions.Caching.Memory" Version="8.0.1" />
    <PackageReference Include="Swashbuckle.AspNetCore" Version="7.2.0" />
  </ItemGroup>

</Project>`,
  },
  {
    path: 'Program.cs',
    folder: 'Root',
    language: 'csharp',
    summary: 'Application bootstrap with DI, bounded Channel<T> mail queue, rate limiting, and API key Swagger security.',
    content: `using System.Threading.Channels;
using System.Threading.RateLimiting;
using MailRelay.Api.Configuration;
using MailRelay.Api.Middleware;
using MailRelay.Api.Models;
using MailRelay.Api.Services;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// 1. Strongly-typed SMTP & Masking Profiles configuration
builder.Services.Configure<SmtpRelayOptions>(
    builder.Configuration.GetSection(SmtpRelayOptions.SectionName));
builder.Services.Configure<List<MaskingProfileOptions>>(
    builder.Configuration.GetSection("MaskingProfiles"));
builder.Services.Configure<List<ApiClientKeyOptions>>(
    builder.Configuration.GetSection("ApiKeys"));

// 2. Core Mail Services & Idempotency Cache
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<EmailTemplateEngine>();
builder.Services.AddSingleton<IMailSenderService, MailKitSmtpSender>();

// 3. Bounded Async Background Queue (prevents HTTP requests from waiting on SMTP handshakes)
builder.Services.AddSingleton(_ => Channel.CreateBounded<QueuedMailItem>(
    new BoundedChannelOptions(2_000)
    {
        FullMode = BoundedChannelFullMode.Wait,
        SingleReader = false,
        SingleWriter = false
    }));
builder.Services.AddHostedService<QueuedMailBackgroundService>();

// 4. Rate Limiting per API client
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("MailApiPolicy", limiterOptions =>
    {
        limiterOptions.PermitLimit = 120;
        limiterOptions.Window = TimeSpan.FromMinutes(1);
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 20;
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("ExternalApiClients", policy =>
        policy.AllowAnyOrigin()
              .WithMethods("GET", "POST", "OPTIONS")
              .WithHeaders("Content-Type", "X-Api-Key", "Authorization"));
});

builder.Services.AddControllers();
builder.Services.AddHealthChecks();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "MailRelay Enterprise Email API",
        Version = "v1",
        Description = "Developer Email Gateway supporting sender masking (noreply@domain.com), priority headers, templates, and queued delivery."
    });

    c.AddSecurityDefinition("ApiKey", new OpenApiSecurityScheme
    {
        Description = "Provide your developer team API key in the X-Api-Key header.",
        In = ParameterLocation.Header,
        Name = "X-Api-Key",
        Type = SecuritySchemeType.ApiKey
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "ApiKey" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("ExternalApiClients");
app.UseRateLimiter();
app.UseMiddleware<ApiKeyAuthMiddleware>();

app.MapHealthChecks("/health");
app.MapControllers().RequireRateLimiting("MailApiPolicy");

app.Run();`,
  },
  {
    path: 'Configuration/SmtpRelayOptions.cs',
    folder: 'Configuration',
    language: 'csharp',
    summary: 'Configuration classes separating SMTP authentication credentials from masked sender profiles.',
    content: `namespace MailRelay.Api.Configuration;

public sealed class SmtpRelayOptions
{
    public const string SectionName = "SmtpRelay";

    public required string Host { get; init; }
    public int Port { get; init; } = 587;
    public bool UseSsl { get; init; } = true;

    /// <summary>
    /// Underlying SMTP relay authentication account (never shown as the primary masked From if masking is used).
    /// </summary>
    public required string AuthUserName { get; init; }
    public required string AuthPassword { get; init; }

    /// <summary>
    /// Optional fallback domain allow-list to prevent unauthorized external domain spoofing.
    /// </summary>
    public List<string> AllowedMaskingDomains { get; init; } = new();
    public int MaxRetryAttempts { get; init; } = 3;
}

public sealed class MaskingProfileOptions
{
    public required string Id { get; init; }
    public required string DisplayName { get; init; }
    public required string MaskedAddress { get; init; }
    public string? ReplyTo { get; init; }
    public bool IsDefault { get; init; }
}

public sealed class ApiClientKeyOptions
{
    public required string Name { get; init; }
    public required string Key { get; init; }
    public List<string> Scopes { get; init; } = new() { "mail:send" };
}`,
  },
  {
    path: 'Models/MailSendRequest.cs',
    folder: 'Models',
    language: 'csharp',
    summary: 'Strongly-typed request/response models with DataAnnotations, attachments, priority, and masking overrides.',
    content: `using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace MailRelay.Api.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum MailPriorityLevel
{
    Low,
    Normal,
    High,
    Critical
}

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum MailCategory
{
    Transactional,
    Notification,
    Compliance,
    Important
}

public sealed class MailSendRequest
{
    /// <summary>
    /// Optional masking profile ID (e.g. "noreply", "alerts", "compliance").
    /// </summary>
    public string? ProfileId { get; init; }

    /// <summary>
    /// Display name shown in the recipient inbox (e.g. "System Notifications").
    /// </summary>
    public string? FromDisplayName { get; init; }

    /// <summary>
    /// Masked sender address (e.g. "noreply@domain.com"). Must match an allowed domain.
    /// </summary>
    [EmailAddress]
    public string? FromMaskedAddress { get; init; }

    [EmailAddress]
    public string? ReplyTo { get; init; }

    [Required, MinLength(1)]
    public required List<string> To { get; init; }

    public List<string> Cc { get; init; } = new();
    public List<string> Bcc { get; init; } = new();

    public string Subject { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public bool IsHtml { get; init; } = true;

    public MailPriorityLevel Priority { get; init; } = MailPriorityLevel.Normal;
    public MailCategory Category { get; init; } = MailCategory.Notification;

    /// <summary>
    /// Optional built-in template key (e.g. "ot-compliance", "critical-incident", "otp").
    /// </summary>
    public string? TemplateId { get; init; }
    public Dictionary<string, string>? TemplateVariables { get; init; }

    public List<MailAttachmentDto> Attachments { get; init; } = new();

    /// <summary>
    /// Prevents duplicate sends when worker services retry HTTP requests.
    /// </summary>
    public string? IdempotencyKey { get; init; }

    /// <summary>
    /// When true (recommended), enqueues to background worker and returns HTTP 202 Accepted immediately.
    /// </summary>
    public bool QueueAsync { get; init; } = true;
}

public sealed class MailAttachmentDto
{
    [Required]
    public required string FileName { get; init; }
    public string ContentType { get; init; } = "application/octet-stream";

    /// <summary>
    /// Base64-encoded file bytes.
    /// </summary>
    [Required]
    public required string ContentBase64 { get; init; }
}

public sealed record QueuedMailItem(
    string MessageId,
    MailSendRequest Request,
    string ClientName,
    DateTimeOffset EnqueuedAt);

public sealed record MailSendResult(
    string MessageId,
    string Status,
    string MaskedFrom,
    DateTimeOffset Timestamp);`,
  },
  {
    path: 'Services/IMailSenderService.cs',
    folder: 'Services',
    language: 'csharp',
    summary: 'Service abstraction for sending masked MIME emails.',
    content: `using MailRelay.Api.Models;

namespace MailRelay.Api.Services;

public interface IMailSenderService
{
    Task<MailSendResult> SendAsync(
        MailSendRequest request,
        string? preAssignedMessageId = null,
        CancellationToken cancellationToken = default);

    (string DisplayName, string MaskedAddress, string? ReplyTo) ResolveMaskingIdentity(MailSendRequest request);
}`,
  },
  {
    path: 'Services/MailKitSmtpSender.cs',
    folder: 'Services',
    language: 'csharp',
    summary: 'Production MailKit implementation handling From masking, Sender decoupling, X-Priority headers, attachments, and retries.',
    content: `using MailKit.Net.Smtp;
using MailKit.Security;
using MailRelay.Api.Configuration;
using MailRelay.Api.Models;
using Microsoft.Extensions.Options;
using MimeKit;

namespace MailRelay.Api.Services;

public sealed class MailKitSmtpSender : IMailSenderService
{
    private readonly SmtpRelayOptions _smtp;
    private readonly List<MaskingProfileOptions> _profiles;
    private readonly EmailTemplateEngine _templates;
    private readonly ILogger<MailKitSmtpSender> _logger;

    public MailKitSmtpSender(
        IOptions<SmtpRelayOptions> smtpOptions,
        IOptions<List<MaskingProfileOptions>> profilesOptions,
        EmailTemplateEngine templates,
        ILogger<MailKitSmtpSender> logger)
    {
        _smtp = smtpOptions.Value;
        _profiles = profilesOptions.Value;
        _templates = templates;
        _logger = logger;
    }

    public (string DisplayName, string MaskedAddress, string? ReplyTo) ResolveMaskingIdentity(MailSendRequest request)
    {
        var profile = _profiles.FirstOrDefault(p =>
                          string.Equals(p.Id, request.ProfileId, StringComparison.OrdinalIgnoreCase))
                      ?? _profiles.FirstOrDefault(p => p.IsDefault)
                      ?? new MaskingProfileOptions
                      {
                          Id = "default",
                          DisplayName = "System Notifications",
                          MaskedAddress = _smtp.AuthUserName
                      };

        var displayName = string.IsNullOrWhiteSpace(request.FromDisplayName)
            ? profile.DisplayName
            : request.FromDisplayName.Trim();

        var maskedAddress = string.IsNullOrWhiteSpace(request.FromMaskedAddress)
            ? profile.MaskedAddress
            : request.FromMaskedAddress.Trim();

        ValidateMaskingDomain(maskedAddress);

        var replyTo = string.IsNullOrWhiteSpace(request.ReplyTo)
            ? profile.ReplyTo
            : request.ReplyTo.Trim();

        return (displayName, maskedAddress, replyTo);
    }

    public async Task<MailSendResult> SendAsync(
        MailSendRequest request,
        string? preAssignedMessageId = null,
        CancellationToken cancellationToken = default)
    {
        var (displayName, maskedAddress, replyTo) = ResolveMaskingIdentity(request);

        var message = new MimeMessage();
        message.MessageId = preAssignedMessageId ?? MimeKit.Utils.MimeUtils.GenerateMessageId(maskedAddress.Split('@')[1]);

        // 1. Set the masked public From header (e.g. "System Notifications" <noreply@domain.com>)
        message.From.Add(new MailboxAddress(displayName, maskedAddress));

        // 2. Decouple SMTP envelope Sender if different from masked address (RFC 5322 compliant)
        if (!string.Equals(maskedAddress, _smtp.AuthUserName, StringComparison.OrdinalIgnoreCase))
        {
            message.Sender = new MailboxAddress("SMTP Relay", _smtp.AuthUserName);
        }

        if (!string.IsNullOrWhiteSpace(replyTo))
        {
            message.ReplyTo.Add(MailboxAddress.Parse(replyTo));
        }

        foreach (var to in request.To) message.To.Add(MailboxAddress.Parse(to));
        foreach (var cc in request.Cc) message.Cc.Add(MailboxAddress.Parse(cc));
        foreach (var bcc in request.Bcc) message.Bcc.Add(MailboxAddress.Parse(bcc));

        // 3. Set Importance & Priority headers for Important Mail / Critical Notifications
        ApplyPriorityAndCategoryHeaders(message, request.Priority, request.Category);

        // 4. Resolve Subject & Body (supports built-in template rendering)
        var (subject, htmlOrTextBody) = ResolveContent(request);
        message.Subject = subject;

        var builder = new BodyBuilder();
        if (request.IsHtml)
        {
            builder.HtmlBody = htmlOrTextBody;
        }
        else
        {
            builder.TextBody = htmlOrTextBody;
        }

        foreach (var att in request.Attachments)
        {
            var bytes = Convert.FromBase64String(att.ContentBase64);
            builder.Attachments.Add(att.FileName, bytes, ContentType.Parse(att.ContentType));
        }

        message.Body = builder.ToMessageBody();

        // 5. Send with exponential backoff retry policy
        await SendWithRetryAsync(message, cancellationToken);

        _logger.LogInformation(
            "Dispatched {Category} mail {MessageId} masked as {MaskedFrom} to {RecipientCount} recipient(s).",
            request.Category,
            message.MessageId,
            $"\"{displayName}\" <{maskedAddress}>",
            request.To.Count);

        return new MailSendResult(
            MessageId: message.MessageId,
            Status: "Delivered",
            MaskedFrom: $"\"{displayName}\" <{maskedAddress}>",
            Timestamp: DateTimeOffset.UtcNow);
    }

    private (string Subject, string Body) ResolveContent(MailSendRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.TemplateId))
        {
            return _templates.Render(request.TemplateId, request.TemplateVariables ?? new(), request.Subject);
        }

        return (request.Subject, request.Body);
    }

    private static void ApplyPriorityAndCategoryHeaders(
        MimeMessage message,
        MailPriorityLevel priority,
        MailCategory category)
    {
        message.Importance = priority switch
        {
            MailPriorityLevel.Critical or MailPriorityLevel.High => MessageImportance.High,
            MailPriorityLevel.Low => MessageImportance.Low,
            _ => MessageImportance.Normal
        };

        message.XPriority = priority switch
        {
            MailPriorityLevel.Critical or MailPriorityLevel.High => XMessagePriority.Highest,
            MailPriorityLevel.Low => XMessagePriority.Lowest,
            _ => XMessagePriority.Normal
        };

        message.Headers.Add("X-Mail-Category", category.ToString());
        message.Headers.Add("X-Masked-Identity", "true");
    }

    private void ValidateMaskingDomain(string maskedAddress)
    {
        if (_smtp.AllowedMaskingDomains.Count == 0) return;

        var domain = maskedAddress.Split('@').LastOrDefault() ?? string.Empty;
        var allowed = _smtp.AllowedMaskingDomains.Any(
            d => string.Equals(d, domain, StringComparison.OrdinalIgnoreCase));

        if (!allowed)
        {
            throw new InvalidOperationException(
                $"Masking domain '{domain}' is not listed in SmtpRelay:AllowedMaskingDomains.");
        }
    }

    private async Task SendWithRetryAsync(MimeMessage message, CancellationToken cancellationToken)
    {
        var maxAttempts = Math.Max(1, _smtp.MaxRetryAttempts);
        Exception? lastException = null;

        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            try
            {
                using var client = new SmtpClient();
                var socketOptions = _smtp.UseSsl
                    ? SecureSocketOptions.StartTlsWhenAvailable
                    : SecureSocketOptions.None;

                await client.ConnectAsync(_smtp.Host, _smtp.Port, socketOptions, cancellationToken);
                await client.AuthenticateAsync(_smtp.AuthUserName, _smtp.AuthPassword, cancellationToken);
                await client.SendAsync(message, cancellationToken);
                await client.DisconnectAsync(true, cancellationToken);
                return;
            }
            catch (Exception ex) when (attempt < maxAttempts && !cancellationToken.IsCancellationRequested)
            {
                lastException = ex;
                var backoff = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                _logger.LogWarning(ex, "SMTP attempt {Attempt}/{Max} failed. Retrying in {Delay}s...",
                    attempt, maxAttempts, backoff.TotalSeconds);
                await Task.Delay(backoff, cancellationToken);
            }
        }

        throw lastException ?? new InvalidOperationException("SMTP delivery failed after retries.");
    }
}`,
  },
  {
    path: 'Services/QueuedMailBackgroundService.cs',
    folder: 'Services',
    language: 'csharp',
    summary: 'BackgroundService processing queued emails asynchronously via System.Threading.Channels.',
    content: `using System.Threading.Channels;
using MailRelay.Api.Models;

namespace MailRelay.Api.Services;

public sealed class QueuedMailBackgroundService : BackgroundService
{
    private readonly Channel<QueuedMailItem> _channel;
    private readonly IMailSenderService _sender;
    private readonly ILogger<QueuedMailBackgroundService> _logger;

    public QueuedMailBackgroundService(
        Channel<QueuedMailItem> channel,
        IMailSenderService sender,
        ILogger<QueuedMailBackgroundService> logger)
    {
        _channel = channel;
        _sender = sender;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("MailRelay QueuedMailBackgroundService started.");

        await foreach (var item in _channel.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                await _sender.SendAsync(item.Request, item.MessageId, stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed to dispatch queued mail {MessageId} from client {ClientName}.",
                    item.MessageId,
                    item.ClientName);
            }
        }
    }
}`,
  },
  {
    path: 'Services/EmailTemplateEngine.cs',
    folder: 'Services',
    language: 'csharp',
    summary: 'HTML-safe template builder upgrading EmailTemplateBuilder.BuildOTComplianceEmail and critical alerts.',
    content: `using System.Net;

namespace MailRelay.Api.Services;

public sealed class EmailTemplateEngine
{
    public (string Subject, string HtmlBody) Render(
        string templateId,
        Dictionary<string, string> variables,
        string? subjectOverride = null)
    {
        return templateId.ToLowerInvariant() switch
        {
            "ot-compliance" => BuildOtCompliance(variables, subjectOverride),
            "critical-incident" => BuildCriticalIncident(variables, subjectOverride),
            _ => throw new KeyNotFoundException($"Template '{templateId}' does not exist.")
        };
    }

    private static (string Subject, string HtmlBody) BuildOtCompliance(
        Dictionary<string, string> vars,
        string? subjectOverride)
    {
        var unitName = WebUtility.HtmlEncode(vars.GetValueOrDefault("unitName", "Production Unit"));
        var otType = WebUtility.HtmlEncode(vars.GetValueOrDefault("otType", "64-70"));
        var startDate = WebUtility.HtmlEncode(vars.GetValueOrDefault("startDate", DateTime.UtcNow.AddDays(-7).ToString("yyyy-MM-dd")));
        var endDate = WebUtility.HtmlEncode(vars.GetValueOrDefault("endDate", DateTime.UtcNow.ToString("yyyy-MM-dd")));
        var flaggedCount = WebUtility.HtmlEncode(vars.GetValueOrDefault("flaggedCount", "0"));

        var subject = string.IsNullOrWhiteSpace(subjectOverride)
            ? $"OT Compliance Alert — {unitName} ({otType} hrs) · {startDate} to {endDate}"
            : subjectOverride;

        var html = $"""
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <div style="background: #0f172a; color: #ffffff; padding: 20px 24px;">
                <div style="font-size: 12px; color: #94a3b8;">COMPLIANCE NOTIFICATION</div>
                <h1 style="margin: 6px 0 0; font-size: 20px;">OT Compliance Exception Summary</h1>
              </div>
              <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
                <p>Automated compliance review detected overtime thresholds for <strong>{unitName}</strong>.</p>
                <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
                  <tr><td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;">Unit</td><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>{unitName}</strong></td></tr>
                  <tr><td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;">OT Band</td><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>{otType} Hours</strong></td></tr>
                  <tr><td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;">Period</td><td style="padding: 8px; border: 1px solid #e2e8f0;">{startDate} to {endDate}</td></tr>
                  <tr><td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;">Flagged</td><td style="padding: 8px; border: 1px solid #e2e8f0;">{flaggedCount} Personnel</td></tr>
                </table>
              </div>
            </div>
            """;

        return (subject, html);
    }

    private static (string Subject, string HtmlBody) BuildCriticalIncident(
        Dictionary<string, string> vars,
        string? subjectOverride)
    {
        var service = WebUtility.HtmlEncode(vars.GetValueOrDefault("serviceName", "hameemWorkerService"));
        var title = WebUtility.HtmlEncode(vars.GetValueOrDefault("incidentTitle", "Service Alert"));
        var env = WebUtility.HtmlEncode(vars.GetValueOrDefault("environment", "Production"));

        var subject = string.IsNullOrWhiteSpace(subjectOverride)
            ? $"[CRITICAL] {service} — {title}"
            : subjectOverride;

        var html = $"""
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 8px; overflow: hidden;">
              <div style="background: #991b1b; color: #ffffff; padding: 18px 24px;">
                <div style="font-size: 12px; color: #fecaca;">HIGH IMPORTANCE · {env}</div>
                <h1 style="margin: 6px 0 0; font-size: 19px;">{title}</h1>
              </div>
              <div style="padding: 24px; color: #1e293b; font-size: 14px;">
                <p>Service <strong>{service}</strong> raised a critical incident notification.</p>
              </div>
            </div>
            """;

        return (subject, html);
    }
}`,
  },
  {
    path: 'Middleware/ApiKeyAuthMiddleware.cs',
    folder: 'Middleware',
    language: 'csharp',
    summary: 'Constant-time X-Api-Key authentication middleware attaching client service identity to HttpContext.',
    content: `using System.Security.Cryptography;
using System.Text;
using MailRelay.Api.Configuration;
using Microsoft.Extensions.Options;

namespace MailRelay.Api.Middleware;

public sealed class ApiKeyAuthMiddleware
{
    private const string HeaderName = "X-Api-Key";
    private readonly RequestDelegate _next;

    public ApiKeyAuthMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IOptions<List<ApiClientKeyOptions>> keysOptions)
    {
        if (context.Request.Path.StartsWithSegments("/swagger") ||
            context.Request.Path.StartsWithSegments("/health"))
        {
            await _next(context);
            return;
        }

        if (!context.Request.Headers.TryGetValue(HeaderName, out var providedKey) ||
            string.IsNullOrWhiteSpace(providedKey))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Missing X-Api-Key header." });
            return;
        }

        var providedBytes = Encoding.UTF8.GetBytes(providedKey.ToString());
        ApiClientKeyOptions? matchedClient = null;

        foreach (var client in keysOptions.Value)
        {
            var expectedBytes = Encoding.UTF8.GetBytes(client.Key);
            if (providedBytes.Length == expectedBytes.Length &&
                CryptographicOperations.FixedTimeEquals(providedBytes, expectedBytes))
            {
                matchedClient = client;
                break;
            }
        }

        if (matchedClient is null)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Invalid API key." });
            return;
        }

        context.Items["ApiClientName"] = matchedClient.Name;
        await _next(context);
    }
}`,
  },
  {
    path: 'Controllers/MailController.cs',
    folder: 'Controllers',
    language: 'csharp',
    summary: 'REST API Controller supporting masked sends, idempotency protection, async queue dispatch, and masking profiles.',
    content: `using System.Threading.Channels;
using MailRelay.Api.Configuration;
using MailRelay.Api.Models;
using MailRelay.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using MimeKit.Utils;

namespace MailRelay.Api.Controllers;

[ApiController]
[Route("api/v1/mail")]
public sealed class MailController : ControllerBase
{
    private readonly IMailSenderService _sender;
    private readonly Channel<QueuedMailItem> _queue;
    private readonly IMemoryCache _cache;
    private readonly List<MaskingProfileOptions> _profiles;

    public MailController(
        IMailSenderService sender,
        Channel<QueuedMailItem> queue,
        IMemoryCache cache,
        IOptions<List<MaskingProfileOptions>> profiles)
    {
        _sender = sender;
        _queue = queue;
        _cache = cache;
        _profiles = profiles.Value;
    }

    [HttpGet("profiles")]
    public ActionResult<IEnumerable<MaskingProfileOptions>> GetProfiles()
    {
        return Ok(_profiles);
    }

    [HttpPost("send")]
    [ProducesResponseType(typeof(MailSendResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(MailSendResult), StatusCodes.Status202Accepted)]
    public async Task<IActionResult> Send(
        [FromBody] MailSendRequest request,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var cacheKey = $"mail_idem:{request.IdempotencyKey}";
            if (_cache.TryGetValue<MailSendResult>(cacheKey, out var cached) && cached is not null)
            {
                return Ok(cached);
            }
        }

        var (displayName, maskedAddress, _) = _sender.ResolveMaskingIdentity(request);
        var domain = maskedAddress.Split('@').LastOrDefault() ?? "domain.com";
        var messageId = MimeUtils.GenerateMessageId(domain);
        var maskedFrom = $"\"{displayName}\" <{maskedAddress}>";

        if (request.QueueAsync)
        {
            var clientName = HttpContext.Items["ApiClientName"]?.ToString() ?? "UnknownClient";
            await _queue.Writer.WriteAsync(
                new QueuedMailItem(messageId, request, clientName, DateTimeOffset.UtcNow),
                cancellationToken);

            var acceptedResult = new MailSendResult(messageId, "Queued", maskedFrom, DateTimeOffset.UtcNow);
            CacheIdempotency(request.IdempotencyKey, acceptedResult);
            return Accepted(acceptedResult);
        }

        var result = await _sender.SendAsync(request, messageId, cancellationToken);
        CacheIdempotency(request.IdempotencyKey, result);
        return Ok(result);
    }

    private void CacheIdempotency(string? key, MailSendResult result)
    {
        if (string.IsNullOrWhiteSpace(key)) return;
        _cache.Set($"mail_idem:{key}", result, TimeSpan.FromHours(24));
    }
}`,
  },
  {
    path: 'appsettings.json',
    folder: 'Config',
    language: 'json',
    summary: 'Production configuration separating SMTP relay credentials from masked From profiles like noreply@hameemgroup.com.',
    content: `{
  "SmtpRelay": {
    "Host": "smtp.office365.com",
    "Port": 587,
    "UseSsl": true,
    "AuthUserName": "smtp-relay@hameemgroup.com",
    "AuthPassword": "USE_DOTNET_USER_SECRETS_OR_ENV_VAR",
    "AllowedMaskingDomains": [
      "hameemgroup.com",
      "domain.com"
    ],
    "MaxRetryAttempts": 3
  },
  "MaskingProfiles": [
    {
      "Id": "noreply",
      "DisplayName": "System Notifications",
      "MaskedAddress": "noreply@hameemgroup.com",
      "ReplyTo": "helpdesk@hameemgroup.com",
      "IsDefault": true
    },
    {
      "Id": "alerts",
      "DisplayName": "IT Operations Alert",
      "MaskedAddress": "alerts@hameemgroup.com",
      "ReplyTo": "oncall-it@hameemgroup.com",
      "IsDefault": false
    },
    {
      "Id": "compliance",
      "DisplayName": "Compliance & Audit Desk",
      "MaskedAddress": "compliance-noreply@hameemgroup.com",
      "ReplyTo": "hr.compliance@hameemgroup.com",
      "IsDefault": false
    }
  ],
  "ApiKeys": [
    {
      "Name": "hameemWorkerService Prod",
      "Key": "REPLACE_WITH_SECURE_KEY_FROM_ENV",
      "Scopes": [ "mail:send", "mail:important" ]
    }
  ],
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`,
  },
  {
    path: 'Dockerfile',
    folder: 'Deploy',
    language: 'dockerfile',
    summary: 'Multi-stage .NET 8 ASP.NET Core container image for Linux / Kubernetes / IIS-free hosting.',
    content: `FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["MailRelay.Api.csproj", "./"]
RUN dotnet restore "MailRelay.Api.csproj"
COPY . .
RUN dotnet publish "MailRelay.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "MailRelay.Api.dll"]`,
  },
  {
    path: 'Migration/HameemWorkerClientExample.cs',
    folder: 'Migration',
    language: 'csharp',
    summary: 'Replaces your old MailServiceTest.cs to call the new MailRelay API with sender masking, CC, attachments, and templates.',
    content: `using System.Net.Http.Json;
using System.Text;

namespace hameemWorkerService.Service;

/// <summary>
/// Drop-in replacement for your previous MailServiceTest.cs calling the new MailRelay .NET API.
/// Supports sender masking (noreply@domain.com), CC, attachments, Important flags, and templates.
/// </summary>
public sealed class MailRelayApiClient
{
    private readonly HttpClient _http;

    public MailRelayApiClient(HttpClient http, string apiKey)
    {
        _http = http;
        _http.DefaultRequestHeaders.Remove("X-Api-Key");
        _http.DefaultRequestHeaders.Add("X-Api-Key", apiKey);
    }

    public async Task RunMigratedTestsAsync(CancellationToken ct = default)
    {
        // 1. Masked Simple Notification (noreply@domain.com)
        await _http.PostAsJsonAsync("/api/v1/mail/send", new
        {
            fromDisplayName = "Ha-Meem Notifications",
            fromMaskedAddress = "noreply@hameemgroup.com",
            replyTo = "helpdesk@hameemgroup.com",
            to = new[] { "rakibul.it@hameemgroup.com" },
            subject = $"Masked Notification - {DateTime.Now:yyyy-MM-dd HH:mm:ss}",
            body = "<h2>Masked Notification</h2><p>Sent cleanly with noreply@hameemgroup.com masking.</p>",
            isHtml = true,
            priority = "Normal",
            category = "Notification"
        }, ct);

        // 2. Important Mail with CC + Attachment
        var attachmentBytes = Encoding.UTF8.GetBytes($"Generated: {DateTime.Now:O}\\nVerified by MailRelay API.");
        await _http.PostAsJsonAsync("/api/v1/mail/send", new
        {
            profileId = "alerts",
            to = new[] { "rakibul.it@hameemgroup.com" },
            cc = new[] { "hameem.helpdesk@hameemgroup.com" },
            subject = $"[IMPORTANT] OT Compliance Report - {DateTime.Now:yyyy-MM-dd}",
            templateId = "ot-compliance",
            templateVariables = new Dictionary<string, string>
            {
                ["unitName"] = "Test Unit",
                ["otType"] = "64-70",
                ["startDate"] = DateTime.Now.AddDays(-7).ToString("yyyy-MM-dd"),
                ["endDate"] = DateTime.Now.ToString("yyyy-MM-dd"),
                ["flaggedCount"] = "14"
            },
            priority = "High",
            category = "Compliance",
            idempotencyKey = $"ot-test-unit-{DateTime.UtcNow:yyyyMMdd}",
            attachments = new[]
            {
                new
                {
                    fileName = "test_attachment.txt",
                    contentType = "text/plain",
                    contentBase64 = Convert.ToBase64String(attachmentBytes)
                }
            }
        }, ct);
    }
}`,
  },
];
