using System;
using System.IO;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;

namespace Calcifer.Api.Helper.LogWriter
{
  /// <summary>
  /// Dynamic Log Writer Helper - Centralized logging for all application operations
  /// Writes to: /logs/{yyyy-MM-dd}/{userId}.txt — one file per user per day
  /// Format: one JSON object per line, so LogReader can page through it quickly
  /// </summary>
  public interface ILogWriter
  {
    Task LogAsync(LogEntry logEntry);
    Task LogActionAsync(string action, string module, string detail, string? correlationId = null);
    Task LogValidationAsync(string validation, string result, string? details = null, string? correlationId = null);
    Task LogErrorAsync(string error, Exception? exception = null, string? correlationId = null);
    Task LogResponseAsync(string endpoint, string method, int statusCode, string responseBody, string? correlationId = null);
    Task LogApiCallAsync(string endpoint, string method, int statusCode, long durationMs);
    string GetCorrelationId();
  }

  /// <summary>
  /// ANSI Color codes for modern terminal output
  /// </summary>
  public static class AnsiColors
  {
    public const string Reset = "\u001b[0m";
    
    // Foreground Colors - Standard
    public const string Black = "\u001b[30m";
    public const string Red = "\u001b[31m";
    public const string Green = "\u001b[32m";
    public const string Yellow = "\u001b[33m";
    public const string Blue = "\u001b[34m";
    public const string Magenta = "\u001b[35m";
    public const string Cyan = "\u001b[36m";
    public const string White = "\u001b[37m";
    
    // Foreground Colors - Bright
    public const string BrightBlack = "\u001b[90m";
    public const string BrightRed = "\u001b[91m";
    public const string BrightGreen = "\u001b[92m";
    public const string BrightYellow = "\u001b[93m";
    public const string BrightBlue = "\u001b[94m";
    public const string BrightMagenta = "\u001b[95m";
    public const string BrightCyan = "\u001b[96m";
    public const string BrightWhite = "\u001b[97m";
    
    // Text Styles
    public const string Bold = "\u001b[1m";
    public const string Dim = "\u001b[2m";
    public const string Italic = "\u001b[3m";
    public const string Underline = "\u001b[4m";
  }

  public class LogEntry
  {
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string CorrelationId { get; set; } = string.Empty;
    public string LogType { get; set; } = string.Empty;
    public string Module { get; set; } = string.Empty;
    public string? Endpoint { get; set; }
    public string? Method { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Detail { get; set; }
    public int? StatusCode { get; set; }
    public long? DurationMs { get; set; }
    public string? IpAddress { get; set; }
    public string? UserId { get; set; }
    [JsonIgnore]
    public Exception? Exception { get; set; }
    public string? ExceptionType { get; set; }
    public string? StackTrace { get; set; }
  }

