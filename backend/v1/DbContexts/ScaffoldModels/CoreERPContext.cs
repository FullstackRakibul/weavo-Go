using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace Calcifer.Api.DbContexts.ScaffoldModels;

public partial class CoreERPContext : DbContext
{
    public CoreERPContext()
    {
    }

    public CoreERPContext(DbContextOptions<CoreERPContext> options)
        : base(options)
    {
    }

    public virtual DbSet<vw_EmployeeContact> vw_EmployeeContacts { get; set; }

    public virtual DbSet<vw_EmployeeInfo> vw_EmployeeInfos { get; set; }

    public virtual DbSet<vw_MegaMaster> vw_MegaMasters { get; set; }



    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("rabbi-it");

        modelBuilder.Entity<vw_EmployeeContact>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_EmployeeContact", "dbo");

            entity.Property(e => e.BusStop).HasMaxLength(50);
            entity.Property(e => e.Email).HasMaxLength(50);
            entity.Property(e => e.EmailOffice).HasMaxLength(50);
            entity.Property(e => e.EmergContact)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmergContactAddress)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.EmergContactName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpCode)
                .HasMaxLength(9)
                .IsUnicode(false);
            entity.Property(e => e.Fax)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Mobile)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PABX)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDistrictName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDistrictNameBan).HasMaxLength(50);
            entity.Property(e => e.PerDivisionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDivisionNameBan).HasMaxLength(50);
            entity.Property(e => e.PerPostCode)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerPostOffice)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerPostOfficeBan).HasMaxLength(50);
            entity.Property(e => e.PerRoad)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerRoadBan).HasMaxLength(50);
            entity.Property(e => e.PerThanaName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.PerThanaNameBan).HasMaxLength(150);
            entity.Property(e => e.PerUnionName).HasMaxLength(100);
            entity.Property(e => e.PerUnionNameBan).HasMaxLength(100);
            entity.Property(e => e.PerUpazilaName).HasMaxLength(100);
            entity.Property(e => e.PerUpazilaNameBan).HasMaxLength(100);
            entity.Property(e => e.PerVillage).IsUnicode(false);
            entity.Property(e => e.PerVillageBan).HasMaxLength(50);
            entity.Property(e => e.Phone)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDistrictName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDistrictNameBan).HasMaxLength(50);
            entity.Property(e => e.PreDivisionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDivisionNameBan).HasMaxLength(50);
            entity.Property(e => e.PrePostCode)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrePostOffice)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrePostOfficeBan).HasMaxLength(50);
            entity.Property(e => e.PreRoad)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreRoadBan).HasMaxLength(50);
            entity.Property(e => e.PreThanaName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.PreThanaNameBan).HasMaxLength(150);
            entity.Property(e => e.PreUnionName).HasMaxLength(100);
            entity.Property(e => e.PreUnionNameBan).HasMaxLength(100);
            entity.Property(e => e.PreUpazilaName).HasMaxLength(100);
            entity.Property(e => e.PreUpazilaNameBan).HasMaxLength(100);
            entity.Property(e => e.PreVillage).IsUnicode(false);
            entity.Property(e => e.PreVillageBan).HasMaxLength(50);
            entity.Property(e => e.RelationWith)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.SocialMediaID).HasMaxLength(50);
        });

        modelBuilder.Entity<vw_EmployeeInfo>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_EmployeeInfo", "dbo");

            entity.Property(e => e.BGMEAID)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.BirthCertificateNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CompanyAddress)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.CompanyAddressBan).HasMaxLength(250);
            entity.Property(e => e.CompanyContact).HasMaxLength(250);
            entity.Property(e => e.CompanyName)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.CompanyNameBan).HasMaxLength(100);
            entity.Property(e => e.CountryName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.DepartmentName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.DepartmentNameBan).HasMaxLength(150);
            entity.Property(e => e.DepartmentShortName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.DesignationName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.DesignationNameBan).HasMaxLength(150);
            entity.Property(e => e.DesignationSpecification).HasMaxLength(100);
            entity.Property(e => e.DesignationSpecificationBan).HasMaxLength(100);
            entity.Property(e => e.EmpCategoryName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpCode)
                .HasMaxLength(9)
                .IsUnicode(false);
            entity.Property(e => e.EmpName)
                .HasMaxLength(111)
                .IsUnicode(false);
            entity.Property(e => e.EmpNameBan).HasMaxLength(151);
            entity.Property(e => e.EmpStatusName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpTypeName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.FathersName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.JobLocationName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.JoiningDate).HasMaxLength(4000);
            entity.Property(e => e.NIDNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.PositionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrevEmpID)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrevPunchNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.ReligionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.SectionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.SectionNameBan).HasMaxLength(50);
            entity.Property(e => e.TeamName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.TeamNameBan).HasMaxLength(50);
            entity.Property(e => e.Title)
                .HasMaxLength(10)
                .IsUnicode(false);
            entity.Property(e => e.UnitContact)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.UnitFullName)
                .HasMaxLength(250)
                .IsUnicode(false);
            entity.Property(e => e.UnitFullNameBan).HasMaxLength(250);
            entity.Property(e => e.UnitName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.UnitNameBan).HasMaxLength(150);
            entity.Property(e => e.WingName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.WingNameBan).HasMaxLength(50);
            entity.Property(e => e.WorkType).HasMaxLength(150);
            entity.Property(e => e.ZoneName)
                .HasMaxLength(50)
                .IsUnicode(false);
        });

        modelBuilder.Entity<vw_MegaMaster>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_MegaMaster", "dbo");

            entity.Property(e => e.AgeDetails).HasMaxLength(50);
            entity.Property(e => e.AttBonus_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.AttBonus_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.BGMEAID)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.BankAccountNo_A)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.BankAccountNo_B)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.BankName_A)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.BankName_B)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.BasicSalary_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.BasicSalary_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.BirthCertificateNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.BloodGroupName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.BranchName_A)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.BranchName_B)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.CompanyName)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.CompanyNameBan).HasMaxLength(100);
            entity.Property(e => e.CountryName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.CurrentFixedShift)
                .HasMaxLength(81)
                .IsUnicode(false);
            entity.Property(e => e.CurrentSalary_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.CurrentSalary_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.DateOfBirth).HasColumnType("datetime");
            entity.Property(e => e.DegreeName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.DepartmentName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.DepartmentNameBan).HasMaxLength(150);
            entity.Property(e => e.DesignationName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.DesignationNameBan).HasMaxLength(150);
            entity.Property(e => e.DesignationSpecification).HasMaxLength(100);
            entity.Property(e => e.Email).HasMaxLength(50);
            entity.Property(e => e.EmailOffice).HasMaxLength(50);
            entity.Property(e => e.EmergContact)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmergContactAddress)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.EmergContactName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpCategoryName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpCode)
                .HasMaxLength(9)
                .IsUnicode(false);
            entity.Property(e => e.EmpStatusName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.EmpTypeName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.FathersName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.FestivalAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.FestivalAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Gender)
                .HasMaxLength(6)
                .IsUnicode(false);
            entity.Property(e => e.HolidayAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.HolidayAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.IftarAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.IftarAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Institute)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.IsApproved)
                .HasMaxLength(3)
                .IsUnicode(false);
            entity.Property(e => e.JobLocationName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.JoiningDate).HasColumnType("datetime");
            entity.Property(e => e.KeyAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.KeyAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastDesignationName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.LastIncAmount_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastIncAmount_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastIncEffectDate_A).HasColumnType("datetime");
            entity.Property(e => e.LastIncEffectDate_B).HasColumnType("datetime");
            entity.Property(e => e.LastIncNewGrossSalary_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastIncNewGrossSalary_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastIncPrevSalary_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastIncPrevSalary_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.LastPromotionDate).HasColumnType("datetime");
            entity.Property(e => e.MiscAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.MiscAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.Mobile)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.MobileAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.MobileAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.MothersName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.NIDNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.NameBan).HasMaxLength(100);
            entity.Property(e => e.NewSpAllow_A).HasColumnType("decimal(10, 2)");
            entity.Property(e => e.NightAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.NightAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.NightInsentive_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.NightInsentive_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.OTRate_A).HasColumnType("numeric(26, 8)");
            entity.Property(e => e.OTRate_B).HasColumnType("numeric(26, 8)");
            entity.Property(e => e.PABX)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDistrictName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDistrictNameBan).HasMaxLength(50);
            entity.Property(e => e.PerDivisionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerDivisionNameBan).HasMaxLength(50);
            entity.Property(e => e.PerPostOffice)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PerPostOfficeBan).HasMaxLength(50);
            entity.Property(e => e.PerThanaName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.PerThanaNameBan).HasMaxLength(150);
            entity.Property(e => e.PerVillage).IsUnicode(false);
            entity.Property(e => e.PerVillageBan).HasMaxLength(50);
            entity.Property(e => e.Phone)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PositionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDistrictName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDistrictNameBan).HasMaxLength(50);
            entity.Property(e => e.PreDivisionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PreDivisionNameBan).HasMaxLength(50);
            entity.Property(e => e.PrePostOffice)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrePostOfficeBan).HasMaxLength(50);
            entity.Property(e => e.PreThanaName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.PreThanaNameBan).HasMaxLength(150);
            entity.Property(e => e.PreVillage).IsUnicode(false);
            entity.Property(e => e.PreVillageBan).HasMaxLength(50);
            entity.Property(e => e.PrevEmpID)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrevPunchNo)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.PrevSpAllow_A).HasColumnType("decimal(10, 2)");
            entity.Property(e => e.ProbationDate).HasColumnType("datetime");
            entity.Property(e => e.ReligionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.SalaryCompany)
                .HasMaxLength(100)
                .IsUnicode(false);
            entity.Property(e => e.SalaryStructure_A)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.SalaryStructure_B)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.SectionName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.SectionNameBan).HasMaxLength(50);
            entity.Property(e => e.SpecialAllowance_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.SpecialAllowance_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.SplAlleInc_A).HasColumnType("decimal(10, 2)");
            entity.Property(e => e.TeamName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.TeamNameBan).HasMaxLength(50);
            entity.Property(e => e.TiffinAllow_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TiffinAllow_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TotalSalary_A).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TotalSalary_B).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.UnitName)
                .HasMaxLength(150)
                .IsUnicode(false);
            entity.Property(e => e.UnitNameBan).HasMaxLength(150);
            entity.Property(e => e.UnitTypeName)
                .HasMaxLength(200)
                .IsUnicode(false);
            entity.Property(e => e.WeekOffDay)
                .HasMaxLength(3)
                .IsUnicode(false);
            entity.Property(e => e.WingName)
                .HasMaxLength(50)
                .IsUnicode(false);
            entity.Property(e => e.WingNameBan).HasMaxLength(50);
            entity.Property(e => e.WorkDurationDetails).HasMaxLength(50);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
