import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// Physical-direction Tailwind classes break RTL. Use logical ones instead:
// ms-/me- (not ml-/mr-), ps-/pe-, start-/end-, border-s/e, rounded-s/e, text-start/end.
const PHYSICAL_CLASS =
  "/(^|\\s)-?(m[lr]|p[lr]|left|right|border-[lr]|rounded-[lr]|rounded-[tb][lr]|scroll-[mp][lr])-|(^|\\s)(text|float|clear)-(left|right)(\\s|$)/";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: `JSXAttribute[name.name='className'] Literal[value=${PHYSICAL_CLASS}]`,
          message: "Use logical Tailwind classes (ms-/me-, ps-/pe-, start-/end-, text-start/end) for RTL.",
        },
        {
          selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=${PHYSICAL_CLASS}]`,
          message: "Use logical Tailwind classes (ms-/me-, ps-/pe-, start-/end-, text-start/end) for RTL.",
        },
      ],
    },
  },
  {
    // All database access goes through lib/data/ (where the licence gate lives).
    ignores: ["lib/data/**", "prisma/**", "tests/integration/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/generated/prisma/*", "**/generated/prisma/*"],
              allowTypeImports: true,
              message: "Database access goes through lib/data/ (licence gate). Type-only imports are fine.",
            },
            {
              group: ["@prisma/*", "pg"],
              message: "Database access goes through lib/data/ (licence gate).",
            },
            {
              group: ["@/lib/data/db", "**/lib/data/db"],
              message: "Use the gated functions in lib/data/ (e.g. lib/data/public.ts), not the raw client.",
            },
          ],
        },
      ],
    },
  },
  {
    // lib/domain is pure: no I/O, no framework, randomness and time are injected.
    files: ["lib/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/*", "!@/lib/domain", "!@/lib/domain/*", "@/generated/*", "@prisma/*", "pg"],
              message: "lib/domain must stay pure: no data, storage or framework imports.",
            },
            {
              group: ["node:*", "fs", "path", "next", "next/*", "react", "react-dom"],
              message: "lib/domain must stay pure.",
            },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: "Inject an Rng (lib/domain/rng.ts) instead." },
        { object: "Date", property: "now", message: "Pass the current time in as an argument." },
      ],
    },
  },
  {
    // Keep components small: business logic belongs in lib/.
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
    },
  },
  globalIgnores([
    ".next/**",
    "generated/**",
    "out/**",
    "build/**",
    "dist/**",
    "data/**",
    "legacy/**",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);
