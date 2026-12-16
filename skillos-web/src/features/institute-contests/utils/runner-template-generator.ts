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

export function isValidRunnerIdentifier(value: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(value)
    && !/^(abstract|arguments|as|await|bool|break|byte|case|catch|chan|char|class|const|continue|default|defer|delegate|do|double|else|enum|event|export|extends|false|final|finally|float|for|foreach|func|function|go|goto|if|implements|import|in|int|interface|internal|is|let|long|main|map|namespace|native|new|null|object|package|params|private|protected|public|return|rune|select|short|static|string|struct|super|switch|this|throw|throws|trait|true|try|type|typeof|uint|ulong|unchecked|unsafe|use|using|var|virtual|void|volatile|while|yield)$/i.test(value)
    && !value.toLowerCase().startsWith("__skillos_");
}

function cppType(type: RunnerReturnType): string {
  switch (type) {
    case "int": return "int";
    case "long": return "long long";
    case "double": return "double";
    case "bool": return "bool";
    case "string": return "string";
    case "int[]": return "vector<int>";
    case "string[]": return "vector<string>";
    case "void": return "void";
  }
}

function javaType(type: RunnerReturnType): string {
  switch (type) {
    case "int": return "int";
    case "long": return "long";
    case "double": return "double";
    case "bool": return "boolean";
    case "string": return "String";
    case "int[]": return "int[]";
    case "string[]": return "String[]";
    case "void": return "void";
  }
}

function goType(type: RunnerReturnType): string {
  switch (type) {
    case "int": return "int";
    case "long": return "int64";
    case "double": return "float64";
    case "bool": return "bool";
    case "string": return "string";
    case "int[]": return "[]int";
    case "string[]": return "[]string";
    case "void": return "";
  }
}

function tsType(type: RunnerReturnType): string {
  switch (type) {
    case "int":
    case "long":
    case "double": return "number";
    case "bool": return "boolean";
    case "string": return "string";
    case "int[]": return "number[]";
    case "string[]": return "string[]";
    case "void": return "void";
  }
}

export function generateStarterStubForLanguage(
  language: string,
  spec: RunnerSignatureSpec,
): string {
  const fnName = spec.functionName.trim();
  const params = spec.params.map((param) => ({ ...param, name: param.name.trim() }));
  const normalized = language.trim().toLowerCase();
  const args = params.map((param) => param.name);

  switch (normalized) {
    case "python":
    case "python3":
    case "py":
      return `def ${fnName}(${args.join(", ")}):\n    # Write your solution here\n    pass`;
    case "cpp":
    case "c++":
      return `${cppType(spec.returnType)} ${fnName}(${params.map((param) => `${cppType(param.type)} ${param.name}`).join(", ")}) {\n    // Write your solution here\n}`;
    case "java":
      return `class Solution {\n    public ${javaType(spec.returnType)} ${fnName}(${params.map((param) => `${javaType(param.type)} ${param.name}`).join(", ")}) {\n        // Write your solution here\n    }\n}`;
    case "go":
    case "golang":
      return `func ${fnName}(${params.map((param) => `${param.name} ${goType(param.type)}`).join(", ")}) ${spec.returnType === "void" ? "" : `${goType(spec.returnType)} `}{\n\t// Write your solution here\n}`;
    case "typescript":
    case "ts":
      return `function ${fnName}(${params.map((param) => `${param.name}: ${tsType(param.type)}`).join(", ")}): ${tsType(spec.returnType)} {\n  // Write your solution here\n}`;
    case "javascript":
    case "js":
      return `function ${fnName}(${args.join(", ")}) {\n  // Write your solution here\n}`;
    default:
      return `def ${fnName}(${args.join(", ")}):\n    # Write your solution here\n    pass`;
  }
}
