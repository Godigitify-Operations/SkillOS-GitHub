export type RunnerParamType =
  | "int"
  | "long"
  | "double"
  | "bool"
  | "string"
  | "int[]"
  | "string[]";

export type RunnerReturnType = RunnerParamType | "void";

export interface RunnerParamSpec {
  id: string;
  name: string;
  type: RunnerParamType;
}

export interface RunnerSignatureSpec {
  functionName: string;
  returnType: RunnerReturnType;
  params: RunnerParamSpec[];
}

export const RUNNER_PARAM_TYPE_OPTIONS: { value: RunnerParamType; label: string }[] = [
  { value: "int", label: "int" },
  { value: "long", label: "long" },
  { value: "double", label: "double" },
  { value: "bool", label: "bool" },
  { value: "string", label: "string" },
  { value: "int[]", label: "int[]" },
  { value: "string[]", label: "string[]" },
];

export const RUNNER_RETURN_TYPE_OPTIONS: { value: RunnerReturnType; label: string }[] = [
  ...RUNNER_PARAM_TYPE_OPTIONS,
  { value: "void", label: "void" },
];

function sanitizeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_]/g, "");
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

function normalizeSpec(spec: RunnerSignatureSpec): {
  fnName: string;
  returnType: RunnerReturnType;
  params: { name: string; type: RunnerParamType }[];
} {
  const fnName = sanitizeIdentifier(spec.functionName, "solve");
  const seen = new Set<string>();
  const params = spec.params.map((p, idx) => {
    let name = sanitizeIdentifier(p.name, `arg${idx + 1}`);
    while (seen.has(name)) {
      name = `${name}_${idx + 1}`;
    }
    seen.add(name);
    return { name, type: p.type };
  });
  return { fnName, returnType: spec.returnType, params };
}

function generatePythonRunner(spec: ReturnType<typeof normalizeSpec>): string {
  const argReads = spec.params.map((p, i) => {
    const lineExpr = `_line(${i})`;
    switch (p.type) {
      case "int":
      case "long":
        return `    ${p.name} = int(${lineExpr} or "0")`;
      case "double":
        return `    ${p.name} = float(${lineExpr} or "0")`;
      case "bool":
        return `    ${p.name} = ${lineExpr}.lower() in ("true", "1", "yes")`;
      case "string":
        return `    ${p.name} = ${lineExpr}`;
      case "int[]":
        return `    ${p.name} = _parse_int_list(${lineExpr})`;
      case "string[]":
        return `    ${p.name} = _parse_str_list(${lineExpr})`;
    }
  });

  const callArgs = spec.params.map((p) => p.name).join(", ");
  const needsIntList = spec.params.some((p) => p.type === "int[]");
  const needsStrList = spec.params.some((p) => p.type === "string[]");

  const helpers: string[] = [
    `import json`,
    `import sys`,
    ``,
    `{{USER_CODE}}`,
    ``,
    `_lines = sys.stdin.read().splitlines()`,
    `def _line(idx):`,
    `    return _lines[idx].strip() if idx < len(_lines) else ""`,
  ];

  if (needsIntList) {
    helpers.push(
      `def _parse_int_list(raw):`,
      `    if not raw:`,
      `        return []`,
      `    if raw.startswith("["):`,
      `        return [int(x) for x in json.loads(raw)]`,
      `    return [int(x) for x in raw.replace(",", " ").split()]`,
    );
  }
  if (needsStrList) {
    helpers.push(
      `def _parse_str_list(raw):`,
      `    if not raw:`,
      `        return []`,
      `    if raw.startswith("["):`,
      `        return [str(x) for x in json.loads(raw)]`,
      `    return raw.split()`,
    );
  }

  let outputBlock: string[];
  switch (spec.returnType) {
    case "void":
      outputBlock = [`    ${spec.fnName}(${callArgs})`];
      break;
    case "bool":
      outputBlock = [
        `    _res = ${spec.fnName}(${callArgs})`,
        `    print("true" if _res else "false")`,
      ];
      break;
    case "int[]":
    case "string[]":
      outputBlock = [
        `    _res = ${spec.fnName}(${callArgs})`,
        `    print(" ".join(str(x) for x in _res))`,
      ];
      break;
    default:
      outputBlock = [
        `    _res = ${spec.fnName}(${callArgs})`,
        `    print(_res)`,
      ];
      break;
  }

  return [
    ...helpers,
    ``,
    `if __name__ == "__main__":`,
    ...argReads,
    ...outputBlock,
  ].join("\n");
}

