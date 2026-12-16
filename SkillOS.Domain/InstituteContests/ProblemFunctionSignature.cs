namespace SkillOS.Domain.InstituteContests;

public sealed class ProblemFunctionParameter
{
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "int";
}

/// <summary>
/// Optional function-based problem contract (LeetCode-style) used to auto-generate
/// language-specific starter stubs and test-case judge drivers.
/// </summary>
public sealed class ProblemFunctionSignature
{
    public string FunctionName { get; set; } = "solve";
    public string ReturnType { get; set; } = "int";
    public List<ProblemFunctionParameter> Parameters { get; set; } = new();
}
