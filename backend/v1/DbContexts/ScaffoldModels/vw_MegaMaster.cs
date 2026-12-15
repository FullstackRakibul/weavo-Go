using System;
using System.Collections.Generic;

namespace Calcifer.Api.DbContexts.ScaffoldModels;

public partial class vw_MegaMaster
{
    public string CompanyName { get; set; } = null!;

    public string? CompanyNameBan { get; set; }

    public int UnitId { get; set; }

    public string UnitName { get; set; } = null!;

    public string? UnitNameBan { get; set; }

    public string? UnitTypeName { get; set; }

    public string EmpCode { get; set; } = null!;

    public string? Name { get; set; }

    public string? NameBan { get; set; }

    public int PunchNo { get; set; }

    public string? PrevEmpID { get; set; }

    public string? PrevPunchNo { get; set; }

    public string? FathersName { get; set; }

    public string? MothersName { get; set; }

    public string DepartmentName { get; set; } = null!;

    public string? DepartmentNameBan { get; set; }

    public string? SectionName { get; set; }

    public string? SectionNameBan { get; set; }

    public string? WingName { get; set; }

    public string? WingNameBan { get; set; }

    public string? TeamName { get; set; }

    public string? TeamNameBan { get; set; }

    public string DesignationName { get; set; } = null!;

    public string? DesignationNameBan { get; set; }

    public string? DesignationSpecification { get; set; }

    public string? PositionName { get; set; }

    public int? GradeId { get; set; }

    public int? JobLocationId { get; set; }

    public string? JobLocationName { get; set; }

    public DateTime? JoiningDate { get; set; }

    public DateTime? ProbationDate { get; set; }

    public DateTime? DateOfBirth { get; set; }

    public int? WorkDurationYears { get; set; }

    public string? WorkDurationDetails { get; set; }

    public int? AgeYears { get; set; }

    public string? AgeDetails { get; set; }

    public string Gender { get; set; } = null!;

    public string EmpTypeName { get; set; } = null!;

    public string EmpCategoryName { get; set; } = null!;

    public string EmpStatusName { get; set; } = null!;

    public DateOnly? SeparationEffectDate { get; set; }

    public string IsApproved { get; set; } = null!;

    public string? BGMEAID { get; set; }

    public string? BirthCertificateNo { get; set; }

    public string? NIDNo { get; set; }

    public string? DegreeName { get; set; }

    public string? Institute { get; set; }

    public string? BloodGroupName { get; set; }

    public string? ReligionName { get; set; }

    public string? CountryName { get; set; }

    public string? PreDivisionName { get; set; }

    public string? PreDivisionNameBan { get; set; }

    public string? PreDistrictName { get; set; }

    public string? PreDistrictNameBan { get; set; }

    public string? PreThanaName { get; set; }

    public string? PreThanaNameBan { get; set; }

    public string? PrePostOffice { get; set; }

    public string? PrePostOfficeBan { get; set; }

    public string? PreVillage { get; set; }

    public string? PreVillageBan { get; set; }

    public string? PerDivisionName { get; set; }

    public string? PerDivisionNameBan { get; set; }

    public string? PerDistrictName { get; set; }

    public string? PerDistrictNameBan { get; set; }

    public string? PerThanaName { get; set; }

    public string? PerThanaNameBan { get; set; }

    public string? PerPostOffice { get; set; }

    public string? PerPostOfficeBan { get; set; }

    public string? PerVillage { get; set; }

    public string? PerVillageBan { get; set; }

    public string? Mobile { get; set; }

    public string? Phone { get; set; }

    public string? PABX { get; set; }

    public string? Email { get; set; }

    public string? EmailOffice { get; set; }

    public string? EmergContact { get; set; }

    public string? EmergContactAddress { get; set; }

    public string? EmergContactName { get; set; }

    public bool IsFixed_A { get; set; }

    public string? SalaryCompany { get; set; }

    public string? SalaryStructure_A { get; set; }

    public decimal? BasicSalary_A { get; set; }

    public decimal? CurrentSalary_A { get; set; }

    public decimal? SpecialAllowance_A { get; set; }

    public decimal? TotalSalary_A { get; set; }

    public decimal? OTRate_A { get; set; }

    public string? BankName_A { get; set; }

    public string? BranchName_A { get; set; }

    public string? BankAccountNo_A { get; set; }

    public bool IsCompOTFixed { get; set; }

    public bool? IsThirdFixed { get; set; }

    public string? SalaryStructure_B { get; set; }

    public decimal? BasicSalary_B { get; set; }

    public decimal? CurrentSalary_B { get; set; }

    public decimal? SpecialAllowance_B { get; set; }

    public decimal? TotalSalary_B { get; set; }

    public decimal? OTRate_B { get; set; }

    public string? BankName_B { get; set; }

    public string? BranchName_B { get; set; }

    public string? BankAccountNo_B { get; set; }

    public DateTime? LastPromotionDate { get; set; }

    public string? LastDesignationName { get; set; }

    public DateTime? LastIncEffectDate_A { get; set; }

    public decimal? LastIncPrevSalary_A { get; set; }

    public decimal? LastIncAmount_A { get; set; }

    public decimal? LastIncNewGrossSalary_A { get; set; }

    public DateOnly? LastSplAllIncEffectDate_A { get; set; }

    public decimal? PrevSpAllow_A { get; set; }

    public decimal? SplAlleInc_A { get; set; }

    public decimal? NewSpAllow_A { get; set; }

    public DateTime? LastIncEffectDate_B { get; set; }

    public decimal? LastIncPrevSalary_B { get; set; }

    public decimal? LastIncAmount_B { get; set; }

    public decimal? LastIncNewGrossSalary_B { get; set; }

    public decimal? AttBonus_A { get; set; }

    public decimal? TiffinAllow_A { get; set; }

    public decimal? IftarAllow_A { get; set; }

    public decimal? NightAllow_A { get; set; }

    public decimal? NightInsentive_A { get; set; }

    public decimal? HolidayAllow_A { get; set; }

    public decimal? FestivalAllow_A { get; set; }

    public decimal? MobileAllow_A { get; set; }

    public decimal? KeyAllow_A { get; set; }

    public decimal? MiscAllow_A { get; set; }

    public decimal? AttBonus_B { get; set; }

    public decimal? TiffinAllow_B { get; set; }

    public decimal? IftarAllow_B { get; set; }

    public decimal? NightAllow_B { get; set; }

    public decimal? NightInsentive_B { get; set; }

    public decimal? HolidayAllow_B { get; set; }

    public decimal? FestivalAllow_B { get; set; }

    public decimal? MobileAllow_B { get; set; }

    public decimal? KeyAllow_B { get; set; }

    public decimal? MiscAllow_B { get; set; }

    public string? CurrentFixedShift { get; set; }

    public string? WeekOffDay { get; set; }

    public int asdf { get; set; }
}
