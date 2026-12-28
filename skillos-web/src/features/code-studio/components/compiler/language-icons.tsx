import {
  SiPython,
  SiJavascript,
  SiTypescript,
  SiCplusplus,
  SiC,
  SiSharp,
  SiGo,
  SiRust,
  SiSqlite,
} from "react-icons/si";
import { FaJava } from "react-icons/fa6";
import { cn } from "@/lib/utils";

export function PythonIcon({ className }: { className?: string }) {
  return <SiPython className={cn("size-3.5 text-[#4B8BBE] shrink-0", className)} />;
}

export function JavaScriptIcon({ className }: { className?: string }) {
  return <SiJavascript className={cn("size-3.5 text-[#F7DF1E] shrink-0", className)} />;
}

export function TypeScriptIcon({ className }: { className?: string }) {
  return <SiTypescript className={cn("size-3.5 text-[#3178C6] shrink-0", className)} />;
}

export function CppIcon({ className }: { className?: string }) {
  return <SiCplusplus className={cn("size-3.5 text-[#00599C] shrink-0", className)} />;
}

export function JavaIcon({ className }: { className?: string }) {
  return <FaJava className={cn("size-3.5 text-[#E76F00] shrink-0", className)} />;
}

export function CIcon({ className }: { className?: string }) {
  return <SiC className={cn("size-3.5 text-[#A8B9CC] shrink-0", className)} />;
}

export function CSharpIcon({ className }: { className?: string }) {
  return <SiSharp className={cn("size-3.5 text-[#9B4F96] shrink-0", className)} />;
}

export function GoIcon({ className }: { className?: string }) {
  return <SiGo className={cn("size-3.5 text-[#00ADD8] shrink-0", className)} />;
}

export function RustIcon({ className }: { className?: string }) {
  return <SiRust className={cn("size-3.5 text-[#DEA584] shrink-0", className)} />;
}

export function SqlIcon({ className }: { className?: string }) {
  return <SiSqlite className={cn("size-3.5 text-[#38BDF8] shrink-0", className)} />;
}
