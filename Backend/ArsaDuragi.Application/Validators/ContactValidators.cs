using ArsaDuragi.Application.DTOs.Contact;
using FluentValidation;

namespace ArsaDuragi.Application.Validators;

public class ContactMessageCreateValidator : AbstractValidator<ContactMessageCreateDto>
{
    public ContactMessageCreateValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Phone).NotEmpty().Matches(UserFieldRules.PhonePattern).WithMessage("Phone number format is invalid.");
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Subject).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Message).NotEmpty().MaximumLength(4000);
        RuleFor(x => x.Website).MaximumLength(200);
    }
}

public class ContactMessageFilterValidator : AbstractValidator<ContactMessageFilterDto>
{
    public ContactMessageFilterValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}
