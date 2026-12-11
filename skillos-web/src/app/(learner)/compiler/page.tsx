import { Suspense } from "react";
import type { Metadata } from "next";
import { CompilerScreen } from "@/features/code-studio/components/compiler/compiler-screen";

export const metadata: Metadata = {
  title: "Compiler",
  description: "Online code compiler for quick execution.",
  robots: { index: false, follow: false },
};

export default function CompilerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-132px)] w-full items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-slate-300 border-t-[#4F46E5]" />
        </div>
      }
    >
      <CompilerScreen />
    </Suspense>
  );
}
