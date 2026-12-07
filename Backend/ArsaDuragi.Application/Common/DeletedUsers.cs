namespace ArsaDuragi.Application.Common;

/// <summary>How a deleted (anonymized) account looks. ".invalid" is reserved, so no e-mail is ever sent there.</summary>
public static class DeletedUsers
{
    public const string EmailDomain = "deleted.invalid";
    public const string DisplayName = "Deleted user";
}
