namespace SkillOS.Api.Features.InstituteContests.Shared;

/// <summary>
/// Backend-owned starter code registry for contest problems.
/// Produces standard stdin/stdout scaffolds keyed by the contest's configured languages.
/// </summary>
public static class ContestStarterTemplates
{
    public static IReadOnlyDictionary<string, string> ResolveForProblem(
        IReadOnlyList<string> languages,
        string problemCode,
        string problemTitle,
        string category)
    {
        var sourceLanguages = languages is { Count: > 0 }
            ? languages
            : string.Equals(category, "sql", StringComparison.OrdinalIgnoreCase)
                ? ["sql"]
                : ["python", "cpp", "java", "javascript"];

        var result = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var label = string.IsNullOrWhiteSpace(problemTitle)
            ? problemCode
            : $"{problemCode}: {problemTitle}";

        foreach (var rawLang in sourceLanguages)
        {
            if (string.IsNullOrWhiteSpace(rawLang)) continue;
            var key = rawLang.Trim();
            if (result.ContainsKey(key)) continue;

            result[key] = BuildTemplate(key, label);
        }

        return result;
    }

    public static string BuildTemplate(string language, string problemLabel)
    {
        var normalized = NormalizeLanguageKey(language);
        if (normalized == "sql")
        {
            return $"-- {problemLabel}\nSELECT 1;";
        }

        return normalized switch
        {
            "cpp" => $"// {problemLabel}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {{\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    // Read from stdin and print to stdout\n    return 0;\n}}",
            "c" => $"// {problemLabel}\n#include <stdio.h>\n\nint main(void) {{\n    // Read from stdin and print to stdout\n    return 0;\n}}",
            "java" => $"// {problemLabel}\nimport java.util.*;\n\npublic class Main {{\n    public static void main(String[] args) {{\n        Scanner sc = new Scanner(System.in);\n        // Read from stdin and print to stdout\n    }}\n}}",
            "javascript" => $"// {problemLabel}\nconst fs = require(\"fs\");\n\nfunction solve(input) {{\n  // Write your solution here\n}}\n\nsolve(fs.readFileSync(0, \"utf8\"));",
            "typescript" => $"// {problemLabel}\nimport * as fs from \"fs\";\n\nfunction solve(input: string): void {{\n  // Write your solution here\n}}\n\nsolve(fs.readFileSync(0, \"utf8\"));",
            "go" => $"// {problemLabel}\npackage main\n\nimport \"fmt\"\n\nfunc main() {{\n\t// Read from stdin and print to stdout\n\t_ = fmt.Sprint()\n}}",
            "rust" => $"// {problemLabel}\nuse std::io::{{self, Read}};\n\nfn main() {{\n    let mut input = String::new();\n    let _ = io::stdin().read_to_string(&mut input);\n    // Write your solution here\n}}",
            _ => $"# {problemLabel}\nimport sys\n\ndef solve():\n    data = sys.stdin.read()\n    # Write your solution here\n    pass\n\nif __name__ == \"__main__\":\n    solve()",
        };
    }

    public static string NormalizeLanguageKey(string language)
    {
        return (language ?? string.Empty).Trim().ToLowerInvariant() switch
        {
            "python3" or "python" or "py" => "python",
            "cpp" or "c++" => "cpp",
            "c" => "c",
            "java" => "java",
            "javascript" or "js" => "javascript",
            "typescript" or "ts" => "typescript",
            "go" or "golang" => "go",
            "rust" or "rs" => "rust",
            "sql" => "sql",
            var other => other,
        };
    }
}
