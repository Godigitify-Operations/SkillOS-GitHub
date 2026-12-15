import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/proctoring/**",
  ]),
  {
    /**
     * `components/ui/` is **vendored**, not written here — every file in it is a shadcn registry item
     * that `shadcn add` regenerates and overwrites (see docs/02-architecture.md). Linting it for
     * internal patterns we do not control means either editing upstream's code, which the next
     * `shadcn add` silently reverts, or leaving `bun run lint` permanently red.
     *
     * Exactly one rule is relaxed, and only here. `ui/carousel.tsx` reads Embla's initial
     * `canScrollPrev`/`canScrollNext` in an effect — the "external system" case the rule's own docs
     * describe, and upstream's deliberate pattern. It costs one extra render on mount.
     *
     * **This is not a licence to write effects like that in our own code.** Nothing outside this
     * directory is covered, and the correct fix for a file we own is to fix the file.
     */
    files: ["src/components/ui/**"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
