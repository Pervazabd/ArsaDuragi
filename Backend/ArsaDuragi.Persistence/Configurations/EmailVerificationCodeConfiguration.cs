using ArsaDuragi.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ArsaDuragi.Persistence.Configurations;

public class EmailVerificationCodeConfiguration : IEntityTypeConfiguration<EmailVerificationCode>
{
    public void Configure(EntityTypeBuilder<EmailVerificationCode> builder)
    {
        builder.ToTable("EmailVerificationCodes");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Purpose).IsRequired().HasMaxLength(32);
        builder.Property(c => c.Subject).IsRequired().HasMaxLength(256);
        builder.Property(c => c.CodeHash).IsRequired().HasMaxLength(64);

        builder.HasIndex(c => new { c.Purpose, c.Subject }).IsUnique();
        builder.HasIndex(c => c.ExpiresAt);
    }
}
