using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Persistence.Context;
using ArsaDuragi.Persistence.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace ArsaDuragi.Tests;

public class VerificationCodeServiceTests
{
    private readonly string _dbName = "codes-" + Guid.NewGuid();

    private AppDbContext NewContext()
        => new(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(_dbName).Options);

    [Fact]
    public async Task Code_survives_a_new_context_and_is_single_use()
    {
        string code;
        await using (var db = NewContext())
            code = (await new VerificationCodeService(db).CreateAsync(VerificationPurpose.Registration, "a@gmail.com"))!;

        Assert.Matches(@"\A[0-9]{6}\z", code);

        // A new DbContext stands in for an API restart: the code is read back from the database.
        await using (var db = NewContext())
        {
            var service = new VerificationCodeService(db);
            Assert.True(await service.VerifyAsync(VerificationPurpose.Registration, "a@gmail.com", code));
            await service.ConsumeAsync(VerificationPurpose.Registration, "a@gmail.com");
            Assert.False(await service.VerifyAsync(VerificationPurpose.Registration, "a@gmail.com", code));
        }
    }

    [Fact]
    public async Task Purposes_and_subjects_do_not_share_codes()
    {
        await using var db = NewContext();
        var service = new VerificationCodeService(db);
        var code = (await service.CreateAsync(VerificationPurpose.Registration, "a@gmail.com"))!;

        Assert.False(await service.VerifyAsync(VerificationPurpose.PasswordReset, "a@gmail.com", code));
        Assert.False(await service.VerifyAsync(VerificationPurpose.Registration, "b@gmail.com", code));
    }

    [Fact]
    public async Task Resend_within_a_minute_is_throttled()
    {
        await using var db = NewContext();
        var service = new VerificationCodeService(db);

        Assert.NotNull(await service.CreateAsync(VerificationPurpose.PasswordReset, "user-1"));
        Assert.Null(await service.CreateAsync(VerificationPurpose.PasswordReset, "user-1"));
    }
}
