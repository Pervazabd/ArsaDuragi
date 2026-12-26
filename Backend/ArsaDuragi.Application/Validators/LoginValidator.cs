using ArsaDuragi.Application.DTOs.Auth;
using FluentValidation;

namespace ArsaDuragi.Application.Validators;

public class LoginValidator : AbstractValidator<LoginDto>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public class RefreshTokenRequestValidator : AbstractValidator<RefreshTokenRequestDto>
{
    public RefreshTokenRequestValidator()
    {
        // May be empty: browsers send the refresh token in an HttpOnly cookie instead of the body.
        RuleFor(x => x.RefreshToken).MaximumLength(512);
    }
}
