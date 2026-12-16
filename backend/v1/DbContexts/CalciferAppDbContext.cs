using Calcifer.Api.DbContexts.AuthModels;
using Calcifer.Api.DbContexts.Common;
using Calcifer.Api.DbContexts.Licensing;
using Calcifer.Api.DbContexts.Models;
using Calcifer.Api.Features.Employees;
using Calcifer.Api.Features.MailConsole.Models;
using Calcifer.Api.Rbac.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.Reflection.Emit;
using System.Security;


namespace Calcifer.Api.DbContexts
{
	public class CalciferAppDbContext : IdentityDbContext<ApplicationUser, ApplicationRole, string>
	{
		public CalciferAppDbContext(DbContextOptions<CalciferAppDbContext> options)
				: base(options)
		{

		}


		// ── Common ───────────────────────────────────────────────
		public DbSet<CommonStatus> CommonStatus { get; set; }

		// ── Domain ───────────────────────────────────────────────
		public DbSet<PublicData> PublicData { get; set; }

		public DbSet<ApplicationUser> ApplicationUser { get; set; }
		public DbSet<ApplicationRole> ApplicationRole { get; set; }

		// Licensing
		// ── Licensing ────────────────────────────────────────────
		public DbSet<License> Licenses { get; set; }
		public DbSet<LicenseType> LicenseTypes { get; set; }
		public DbSet<LicenseFeature> LicenseFeatures { get; set; }
		public DbSet<LicenseActivation> LicenseActivations { get; set; }

		// ── RBAC engine ──────────────────────────────────────────
		public DbSet<OrganizationUnit> OrganizationUnits { get; set; }
		public DbSet<Permission> Permissions { get; set; }
		public DbSet<RolePermission> RolePermissions { get; set; }
		public DbSet<UserUnitRole> UserUnitRoles { get; set; }
		public DbSet<UserDirectPermission> UserDirectPermissions { get; set; }
		public DbSet<PermissionCache> PermissionCache { get; set; }
		public DbSet<AuditLog> AuditLogs { get; set; }
		public DbSet<UserRefreshToken> UserRefreshTokens { get; set; }

		// ── Features ─────────────────────────────────────────────
		public DbSet<Employee> Employees { get; set; }

		// Mail Console (see Features/MailConsole)
		public DbSet<MailClient> MailClients { get; set; }
		public DbSet<MailClientProfile> MailClientProfiles { get; set; }
		public DbSet<MailProfile> MailProfiles { get; set; }
		public DbSet<MailSession> MailSessions { get; set; }
		public DbSet<MailTemplate> MailTemplates { get; set; }
		public DbSet<MailTemplateVersion> MailTemplateVersions { get; set; }
		public DbSet<MailMessage> MailMessages { get; set; }
		public DbSet<MailAttachment> MailAttachments { get; set; }


