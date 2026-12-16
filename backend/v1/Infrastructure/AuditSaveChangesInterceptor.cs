// ============================================================
//  AuditSaveChangesInterceptor.cs
//  Runs on every SaveChanges, so repositories and services never
//  write audit code by hand:
//    1. Fills AuditBase fields (CreatedBy, UpdatedAt/By, DeletedAt/By)
//    2. Records each Insert/Update/Delete in the AuditLogs table
//       (shown by GET /rbac/administration/audit-logs)
//    3. Writes the same action to the user's text log ("Database" type)
// ============================================================

using System.Security.Claims;
using System.Text.Json;
using Calcifer.Api.DbContexts.AuthModels;
using Calcifer.Api.DbContexts.Common;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Helper.LogWriter;
using Calcifer.Api.Rbac.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Calcifer.Api.Infrastructure
{
	public class AuditSaveChangesInterceptor : SaveChangesInterceptor
	{
		// Never audit the audit table itself, caches, or token stores.
		// Mail messages, attachments and sessions are skipped too: their values
		// (bodies, recipient lists, password-reset links, file paths, secret
		// hashes) must never be copied to AuditLogs or the text logs.
		private static readonly HashSet<Type> SkippedTypes =
		[
			typeof(AuditLog), typeof(PermissionCache), typeof(UserRefreshToken),
			typeof(MailMessage), typeof(MailAttachment), typeof(MailSession)
		];

		// Values of these properties are never written to logs
		private static readonly string[] SensitiveNames = ["Password", "Token", "Secret", "SecurityStamp", "ConcurrencyStamp"];

		private readonly IHttpContextAccessor _httpContextAccessor;
		private readonly ILogWriter _logger;

		private readonly List<PendingAudit> _pending = [];
		private bool _savingAuditRows;

		public AuditSaveChangesInterceptor(IHttpContextAccessor httpContextAccessor, ILogWriter logger)
		{
			_httpContextAccessor = httpContextAccessor;
			_logger = logger;
		}

		private sealed record PendingAudit(EntityEntry Entry, string Action, string? OldValue, string? NewValue);

		public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
			DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
		{
			if (eventData.Context != null && !_savingAuditRows)
				CaptureChanges(eventData.Context);

			return base.SavingChangesAsync(eventData, result, cancellationToken);
		}

		public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
		{
			if (eventData.Context != null && !_savingAuditRows)
				CaptureChanges(eventData.Context);

			return base.SavingChanges(eventData, result);
		}

		public override async ValueTask<int> SavedChangesAsync(
			SaveChangesCompletedEventData eventData, int result, CancellationToken cancellationToken = default)
		{
			if (eventData.Context != null && !_savingAuditRows && _pending.Count > 0)
				await WriteAuditAsync(eventData.Context, cancellationToken);

			return await base.SavedChangesAsync(eventData, result, cancellationToken);
		}

		public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
		{
			if (eventData.Context != null && !_savingAuditRows && _pending.Count > 0)
				WriteAuditAsync(eventData.Context, CancellationToken.None).GetAwaiter().GetResult();

			return base.SavedChanges(eventData, result);
		}

		public override Task SaveChangesFailedAsync(DbContextErrorEventData eventData, CancellationToken cancellationToken = default)
		{
			_pending.Clear();
			return base.SaveChangesFailedAsync(eventData, cancellationToken);
		}

		// ── Step 1: before save — stamp audit fields, snapshot changes ──

		private void CaptureChanges(DbContext context)
		{
			var userId = CurrentUserId() ?? "system";
			var now = DateTime.UtcNow;

			foreach (var entry in context.ChangeTracker.Entries())
			{
				if (entry.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted)) continue;
				if (SkippedTypes.Contains(entry.Entity.GetType())) continue;

				var action = entry.State switch
				{
					EntityState.Added => "Insert",
					EntityState.Deleted => "Delete",
					_ => "Update"
				};

				if (entry.Entity is AuditBase audited)
				{
					switch (entry.State)
					{
						case EntityState.Added:
							audited.CreatedAt = now;
							audited.CreatedBy ??= userId;
							break;

						case EntityState.Modified when audited.IsDeleted && !(bool)entry.Property(nameof(AuditBase.IsDeleted)).OriginalValue!:
							// RepositoryBase.Remove() soft-deletes → log it as a Delete
							audited.DeletedAt = now;
							audited.DeletedBy = userId;
							action = "SoftDelete";
							break;

						case EntityState.Modified:
							audited.UpdatedAt = now;
							audited.UpdatedBy = userId;
							break;
					}
				}

				var (oldValue, newValue) = SnapshotValues(entry);
				_pending.Add(new PendingAudit(entry, action, oldValue, newValue));
			}
		}

		private static (string? Old, string? New) SnapshotValues(EntityEntry entry)
		{
			var oldValues = new Dictionary<string, object?>();
			var newValues = new Dictionary<string, object?>();

			foreach (var prop in entry.Properties)
			{
				var name = prop.Metadata.Name;
				var sensitive = SensitiveNames.Any(s => name.Contains(s, StringComparison.OrdinalIgnoreCase));

				switch (entry.State)
				{
					case EntityState.Added:
						if (!prop.IsTemporary) newValues[name] = sensitive ? "***" : prop.CurrentValue;
						break;
					case EntityState.Deleted:
						oldValues[name] = sensitive ? "***" : prop.OriginalValue;
						break;
					case EntityState.Modified when prop.IsModified && !Equals(prop.OriginalValue, prop.CurrentValue):
						oldValues[name] = sensitive ? "***" : prop.OriginalValue;
						newValues[name] = sensitive ? "***" : prop.CurrentValue;
						break;
				}
			}

			return (oldValues.Count > 0 ? JsonSerializer.Serialize(oldValues) : null,
					newValues.Count > 0 ? JsonSerializer.Serialize(newValues) : null);
		}

		// ── Step 2: after save — keys are real now, write audit rows ──

		private async Task WriteAuditAsync(DbContext context, CancellationToken ct)
		{
			var pending = _pending.ToList();
			_pending.Clear();

			var http = _httpContextAccessor.HttpContext;
			var userId = CurrentUserId() ?? "system";
			var correlationId = _logger.GetCorrelationId();

			var rows = pending.Select(p => new AuditLog
			{
				Timestamp = DateTime.UtcNow,
				UserId = userId,
				UserName = http?.User.FindFirst(ClaimTypes.Name)?.Value ?? http?.User.FindFirst("name")?.Value,
				UserEmail = http?.User.FindFirst(ClaimTypes.Email)?.Value ?? http?.User.FindFirst("email")?.Value,
				Module = "Database",
				Resource = p.Entry.Metadata.ClrType.Name,
				ResourceId = KeyOf(p.Entry),
				Action = p.Action,
				Status = "Success",
				IpAddress = http?.Connection.RemoteIpAddress?.ToString(),
				OldValue = p.OldValue,
				NewValue = p.NewValue,
				CorrelationId = correlationId,
				Details = $"{p.Action} {p.Entry.Metadata.ClrType.Name}"
			}).ToList();

			try
			{
				_savingAuditRows = true;
				context.Set<AuditLog>().AddRange(rows);
				await context.SaveChangesAsync(ct);
			}
			catch (Exception ex)
			{
				// Auditing must never break the business operation that already succeeded
				await _logger.LogErrorAsync("Failed to write AuditLog rows", ex);
			}
			finally
			{
				_savingAuditRows = false;
			}

			foreach (var row in rows)
			{
				await _logger.LogAsync(new LogEntry
				{
					LogType = "Database",
					Module = "Database",
					Message = $"{row.Action} {row.Resource} #{row.ResourceId}",
					Detail = row.NewValue ?? row.OldValue,
					UserId = userId == "system" ? null : userId
				});
			}
		}

		private static string? KeyOf(EntityEntry entry)
		{
			var key = entry.Metadata.FindPrimaryKey();
			if (key == null) return null;
			return string.Join(",", key.Properties.Select(p => entry.Property(p.Name).CurrentValue?.ToString()));
		}

		private string? CurrentUserId()
		{
			var user = _httpContextAccessor.HttpContext?.User;
			return user?.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user?.FindFirst("sub")?.Value;
		}
	}
}
