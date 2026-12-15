namespace Calcifer.Api.DbContexts.DTOs.AuthDTO
{
    public class AssignRoleRequestDto
    {
        public string UserId { get; set; } = string.Empty;
        public string RoleName { get; set; } = string.Empty;
    }
}