		protected override void OnModelCreating(ModelBuilder builder)
		{
			base.OnModelCreating(builder);

			// ── ApplicationUser ──────────────────────────────────
			builder.Entity<ApplicationUser>()
				.HasIndex(u => u.EmployeeId)
				.IsUnique()
				.HasDatabaseName("IX_ApplicationUser_EmployeeId");

			// Soft-delete query filter: IsDeleted users are invisible by default.
			// Override with .IgnoreQueryFilters() when you need to see them.
			builder.Entity<ApplicationUser>()
				.HasQueryFilter(u => !u.IsDeleted);

			// Matching filters on entities that require a user (EF warning 10622):
			// rows belonging to a soft-deleted user are hidden together with the user.
			builder.Entity<UserRefreshToken>().HasQueryFilter(x => !x.User.IsDeleted);
			builder.Entity<PermissionCache>().HasQueryFilter(x => !x.User.IsDeleted);
			builder.Entity<UserDirectPermission>().HasQueryFilter(x => !x.User.IsDeleted);
			builder.Entity<UserUnitRole>().HasQueryFilter(x => !x.User.IsDeleted);

			builder.Entity<ApplicationUser>()
				.HasOne(u => u.BaseUnit)
				.WithMany()
				.HasForeignKey(u => u.BaseUnitId)
				.OnDelete(DeleteBehavior.SetNull);

			// ── UserRefreshToken ────────────────────────────────
			builder.Entity<UserRefreshToken>()
				.HasOne(rt => rt.User)
				.WithMany(u => u.RefreshTokens)
				.HasForeignKey(rt => rt.UserId)
				.OnDelete(DeleteBehavior.Cascade);

			// ── Licensing ────────────────────────────────────────
			builder.Entity<License>()
				.HasIndex(l => l.LicenseKey)
				.IsUnique()
				.HasDatabaseName("IX_License_LicenseKey");

			builder.Entity<LicenseActivation>()
				.HasIndex(a => new { a.LicenseId, a.MachineId })
				.IsUnique()
				.HasDatabaseName("IX_LicenseActivation_LicenseMachine");

			// License → LicenseType FK (restrict delete: don't drop a type in use)
			builder.Entity<License>()
				.HasOne(l => l.LicenseType)
				.WithMany()
				.HasForeignKey(l => l.LicenseTypeId)
				.OnDelete(DeleteBehavior.Restrict);

			// ── OrganizationUnit (self-referencing tree) ─────────
			builder.Entity<OrganizationUnit>()
				.HasIndex(u => u.Code)
				.IsUnique()
				.HasDatabaseName("IX_OrgUnit_Code");

			builder.Entity<OrganizationUnit>()
				.HasOne(u => u.Parent)
				.WithMany(u => u.Children)
				.HasForeignKey(u => u.ParentId)
				.OnDelete(DeleteBehavior.Restrict); // never cascade-delete a tree node

			// ── Permission ───────────────────────────────────────
			// One row per Module + Resource + Action combination
			builder.Entity<Permission>()
				.HasIndex(p => new { p.Module, p.Resource, p.Action })
				.IsUnique()
				.HasDatabaseName("IX_Permission_ModuleResourceAction");

			// ── RolePermission — composite PK ────────────────────
			builder.Entity<RolePermission>()
				.HasKey(rp => new { rp.RoleId, rp.PermissionId });

			builder.Entity<RolePermission>()
				.HasOne(rp => rp.Role)
				.WithMany(r => r.RolePermissions)
				.HasForeignKey(rp => rp.RoleId)
				.OnDelete(DeleteBehavior.Cascade); // delete role → delete its permission links

			builder.Entity<RolePermission>()
				.HasOne(rp => rp.Permission)
				.WithMany(p => p.RolePermissions)
				.HasForeignKey(rp => rp.PermissionId)
				.OnDelete(DeleteBehavior.Cascade);

			// ── UserUnitRole — composite PK ──────────────────────
			// (UserId, RoleId, UnitId) — one role per user per unit
			builder.Entity<UserUnitRole>()
				.HasKey(uur => new { uur.UserId, uur.RoleId, uur.UnitId });

			builder.Entity<UserUnitRole>()
				.HasOne(uur => uur.User)
				.WithMany(u => u.UnitRoles)
				.HasForeignKey(uur => uur.UserId)
				.OnDelete(DeleteBehavior.Cascade);

			builder.Entity<UserUnitRole>()
				.HasOne(uur => uur.Role)
				.WithMany(r => r.Users)
				.HasForeignKey(uur => uur.RoleId)
				.OnDelete(DeleteBehavior.Restrict); // don't cascade-delete role assignments

			builder.Entity<UserUnitRole>()
				.HasOne(uur => uur.Unit)
				.WithMany(u => u.UserRoles)
				.HasForeignKey(uur => uur.UnitId)
				.OnDelete(DeleteBehavior.Restrict);

			// ── UserDirectPermission — composite PK ──────────────
			builder.Entity<UserDirectPermission>()
				.HasKey(dp => new { dp.UserId, dp.PermissionId });

			builder.Entity<UserDirectPermission>()
				.HasOne(dp => dp.User)
				.WithMany(u => u.DirectPermissions)
				.HasForeignKey(dp => dp.UserId)
				.OnDelete(DeleteBehavior.Cascade);

			builder.Entity<UserDirectPermission>()
				.HasOne(dp => dp.Permission)
				.WithMany(p => p.DirectGrants)
				.HasForeignKey(dp => dp.PermissionId)
				.OnDelete(DeleteBehavior.Cascade);

			// ── PermissionCache ──────────────────────────────────
			// Unique per user + unit combination
			builder.Entity<PermissionCache>()
				.HasIndex(pc => new { pc.UserId, pc.UnitId })
				.IsUnique()
				.HasDatabaseName("IX_PermissionCache_UserUnit");

			builder.Entity<PermissionCache>()
				.HasOne(pc => pc.User)
				.WithMany()
				.HasForeignKey(pc => pc.UserId)
				.OnDelete(DeleteBehavior.Cascade);

			builder.Entity<PermissionCache>()
				.HasOne(pc => pc.Unit)
				.WithMany()
				.HasForeignKey(pc => pc.UnitId)
				.OnDelete(DeleteBehavior.SetNull);

			// ── CommonStatus ─────────────────────────────────────
			// Composite index for fast module-scoped lookups
			builder.Entity<CommonStatus>()
				.HasIndex(cs => new { cs.Module, cs.IsActive })
				.HasDatabaseName("IX_CommonStatus_ModuleActive");

			// ── Features: Employee ───────────────────────────────
			builder.Entity<Employee>()
				.HasIndex(e => e.EmployeeCode)
				.IsUnique()
				.HasDatabaseName("IX_Employee_EmployeeCode");

			builder.Entity<Employee>()
				.HasIndex(e => e.UserId)
				.HasDatabaseName("IX_Employee_UserId");

			builder.Entity<Employee>()
				.HasQueryFilter(e => !e.IsDeleted);

			ConfigureMailConsole(builder);
		}