  public class DynamicLogWriter : ILogWriter
  {
    internal const string AnonymousUser = "anonymous";
    internal static readonly JsonSerializerOptions JsonOptions = new()
    {
      DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly string _logDirectory;
    private readonly IHttpContextAccessor? _httpContextAccessor;
    private readonly string _fallbackCorrelationId = Guid.NewGuid().ToString();

    // Singleton writer + many concurrent requests → serialize file appends
    // so lines are never interleaved or dropped with "file in use" errors.
    private readonly SemaphoreSlim _writeLock = new(1, 1);

    public DynamicLogWriter(string? baseDirectory = null, IHttpContextAccessor? httpContextAccessor = null)
    {
      var baseDir = baseDirectory ?? AppDomain.CurrentDomain.BaseDirectory;
      _logDirectory = Path.Combine(baseDir, "logs");
      _httpContextAccessor = httpContextAccessor;
      EnsureDirectoryExists(_logDirectory);
    }

    public string LogDirectory => _logDirectory;

    private static void EnsureDirectoryExists(string path)
    {
      try
      {
        Directory.CreateDirectory(path);
      }
      catch (UnauthorizedAccessException ex)
      {
        // ✅ FIX: Log to console if file write fails (for IIS debugging)
        Console.WriteLine($"[LogWriter] WARNING: Failed to create log directory at '{path}'");
        Console.WriteLine($"[LogWriter] Exception: {ex.Message}");
        Console.WriteLine($"[LogWriter] Check IIS Application Pool identity has write permissions.");
      }
      catch (IOException ex)
      {
        Console.WriteLine($"[LogWriter] ERROR: I/O error creating log directory: {ex.Message}");
      }
    }

    /// <summary>
    /// Correlation ID of the current HTTP request (TraceIdentifier),
    /// or a process-level ID for background work (seeding, startup).
    /// </summary>
    public string GetCorrelationId()
      => _httpContextAccessor?.HttpContext?.TraceIdentifier ?? _fallbackCorrelationId;

    /// <summary>
    /// Core logging method - appends one JSON line to logs/{yyyy-MM-dd}/{userId}.txt
    /// </summary>
    public async Task LogAsync(LogEntry logEntry)
    {
      try
      {
        EnrichFromHttpContext(logEntry);

        if (logEntry.Exception != null)
        {
          logEntry.ExceptionType ??= logEntry.Exception.GetType().Name;
          logEntry.StackTrace ??= logEntry.Exception.StackTrace;
          logEntry.Detail ??= logEntry.Exception.Message;
        }

        var dayDirectory = Path.Combine(_logDirectory, logEntry.Timestamp.ToString("yyyy-MM-dd"));
        var filePath = Path.Combine(dayDirectory, $"{ToSafeFileName(logEntry.UserId)}.txt");
        var line = JsonSerializer.Serialize(logEntry, JsonOptions) + Environment.NewLine;

        await _writeLock.WaitAsync();
        try
        {
          Directory.CreateDirectory(dayDirectory);
          await File.AppendAllTextAsync(filePath, line, Encoding.UTF8);
        }
        finally
        {
          _writeLock.Release();
        }
      }
      catch (UnauthorizedAccessException ex)
      {
        // ✅ FIX: Log to console if file write fails
        Console.WriteLine($"[LogWriter] PERMISSION ERROR: Cannot write to log file.");
        Console.WriteLine($"[LogWriter] Details: {ex.Message}");
        Console.WriteLine($"[LogWriter] Check IIS Application Pool identity permissions.");
      }
      catch (Exception ex)
      {
        // ✅ FIX: Fallback to console for any other logging errors
        Console.WriteLine($"[LogWriter Error] {ex.Message}");
      }
    }

    /// <summary>
    /// Fill correlation ID, user and IP from the current request when the caller did not.
    /// </summary>
    private void EnrichFromHttpContext(LogEntry entry)
    {
      var ctx = _httpContextAccessor?.HttpContext;

      if (string.IsNullOrEmpty(entry.CorrelationId))
        entry.CorrelationId = GetCorrelationId();

      if (ctx == null) return;

      entry.UserId ??= ctx.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? ctx.User.FindFirst("sub")?.Value;
      entry.IpAddress ??= ctx.Connection.RemoteIpAddress?.ToString();
    }

    /// <summary>
    /// User IDs become file names — strip anything that is not safe in a path.
    /// </summary>
    internal static string ToSafeFileName(string? userId)
    {
      if (string.IsNullOrWhiteSpace(userId)) return AnonymousUser;

      var sb = new StringBuilder(userId.Length);
      foreach (var c in userId)
        sb.Append(char.IsLetterOrDigit(c) || c == '-' || c == '_' ? c : '_');
      return sb.ToString();
    }

    /// <summary>
    /// Log action (e.g., "User Login", "Permission Check", "License Validation")
    /// </summary>
    public Task LogActionAsync(string action, string module, string detail, string? correlationId = null)
      => LogAsync(new LogEntry
      {
        LogType = "Action",
        Module = module,
        Message = action,
        Detail = detail,
        CorrelationId = correlationId ?? string.Empty
      });

    /// <summary>
    /// Log validation (e.g., "Email Validation Passed", "RBAC Permission Denied")
    /// </summary>
    public Task LogValidationAsync(string validation, string result, string? details = null, string? correlationId = null)
      => LogAsync(new LogEntry
      {
        LogType = "Validation",
        Module = "System",
        Message = validation,
        Detail = $"Result: {result}. {details}",
        CorrelationId = correlationId ?? string.Empty
      });

    /// <summary>
    /// Log errors with full exception details (stack trace, message)
    /// </summary>
    public Task LogErrorAsync(string error, Exception? exception = null, string? correlationId = null)
      => LogAsync(new LogEntry
      {
        LogType = "Error",
        Module = "System",
        Message = error,
        Exception = exception,
        Detail = exception?.InnerException?.Message,
        CorrelationId = correlationId ?? string.Empty
      });

    /// <summary>
    /// Log HTTP responses (endpoint, method, status code, response body)
    /// </summary>
    public Task LogResponseAsync(string endpoint, string method, int statusCode, string responseBody, string? correlationId = null)
      => LogAsync(new LogEntry
      {
        LogType = "Response",
        Module = "HTTP",
        Endpoint = endpoint,
        Method = method,
        StatusCode = statusCode,
        Message = $"{method} {endpoint} -> {statusCode}",
        Detail = responseBody,
        CorrelationId = correlationId ?? string.Empty
      });

    /// <summary>
    /// Log one API call (written by RequestLoggingMiddleware for every request)
    /// </summary>
    public Task LogApiCallAsync(string endpoint, string method, int statusCode, long durationMs)
      => LogAsync(new LogEntry
      {
        LogType = "Api",
        Module = "HTTP",
        Endpoint = endpoint,
        Method = method,
        StatusCode = statusCode,
        DurationMs = durationMs,
        Message = $"{method} {endpoint} -> {statusCode} ({durationMs} ms)"
      });
  }

  /// <summary>
  /// Extension methods for convenient logging throughout the application
  /// </summary>
  public static class LogWriterExtensions
  {
    /// <summary>
    /// Register ILogWriter as singleton. Logs go to {ContentRootPath}/logs
    /// (IIS-safe: ContentRootPath is the real app directory).
    /// </summary>
    public static void AddDynamicLogWriter(this IServiceCollection services)
    {
      services.AddHttpContextAccessor();
      services.AddSingleton<ILogWriter>(sp =>
      {
        var hostingEnv = sp.GetRequiredService<IWebHostEnvironment>();
        return new DynamicLogWriter(hostingEnv.ContentRootPath, sp.GetRequiredService<IHttpContextAccessor>());
      });
    }
  }
}