function cppType(t: RunnerReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "long":
      return "long long";
    case "double":
      return "double";
    case "bool":
      return "bool";
    case "string":
      return "string";
    case "int[]":
      return "vector<int>";
    case "string[]":
      return "vector<string>";
    case "void":
      return "void";
  }
}

function generateCppRunner(spec: ReturnType<typeof normalizeSpec>): string {
  const needsIntVec = spec.params.some((p) => p.type === "int[]");
  const needsStrVec = spec.params.some((p) => p.type === "string[]");

  const lines: string[] = [
    `#include <bits/stdc++.h>`,
    `using namespace std;`,
    ``,
    `{{USER_CODE}}`,
    ``,
  ];

  if (needsIntVec) {
    lines.push(
      `static vector<int> _parseIntVec(string raw) {`,
      `    for (char &c : raw) if (c == '[' || c == ']' || c == ',') c = ' ';`,
      `    istringstream iss(raw);`,
      `    vector<int> out;`,
      `    int v;`,
      `    while (iss >> v) out.push_back(v);`,
      `    return out;`,
      `}`,
      ``,
    );
  }
  if (needsStrVec) {
    lines.push(
      `static vector<string> _parseStrVec(string raw) {`,
      `    for (char &c : raw) if (c == '[' || c == ']' || c == ',' || c == '"') c = ' ';`,
      `    istringstream iss(raw);`,
      `    vector<string> out;`,
      `    string v;`,
      `    while (iss >> v) out.push_back(v);`,
      `    return out;`,
      `}`,
      ``,
    );
  }

  lines.push(
    `int main() {`,
    `    ios::sync_with_stdio(false);`,
    `    cin.tie(nullptr);`,
    `    vector<string> _lines;`,
    `    string _s;`,
    `    while (getline(cin, _s)) {`,
    `        if (!_s.empty() && _s.back() == '\\r') _s.pop_back();`,
    `        _lines.push_back(_s);`,
    `    }`,
    `    auto _line = [&](size_t idx) -> string { return idx < _lines.size() ? _lines[idx] : ""; };`,
  );

  spec.params.forEach((p, i) => {
    const l = `_line(${i})`;
    switch (p.type) {
      case "int":
        lines.push(`    int ${p.name} = ${l}.empty() ? 0 : stoi(${l});`);
        break;
      case "long":
        lines.push(`    long long ${p.name} = ${l}.empty() ? 0LL : stoll(${l});`);
        break;
      case "double":
        lines.push(`    double ${p.name} = ${l}.empty() ? 0.0 : stod(${l});`);
        break;
      case "bool":
        lines.push(`    bool ${p.name} = (${l} == "true" || ${l} == "1");`);
        break;
      case "string":
        lines.push(`    string ${p.name} = ${l};`);
        break;
      case "int[]":
        lines.push(`    vector<int> ${p.name} = _parseIntVec(${l});`);
        break;
      case "string[]":
        lines.push(`    vector<string> ${p.name} = _parseStrVec(${l});`);
        break;
    }
  });

  const callArgs = spec.params.map((p) => p.name).join(", ");
  switch (spec.returnType) {
    case "void":
      lines.push(`    ${spec.fnName}(${callArgs});`);
      break;
    case "bool":
      lines.push(`    cout << (${spec.fnName}(${callArgs}) ? "true" : "false") << "\\n";`);
      break;
    case "int[]":
    case "string[]":
      lines.push(
        `    ${cppType(spec.returnType)} _res = ${spec.fnName}(${callArgs});`,
        `    for (size_t i = 0; i < _res.size(); ++i) {`,
        `        if (i > 0) cout << ' ';`,
        `        cout << _res[i];`,
        `    }`,
        `    cout << "\\n";`,
      );
      break;
    default:
      lines.push(`    cout << ${spec.fnName}(${callArgs}) << "\\n";`);
      break;
  }

  lines.push(`    return 0;`, `}`);
  return lines.join("\n");
}

function javaType(t: RunnerReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "long":
      return "long";
    case "double":
      return "double";
    case "bool":
      return "boolean";
    case "string":
      return "String";
    case "int[]":
      return "int[]";
    case "string[]":
      return "String[]";
    case "void":
      return "void";
  }
}

