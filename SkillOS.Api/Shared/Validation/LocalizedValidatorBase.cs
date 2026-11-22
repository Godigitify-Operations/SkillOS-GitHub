using FluentValidation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Shared.Validation;

/// <summary>Validator rules that attach localized VAL_* error codes.</summary>
public abstract class LocalizedValidatorBase<T> : AbstractValidator<T>
{
    protected IRuleBuilderOptions<T, TProperty> NotEmpty<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty>> expression)
    {
        return RuleFor(expression).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }

    protected IRuleBuilderOptions<T, string> MaximumLength(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, int maxLength)
    {
        return RuleFor(expression).MaximumLength(maxLength).WithErrorCode(ErrorCodes.Validation.MaxLength);
    }

    protected IRuleBuilderOptions<T, string> MinimumLength(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, int minLength)
    {
        return RuleFor(expression).MinimumLength(minLength).WithErrorCode(ErrorCodes.Validation.MinLength);
    }

    protected IRuleBuilderOptions<T, string> EmailAddress(System.Linq.Expressions.Expression<System.Func<T, string?>> expression)
    {
        return RuleFor(expression).EmailAddress().WithErrorCode(ErrorCodes.Validation.InvalidEmail);
    }

    protected IRuleBuilderOptions<T, string> Matches(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, string pattern)
    {
        return RuleFor(expression).Matches(pattern).WithErrorCode(ErrorCodes.Validation.InvalidPhone);
    }

    protected IRuleBuilderOptions<T, TProperty?> LessThan<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare)
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) < 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    protected IRuleBuilderOptions<T, TProperty?> LessThanOrEqualTo<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare)
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) <= 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    protected IRuleBuilderOptions<T, TProperty?> GreaterThan<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare) 
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) > 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    protected IRuleBuilderOptions<T, TProperty?> NotNull<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression)
    {
        return RuleFor(expression).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
    }

    protected IRuleBuilderOptions<T, TProperty?> NotEmpty<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression)
        where TProperty : struct
    {
        return RuleFor(expression).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }
}