		// ── Features: Mail Console ───────────────────────────────
		// Revoke / remove = soft delete. Unique names ignore deleted rows so
		// a name can be used again. Dependents carry a matching query filter
		// (EF warning 10622); jobs that need rows of a revoked client use
		// IgnoreQueryFilters(). No cascades: rows are soft-deleted, not removed.
		private static void ConfigureMailConsole(ModelBuilder builder)
		{
			builder.Entity<MailClient>(e =>
			{
				e.Property(x => x.ClientId).IsUnicode(false);
				e.Property(x => x.TokenLast4).IsUnicode(false);

				e.HasIndex(x => x.ClientId)
					.IsUnique()
					.HasFilter("[IsDeleted] = 0")
					.HasDatabaseName("IX_MailClient_ClientId");

				e.HasQueryFilter(x => !x.IsDeleted);
			});

			builder.Entity<MailProfile>(e =>
			{
				e.Property(x => x.AlwaysBcc).IsUnicode(false);

				e.HasIndex(x => x.ProfileName)
					.IsUnique()
					.HasFilter("[IsDeleted] = 0")
					.HasDatabaseName("IX_MailProfile_ProfileName");

				e.HasQueryFilter(x => !x.IsDeleted);
			});

			builder.Entity<MailClientProfile>(e =>
			{
				e.HasKey(x => new { x.MailClientId, x.MailProfileId });

				e.HasOne(x => x.MailClient)
					.WithMany(c => c.Profiles)
					.HasForeignKey(x => x.MailClientId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasOne(x => x.MailProfile)
					.WithMany(p => p.Clients)
					.HasForeignKey(x => x.MailProfileId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasQueryFilter(x => !x.MailClient.IsDeleted && !x.MailProfile.IsDeleted);
			});

			builder.Entity<MailSession>(e =>
			{
				e.Property(x => x.SessionId).IsUnicode(false);

				e.HasIndex(x => x.SessionId)
					.IsUnique()
					.HasDatabaseName("IX_MailSession_SessionId");

				// activeSessions and lastUsedAt per client; daily purge by ExpiresAt
				e.HasIndex(x => new { x.MailClientId, x.ExpiresAt })
					.HasDatabaseName("IX_MailSession_Client_ExpiresAt");

				e.HasIndex(x => x.ExpiresAt)
					.HasDatabaseName("IX_MailSession_ExpiresAt");

				e.HasOne(x => x.MailClient)
					.WithMany(c => c.Sessions)
					.HasForeignKey(x => x.MailClientId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasQueryFilter(x => !x.MailClient.IsDeleted);
			});

			builder.Entity<MailTemplate>(e =>
			{
				e.Property(x => x.TemplateKey).IsUnicode(false);

				e.HasIndex(x => x.TemplateKey)
					.IsUnique()
					.HasFilter("[IsDeleted] = 0")
					.HasDatabaseName("IX_MailTemplate_TemplateKey");

				e.HasQueryFilter(x => !x.IsDeleted);
			});

			builder.Entity<MailTemplateVersion>(e =>
			{
				e.HasIndex(x => new { x.MailTemplateId, x.Version })
					.IsUnique()
					.HasDatabaseName("IX_MailTemplateVersion_Template_Version");

				e.HasOne(x => x.MailTemplate)
					.WithMany(t => t.Versions)
					.HasForeignKey(x => x.MailTemplateId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasQueryFilter(x => !x.MailTemplate.IsDeleted);
			});

			builder.Entity<MailMessage>(e =>
			{
				e.Property(x => x.MessageId).IsUnicode(false);
				e.Property(x => x.TemplateKey).IsUnicode(false);

				// sp_send_dbmail takes the address lists as varchar(max)
				e.Property(x => x.Recipients).IsUnicode(false);
				e.Property(x => x.CopyRecipients).IsUnicode(false);
				e.Property(x => x.BlindCopyRecipients).IsUnicode(false);

				e.Property(x => x.Status)
					.HasConversion<string>()
					.HasMaxLength(20)
					.IsUnicode(false);

				e.HasIndex(x => x.MessageId)
					.IsUnique()
					.HasDatabaseName("IX_MailMessage_MessageId");

				// Worker: due Queued/Retrying rows and expired Forwarding leases
				e.HasIndex(x => new { x.Status, x.NextAttemptAt })
					.HasDatabaseName("IX_MailMessage_Status_NextAttemptAt");

				// Rate count: mails and recipients per client in the last 60 s
				e.HasIndex(x => new { x.MailClientId, x.CreatedAt })
					.HasDatabaseName("IX_MailMessage_Client_CreatedAt");

				// Daily purge of bodies and attachment files
				e.HasIndex(x => x.FinishedAt)
					.HasDatabaseName("IX_MailMessage_FinishedAt");

				e.HasOne(x => x.MailClient)
					.WithMany()
					.HasForeignKey(x => x.MailClientId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasQueryFilter(x => !x.MailClient.IsDeleted);
			});

			builder.Entity<MailAttachment>(e =>
			{
				e.HasIndex(x => new { x.MailMessageId, x.Position })
					.IsUnique()
					.HasDatabaseName("IX_MailAttachment_Message_Position");

				e.HasOne(x => x.MailMessage)
					.WithMany(m => m.Attachments)
					.HasForeignKey(x => x.MailMessageId)
					.OnDelete(DeleteBehavior.Restrict);

				e.HasQueryFilter(x => !x.MailMessage.MailClient.IsDeleted);
			});
		}
	}
}
