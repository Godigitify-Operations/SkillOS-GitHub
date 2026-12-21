using System.Text;
using System.Text.RegularExpressions;
using SkillOS.Api.Features.InstituteContests.DTOs;
using SkillOS.Domain.InstituteContests;

namespace SkillOS.Api.Features.InstituteContests.Shared;

/// <summary>
/// Backend-owned starter code and judge runner registry for contest problems.
/// Supports both standard stdin/stdout scaffolds and LeetCode-style function contracts.
/// </summary>
public static partial class ContestStarterTemplates
{
    public const string LearnerCodePlaceholder = "{{USER_CODE}}";

    private static readonly HashSet<string> ValidTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "int", "long", "double", "bool", "string", "int[]", "string[]", "void",
    };

    public static bool IsValidReturnType(string? type) =>
        !string.IsNullOrWhiteSpace(type) && ValidTypes.Contains(type.Trim());

    public static bool IsValidParamType(string? type) =>
        !string.IsNullOrWhiteSpace(type)
        && !string.Equals(type.Trim(), "void", StringComparison.OrdinalIgnoreCase)
        && ValidTypes.Contains(type.Trim());

    private static readonly HashSet<string> ReservedIdentifiers = new(StringComparer.OrdinalIgnoreCase)
    {
        "abstract", "arguments", "as", "await", "bool", "break", "byte", "case", "catch", "chan", "char", "class", "const", "continue",
        "default", "defer", "delegate", "do", "double", "else", "enum", "event", "export", "extends", "false", "final", "finally",
        "float", "for", "foreach", "func", "function", "go", "goto", "if", "implements", "import", "in", "int", "interface",
        "internal", "is", "let", "long", "main", "map", "namespace", "native", "new", "null", "object", "package", "params",
        "private", "protected", "public", "return", "rune", "select", "short", "static", "string", "struct", "super", "switch", "this",
        "throw", "throws", "trait", "true", "try", "type", "typeof", "uint", "ulong", "unchecked", "unsafe", "use",
        "using", "var", "virtual", "void", "volatile", "while", "yield",
    };

    internal static readonly HashSet<string> FunctionRunnerLanguages = new(StringComparer.OrdinalIgnoreCase)
    {
        "python", "cpp", "java", "go", "javascript", "typescript",
    };

    public static bool IsValidFunctionIdentifier(string? identifier) =>
        !string.IsNullOrWhiteSpace(identifier)
        && Regex.IsMatch(identifier, @"^[A-Za-z_][A-Za-z0-9_]*$", RegexOptions.CultureInvariant)
        && !ReservedIdentifiers.Contains(identifier)
        && !identifier.StartsWith("__skillos_", StringComparison.OrdinalIgnoreCase);

    public static bool SupportsFunctionRunner(string language) =>
        FunctionRunnerLanguages.Contains(NormalizeLanguageKey(language));

    private static IReadOnlyList<string> ResolveEnabledLanguages(IReadOnlyList<string>? enabledLanguages, string category) =>
        enabledLanguages is { Count: > 0 }
            ? enabledLanguages
            : string.Equals(category, "sql", StringComparison.OrdinalIgnoreCase)
                ? new[] { "sql" }
                : new[] { "python", "cpp", "java", "javascript" };

    public static bool RunnerOverridesMatchLanguages(
        IReadOnlyDictionary<string, string>? runnerOverrides,
        IReadOnlyList<string>? enabledLanguages,
        string category)
    {
        if (runnerOverrides is null || runnerOverrides.Count == 0) return true;
        var languages = ResolveEnabledLanguages(enabledLanguages, category);
        return runnerOverrides.Keys.All(key => languages.Any(language =>
            string.Equals(NormalizeLanguageKey(key), NormalizeLanguageKey(language), StringComparison.OrdinalIgnoreCase)));
    }

    public static bool CanRunFunctionProblem(
        ProblemFunctionSignatureDto? signature,
        IReadOnlyList<string>? enabledLanguages,
        string category,
        IReadOnlyDictionary<string, string>? runnerOverrides)
    {
        if (signature is null) return true;
        var languages = ResolveEnabledLanguages(enabledLanguages, category);

        return RunnerOverridesMatchLanguages(runnerOverrides, languages, category)
            && languages.All(SupportsFunctionRunner);
    }

    public static IReadOnlyDictionary<string, string>? GetExplicitRunnerOverrides(
        IReadOnlyDictionary<string, string>? storedRunners,
        ProblemFunctionSignature? signature)
    {
        if (storedRunners is null || storedRunners.Count == 0) return null;
        if (signature is null) return storedRunners;

        var overrides = storedRunners
            .Where(pair => !SupportsFunctionRunner(pair.Key)
                || !string.Equals(
                    pair.Value.Trim(),
                    BuildFunctionRunnerTemplate(NormalizeLanguageKey(pair.Key), signature).Trim(),
                    StringComparison.Ordinal))
            .ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.OrdinalIgnoreCase);
        return overrides.Count == 0 ? null : overrides;
    }

    public static ProblemFunctionSignature? MapFunctionSignature(ProblemFunctionSignatureDto? dto)
    {
        if (dto is null) return null;

        return new ProblemFunctionSignature
        {
            FunctionName = dto.FunctionName.Trim(),
            ReturnType = string.IsNullOrWhiteSpace(dto.ReturnType) ? "int" : dto.ReturnType.Trim().ToLowerInvariant(),
            Parameters = (dto.Parameters ?? Array.Empty<ProblemFunctionParameterDto>())
                .Select((p, idx) => new ProblemFunctionParameter
                {
                    Name = p.Name.Trim(),
                    Type = string.IsNullOrWhiteSpace(p.Type) ? "int" : p.Type.Trim().ToLowerInvariant(),
                })
                .ToList(),
        };
    }

    public static string ComposeSource(
        IReadOnlyDictionary<string, string>? runnerTemplates,
        string language,
        string learnerSource,
        ProblemFunctionSignature? functionSignature = null)
    {
        var normalizedLanguage = NormalizeLanguageKey(language);
        var template = runnerTemplates?
            .FirstOrDefault(pair =>
                string.Equals(NormalizeLanguageKey(pair.Key), normalizedLanguage, StringComparison.OrdinalIgnoreCase))
            .Value;

        if (string.IsNullOrWhiteSpace(template) && functionSignature is not null)
        {
            if (!SupportsFunctionRunner(normalizedLanguage)) return learnerSource;
            template = BuildFunctionRunnerTemplate(normalizedLanguage, functionSignature);
        }

        if (string.IsNullOrWhiteSpace(template)) return learnerSource;

        if (!template.Contains(LearnerCodePlaceholder, StringComparison.Ordinal))
        {
            throw new InvalidOperationException(
                $"The {language} runner template must include {LearnerCodePlaceholder}.");
        }

        return template.Replace(LearnerCodePlaceholder, learnerSource, StringComparison.Ordinal);
    }

    public static IReadOnlyDictionary<string, string> ResolveForProblem(
        IReadOnlyList<string> languages,
        string problemCode,
        string problemTitle,
        string category,
        ProblemFunctionSignature? functionSignature = null)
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

            result[key] = functionSignature is not null && !string.Equals(NormalizeLanguageKey(key), "sql", StringComparison.OrdinalIgnoreCase)
                ? BuildFunctionStarterTemplate(key, functionSignature)
                : BuildTemplate(key, label);
        }

        return result;
    }

    public static string BuildFunctionStarterTemplate(string language, ProblemFunctionSignature signature)
    {
        var (fnName, returnType, parameters) = NormalizeSignature(signature);
        var normalized = NormalizeLanguageKey(language);

        return normalized switch
        {
            "python" => $"def {fnName}({string.Join(", ", parameters.Select(p => p.Name))}):\n    # Write your solution here\n    pass",
            "cpp" => $"{CppType(returnType)} {fnName}({string.Join(", ", parameters.Select(p => $"{CppType(p.Type)} {p.Name}"))}) {{\n    // Write your solution here\n}}",
            "java" => $"class Solution {{\n    public {JavaType(returnType)} {fnName}({string.Join(", ", parameters.Select(p => $"{JavaType(p.Type)} {p.Name}"))}) {{\n        // Write your solution here\n    }}\n}}",
            "go" => $"func {fnName}({string.Join(", ", parameters.Select(p => $"{p.Name} {GoType(p.Type)}"))}) {(returnType == "void" ? "" : $"{GoType(returnType)} ")}{{\n\t// Write your solution here\n}}",
            "javascript" => $"function {fnName}({string.Join(", ", parameters.Select(p => p.Name))}) {{\n  // Write your solution here\n}}",
            "typescript" => $"function {fnName}({string.Join(", ", parameters.Select(p => $"{p.Name}: {TsType(p.Type)}"))}): {TsType(returnType)} {{\n  // Write your solution here\n}}",
            _ => BuildTemplate(language, fnName),
        };
    }

    public static string BuildFunctionRunnerTemplate(string language, ProblemFunctionSignature signature)
    {
        if (!SupportsFunctionRunner(language))
        {
            throw new NotSupportedException($"Function runners are not supported for '{language}'.");
        }

        var (fnName, returnType, parameters) = NormalizeSignature(signature);
        return NormalizeLanguageKey(language) switch
        {
            "cpp" => BuildCppRunner(fnName, returnType, parameters),
            "java" => BuildJavaRunner(fnName, returnType, parameters),
            "go" => BuildGoRunner(fnName, returnType, parameters),
            "javascript" => BuildJsRunner(fnName, returnType, parameters),
            "typescript" => BuildTsRunner(fnName, returnType, parameters),
            "python" => BuildPythonRunner(fnName, returnType, parameters),
            _ => throw new NotSupportedException($"Function runners are not supported for '{language}'."),
        };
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

    [GeneratedRegex("[^a-zA-Z0-9_]")]
    private static partial Regex NonIdentifierRegex();

    private static string SanitizeIdentifier(string? raw, string fallback)
    {
        var cleaned = NonIdentifierRegex().Replace((raw ?? string.Empty).Trim(), string.Empty);
        if (string.IsNullOrEmpty(cleaned)) return fallback;
        return char.IsDigit(cleaned[0]) ? $"_{cleaned}" : cleaned;
    }

    private static string RunnerArgName(int index) => $"__skillos_arg_{index + 1}";

    private static (string FnName, string ReturnType, List<(string Name, string Type)> Params) NormalizeSignature(
        ProblemFunctionSignature signature)
    {
        var fnName = SanitizeIdentifier(signature.FunctionName, "solve");
        var returnType = string.IsNullOrWhiteSpace(signature.ReturnType)
            ? "int"
            : signature.ReturnType.Trim().ToLowerInvariant();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var parameters = new List<(string Name, string Type)>();

        for (var i = 0; i < (signature.Parameters?.Count ?? 0); i++)
        {
            var p = signature.Parameters![i];
            var name = SanitizeIdentifier(p.Name, $"arg{i + 1}");
            while (!seen.Add(name))
            {
                name = $"{name}_{i + 1}";
            }
            var type = string.IsNullOrWhiteSpace(p.Type) ? "int" : p.Type.Trim().ToLowerInvariant();
            parameters.Add((name, type));
        }

        return (fnName, returnType, parameters);
    }

    private static string CppType(string t) => t switch
    {
        "int" => "int",
        "long" => "long long",
        "double" => "double",
        "bool" => "bool",
        "string" => "string",
        "int[]" => "vector<int>",
        "string[]" => "vector<string>",
        "void" => "void",
        _ => "int",
    };

    private static string JavaType(string t) => t switch
    {
        "int" => "int",
        "long" => "long",
        "double" => "double",
        "bool" => "boolean",
        "string" => "String",
        "int[]" => "int[]",
        "string[]" => "String[]",
        "void" => "void",
        _ => "int",
    };

    private static string GoType(string t) => t switch
    {
        "int" => "int",
        "long" => "int64",
        "double" => "float64",
        "bool" => "bool",
        "string" => "string",
        "int[]" => "[]int",
        "string[]" => "[]string",
        _ => "int",
    };

    private static string TsType(string t) => t switch
    {
        "int" or "long" or "double" => "number",
        "bool" => "boolean",
        "string" => "string",
        "int[]" => "number[]",
        "string[]" => "string[]",
        "void" => "void",
        _ => "number",
    };

    private static string BuildPythonRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var sb = new StringBuilder();
        sb.AppendLine("import json");
        sb.AppendLine("import sys");
        sb.AppendLine();
        sb.AppendLine(LearnerCodePlaceholder);
        sb.AppendLine();
        sb.AppendLine("__skillos_lines = sys.stdin.read().splitlines()");
        sb.AppendLine("def __skillos_line(idx):");
        sb.AppendLine("    return __skillos_lines[idx].strip() if idx < len(__skillos_lines) else \"\"");

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("def __skillos_parse_int_list(raw):");
            sb.AppendLine("    if not raw:");
            sb.AppendLine("        return []");
            sb.AppendLine("    if raw.startswith(\"[\"):");
            sb.AppendLine("        return [int(x) for x in json.loads(raw)]");
            sb.AppendLine("    return [int(x) for x in raw.replace(\",\", \" \").split()]");
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("def __skillos_parse_str_list(raw):");
            sb.AppendLine("    if not raw:");
            sb.AppendLine("        return []");
            sb.AppendLine("    if raw.startswith(\"[\"):");
            sb.AppendLine("        return [str(x) for x in json.loads(raw)]");
            sb.AppendLine("    return raw.split()");
        }

        sb.AppendLine();
        sb.AppendLine("if __name__ == \"__main__\":");
        for (var i = 0; i < parameters.Count; i++)
        {
            var (_, type) = parameters[i];
            var name = RunnerArgName(i);
            var lineExpr = $"__skillos_line({i})";
            sb.AppendLine(type switch
            {
                "int" or "long" => $"    {name} = int({lineExpr} or \"0\")",
                "double" => $"    {name} = float({lineExpr} or \"0\")",
                "bool" => $"    {name} = {lineExpr}.lower() in (\"true\", \"1\", \"yes\")",
                "string" => $"    {name} = {lineExpr}",
                "int[]" => $"    {name} = __skillos_parse_int_list({lineExpr})",
                "string[]" => $"    {name} = __skillos_parse_str_list({lineExpr})",
                _ => $"    {name} = {lineExpr}",
            });
        }

        var args = string.Join(", ", Enumerable.Range(0, parameters.Count).Select(RunnerArgName));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"    {fnName}({args})");
                break;
            case "bool":
                sb.AppendLine($"    __skillos_result = {fnName}({args})");
                sb.AppendLine("    print(\"true\" if __skillos_result else \"false\")");
                break;
            case "int[]":
            case "string[]":
                sb.AppendLine($"    __skillos_result = {fnName}({args})");
                sb.AppendLine("    if __skillos_result is None:");
                sb.AppendLine("        __skillos_result = []");
                sb.AppendLine("    print(\" \".join(str(x) for x in __skillos_result))");
                break;
            default:
                sb.AppendLine($"    __skillos_result = {fnName}({args})");
                sb.AppendLine("    print(__skillos_result)");
                break;
        }

        return sb.ToString().TrimEnd();
    }

    private static string BuildCppRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var sb = new StringBuilder();
        sb.AppendLine("#include <bits/stdc++.h>");
        sb.AppendLine("using namespace std;");
        sb.AppendLine();
        sb.AppendLine(LearnerCodePlaceholder);
        sb.AppendLine();

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("static vector<int> __skillos_parseIntVec(string raw) {");
            sb.AppendLine("    for (char &c : raw) if (c == '[' || c == ']' || c == ',') c = ' ';");
            sb.AppendLine("    istringstream iss(raw);");
            sb.AppendLine("    vector<int> out;");
            sb.AppendLine("    int v;");
            sb.AppendLine("    while (iss >> v) out.push_back(v);");
            sb.AppendLine("    return out;");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("static vector<string> __skillos_parseStrVec(string raw) {");
            sb.AppendLine("    vector<string> out;");
            sb.AppendLine("    auto first = raw.find_first_not_of(\" \\t\\r\\n\");");
            sb.AppendLine("    if (first != string::npos && raw[first] == '[') {");
            sb.AppendLine("        for (size_t i = first + 1; i < raw.size();) {");
            sb.AppendLine("            while (i < raw.size() && (isspace(static_cast<unsigned char>(raw[i])) || raw[i] == ',')) ++i;");
            sb.AppendLine("            if (i >= raw.size() || raw[i] == ']') break;");
            sb.AppendLine("            if (raw[i++] != '\"') continue;");
            sb.AppendLine("            string value;");
            sb.AppendLine("            while (i < raw.size() && raw[i] != '\"') {");
            sb.AppendLine("                char ch = raw[i++];");
            sb.AppendLine("                if (ch == '\\\\' && i < raw.size()) {");
            sb.AppendLine("                    char escaped = raw[i++];");
            sb.AppendLine("                    switch (escaped) {");
            sb.AppendLine("                        case 'n': value += '\\n'; break;");
            sb.AppendLine("                        case 'r': value += '\\r'; break;");
            sb.AppendLine("                        case 't': value += '\\t'; break;");
            sb.AppendLine("                        case 'b': value += '\\b'; break;");
            sb.AppendLine("                        case 'f': value += '\\f'; break;");
            sb.AppendLine("                        case 'u': {");
            sb.AppendLine("                            unsigned int code = stoul(raw.substr(i, 4), nullptr, 16);");
            sb.AppendLine("                            i += 4;");
            sb.AppendLine("                            if (code <= 0x7F) value += static_cast<char>(code);");
            sb.AppendLine("                            else if (code <= 0x7FF) { value += static_cast<char>(0xC0 | (code >> 6)); value += static_cast<char>(0x80 | (code & 0x3F)); }");
            sb.AppendLine("                            else { value += static_cast<char>(0xE0 | (code >> 12)); value += static_cast<char>(0x80 | ((code >> 6) & 0x3F)); value += static_cast<char>(0x80 | (code & 0x3F)); }");
            sb.AppendLine("                            break;");
            sb.AppendLine("                        }");
            sb.AppendLine("                        default: value += escaped; break;");
            sb.AppendLine("                    }");
            sb.AppendLine("                } else value += ch;");
            sb.AppendLine("            }");
            sb.AppendLine("            if (i < raw.size()) ++i;");
            sb.AppendLine("            out.push_back(value);");
            sb.AppendLine("        }");
            sb.AppendLine("        return out;");
            sb.AppendLine("    }");
            sb.AppendLine("    for (char &c : raw) if (c == ',') c = ' ';");
            sb.AppendLine("    istringstream iss(raw);");
            sb.AppendLine("    string value;");
            sb.AppendLine("    while (iss >> value) out.push_back(value);");
            sb.AppendLine("    return out;");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        sb.AppendLine("int main() {");
        sb.AppendLine("    ios::sync_with_stdio(false);");
        sb.AppendLine("    cin.tie(nullptr);");
        sb.AppendLine("    vector<string> __skillos_lines;");
        sb.AppendLine("    string __skillos_inputLine;");
        sb.AppendLine("    while (getline(cin, __skillos_inputLine)) {");
        sb.AppendLine("        if (!__skillos_inputLine.empty() && __skillos_inputLine.back() == '\\r') __skillos_inputLine.pop_back();");
        sb.AppendLine("        __skillos_lines.push_back(__skillos_inputLine);");
        sb.AppendLine("    }");
        sb.AppendLine("    auto __skillos_line = [&](size_t idx) -> string { return idx < __skillos_lines.size() ? __skillos_lines[idx] : \"\"; };");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (_, type) = parameters[i];
            var name = RunnerArgName(i);
            var l = $"__skillos_line({i})";
            sb.AppendLine(type switch
            {
                "int" => $"    int {name} = {l}.empty() ? 0 : stoi({l});",
                "long" => $"    long long {name} = {l}.empty() ? 0LL : stoll({l});",
                "double" => $"    double {name} = {l}.empty() ? 0.0 : stod({l});",
                "bool" => $"    bool {name} = ({l} == \"true\" || {l} == \"1\");",
                "string" => $"    string {name} = {l};",
                "int[]" => $"    vector<int> {name} = __skillos_parseIntVec({l});",
                "string[]" => $"    vector<string> {name} = __skillos_parseStrVec({l});",
                _ => $"    string {name} = {l};",
            });
        }

        var args = string.Join(", ", Enumerable.Range(0, parameters.Count).Select(RunnerArgName));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"    {fnName}({args});");
                break;
            case "bool":
                sb.AppendLine($"    cout << ({fnName}({args}) ? \"true\" : \"false\") << \"\\n\";");
                break;
            case "int[]":
            case "string[]":
                sb.AppendLine($"    {CppType(returnType)} __skillos_result = {fnName}({args});");
                sb.AppendLine("    for (size_t i = 0; i < __skillos_result.size(); ++i) {");
                sb.AppendLine("        if (i > 0) cout << ' ';");
                sb.AppendLine("        cout << __skillos_result[i];");
                sb.AppendLine("    }");
                sb.AppendLine("    cout << \"\\n\";");
                break;
            default:
                sb.AppendLine($"    cout << {fnName}({args}) << \"\\n\";");
                break;
        }

        sb.AppendLine("    return 0;");
        sb.Append('}');
        return sb.ToString();
    }

    private static string BuildJavaRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var sb = new StringBuilder();
        sb.AppendLine("import java.io.*;");
        sb.AppendLine("import java.util.*;");
        sb.AppendLine();
        sb.AppendLine(LearnerCodePlaceholder);
        sb.AppendLine();
        sb.AppendLine("public class Main {");

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("    private static int[] parseIntArray(String raw) {");
            sb.AppendLine("        String cleaned = raw.replaceAll(\"[\\\\[\\\\],]\", \" \").trim();");
            sb.AppendLine("        if (cleaned.isEmpty()) return new int[0];");
            sb.AppendLine("        String[] parts = cleaned.split(\"\\\\s+\");");
            sb.AppendLine("        int[] out = new int[parts.length];");
            sb.AppendLine("        for (int i = 0; i < parts.length; i++) out[i] = Integer.parseInt(parts[i]);");
            sb.AppendLine("        return out;");
            sb.AppendLine("    }");
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("    private static String[] parseStringArray(String raw) {");
            sb.AppendLine("        if (raw.trim().startsWith(\"[\")) {");
            sb.AppendLine("            List<String> values = new ArrayList<>();");
            sb.AppendLine("            for (int i = 0; i < raw.length(); i++) {");
            sb.AppendLine("                if (raw.charAt(i) != '\"') continue;");
            sb.AppendLine("                StringBuilder value = new StringBuilder();");
            sb.AppendLine("                for (i++; i < raw.length(); i++) {");
            sb.AppendLine("                    char ch = raw.charAt(i);");
            sb.AppendLine("                    if (ch == '\"') break;");
            sb.AppendLine("                    if (ch == '\\\\' && i + 1 < raw.length()) {");
            sb.AppendLine("                        char escaped = raw.charAt(++i);");
            sb.AppendLine("                        switch (escaped) {");
            sb.AppendLine("                            case 'n': value.append('\\n'); break;");
            sb.AppendLine("                            case 'r': value.append('\\r'); break;");
            sb.AppendLine("                            case 't': value.append('\\t'); break;");
            sb.AppendLine("                            case 'u':");
            sb.AppendLine("                                if (i + 4 < raw.length()) {");
            sb.AppendLine("                                    value.append((char) Integer.parseInt(raw.substring(i + 1, i + 5), 16));");
            sb.AppendLine("                                    i += 4;");
            sb.AppendLine("                                }");
            sb.AppendLine("                                break;");
            sb.AppendLine("                            default: value.append(escaped); break;");
            sb.AppendLine("                        }");
            sb.AppendLine("                    } else value.append(ch);");
            sb.AppendLine("                }");
            sb.AppendLine("                values.add(value.toString());");
            sb.AppendLine("            }");
            sb.AppendLine("            return values.toArray(new String[0]);");
            sb.AppendLine("        }");
            sb.AppendLine("        String cleaned = raw.replace(',', ' ').trim();");
            sb.AppendLine("        return cleaned.isEmpty() ? new String[0] : cleaned.split(\"\\\\s+\");");
            sb.AppendLine("    }");
        }

        sb.AppendLine("    public static void main(String[] args) throws Exception {");
        sb.AppendLine("        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));");
        sb.AppendLine("        List<String> lines = new ArrayList<>();");
        sb.AppendLine("        String line;");
        sb.AppendLine("        while ((line = br.readLine()) != null) lines.add(line.trim());");
        sb.AppendLine("        Solution __skillos_solution = new Solution();");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (name, type) = parameters[i];
            var l = $"(lines.size() > {i} ? lines.get({i}) : \"\")";
            var runnerArg = RunnerArgName(i);
            sb.AppendLine(type switch
            {
                "int" => $"        int {runnerArg} = {l}.isEmpty() ? 0 : Integer.parseInt({l});",
                "long" => $"        long {runnerArg} = {l}.isEmpty() ? 0L : Long.parseLong({l});",
                "double" => $"        double {runnerArg} = {l}.isEmpty() ? 0.0 : Double.parseDouble({l});",
                "bool" => $"        boolean {runnerArg} = {l}.equalsIgnoreCase(\"true\") || {l}.equals(\"1\");",
                "string" => $"        String {runnerArg} = {l};",
                "int[]" => $"        int[] {runnerArg} = parseIntArray({l});",
                "string[]" => $"        String[] {runnerArg} = parseStringArray({l});",
                _ => $"        String {runnerArg} = {l};",
            });
        }

        var args = string.Join(", ", Enumerable.Range(0, parameters.Count).Select(RunnerArgName));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"        __skillos_solution.{fnName}({args});");
                break;
            case "bool":
                sb.AppendLine($"        System.out.println(__skillos_solution.{fnName}({args}) ? \"true\" : \"false\");");
                break;
            case "int[]":
                sb.AppendLine($"        int[] res = __skillos_solution.{fnName}({args});");
                sb.AppendLine("        if (res == null) res = new int[0];");
                sb.AppendLine("        StringBuilder sb = new StringBuilder();");
                sb.AppendLine("        for (int i = 0; i < res.length; i++) {");
                sb.AppendLine("            if (i > 0) sb.append(' ');");
                sb.AppendLine("            sb.append(res[i]);");
                sb.AppendLine("        }");
                sb.AppendLine("        System.out.println(sb.toString());");
                break;
            case "string[]":
                sb.AppendLine($"        String[] res = __skillos_solution.{fnName}({args});");
                sb.AppendLine("        if (res == null) res = new String[0];");
                sb.AppendLine("        System.out.println(String.join(\" \", res));");
                break;
            default:
                sb.AppendLine($"        System.out.println(__skillos_solution.{fnName}({args}));");
                break;
        }

        sb.AppendLine("    }");
        sb.Append('}');
        return sb.ToString();
    }

    private static string BuildGoRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var needsStrconv = parameters.Any(p => p.Type is "int" or "long" or "double" or "int[]");
        var imports = new List<string>
        {
            "__skillos_bufio \"bufio\"",
            "__skillos_fmt \"fmt\"",
            "__skillos_os \"os\"",
            "__skillos_strings \"strings\"",
        };
        if (needsStrconv) imports.Add("__skillos_strconv \"strconv\"");
        if (parameters.Any(p => p.Type == "string[]")) imports.Add("__skillos_json \"encoding/json\"");
        imports.Sort(StringComparer.Ordinal);

        var sb = new StringBuilder();
        sb.AppendLine("package main");
        sb.AppendLine();
        sb.AppendLine("import (");
        foreach (var imp in imports) sb.AppendLine($"\t{imp}");
        sb.AppendLine(")");
        sb.AppendLine();
        sb.AppendLine(LearnerCodePlaceholder);
        sb.AppendLine();

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("func __skillos_parseIntSlice(raw string) []int {");
            sb.AppendLine("\tcleaned := __skillos_strings.NewReplacer(\"[\", \" \", \"]\", \" \", \",\", \" \").Replace(raw)");
            sb.AppendLine("\tfields := __skillos_strings.Fields(cleaned)");
            sb.AppendLine("\tout := make([]int, 0, len(fields))");
            sb.AppendLine("\tfor _, f := range fields {");
            sb.AppendLine("\t\tif v, err := __skillos_strconv.Atoi(f); err == nil {");
            sb.AppendLine("\t\t\tout = append(out, v)");
            sb.AppendLine("\t\t}");
            sb.AppendLine("\t}");
            sb.AppendLine("\treturn out");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("func __skillos_parseStrSlice(raw string) []string {");
            sb.AppendLine("\tvar out []string");
            sb.AppendLine("\tif __skillos_strings.HasPrefix(__skillos_strings.TrimSpace(raw), \"[\") && __skillos_json.Unmarshal([]byte(raw), &out) == nil {");
            sb.AppendLine("\t\treturn out");
            sb.AppendLine("\t}");
            sb.AppendLine("\treturn __skillos_strings.Fields(__skillos_strings.ReplaceAll(raw, \",\", \" \"))");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        sb.AppendLine("func main() {");
        sb.AppendLine("\t__skillos_scanner := __skillos_bufio.NewScanner(__skillos_os.Stdin)");
        sb.AppendLine("\tvar __skillos_lines []string");
        sb.AppendLine("\tfor __skillos_scanner.Scan() {");
        sb.AppendLine("\t\t__skillos_lines = append(__skillos_lines, __skillos_strings.TrimSpace(__skillos_scanner.Text()))");
        sb.AppendLine("\t}");
        sb.AppendLine("\t__skillos_line := func(idx int) string {");
        sb.AppendLine("\t\tif idx < len(__skillos_lines) {");
        sb.AppendLine("\t\t\treturn __skillos_lines[idx]");
        sb.AppendLine("\t\t}");
        sb.AppendLine("\t\treturn \"\"");
        sb.AppendLine("\t}");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (_, type) = parameters[i];
            var name = RunnerArgName(i);
            var l = $"__skillos_line({i})";
            sb.AppendLine(type switch
            {
                "int" => $"\t{name}, _ := __skillos_strconv.Atoi({l})",
                "long" => $"\t{name}, _ := __skillos_strconv.ParseInt({l}, 10, 64)",
                "double" => $"\t{name}, _ := __skillos_strconv.ParseFloat({l}, 64)",
                "bool" => $"\t{name} := __skillos_strings.EqualFold({l}, \"true\") || {l} == \"1\"",
                "string" => $"\t{name} := {l}",
                "int[]" => $"\t{name} := __skillos_parseIntSlice({l})",
                "string[]" => $"\t{name} := __skillos_parseStrSlice({l})",
                _ => $"\t{name} := {l}",
            });
        }

        var args = string.Join(", ", Enumerable.Range(0, parameters.Count).Select(RunnerArgName));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"\t{fnName}({args})");
                break;
            case "bool":
                sb.AppendLine($"\tif {fnName}({args}) {{");
                sb.AppendLine("\t\t__skillos_fmt.Println(\"true\")");
                sb.AppendLine("\t} else {");
                sb.AppendLine("\t\t__skillos_fmt.Println(\"false\")");
                sb.AppendLine("\t}");
                break;
            case "int[]":
                sb.AppendLine($"\t_res := {fnName}({args})");
                sb.AppendLine("\t_parts := make([]string, len(_res))");
                sb.AppendLine("\tfor i, v := range _res {");
                sb.AppendLine("\t\t_parts[i] = __skillos_fmt.Sprint(v)");
                sb.AppendLine("\t}");
                sb.AppendLine("\t__skillos_fmt.Println(__skillos_strings.Join(_parts, \" \"))");
                break;
            case "string[]":
                sb.AppendLine($"\t__skillos_fmt.Println(__skillos_strings.Join({fnName}({args}), \" \"))");
                break;
            default:
                sb.AppendLine($"\t__skillos_fmt.Println({fnName}({args}))");
                break;
        }

        sb.Append('}');
        return sb.ToString();
    }

    private static string BuildJsRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var sb = new StringBuilder();
        sb.AppendLine("const fs = require(\"fs\");");
        sb.AppendLine();
        sb.AppendLine(LearnerCodePlaceholder);
        sb.AppendLine();
        sb.AppendLine("const __skillos_lines = fs.readFileSync(0, \"utf8\").split(/\\r?\\n/);");
        sb.AppendLine("const __skillos_line = (idx) => (__skillos_lines[idx] ?? \"\").trim();");

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("const __skillos_parseIntArray = (raw) => {");
            sb.AppendLine("  if (!raw) return [];");
            sb.AppendLine("  if (raw.startsWith(\"[\")) return JSON.parse(raw).map(Number);");
            sb.AppendLine("  return raw.replace(/,/g, \" \").split(/\\s+/).filter(Boolean).map(Number);");
            sb.AppendLine("};");
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("const __skillos_parseStrArray = (raw) => {");
            sb.AppendLine("  if (!raw) return [];");
            sb.AppendLine("  if (raw.startsWith(\"[\")) return JSON.parse(raw).map(String);");
            sb.AppendLine("  return raw.split(/\\s+/).filter(Boolean);");
            sb.AppendLine("};");
        }

        for (var i = 0; i < parameters.Count; i++)
        {
            var (_, type) = parameters[i];
            var name = RunnerArgName(i);
            var l = $"__skillos_line({i})";
            sb.AppendLine(type switch
            {
                "int" or "long" => $"const {name} = Number.parseInt({l} || \"0\", 10);",
                "double" => $"const {name} = Number.parseFloat({l} || \"0\");",
                "bool" => $"const {name} = {l}.toLowerCase() === \"true\" || {l} === \"1\";",
                "string" => $"const {name} = {l};",
                "int[]" => $"const {name} = __skillos_parseIntArray({l});",
                "string[]" => $"const {name} = __skillos_parseStrArray({l});",
                _ => $"const {name} = {l};",
            });
        }

        var args = string.Join(", ", Enumerable.Range(0, parameters.Count).Select(RunnerArgName));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"{fnName}({args});");
                break;
            case "bool":
                sb.AppendLine($"console.log({fnName}({args}) ? \"true\" : \"false\");");
                break;
            case "int[]":
            case "string[]":
                sb.AppendLine($"console.log(({fnName}({args}) ?? []).join(\" \"));");
                break;
            default:
                sb.AppendLine($"console.log({fnName}({args}));");
                break;
        }

        return sb.ToString().TrimEnd();
    }

    private static string BuildTsRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        return BuildJsRunner(fnName, returnType, parameters)
            .Replace("const fs = require(\"fs\");", "import * as fs from \"fs\";", StringComparison.Ordinal)
            .Replace("const __skillos_line = (idx) =>", "const __skillos_line = (idx: number): string =>", StringComparison.Ordinal)
            .Replace("const __skillos_parseIntArray = (raw) =>", "const __skillos_parseIntArray = (raw: string): number[] =>", StringComparison.Ordinal)
            .Replace("const __skillos_parseStrArray = (raw) =>", "const __skillos_parseStrArray = (raw: string): string[] =>", StringComparison.Ordinal);
    }
}
