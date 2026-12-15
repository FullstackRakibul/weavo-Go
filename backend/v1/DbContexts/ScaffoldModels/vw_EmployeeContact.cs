using System;
using System.Collections.Generic;

namespace Calcifer.Api.DbContexts.ScaffoldModels;

public partial class vw_EmployeeContact
{
    public string EmpCode { get; set; } = null!;

    public long EmpID { get; set; }

    public string? Mobile { get; set; }

    public string? Phone { get; set; }

    public string? Email { get; set; }

    public string? EmailOffice { get; set; }

    public string? PABX { get; set; }

    public string? EmergContact { get; set; }

    public string? EmergContactName { get; set; }

    public string? EmergContactAddress { get; set; }

    public string? RelationWith { get; set; }

    public string? Fax { get; set; }

    public string? SocialMediaID { get; set; }

    public string? PreVillage { get; set; }

    public string? PerVillage { get; set; }

    public string? PreRoad { get; set; }

    public string? PerRoad { get; set; }

    public int? PreDivisionID { get; set; }

    public int? PerDivisionID { get; set; }

    public int? PreThanaID { get; set; }

    public int? PerThanaID { get; set; }

    public int? PreDistrictID { get; set; }

    public int? PerDistrictID { get; set; }

    public string? PrePostOffice { get; set; }

    public string? PerPostOffice { get; set; }

    public string? PrePostCode { get; set; }

    public string? PerPostCode { get; set; }

    public string? PreVillageBan { get; set; }

    public string? PerVillageBan { get; set; }

    public string? PreRoadBan { get; set; }

    public string? PerRoadBan { get; set; }

    public string? PrePostOfficeBan { get; set; }

    public string? PerPostOfficeBan { get; set; }

    public string? BusStop { get; set; }

    public string? PreDivisionName { get; set; }

    public string? PreDivisionNameBan { get; set; }

    public string? PerDivisionName { get; set; }

    public string? PerDivisionNameBan { get; set; }

    public string? PreDistrictName { get; set; }

    public string? PreDistrictNameBan { get; set; }

    public string? PerDistrictName { get; set; }

    public string? PerDistrictNameBan { get; set; }

    public string? PreUpazilaName { get; set; }

    public string? PreUpazilaNameBan { get; set; }

    public string? PerUpazilaName { get; set; }

    public string? PerUpazilaNameBan { get; set; }

    public string? PreThanaName { get; set; }

    public string? PreThanaNameBan { get; set; }

    public string? PerThanaName { get; set; }

    public string? PerThanaNameBan { get; set; }

    public string? PreUnionName { get; set; }

    public string? PreUnionNameBan { get; set; }

    public string? PerUnionName { get; set; }

    public string? PerUnionNameBan { get; set; }
}