function generateJavaRunner(spec: ReturnType<typeof normalizeSpec>): string {
  const needsIntArr = spec.params.some((p) => p.type === "int[]");
  const needsStrArr = spec.params.some((p) => p.type === "string[]");

  const lines: string[] = [
    `import java.io.*;`,
    `import java.util.*;`,
    ``,
    `{{USER_CODE}}`,
    ``,
    `public class Main {`,
  ];

  if (needsIntArr) {
    lines.push(
      `    private static int[] parseIntArray(String raw) {`,
      `        String cleaned = raw.replaceAll("[\\\\[\\\\],]", " ").trim();`,
      `        if (cleaned.isEmpty()) return new int[0];`,
      `        String[] parts = cleaned.split("\\\\s+");`,
      `        int[] out = new int[parts.length];`,
      `        for (int i = 0; i < parts.length; i++) out[i] = Integer.parseInt(parts[i]);`,
      `        return out;`,
      `    }`,
    );
  }
  if (needsStrArr) {
    lines.push(
      `    private static String[] parseStringArray(String raw) {`,
      `        String cleaned = raw.replaceAll("[\\\\[\\\\],\\"]", " ").trim();`,
      `        if (cleaned.isEmpty()) return new String[0];`,
      `        return cleaned.split("\\\\s+");`,
      `    }`,
    );
  }

  lines.push(
    `    public static void main(String[] args) throws Exception {`,
    `        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));`,
    `        List<String> lines = new ArrayList<>();`,
    `        String line;`,
    `        while ((line = br.readLine()) != null) lines.add(line.trim());`,
    `        Solution sol = new Solution();`,
  );

  spec.params.forEach((p, i) => {
    const l = `(lines.size() > ${i} ? lines.get(${i}) : "")`;
    switch (p.type) {
      case "int":
        lines.push(`        int ${p.name} = ${l}.isEmpty() ? 0 : Integer.parseInt(${l});`);
        break;
      case "long":
        lines.push(`        long ${p.name} = ${l}.isEmpty() ? 0L : Long.parseLong(${l});`);
        break;
      case "double":
        lines.push(`        double ${p.name} = ${l}.isEmpty() ? 0.0 : Double.parseDouble(${l});`);
        break;
      case "bool":
        lines.push(`        boolean ${p.name} = ${l}.equalsIgnoreCase("true") || ${l}.equals("1");`);
        break;
      case "string":
        lines.push(`        String ${p.name} = ${l};`);
        break;
      case "int[]":
        lines.push(`        int[] ${p.name} = parseIntArray(${l});`);
        break;
      case "string[]":
        lines.push(`        String[] ${p.name} = parseStringArray(${l});`);
        break;
    }
  });

  const callArgs = spec.params.map((p) => p.name).join(", ");
  switch (spec.returnType) {
    case "void":
      lines.push(`        sol.${spec.fnName}(${callArgs});`);
      break;
    case "bool":
      lines.push(`        System.out.println(sol.${spec.fnName}(${callArgs}) ? "true" : "false");`);
      break;
    case "int[]":
      lines.push(
        `        ${javaType(spec.returnType)} res = sol.${spec.fnName}(${callArgs});`,
        `        StringBuilder sb = new StringBuilder();`,
        `        for (int i = 0; i < res.length; i++) {`,
        `            if (i > 0) sb.append(' ');`,
        `            sb.append(res[i]);`,
        `        }`,
        `        System.out.println(sb.toString());`,
      );
      break;
    case "string[]":
      lines.push(
        `        String[] res = sol.${spec.fnName}(${callArgs});`,
        `        System.out.println(String.join(" ", res));`,
      );
      break;
    default:
      lines.push(`        System.out.println(sol.${spec.fnName}(${callArgs}));`);
      break;
  }

  lines.push(`    }`, `}`);
  return lines.join("\n");
}

