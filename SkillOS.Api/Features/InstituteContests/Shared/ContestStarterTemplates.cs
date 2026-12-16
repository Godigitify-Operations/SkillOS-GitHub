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

    public static ProblemFunctionSignature? MapFunctionSignature(ProblemFunctionSignatureDto? dto)
    {
        if (dto is null) return null;

        return new ProblemFunctionSignature
        {
            FunctionName = SanitizeIdentifier(dto.FunctionName, "solve"),
            ReturnType = string.IsNullOrWhiteSpace(dto.ReturnType) ? "int" : dto.ReturnType.Trim().ToLowerInvariant(),
            Parameters = (dto.Parameters ?? Array.Empty<ProblemFunctionParameterDto>())
                .Select((p, idx) => new ProblemFunctionParameter
                {
                    Name = SanitizeIdentifier(p.Name, $"arg{idx + 1}"),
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
            "typescript" => $"function {fnName}({string.Join(", ", parameters.Select(p => $"{p.Name}: {TsType(p.Type)}"))}) : {TsType(returnType)} {{\n  // Write your solution here\n}}",
            _ => BuildTemplate(language, fnName),
        };
    }

    public static string BuildFunctionRunnerTemplate(string language, ProblemFunctionSignature signature)
    {
        var (fnName, returnType, parameters) = NormalizeSignature(signature);
        return NormalizeLanguageKey(language) switch
        {
            "cpp" => BuildCppRunner(fnName, returnType, parameters),
            "java" => BuildJavaRunner(fnName, returnType, parameters),
            "go" => BuildGoRunner(fnName, returnType, parameters),
            "javascript" or "typescript" => BuildJsRunner(fnName, returnType, parameters),
            _ => BuildPythonRunner(fnName, returnType, parameters),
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
        sb.AppendLine("_lines = sys.stdin.read().splitlines()");
        sb.AppendLine("def _line(idx):");
        sb.AppendLine("    return _lines[idx].strip() if idx < len(_lines) else \"\"");

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("def _parse_int_list(raw):");
            sb.AppendLine("    if not raw:");
            sb.AppendLine("        return []");
            sb.AppendLine("    if raw.startswith(\"[\"):");
            sb.AppendLine("        return [int(x) for x in json.loads(raw)]");
            sb.AppendLine("    return [int(x) for x in raw.replace(\",\", \" \").split()]");
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("def _parse_str_list(raw):");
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
            var (name, type) = parameters[i];
            var lineExpr = $"_line({i})";
            sb.AppendLine(type switch
            {
                "int" or "long" => $"    {name} = int({lineExpr} or \"0\")",
                "double" => $"    {name} = float({lineExpr} or \"0\")",
                "bool" => $"    {name} = {lineExpr}.lower() in (\"true\", \"1\", \"yes\")",
                "string" => $"    {name} = {lineExpr}",
                "int[]" => $"    {name} = _parse_int_list({lineExpr})",
                "string[]" => $"    {name} = _parse_str_list({lineExpr})",
                _ => $"    {name} = {lineExpr}",
            });
        }

        var args = string.Join(", ", parameters.Select(p => p.Name));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"    {fnName}({args})");
                break;
            case "bool":
                sb.AppendLine($"    _res = {fnName}({args})");
                sb.AppendLine("    print(\"true\" if _res else \"false\")");
                break;
            case "int[]":
            case "string[]":
                sb.AppendLine($"    _res = {fnName}({args})");
                sb.AppendLine("    print(\" \".join(str(x) for x in _res))");
                break;
            default:
                sb.AppendLine($"    _res = {fnName}({args})");
                sb.AppendLine("    print(_res)");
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
            sb.AppendLine("static vector<int> _parseIntVec(string raw) {");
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
            sb.AppendLine("static vector<string> _parseStrVec(string raw) {");
            sb.AppendLine("    for (char &c : raw) if (c == '[' || c == ']' || c == ',' || c == '\"') c = ' ';");
            sb.AppendLine("    istringstream iss(raw);");
            sb.AppendLine("    vector<string> out;");
            sb.AppendLine("    string v;");
            sb.AppendLine("    while (iss >> v) out.push_back(v);");
            sb.AppendLine("    return out;");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        sb.AppendLine("int main() {");
        sb.AppendLine("    ios::sync_with_stdio(false);");
        sb.AppendLine("    cin.tie(nullptr);");
        sb.AppendLine("    vector<string> _lines;");
        sb.AppendLine("    string _s;");
        sb.AppendLine("    while (getline(cin, _s)) {");
        sb.AppendLine("        if (!_s.empty() && _s.back() == '\\r') _s.pop_back();");
        sb.AppendLine("        _lines.push_back(_s);");
        sb.AppendLine("    }");
        sb.AppendLine("    auto _line = [&](size_t idx) -> string { return idx < _lines.size() ? _lines[idx] : \"\"; };");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (name, type) = parameters[i];
            var l = $"_line({i})";
            sb.AppendLine(type switch
            {
                "int" => $"    int {name} = {l}.empty() ? 0 : stoi({l});",
                "long" => $"    long long {name} = {l}.empty() ? 0LL : stoll({l});",
                "double" => $"    double {name} = {l}.empty() ? 0.0 : stod({l});",
                "bool" => $"    bool {name} = ({l} == \"true\" || {l} == \"1\");",
                "string" => $"    string {name} = {l};",
                "int[]" => $"    vector<int> {name} = _parseIntVec({l});",
                "string[]" => $"    vector<string> {name} = _parseStrVec({l});",
                _ => $"    string {name} = {l};",
            });
        }

        var args = string.Join(", ", parameters.Select(p => p.Name));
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
                sb.AppendLine($"    {CppType(returnType)} _res = {fnName}({args});");
                sb.AppendLine("    for (size_t i = 0; i < _res.size(); ++i) {");
                sb.AppendLine("        if (i > 0) cout << ' ';");
                sb.AppendLine("        cout << _res[i];");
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
            sb.AppendLine("        String cleaned = raw.replaceAll(\"[\\\\[\\\\],\\\"]\", \" \").trim();");
            sb.AppendLine("        if (cleaned.isEmpty()) return new String[0];");
            sb.AppendLine("        return cleaned.split(\"\\\\s+\");");
            sb.AppendLine("    }");
        }

        sb.AppendLine("    public static void main(String[] args) throws Exception {");
        sb.AppendLine("        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));");
        sb.AppendLine("        List<String> lines = new ArrayList<>();");
        sb.AppendLine("        String line;");
        sb.AppendLine("        while ((line = br.readLine()) != null) lines.add(line.trim());");
        sb.AppendLine("        Solution sol = new Solution();");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (name, type) = parameters[i];
            var l = $"(lines.size() > {i} ? lines.get({i}) : \"\")";
            sb.AppendLine(type switch
            {
                "int" => $"        int {name} = {l}.isEmpty() ? 0 : Integer.parseInt({l});",
                "long" => $"        long {name} = {l}.isEmpty() ? 0L : Long.parseLong({l});",
                "double" => $"        double {name} = {l}.isEmpty() ? 0.0 : Double.parseDouble({l});",
                "bool" => $"        boolean {name} = {l}.equalsIgnoreCase(\"true\") || {l}.equals(\"1\");",
                "string" => $"        String {name} = {l};",
                "int[]" => $"        int[] {name} = parseIntArray({l});",
                "string[]" => $"        String[] {name} = parseStringArray({l});",
                _ => $"        String {name} = {l};",
            });
        }

        var args = string.Join(", ", parameters.Select(p => p.Name));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"        sol.{fnName}({args});");
                break;
            case "bool":
                sb.AppendLine($"        System.out.println(sol.{fnName}({args}) ? \"true\" : \"false\");");
                break;
            case "int[]":
                sb.AppendLine($"        int[] res = sol.{fnName}({args});");
                sb.AppendLine("        StringBuilder sb = new StringBuilder();");
                sb.AppendLine("        for (int i = 0; i < res.length; i++) {");
                sb.AppendLine("            if (i > 0) sb.append(' ');");
                sb.AppendLine("            sb.append(res[i]);");
                sb.AppendLine("        }");
                sb.AppendLine("        System.out.println(sb.toString());");
                break;
            case "string[]":
                sb.AppendLine($"        String[] res = sol.{fnName}({args});");
                sb.AppendLine("        System.out.println(String.join(\" \", res));");
                break;
            default:
                sb.AppendLine($"        System.out.println(sol.{fnName}({args}));");
                break;
        }

        sb.AppendLine("    }");
        sb.Append('}');
        return sb.ToString();
    }

    private static string BuildGoRunner(string fnName, string returnType, List<(string Name, string Type)> parameters)
    {
        var needsStrconv = parameters.Any(p => p.Type is "int" or "long" or "double" or "int[]");
        var imports = new List<string> { "\"bufio\"", "\"fmt\"", "\"os\"", "\"strings\"" };
        if (needsStrconv) imports.Add("\"strconv\"");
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
            sb.AppendLine("func _parseIntSlice(raw string) []int {");
            sb.AppendLine("\tcleaned := strings.NewReplacer(\"[\", \" \", \"]\", \" \", \",\", \" \").Replace(raw)");
            sb.AppendLine("\tfields := strings.Fields(cleaned)");
            sb.AppendLine("\tout := make([]int, 0, len(fields))");
            sb.AppendLine("\tfor _, f := range fields {");
            sb.AppendLine("\t\tif v, err := strconv.Atoi(f); err == nil {");
            sb.AppendLine("\t\t\tout = append(out, v)");
            sb.AppendLine("\t\t}");
            sb.AppendLine("\t}");
            sb.AppendLine("\treturn out");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("func _parseStrSlice(raw string) []string {");
            sb.AppendLine("\tcleaned := strings.NewReplacer(\"[\", \" \", \"]\", \" \", \",\", \" \", \"\\\"\", \" \").Replace(raw)");
            sb.AppendLine("\treturn strings.Fields(cleaned)");
            sb.AppendLine("}");
            sb.AppendLine();
        }

        sb.AppendLine("func main() {");
        sb.AppendLine("\tscanner := bufio.NewScanner(os.Stdin)");
        sb.AppendLine("\tvar _lines []string");
        sb.AppendLine("\tfor scanner.Scan() {");
        sb.AppendLine("\t\t_lines = append(_lines, strings.TrimSpace(scanner.Text()))");
        sb.AppendLine("\t}");
        sb.AppendLine("\t_line := func(idx int) string {");
        sb.AppendLine("\t\tif idx < len(_lines) {");
        sb.AppendLine("\t\t\treturn _lines[idx]");
        sb.AppendLine("\t\t}");
        sb.AppendLine("\t\treturn \"\"");
        sb.AppendLine("\t}");

        for (var i = 0; i < parameters.Count; i++)
        {
            var (name, type) = parameters[i];
            var l = $"_line({i})";
            sb.AppendLine(type switch
            {
                "int" => $"\t{name}, _ := strconv.Atoi({l})",
                "long" => $"\t{name}, _ := strconv.ParseInt({l}, 10, 64)",
                "double" => $"\t{name}, _ := strconv.ParseFloat({l}, 64)",
                "bool" => $"\t{name} := strings.EqualFold({l}, \"true\") || {l} == \"1\"",
                "string" => $"\t{name} := {l}",
                "int[]" => $"\t{name} := _parseIntSlice({l})",
                "string[]" => $"\t{name} := _parseStrSlice({l})",
                _ => $"\t{name} := {l}",
            });
        }

        var args = string.Join(", ", parameters.Select(p => p.Name));
        switch (returnType)
        {
            case "void":
                sb.AppendLine($"\t{fnName}({args})");
                break;
            case "bool":
                sb.AppendLine($"\tif {fnName}({args}) {{");
                sb.AppendLine("\t\tfmt.Println(\"true\")");
                sb.AppendLine("\t} else {");
                sb.AppendLine("\t\tfmt.Println(\"false\")");
                sb.AppendLine("\t}");
                break;
            case "int[]":
                sb.AppendLine($"\t_res := {fnName}({args})");
                sb.AppendLine("\t_parts := make([]string, len(_res))");
                sb.AppendLine("\tfor i, v := range _res {");
                sb.AppendLine("\t\t_parts[i] = fmt.Sprint(v)");
                sb.AppendLine("\t}");
                sb.AppendLine("\tfmt.Println(strings.Join(_parts, \" \"))");
                break;
            case "string[]":
                sb.AppendLine($"\tfmt.Println(strings.Join({fnName}({args}), \" \"))");
                break;
            default:
                sb.AppendLine($"\tfmt.Println({fnName}({args}))");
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
        sb.AppendLine("const _lines = fs.readFileSync(0, \"utf8\").split(/\\r?\\n/);");
        sb.AppendLine("const _line = (idx) => (_lines[idx] ?? \"\").trim();");

        if (parameters.Any(p => p.Type == "int[]"))
        {
            sb.AppendLine("const _parseIntArray = (raw) => {");
            sb.AppendLine("  if (!raw) return [];");
            sb.AppendLine("  if (raw.startsWith(\"[\")) return JSON.parse(raw).map(Number);");
            sb.AppendLine("  return raw.replace(/,/g, \" \").split(/\\s+/).filter(Boolean).map(Number);");
            sb.AppendLine("};");
        }

        if (parameters.Any(p => p.Type == "string[]"))
        {
            sb.AppendLine("const _parseStrArray = (raw) => {");
            sb.AppendLine("  if (!raw) return [];");
            sb.AppendLine("  if (raw.startsWith(\"[\")) return JSON.parse(raw).map(String);");
            sb.AppendLine("  return raw.split(/\\s+/).filter(Boolean);");
            sb.AppendLine("};");
        }

        for (var i = 0; i < parameters.Count; i++)
        {
            var (name, type) = parameters[i];
            var l = $"_line({i})";
            sb.AppendLine(type switch
            {
                "int" or "long" => $"const {name} = Number.parseInt({l} || \"0\", 10);",
                "double" => $"const {name} = Number.parseFloat({l} || \"0\");",
                "bool" => $"const {name} = {l}.toLowerCase() === \"true\" || {l} === \"1\";",
                "string" => $"const {name} = {l};",
                "int[]" => $"const {name} = _parseIntArray({l});",
                "string[]" => $"const {name} = _parseStrArray({l});",
                _ => $"const {name} = {l};",
            });
        }

        var args = string.Join(", ", parameters.Select(p => p.Name));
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
}
