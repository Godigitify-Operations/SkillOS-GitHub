using FluentValidation;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Shared.Validation;

/// <summary>
/// Base class for validators that provides localized validation rules
/// </summary>
/// <typeparam name="T">The type being validated</typeparam>
public abstract class LocalizedValidatorBase<T> : AbstractValidator<T>
{
    /// <summary>
    /// Adds a NotEmpty validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty> NotEmpty<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty>> expression)
    {
        return RuleFor(expression).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }

    /// <summary>
    /// Adds a MaximumLength validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="maxLength">Maximum length</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, string> MaximumLength(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, int maxLength)
    {
        return RuleFor(expression).MaximumLength(maxLength).WithErrorCode(ErrorCodes.Validation.MaxLength);
    }

    /// <summary>
    /// Adds a MinimumLength validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="minLength">Minimum length</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, string> MinimumLength(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, int minLength)
    {
        return RuleFor(expression).MinimumLength(minLength).WithErrorCode(ErrorCodes.Validation.MinLength);
    }

    /// <summary>
    /// Adds an EmailAddress validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, string> EmailAddress(System.Linq.Expressions.Expression<System.Func<T, string?>> expression)
    {
        return RuleFor(expression).EmailAddress().WithErrorCode(ErrorCodes.Validation.InvalidEmail);
    }

    /// <summary>
    /// Adds a Matches validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="pattern">Regex pattern</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, string> Matches(System.Linq.Expressions.Expression<System.Func<T, string?>> expression, string pattern)
    {
        return RuleFor(expression).Matches(pattern).WithErrorCode(ErrorCodes.Validation.InvalidPhone);
    }

    /// <summary>
    /// Adds a LessThan validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="valueToCompare">Value to compare against</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty?> LessThan<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare)
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) < 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    /// <summary>
    /// Adds a LessThanOrEqualTo validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="valueToCompare">Value to compare against</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty?> LessThanOrEqualTo<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare)
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) <= 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    /// <summary>
    /// Adds a GreaterThan validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <param name="valueToCompare">Value to compare against</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty?> GreaterThan<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression, TProperty valueToCompare) 
        where TProperty : struct, IComparable<TProperty>
    {
        return RuleFor(expression).Must(x => !x.HasValue || x.Value.CompareTo(valueToCompare) > 0).WithErrorCode(ErrorCodes.Validation.InvalidRange);
    }

    /// <summary>
    /// Adds a NotNull validation rule with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty?> NotNull<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression)
    {
        return RuleFor(expression).NotNull().WithErrorCode(ErrorCodes.Validation.Required);
    }

    /// <summary>
    /// Adds a NotEmpty validation rule for nullable value types with localized error code
    /// </summary>
    /// <param name="expression">Property expression</param>
    /// <returns>IRuleBuilderOptions for chaining</returns>
    protected IRuleBuilderOptions<T, TProperty?> NotEmpty<TProperty>(System.Linq.Expressions.Expression<System.Func<T, TProperty?>> expression)
        where TProperty : struct
    {
        return RuleFor(expression).NotEmpty().WithErrorCode(ErrorCodes.Validation.Required);
    }
}
