using System.ComponentModel.DataAnnotations;

namespace Calcifer.Api.Features.Employees.Dtos
{
	public record EmployeeDto(
		int Id,
		string EmployeeCode,
		string FullName,
		string Email,
		string? Department,
		string? Designation,
		string? UserId,
		bool IsActive,
		DateTime CreatedAt);

	public class CreateEmployeeDto
	{
		[Required, MaxLength(50)]
		public string EmployeeCode { get; set; } = string.Empty;

		[Required, MaxLength(200)]
		public string FullName { get; set; } = string.Empty;

		[Required, EmailAddress, MaxLength(256)]
		public string Email { get; set; } = string.Empty;

		public string? Department { get; set; }
		public string? Designation { get; set; }
		public string? UserId { get; set; }
	}

	public class UpdateEmployeeDto
	{
		[Required, MaxLength(200)]
		public string FullName { get; set; } = string.Empty;

		[Required, EmailAddress, MaxLength(256)]
		public string Email { get; set; } = string.Empty;

		public string? Department { get; set; }
		public string? Designation { get; set; }
		public bool IsActive { get; set; } = true;
	}
}
