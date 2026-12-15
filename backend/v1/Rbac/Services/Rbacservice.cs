using Calcifer.Api.DbContexts;
using Calcifer.Api.DbContexts.AuthModels;
using Calcifer.Api.Helper.LogWriter;
using Calcifer.Api.Rbac.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using Calcifer.Api.Rbac.DTOs;
using Calcifer.Api.Rbac.Interfaces;

namespace Calcifer.Api.Rbac.Services
{
	public class RbacService
	{
		private readonly CalciferAppDbContext _db;
		private readonly UserManager<ApplicationUser> _userMgr;
		private readonly RoleManager<ApplicationRole> _roleMgr;
		private readonly ILogWriter _logger;

		// Sentinel UnitId used for the global PermissionCache row
		// null = global (cross-unit) — matches the entity's nullable FK to OrganizationUnits
		private static readonly int? GlobalUnitId = null;

		public RbacService(
			CalciferAppDbContext db,
			UserManager<ApplicationUser> userMgr,
			RoleManager<ApplicationRole> roleMgr,
			ILogWriter logger)
		{
			_db = db;
			_userMgr = userMgr;
			_roleMgr = roleMgr;
			_logger = logger;
		}

		// ────────────────────────────────────────────────────────────────────
		//  RESOLUTION
		// ────────────────────────────────────────────────────────────────────

