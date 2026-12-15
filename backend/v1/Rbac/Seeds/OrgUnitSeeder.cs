// ============================================================
//  OrgUnitSeeder.cs
//  Seeds the default OrganizationUnit tree.
//  This is the skeleton every real deployment will customise.
//
//  Default tree:
//      ROOT (Level 0)
//      └── HQ (Level 1)
//          ├── HR Department (Level 2)
//          ├── Finance (Level 2)
//          └── Administration (Level 2)
//      └── Factory-1 (Level 1)
//          ├── Production Floor (Level 2)
//          ├── Quality Control (Level 2)
//          └── Warehouse (Level 2)
// ============================================================

using Calcifer.Api.DbContexts;
using Calcifer.Api.Rbac.Entities;
using Calcifer.Api.Rbac.Enums;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.Rbac.Seeds
{
	public static class OrgUnitSeeder
	{
		// Idempotent per Code: safe on every startup, and new nodes added
		// to this list are created on existing databases too.
		public static async Task SeedAsync(CalciferAppDbContext db, ILogger logger)
		{
			var created = 0;

			// IgnoreQueryFilters: a soft-deleted unit still owns its Code in the unique index
			async Task<OrganizationUnit> EnsureUnitAsync(string code, string name, string level, int? parentId)
			{
				var existing = await db.OrganizationUnits.IgnoreQueryFilters()
					.FirstOrDefaultAsync(u => u.Code == code);
				if (existing != null) return existing;

				var unit = new OrganizationUnit { Code = code, Name = name, Level = level, ParentId = parentId, IsActive = true };
				db.OrganizationUnits.Add(unit);
				await db.SaveChangesAsync(); // need unit.Id for children
				created++;
				return unit;
			}

			var root = await EnsureUnitAsync("ROOTORG", "Organization Root", OrgUnitLevel.Root, null);

			var hq       = await EnsureUnitAsync("HQ",        "Head Office", OrgUnitLevel.Company, root.Id);
			var factory1 = await EnsureUnitAsync("FACTORY_1", "Factory 1",   OrgUnitLevel.Company, root.Id);

			await EnsureUnitAsync("HQ_HR",    "HR Department",    OrgUnitLevel.Department, hq.Id);
			await EnsureUnitAsync("HQ_FIN",   "Finance",          OrgUnitLevel.Department, hq.Id);
			await EnsureUnitAsync("HQ_ADMIN", "Administration",   OrgUnitLevel.Department, hq.Id);
			await EnsureUnitAsync("F1_PROD",  "Production Floor", OrgUnitLevel.Department, factory1.Id);
			await EnsureUnitAsync("F1_QC",    "Quality Control",  OrgUnitLevel.Department, factory1.Id);
			await EnsureUnitAsync("F1_STORE", "Warehouse",        OrgUnitLevel.Department, factory1.Id);

			if (created > 0)
				logger.LogInformation("OrgUnitSeeder: seeded {Count} organization units.", created);
			else
				logger.LogInformation("OrgUnitSeeder: units already exist, skipping.");
		}
	}
}