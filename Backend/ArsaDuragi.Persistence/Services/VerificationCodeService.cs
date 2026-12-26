using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using ArsaDuragi.Application.Interfaces.Services;
using ArsaDuragi.Domain.Entities;
using ArsaDuragi.Persistence.Context;
using Microsoft.EntityFrameworkCore;

namespace ArsaDuragi.Persistence.Services;

public sealed class VerificationCodeService : IVerificationCodeService
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan ResendInterval = TimeSpan.FromMinutes(1);
    private const int MaximumFailedAttempts = 5;

    private readonly AppDbContext _db;

    public VerificationCodeService(AppDbContext db) => _db = db;

    public async Task<string?> CreateAsync(VerificationPurpose purpose, string subject, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var row = await FindAsync(purpose, subject, ct);

        if (row is not null && row.ConsumedAt is null && now < row.ResendAfter)
            return null;

        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6", CultureInfo.InvariantCulture);

        if (row is null)
        {
            row = new EmailVerificationCode { Purpose = purpose.ToString(), Subject = subject };
            _db.EmailVerificationCodes.Add(row);
        }

        row.CodeHash = Hash(purpose, subject, code);
        row.ExpiresAt = now + Lifetime;
        row.ResendAfter = now + ResendInterval;
        row.FailedAttempts = 0;
        row.ConsumedAt = null;

        await RemoveStaleRowsAsync(now, ct);
        await _db.SaveChangesAsync(ct);
        return code;
    }

    public async Task<bool> VerifyAsync(VerificationPurpose purpose, string subject, string code, CancellationToken ct = default)
    {
        var row = await FindAsync(purpose, subject, ct);
        if (row is null || row.ConsumedAt is not null || row.ExpiresAt <= DateTime.UtcNow ||
            row.FailedAttempts >= MaximumFailedAttempts)
            return false;

        var expected = Encoding.ASCII.GetBytes(row.CodeHash);
        var actual = Encoding.ASCII.GetBytes(Hash(purpose, subject, code ?? string.Empty));
        if (CryptographicOperations.FixedTimeEquals(expected, actual))
            return true;

        row.FailedAttempts++;
        await _db.SaveChangesAsync(ct);
        return false;
    }

    public async Task ConsumeAsync(VerificationPurpose purpose, string subject, CancellationToken ct = default)
    {
        var row = await FindAsync(purpose, subject, ct);
        if (row is null || row.ConsumedAt is not null) return;

        row.ConsumedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    private Task<EmailVerificationCode?> FindAsync(VerificationPurpose purpose, string subject, CancellationToken ct)
    {
        var name = purpose.ToString();
        return _db.EmailVerificationCodes.FirstOrDefaultAsync(c => c.Purpose == name && c.Subject == subject, ct);
    }

    /// <summary>Keeps the table small: rows expired for more than a day are deleted a few at a time.</summary>
    private async Task RemoveStaleRowsAsync(DateTime now, CancellationToken ct)
    {
        var cutoff = now.AddDays(-1);
        var stale = await _db.EmailVerificationCodes.Where(c => c.ExpiresAt < cutoff).OrderBy(c => c.Id).Take(50).ToListAsync(ct);
        _db.EmailVerificationCodes.RemoveRange(stale);
    }

    private static string Hash(VerificationPurpose purpose, string subject, string code)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{purpose}|{subject}|{code}")));
}
