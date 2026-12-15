using System;
using System.Collections.Generic;

namespace Calcifer.Api.DbContexts.ScaffoldModels;

public partial class vw_EmployeeInfo
{
    public long? UserId { get; set; }

    public long EmpID { get; set; }

    public string EmpCode { get; set; } = null!;

    public int PunchNo { get; set; }

    public string? Title { get; set; }

    public string? Name { get; set; }

    public string? EmpName { get; set; }

    public string? EmpNameBan { get; set; }

    public string? JoiningDate { get; set; }

    public string? NIDNo { get; set; }

    public string? BirthCertificateNo { get; set; }

    public int? EmpStatusID { get; set; }

    public string? EmpStatusName { get; set; }

    public int? EmpTypeID { get; set; }

    public string? EmpTypeName { get; set; }

    public int? DesignationID { get; set; }

    public string? DesignationName { get; set; }

    public string? DesignationNameBan { get; set; }

    public int? CompanyId { get; set; }

    public string? CompanyName { get; set; }

    public string? CompanyNameBan { get; set; }

    public string? CompanyAddress { get; set; }

    public string? CompanyAddressBan { get; set; }

    public string? CompanyContact { get; set; }

    public int? ZoneID { get; set; }

    public string? ZoneName { get; set; }

    public int? UnitId { get; set; }

    public string? UnitName { get; set; }

    public string? UnitNameBan { get; set; }

    public string? UnitFullName { get; set; }

    public string? UnitFullNameBan { get; set; }

    public string? UnitAddress { get; set; }

    public int? DepartmentID { get; set; }

    public string? DepartmentName { get; set; }

    public string? DepartmentNameBan { get; set; }

    public string? DepartmentShortName { get; set; }

    public int? SectionID { get; set; }

    public string? SectionName { get; set; }

    public string? SectionNameBan { get; set; }

    public int? WingID { get; set; }

    public string? WingName { get; set; }

    public string? WingNameBan { get; set; }

    public int? TeamID { get; set; }

    public string? TeamName { get; set; }

    public string? TeamNameBan { get; set; }

    public int? EmpCategoryID { get; set; }

    public string? EmpCategoryName { get; set; }

    public int? PositionID { get; set; }

    public string? PositionName { get; set; }

    public int? BloodGroupID { get; set; }

    public int? GenderID { get; set; }

    public int? ReligionID { get; set; }

    public string? BGMEAID { get; set; }

    public string? ReligionName { get; set; }

    public string? PrevEmpID { get; set; }

    public string? PrevPunchNo { get; set; }

    public bool? IsApproved { get; set; }

    public int? JobLocationId { get; set; }

    public string? JobLocationName { get; set; }

    public DateOnly? ProbationDate { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    public int? GradeId { get; set; }

    public int? DesignationSpecId { get; set; }

    public string? DesignationSpecification { get; set; }

    public string? WorkType { get; set; }

    public string? DesignationSpecificationBan { get; set; }

    public string? UnitContact { get; set; }

    public string? FathersName { get; set; }

    public int? CountryID { get; set; }

    public string? CountryName { get; set; }

    public bool IsFixed { get; set; }
}
