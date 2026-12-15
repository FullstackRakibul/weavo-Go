// ============================================================
//  Employee.cs  —  sample feature entity
//  Copy the Features/Employees folder as the starting point for
//  a new business feature (Entity → Repository → Service → API).
// ============================================================

using System.ComponentModel.DataAnnotations;
using Calcifer.Api.DbContexts.Common;

namespace Calcifer.Api.Features.Employees
{
	public class Employee : AuditBase
	{
		[Key]
		public int Id { get; set; }

		[MaxLength(50)]
		public string EmployeeCode { get; set; } = string.Empty;

		[MaxLength(200)]
		public string FullName { get; set; } = string.Empty;

		[MaxLength(256)]
		public string Email { get; set; } = string.Empty;

		[MaxLength(100)]
		public string? Department { get; set; }

		[MaxLength(100)]
		public string? Designation { get; set; }

		/// <summary>Linked login account (optional) — used for "self" scope.</summary>
		[MaxLength(450)]
		public string? UserId { get; set; }

		public bool IsActive { get; set; } = true;
	}
}