function generateGoRunner(spec: ReturnType<typeof normalizeSpec>): string {
  const needsStrconv = spec.params.some((p) =>
    p.type === "int" || p.type === "long" || p.type === "double" || p.type === "int[]",
  );
  const needsIntSlice = spec.params.some((p) => p.type === "int[]");
  const needsStrSlice = spec.params.some((p) => p.type === "string[]");

  const imports = [`"bufio"`, `"fmt"`, `"os"`, `"strings"`];
  if (needsStrconv) imports.push(`"strconv"`);
  imports.sort();

  const lines: string[] = [
    `package main`,
    ``,
    `import (`,
    ...imports.map((imp) => `\t${imp}`),
    `)`,
    ``,
    `{{USER_CODE}}`,
    ``,
  ];

  if (needsIntSlice) {
    lines.push(
      `func _parseIntSlice(raw string) []int {`,
      `\tcleaned := strings.NewReplacer("[", " ", "]", " ", ",", " ").Replace(raw)`,
      `\tfields := strings.Fields(cleaned)`,
      `\tout := make([]int, 0, len(fields))`,
      `\tfor _, f := range fields {`,
      `\t\tif v, err := strconv.Atoi(f); err == nil {`,
      `\t\t\tout = append(out, v)`,
      `\t\t}`,
      `\t}`,
      `\treturn out`,
      `}`,
      ``,
    );
  }
  if (needsStrSlice) {
    lines.push(
      `func _parseStrSlice(raw string) []string {`,
      `\tcleaned := strings.NewReplacer("[", " ", "]", " ", ",", " ", "\\"", " ").Replace(raw)`,
      `\treturn strings.Fields(cleaned)`,
      `}`,
      ``,
    );
  }

  lines.push(
    `func main() {`,
    `\tscanner := bufio.NewScanner(os.Stdin)`,
    `\tvar _lines []string`,
    `\tfor scanner.Scan() {`,
    `\t\t_lines = append(_lines, strings.TrimSpace(scanner.Text()))`,
    `\t}`,
    `\t_line := func(idx int) string {`,
    `\t\tif idx < len(_lines) {`,
    `\t\t\treturn _lines[idx]`,
    `\t\t}`,
    `\t\treturn ""`,
    `\t}`,
  );

  spec.params.forEach((p, i) => {
    const l = `_line(${i})`;
    switch (p.type) {
      case "int":
        lines.push(`\t${p.name}, _ := strconv.Atoi(${l})`);
        break;
      case "long":
        lines.push(`\t${p.name}, _ := strconv.ParseInt(${l}, 10, 64)`);
        break;
      case "double":
        lines.push(`\t${p.name}, _ := strconv.ParseFloat(${l}, 64)`);
        break;
      case "bool":
        lines.push(`\t${p.name} := strings.EqualFold(${l}, "true") || ${l} == "1"`);
        break;
      case "string":
        lines.push(`\t${p.name} := ${l}`);
        break;
      case "int[]":
        lines.push(`\t${p.name} := _parseIntSlice(${l})`);
        break;
      case "string[]":
        lines.push(`\t${p.name} := _parseStrSlice(${l})`);
        break;
    }
  });

  const callArgs = spec.params.map((p) => p.name).join(", ");
  switch (spec.returnType) {
    case "void":
      lines.push(`\t${spec.fnName}(${callArgs})`);
      break;
    case "bool":
      lines.push(
        `\tif ${spec.fnName}(${callArgs}) {`,
        `\t\tfmt.Println("true")`,
        `\t} else {`,
        `\t\tfmt.Println("false")`,
        `\t}`,
      );
      break;
    case "int[]":
      lines.push(
        `\t_res := ${spec.fnName}(${callArgs})`,
        `\t_parts := make([]string, len(_res))`,
        `\tfor i, v := range _res {`,
        `\t\t_parts[i] = fmt.Sprint(v)`,
        `\t}`,
        `\tfmt.Println(strings.Join(_parts, " "))`,
      );
      break;
    case "string[]":
      lines.push(`\tfmt.Println(strings.Join(${spec.fnName}(${callArgs}), " "))`);
      break;
    default:
      lines.push(`\tfmt.Println(${spec.fnName}(${callArgs}))`);
      break;
  }

  lines.push(`}`);
  return lines.join("\n");
}

