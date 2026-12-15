// ============================================================
//  LogReader.cs
//  Reads the per-user text logs written by DynamicLogWriter
//  (logs/{yyyy-MM-dd}/{userId}.txt, one JSON entry per line)
//  for the admin log viewer API.
// ============================================================

using System.Text.Json;
using Calcifer.Api.Rbac.DTOs;

namespace Calcifer.Api.Helper.LogWriter
{
  public record LogFileInfoDto(string UserId, long SizeBytes, DateTime LastWriteUtc);

  /// <summary>Query-string filters (all optional). Date defaults to today (UTC).</summary>
  public class LogQuery
  {
    public DateOnly? Date { get; set; }
    public string? UserId { get; set; }
    public string? LogType { get; set; }   // Api, Action, Validation, Error, Database, Response
    public string? Search { get; set; }    // message / detail / endpoint text, or an exact correlation ID
    public int? Page { get; set; }
    public int? PageSize { get; set; }
  }

  public interface ILogReaderService
  {
    /// <summary>One file per user who did something on that day.</summary>
    List<LogFileInfoDto> GetLogFiles(DateOnly date);

    /// <summary>Filtered, newest-first, paged log entries for a day (one user or all users).</summary>
    Task<PaginatedResponse<LogEntry>> GetLogsAsync(LogQuery query, CancellationToken ct = default);

    /// <summary>Full path of a user's log file for download, or null if it does not exist.</summary>
    string? GetLogFilePath(DateOnly date, string userId);

    /// <summary>Every entry of one user's log file for a day, in file (chronological) order. Null if the file does not exist.</summary>
    Task<List<LogEntry>?> GetLogFileEntriesAsync(DateOnly date, string userId, CancellationToken ct = default);
  }

  public class LogReaderService : ILogReaderService
  {
    private readonly string _logDirectory;

    public LogReaderService(IWebHostEnvironment env)
    {
      _logDirectory = Path.Combine(env.ContentRootPath, "logs");
    }

    private string DayDirectory(DateOnly date) => Path.Combine(_logDirectory, date.ToString("yyyy-MM-dd"));

    public List<LogFileInfoDto> GetLogFiles(DateOnly date)
    {
      var dir = DayDirectory(date);
      if (!Directory.Exists(dir)) return [];

      return new DirectoryInfo(dir).GetFiles("*.txt")
        .Select(f => new LogFileInfoDto(Path.GetFileNameWithoutExtension(f.Name), f.Length, f.LastWriteTimeUtc))
        .OrderByDescending(f => f.LastWriteUtc)
        .ToList();
    }

    public string? GetLogFilePath(DateOnly date, string userId)
    {
      // ToSafeFileName strips path characters — no "../" traversal possible
      var path = Path.Combine(DayDirectory(date), $"{DynamicLogWriter.ToSafeFileName(userId)}.txt");
      return File.Exists(path) ? path : null;
    }

    public async Task<List<LogEntry>?> GetLogFileEntriesAsync(DateOnly date, string userId, CancellationToken ct = default)
    {
      var path = GetLogFilePath(date, userId);
      if (path == null) return null;

      var entries = new List<LogEntry>();
      await foreach (var entry in ReadEntriesAsync(path, ct))
        entries.Add(entry);
      return entries;
    }

    public async Task<PaginatedResponse<LogEntry>> GetLogsAsync(LogQuery query, CancellationToken ct = default)
    {
      var date = query.Date ?? DateOnly.FromDateTime(DateTime.UtcNow);
      var page = Math.Max(query.Page ?? 1, 1);
      var pageSize = Math.Clamp(query.PageSize ?? 50, 1, 500);

      var files = string.IsNullOrWhiteSpace(query.UserId)
        ? GetLogFiles(date).Select(f => Path.Combine(DayDirectory(date), $"{f.UserId}.txt"))
        : new[] { GetLogFilePath(date, query.UserId) }.Where(p => p != null).Select(p => p!);

      var matches = new List<LogEntry>();
      foreach (var file in files)
      {
        await foreach (var entry in ReadEntriesAsync(file, ct))
        {
          if (!string.IsNullOrWhiteSpace(query.LogType) &&
              !entry.LogType.Equals(query.LogType, StringComparison.OrdinalIgnoreCase)) continue;

          if (!string.IsNullOrWhiteSpace(query.Search) &&
              !(entry.Message.Contains(query.Search, StringComparison.OrdinalIgnoreCase) ||
                (entry.Detail?.Contains(query.Search, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (entry.Endpoint?.Contains(query.Search, StringComparison.OrdinalIgnoreCase) ?? false) ||
                entry.CorrelationId.Equals(query.Search, StringComparison.OrdinalIgnoreCase))) continue;

          matches.Add(entry);
        }
      }

      var items = matches
        .OrderByDescending(e => e.Timestamp)
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .ToList();

      return new PaginatedResponse<LogEntry>(items, matches.Count, page, pageSize,
        (int)Math.Ceiling(matches.Count / (double)pageSize));
    }

    private static async IAsyncEnumerable<LogEntry> ReadEntriesAsync(
      string path, [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
      // FileShare.ReadWrite: the writer may be appending while we read
      await using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
      using var reader = new StreamReader(stream);

      string? line;
      while ((line = await reader.ReadLineAsync(ct)) != null)
      {
        if (string.IsNullOrWhiteSpace(line) || line[0] != '{') continue; // skip old multi-line format

        LogEntry? entry = null;
        try { entry = JsonSerializer.Deserialize<LogEntry>(line, DynamicLogWriter.JsonOptions); }
        catch (JsonException) { /* partially written last line — skip */ }

        if (entry != null) yield return entry;
      }
    }
  }
}