		public async Task<IReadOnlySet<string>> GetPermissionsAsync(
			string userId, CancellationToken ct = default)
		{
			try
			{
				var cache = await _db.PermissionCache
					.AsNoTracking()
					.FirstOrDefaultAsync(pc => pc.UserId == userId && pc.UnitId == GlobalUnitId, ct);

				// Stale = older than 5 minutes or missing
				var isStale = cache == null
							 || cache.GeneratedAt < DateTime.UtcNow.AddMinutes(-5);

				if (isStale)
				{
					await _logger.LogActionAsync(
						"Permission cache stale, recomputing",
						"RBAC",
						$"UserId: {userId}",
						_logger.GetCorrelationId());

					await RecomputeCacheAsync(userId, ct);
					cache = await _db.PermissionCache
						.AsNoTracking()
						.FirstOrDefaultAsync(pc => pc.UserId == userId && pc.UnitId == GlobalUnitId, ct);
				}

				if (cache == null) return new HashSet<string>();

				return JsonSerializer.Deserialize<HashSet<string>>(cache.PermissionsJson)
						 ?? new HashSet<string>();
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to get permissions for user {userId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<bool> HasPermissionAsync(
			string userId, string module, string resource, string action,
			CancellationToken ct = default)
		{
			try
			{
				var perms = await GetPermissionsAsync(userId, ct);
				var key = $"{module}:{resource}:{action}";

				// wildcard support: Module:*:* and *:*:*
				var hasPermission = perms.Contains(key)
					|| perms.Contains($"{module}:*:*")
					|| perms.Contains("*:*:*");

				await _logger.LogValidationAsync(
					"Permission check",
					hasPermission ? "Granted" : "Denied",
					$"UserId: {userId}, Permission: {key}",
					_logger.GetCorrelationId());

				return hasPermission;
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to check permission for user {userId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<IEnumerable<string>> BuildJwtPermissionClaimsAsync(
			string userId, CancellationToken ct = default)
		{
			try
			{
				await _logger.LogActionAsync(
					"Build JWT permission claims",
					"RBAC",
					$"UserId: {userId}",
					_logger.GetCorrelationId());

				await RecomputeCacheAsync(userId, ct);
				return await GetPermissionsAsync(userId, ct);
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to build JWT claims for user {userId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		// ────────────────────────────────────────────────────────────────────
		//  CACHE
		// ────────────────────────────────────────────────────────────────────

		public async Task InvalidateCacheAsync(string userId, CancellationToken ct = default)
		{
			try
			{
				await _logger.LogActionAsync(
					"Invalidate permission cache",
					"RBAC",
					$"UserId: {userId}",
					_logger.GetCorrelationId());

				var rows = await _db.PermissionCache
					.Where(pc => pc.UserId == userId)
					.ToListAsync(ct);

				_db.PermissionCache.RemoveRange(rows);
				await _db.SaveChangesAsync(ct);

				await _logger.LogActionAsync(
					"Permission cache invalidated",
					"RBAC",
					$"UserId: {userId}, Rows removed: {rows.Count}",
					_logger.GetCorrelationId());
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync("Failed to invalidate permission cache", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		public async Task RecomputeCacheAsync(string userId, CancellationToken ct = default)
		{
			try
			{
				await _logger.LogActionAsync(
					"Recompute permission cache",
					"RBAC",
					$"UserId: {userId} - rebuilding permissions",
					_logger.GetCorrelationId());

				var now = DateTime.UtcNow;

				// ── Step 1: active role IDs from UserUnitRoles ───────────────
				var roleIds = await _db.UserUnitRoles
					.Where(uur => uur.UserId == userId
								 && !uur.IsDeleted
								 && (uur.ValidTo == null || uur.ValidTo > now))
					.Select(uur => uur.RoleId)
					.Distinct()
					.ToListAsync(ct);

				// ── Step 2: all permissions granted by those roles ───────────
				var roleKeys = await _db.RolePermissions
					.Where(rp => roleIds.Contains(rp.RoleId) && !rp.IsDeleted)
					.Include(rp => rp.Permission)
					.Select(rp => $"{rp.Permission.Module}:{rp.Permission.Resource}:{rp.Permission.Action}")
					.ToListAsync(ct);

				var permSet = new HashSet<string>(roleKeys);

				// ── Step 3: apply direct overrides ───────────────────────────
				var overrides = await _db.UserDirectPermissions
					.Where(udp => udp.UserId == userId
								 && !udp.IsDeleted
								 && (udp.ExpiresAt == null || udp.ExpiresAt > now))
					.Include(udp => udp.Permission)
					.ToListAsync(ct);

				foreach (var o in overrides)
				{
					var key = $"{o.Permission.Module}:{o.Permission.Resource}:{o.Permission.Action}";
					if (o.IsGranted) permSet.Add(key);
					else permSet.Remove(key);
				}

				// ── Step 4: upsert global cache row ──────────────────────────
				var json = JsonSerializer.Serialize(permSet.OrderBy(k => k).ToList());

				var existing = await _db.PermissionCache
					.IgnoreQueryFilters()
					.FirstOrDefaultAsync(pc => pc.UserId == userId && pc.UnitId == GlobalUnitId, ct);

				if (existing == null)
				{
					_db.PermissionCache.Add(new PermissionCache
					{
						UserId = userId,
						UnitId = GlobalUnitId,
						PermissionsJson = json,
						GeneratedAt = now
					});
				}
				else
				{
					existing.PermissionsJson = json;
					existing.GeneratedAt = now;
				}

				await _db.SaveChangesAsync(ct);

				await _logger.LogActionAsync(
					"Cache rebuilt successfully",
					"RBAC",
					$"UserId: {userId} - {permSet.Count} permissions computed",
					_logger.GetCorrelationId());
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to recompute cache for user {userId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		// ────────────────────────────────────────────────────────────────────
		//  USER ↔ ROLE ↔ UNIT
		// ────────────────────────────────────────────────────────────────────

		public async Task<(bool Success, string Message)> AssignUserToUnitRoleAsync(
			string userId, string roleId, int unitId,
			DateTime? validFrom = null, DateTime? validTo = null,
			string? assignedBy = null, CancellationToken ct = default)
		{
			try
			{
				var exists = await _db.UserUnitRoles
					.AnyAsync(uur => uur.UserId == userId
									&& uur.RoleId == roleId
									&& uur.UnitId == unitId
									&& !uur.IsDeleted, ct);

				if (exists)
				{
					await _logger.LogValidationAsync(
						"Assign user to role",
						"Already exists",
						$"UserId: {userId}, RoleId: {roleId}, UnitId: {unitId}",
						_logger.GetCorrelationId());

					return (false, "User already has this role at this unit.");
				}

				_db.UserUnitRoles.Add(new UserUnitRole
				{
					UserId = userId,
					RoleId = roleId,
					UnitId = unitId,
					ValidFrom = validFrom,
					ValidTo = validTo,
					CreatedBy = assignedBy,
					CreatedAt = DateTime.UtcNow,
					StatusId = 1
				});

				// Keep ASP.NET Identity UserRoles in sync so JWT ClaimTypes.Role works
				var user = await _userMgr.FindByIdAsync(userId);
				var role = await _roleMgr.FindByIdAsync(roleId);
				if (user != null && role?.Name != null
					&& !await _userMgr.IsInRoleAsync(user, role.Name))
				{
					await _userMgr.AddToRoleAsync(user, role.Name);
				}

				await _db.SaveChangesAsync(ct);
				await RecomputeCacheAsync(userId, ct);

				await _logger.LogActionAsync(
					"User assigned to role",
					"RBAC",
					$"UserId: {userId}, RoleId: {roleId}, UnitId: {unitId}",
					_logger.GetCorrelationId());

				return (true, "Role assigned successfully.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to assign user {userId} to role {roleId} at unit {unitId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<(bool Success, string Message)> RevokeUserUnitRoleAsync(
			string userId, string roleId, int unitId,
			string? revokedBy = null, CancellationToken ct = default)
		{
			try
			{
				var row = await _db.UserUnitRoles
					.FirstOrDefaultAsync(uur => uur.UserId == userId
										 && uur.RoleId == roleId
										 && uur.UnitId == unitId
										 && !uur.IsDeleted, ct);

				if (row == null)
				{
					await _logger.LogValidationAsync(
						"Revoke user role",
						"Not found",
						$"UserId: {userId}, RoleId: {roleId}, UnitId: {unitId}",
						_logger.GetCorrelationId());

					return (false, "Role assignment not found.");
				}

				row.IsDeleted = true;
				row.DeletedAt = DateTime.UtcNow;
				row.DeletedBy = revokedBy;

				// Remove from Identity only if no other unit still holds this role
				var stillHolds = await _db.UserUnitRoles
					.AnyAsync(uur => uur.UserId == userId
									&& uur.RoleId == roleId
									&& uur.UnitId != unitId
									&& !uur.IsDeleted, ct);

				if (!stillHolds)
				{
					var user = await _userMgr.FindByIdAsync(userId);
					var role = await _roleMgr.FindByIdAsync(roleId);
					if (user != null && role?.Name != null)
						await _userMgr.RemoveFromRoleAsync(user, role.Name);
				}

				await _db.SaveChangesAsync(ct);
				await RecomputeCacheAsync(userId, ct);

				await _logger.LogActionAsync(
					"User role revoked",
					"RBAC",
					$"UserId: {userId}, RoleId: {roleId}, UnitId: {unitId}",
					_logger.GetCorrelationId());

				return (true, "Role revoked successfully.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to revoke user {userId} role {roleId} at unit {unitId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<IEnumerable<UserUnitRoleDto>> GetUserUnitRolesAsync(
			string userId, CancellationToken ct = default)
		{
			try
			{
				await _logger.LogActionAsync(
					"Get user unit roles",
					"RBAC",
					$"UserId: {userId}",
					_logger.GetCorrelationId());

				var now = DateTime.UtcNow;

				return await _db.UserUnitRoles
					.Where(uur => uur.UserId == userId && !uur.IsDeleted)
					.Include(uur => uur.Role)
					.Include(uur => uur.Unit)
					.Select(uur => new UserUnitRoleDto(
						uur.UserId,
						uur.RoleId,
						uur.Role.Name ?? string.Empty,
						uur.UnitId,
						uur.Unit.Name,
						uur.ValidFrom,
						uur.ValidTo,
						uur.ValidTo == null || uur.ValidTo > now
					))
					.ToListAsync(ct);
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to get user unit roles for {userId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		// ────────────────────────────────────────────────────────────────────
		//  DIRECT PERMISSION OVERRIDES
		// ────────────────────────────────────────────────────────────────────

		public async Task<(bool Success, string Message)> SetDirectPermissionAsync(
			string userId, int permissionId, bool isGranted,
			DateTime? expiresAt = null, string? grantedBy = null,
			CancellationToken ct = default)
		{
			try
			{
				var existing = await _db.UserDirectPermissions
					.IgnoreQueryFilters()
					.FirstOrDefaultAsync(udp => udp.UserId == userId
										 && udp.PermissionId == permissionId, ct);

				var now = DateTime.UtcNow;

				if (existing == null)
				{
					_db.UserDirectPermissions.Add(new UserDirectPermission
					{
						UserId = userId,
						PermissionId = permissionId,
						IsGranted = isGranted,
						ExpiresAt = expiresAt,
						GrantedBy = grantedBy,
						CreatedAt = now,
						CreatedBy = grantedBy,
						IsDeleted = false,
						StatusId = 1
					});
				}
				else
				{
					existing.IsGranted = isGranted;
					existing.ExpiresAt = expiresAt;
					existing.GrantedBy = grantedBy;
					existing.IsDeleted = false;
					existing.UpdatedAt = now;
					existing.UpdatedBy = grantedBy;
				}

				await _db.SaveChangesAsync(ct);
				await RecomputeCacheAsync(userId, ct);

				var verb = isGranted ? "granted" : "denied";
				await _logger.LogActionAsync(
					$"Direct permission {verb}",
					"RBAC",
					$"UserId: {userId}, PermissionId: {permissionId}, ExpiresAt: {expiresAt}",
					_logger.GetCorrelationId());

				return (true, $"Permission {verb} successfully.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to set direct permission for user {userId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<(bool Success, string Message)> RemoveDirectPermissionAsync(
			string userId, int permissionId,
			string? removedBy = null, CancellationToken ct = default)
		{
			try
			{
				var row = await _db.UserDirectPermissions
					.FirstOrDefaultAsync(udp => udp.UserId == userId
										 && udp.PermissionId == permissionId
										 && !udp.IsDeleted, ct);

				if (row == null)
				{
					await _logger.LogValidationAsync(
						"Remove direct permission",
						"Not found",
						$"UserId: {userId}, PermissionId: {permissionId}",
						_logger.GetCorrelationId());

					return (false, "Direct permission override not found.");
				}

				row.IsDeleted = true;
				row.DeletedAt = DateTime.UtcNow;
				row.DeletedBy = removedBy;

				await _db.SaveChangesAsync(ct);
				await RecomputeCacheAsync(userId, ct);

				await _logger.LogActionAsync(
					"Direct permission removed",
					"RBAC",
					$"UserId: {userId}, PermissionId: {permissionId}",
					_logger.GetCorrelationId());

				return (true, "Direct permission override removed.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to remove direct permission for user {userId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<IEnumerable<PermissionDto>> GetRolePermissionsAsync(
			string roleId, CancellationToken ct = default)
		{
			try
			{
				await _logger.LogActionAsync(
					"Get role permissions",
					"RBAC",
					$"RoleId: {roleId}",
					_logger.GetCorrelationId());

				return await _db.RolePermissions
					.Where(rp => rp.RoleId == roleId && !rp.IsDeleted)
					.Include(rp => rp.Permission)
					.Select(rp => new PermissionDto(
						rp.Permission.Id,
						rp.Permission.Module,
						rp.Permission.Resource,
						rp.Permission.Action,
						rp.Permission.Description
					))
					.ToListAsync(ct);
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync($"Failed to get role permissions for role {roleId}", ex, _logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<(bool Success, string Message)> AssignPermissionToRoleAsync(
			string roleId, int permissionId,
			string? assignedBy = null, CancellationToken ct = default)
		{
			try
			{
				var exists = await _db.RolePermissions
					.AnyAsync(rp => rp.RoleId == roleId
								 && rp.PermissionId == permissionId
								 && !rp.IsDeleted, ct);

				if (exists)
				{
					await _logger.LogValidationAsync(
						"Assign permission to role",
						"Already exists",
						$"RoleId: {roleId}, PermissionId: {permissionId}",
						_logger.GetCorrelationId());

					return (false, "Role already has this permission.");
				}

				_db.RolePermissions.Add(new RolePermission
				{
					RoleId = roleId,
					PermissionId = permissionId,
					CreatedBy = assignedBy,
					CreatedAt = DateTime.UtcNow,
					StatusId = 1
				});

				await _db.SaveChangesAsync(ct);
				await _RebuildForRoleAsync(roleId, ct);

				await _logger.LogActionAsync(
					"Permission assigned to role",
					"RBAC",
					$"RoleId: {roleId}, PermissionId: {permissionId}",
					_logger.GetCorrelationId());

				return (true, "Permission assigned to role.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to assign permission {permissionId} to role {roleId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}

		public async Task<(bool Success, string Message)> RevokePermissionFromRoleAsync(
			string roleId, int permissionId,
			string? revokedBy = null, CancellationToken ct = default)
		{
			try
			{
				var row = await _db.RolePermissions
					.FirstOrDefaultAsync(rp => rp.RoleId == roleId
										&& rp.PermissionId == permissionId
										&& !rp.IsDeleted, ct);

				if (row == null)
				{
					await _logger.LogValidationAsync(
						"Revoke permission from role",
						"Not found",
						$"RoleId: {roleId}, PermissionId: {permissionId}",
						_logger.GetCorrelationId());

					return (false, "Role does not have this permission.");
				}

				row.IsDeleted = true;
				row.DeletedAt = DateTime.UtcNow;
				row.DeletedBy = revokedBy;

				await _db.SaveChangesAsync(ct);
				await _RebuildForRoleAsync(roleId, ct);

				await _logger.LogActionAsync(
					"Permission revoked from role",
					"RBAC",
					$"RoleId: {roleId}, PermissionId: {permissionId}",
					_logger.GetCorrelationId());

				return (true, "Permission revoked from role.");
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to revoke permission {permissionId} from role {roleId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}	
		}
		//  PRIVATE HELPERS
		// ────────────────────────────────────────────────────────────────────

		/// <summary>Rebuild cache for every user who holds a given role.</summary>
		private async Task _RebuildForRoleAsync(string roleId, CancellationToken ct)
		{
			try
			{
				var userIds = await _db.UserUnitRoles
					.Where(uur => uur.RoleId == roleId && !uur.IsDeleted)
					.Select(uur => uur.UserId)
					.Distinct()
					.ToListAsync(ct);

				await _logger.LogActionAsync(
					"Rebuild cache for role",
					"RBAC",
					$"RoleId: {roleId}, Users affected: {userIds.Count}",
					_logger.GetCorrelationId());

				foreach (var uid in userIds)
					await RecomputeCacheAsync(uid, ct);
			}
			catch (Exception ex)
			{
				await _logger.LogErrorAsync(
					$"Failed to rebuild cache for role {roleId}",
					ex,
					_logger.GetCorrelationId());
				throw;
			}
		}
	}
}