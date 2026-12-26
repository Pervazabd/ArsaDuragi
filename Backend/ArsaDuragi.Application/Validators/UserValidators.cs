using ArsaDuragi.Application.Common;
using ArsaDuragi.Application.DTOs.Admin;
using ArsaDuragi.Application.DTOs.Auth;
using FluentValidation;

namespace ArsaDuragi.Application.Validators;

internal static class UserFieldRules
{
    public const string PhonePattern = @"^\+?[0-9\s\-()]{7,20}$";

    public static IRuleBuilderOptions<T, string> ValidFullName<T>(this IRuleBuilder<T, string> rule)
        => rule.Must(v => !string.IsNullOrWhiteSpace(v) && v.Trim().Length >= 2)
            .WithMessage("Full name must contain at least 2 characters.")
            .MaximumLength(100);

    public static IRuleBuilderOptions<T, string?> ValidOptionalPhone<T>(this IRuleBuilder<T, string?> rule)
        => rule.Matches(PhonePattern).WithMessage("Phone number format is invalid.");
}

public class UpdateProfileValidator : AbstractValidator<UpdateProfileDto>
{
    public UpdateProfileValidator()
    {
        RuleFor(x => x.FullName).ValidFullName();
        RuleFor(x => x.PhoneNumber).ValidOptionalPhone().When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber));
        RuleFor(x => x.Email).MaximumLength(256);
    }
}

public class ChangePasswordValidator : AbstractValidator<ChangePasswordDto>
{
    public ChangePasswordValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty();
        RuleFor(x => x.NewPassword).MeetsPasswordPolicy();
        RuleFor(x => x.ConfirmPassword).Equal(x => x.NewPassword).WithMessage("New passwords do not match.");
        RuleFor(x => x.NewPassword).NotEqual(x => x.CurrentPassword)
            .WithMessage("New password must be different from the current password.");
    }
}

public class UpdateUserValidator : AbstractValidator<UpdateUserDto>
{
    public UpdateUserValidator()
    {
        RuleFor(x => x.FullName).ValidFullName();
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.PhoneNumber).ValidOptionalPhone().When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber));
        RuleFor(x => x.Role).Must(r => r == Roles.Admin || r == Roles.User).WithMessage("Role must be Admin or User.");
    }
}

public class DeleteAccountValidator : AbstractValidator<DeleteAccountDto>
{
    public DeleteAccountValidator()
    {
        RuleFor(x => x.Password).NotEmpty().MaximumLength(100);
    }
}

public class EmailChangeRequestValidator : AbstractValidator<EmailChangeRequestDto>
{
    public EmailChangeRequestValidator()
    {
        RuleFor(x => x.NewEmail).NotEmpty().EmailAddress().MaximumLength(256);
    }
}

public class EmailChangeConfirmValidator : AbstractValidator<EmailChangeConfirmDto>
{
    public EmailChangeConfirmValidator()
    {
        RuleFor(x => x.NewEmail).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Code).NotEmpty().Matches(@"\A[0-9]{6}\z").WithMessage("The code must contain exactly six digits.");
    }
}