function generateJsRunner(spec: ReturnType<typeof normalizeSpec>): string {
  const needsIntArr = spec.params.some((p) => p.type === "int[]");
  const needsStrArr = spec.params.some((p) => p.type === "string[]");

  const lines: string[] = [
    `const fs = require("fs");`,
    ``,
    `{{USER_CODE}}`,
    ``,
    `const _lines = fs.readFileSync(0, "utf8").split(/\\r?\\n/);`,
    `const _line = (idx) => (_lines[idx] ?? "").trim();`,
  ];

  if (needsIntArr) {
    lines.push(
      `const _parseIntArray = (raw) => {`,
      `  if (!raw) return [];`,
      `  if (raw.startsWith("[")) return JSON.parse(raw).map(Number);`,
      `  return raw.replace(/,/g, " ").split(/\\s+/).filter(Boolean).map(Number);`,
      `};`,
    );
  }
  if (needsStrArr) {
    lines.push(
      `const _parseStrArray = (raw) => {`,
      `  if (!raw) return [];`,
      `  if (raw.startsWith("[")) return JSON.parse(raw).map(String);`,
      `  return raw.split(/\\s+/).filter(Boolean);`,
      `};`,
    );
  }

  spec.params.forEach((p, i) => {
    const l = `_line(${i})`;
    switch (p.type) {
      case "int":
      case "long":
        lines.push(`const ${p.name} = Number.parseInt(${l} || "0", 10);`);
        break;
      case "double":
        lines.push(`const ${p.name} = Number.parseFloat(${l} || "0");`);
        break;
      case "bool":
        lines.push(`const ${p.name} = ${l}.toLowerCase() === "true" || ${l} === "1";`);
        break;
      case "string":
        lines.push(`const ${p.name} = ${l};`);
        break;
      case "int[]":
        lines.push(`const ${p.name} = _parseIntArray(${l});`);
        break;
      case "string[]":
        lines.push(`const ${p.name} = _parseStrArray(${l});`);
        break;
    }
  });

  const callArgs = spec.params.map((p) => p.name).join(", ");
  switch (spec.returnType) {
    case "void":
      lines.push(`${spec.fnName}(${callArgs});`);
      break;
    case "bool":
      lines.push(`console.log(${spec.fnName}(${callArgs}) ? "true" : "false");`);
      break;
    case "int[]":
    case "string[]":
      lines.push(`console.log((${spec.fnName}(${callArgs}) ?? []).join(" "));`);
      break;
    default:
      lines.push(`console.log(${spec.fnName}(${callArgs}));`);
      break;
  }

  return lines.join("\n");
}

export function generateRunnerTemplateForLanguage(
  language: string,
  spec: RunnerSignatureSpec,
): string {
  const normalized = normalizeSpec(spec);
  switch (language.trim().toLowerCase()) {
    case "python":
    case "python3":
    case "py":
      return generatePythonRunner(normalized);
    case "cpp":
    case "c++":
      return generateCppRunner(normalized);
    case "java":
      return generateJavaRunner(normalized);
    case "go":
    case "golang":
      return generateGoRunner(normalized);
    case "javascript":
    case "js":
    case "typescript":
    case "ts":
      return generateJsRunner(normalized);
    default:
      return generatePythonRunner(normalized);
  }
}

export function generateRunnerTemplates(
  languages: string[],
  spec: RunnerSignatureSpec,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const lang of languages) {
    result[lang] = generateRunnerTemplateForLanguage(lang, spec);
  }
  return result;
}

export function generateStarterStubForLanguage(
  language: string,
  spec: RunnerSignatureSpec,
): string {
  const { fnName, returnType, params } = normalizeSpec(spec);
  const cppT = (t: RunnerReturnType) => cppType(t);
  const javaT = (t: RunnerReturnType) => javaType(t);
  const goT = (t: RunnerReturnType) => {
    switch (t) {
      case "int":
        return "int";
      case "long":
        return "int64";
      case "double":
        return "float64";
      case "bool":
        return "bool";
      case "string":
        return "string";
      case "int[]":
        return "[]int";
      case "string[]":
        return "[]string";
      case "void":
        return "";
    }
  };

  switch (language.trim().toLowerCase()) {
    case "python":
    case "python3":
    case "py":
      return `def ${fnName}(${params.map((p) => p.name).join(", ")}):\n    # Write your solution here\n    pass`;
    case "cpp":
    case "c++":
      return `${cppT(returnType)} ${fnName}(${params.map((p) => `${cppT(p.type)} ${p.name}`).join(", ")}) {\n    // Write your solution here\n}`;
    case "java":
      return `class Solution {\n    public ${javaT(returnType)} ${fnName}(${params.map((p) => `${javaT(p.type)} ${p.name}`).join(", ")}) {\n        // Write your solution here\n    }\n}`;
    case "go":
    case "golang":
      return `func ${fnName}(${params.map((p) => `${p.name} ${goT(p.type)}`).join(", ")}) ${returnType === "void" ? "" : `${goT(returnType)} `}{\n\t// Write your solution here\n}`;
    case "javascript":
    case "js":
    case "typescript":
    case "ts":
      return `function ${fnName}(${params.map((p) => p.name).join(", ")}) {\n  // Write your solution here\n}`;
    default:
      return `def ${fnName}(${params.map((p) => p.name).join(", ")}):\n    # Write your solution here\n    pass`;
  }
}
