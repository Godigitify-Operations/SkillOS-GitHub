import type { ComponentType } from "react";
import {
  PythonIcon,
  JavaScriptIcon,
  TypeScriptIcon,
  CppIcon,
  JavaIcon,
  CIcon,
  CSharpIcon,
  GoIcon,
  RustIcon,
  SqlIcon,
} from "@/features/code-studio/components/problem-solving/language-icons";

export type CompilerLanguage =
  | "python"
  | "javascript"
  | "typescript"
  | "cpp"
  | "java"
  | "c"
  | "csharp"
  | "go"
  | "rust"
  | "sql";

export interface CompilerLanguageOption {
  id: CompilerLanguage;
  label: string;
  file: string;
  monacoLanguage: string;
  Icon: ComponentType<{ className?: string }>;
}

export const COMPILER_LANGUAGES: CompilerLanguageOption[] = [
  { id: "python", label: "Python", file: "main.py", monacoLanguage: "python", Icon: PythonIcon },
  { id: "javascript", label: "JavaScript", file: "main.js", monacoLanguage: "javascript", Icon: JavaScriptIcon },
  { id: "typescript", label: "TypeScript", file: "main.ts", monacoLanguage: "typescript", Icon: TypeScriptIcon },
  { id: "cpp", label: "C++", file: "main.cpp", monacoLanguage: "cpp", Icon: CppIcon },
  { id: "java", label: "Java", file: "Main.java", monacoLanguage: "java", Icon: JavaIcon },
  { id: "c", label: "C", file: "main.c", monacoLanguage: "c", Icon: CIcon },
  { id: "csharp", label: "C#", file: "Program.cs", monacoLanguage: "csharp", Icon: CSharpIcon },
  { id: "go", label: "Go", file: "main.go", monacoLanguage: "go", Icon: GoIcon },
  { id: "rust", label: "Rust", file: "main.rs", monacoLanguage: "rust", Icon: RustIcon },
  { id: "sql", label: "SQL (SQLite)", file: "query.sql", monacoLanguage: "sql", Icon: SqlIcon },
];

export const COMPILER_TEMPLATES: Record<CompilerLanguage, string> = {
  python: `import sys

def main():
    data = sys.stdin.read().strip()
    if data:
        print(f"Hello, {data}!")
    else:
        print("Hello, SkillOS!")

if __name__ == "__main__":
    main()
`,
  javascript: `const fs = require("fs");

const input = fs.readFileSync(0, "utf8").trim();
if (input) {
  console.log(\`Hello, \${input}!\`);
} else {
  console.log("Hello, SkillOS!");
}
`,
  typescript: `import * as fs from "fs";

const input: string = fs.readFileSync(0, "utf8").trim();
if (input) {
  console.log(\`Hello, \${input}!\`);
} else {
  console.log("Hello, SkillOS!");
}
`,
  cpp: `#include <iostream>
#include <string>

int main() {
    std::string input;
    if (std::getline(std::cin, input) && !input.empty()) {
        std::cout << "Hello, " << input << "!" << std::endl;
    } else {
        std::cout << "Hello, SkillOS!" << std::endl;
    }
    return 0;
}
`,
  java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextLine()) {
            String input = scanner.nextLine().trim();
            if (!input.isEmpty()) {
                System.out.println("Hello, " + input + "!");
                return;
            }
        }
        System.out.println("Hello, SkillOS!");
    }
}
`,
  c: `#include <stdio.h>
#include <string.h>

int main(void) {
    char buf[256];
    if (fgets(buf, sizeof(buf), stdin) != NULL) {
        buf[strcspn(buf, "\\r\\n")] = 0;
        if (strlen(buf) > 0) {
            printf("Hello, %s!\\n", buf);
            return 0;
        }
    }
    printf("Hello, SkillOS!\\n");
    return 0;
}
`,
  csharp: `using System;

public class Program
{
    public static void Main()
    {
        var input = Console.In.ReadToEnd().Trim();
        Console.WriteLine(string.IsNullOrEmpty(input) ? "Hello, SkillOS!" : $"Hello, {input}!");
    }
}
`,
  go: `package main

import (
\t"bufio"
\t"fmt"
\t"os"
\t"strings"
)

func main() {
\treader := bufio.NewReader(os.Stdin)
\tinput, _ := reader.ReadString('\\n')
\tinput = strings.TrimSpace(input)
\tif input != "" {
\t\tfmt.Printf("Hello, %s!\\n", input)
\t} else {
\t\tfmt.Println("Hello, SkillOS!")
\t}
}
`,
  rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    let _ = io::stdin().read_to_string(&mut input);
    let trimmed = input.trim();
    if trimmed.is_empty() {
        println!("Hello, SkillOS!");
    } else {
        println!("Hello, {}!", trimmed);
    }
}
`,
  sql: `CREATE TABLE learners (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    track TEXT NOT NULL
);

INSERT INTO learners (id, name, track) VALUES
    (1, 'Ada', 'Algorithms'),
    (2, 'Linus', 'Systems'),
    (3, 'Grace', 'Compilers');

SELECT id, name, track FROM learners ORDER BY id;
`,
};
