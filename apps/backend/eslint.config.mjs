import js from "@eslint/js"
import eslintConfigPrettier from "eslint-config-prettier"
import globals from "globals"
import tseslint from "typescript-eslint"

const NO_PARENT_IMPORTS = {
  regex: "^\\.\\./",
  message:
    "Use the `@/` alias instead of climbing out of the folder with `../`. Relative imports are fine for siblings (`./`).",
}
const NO_DTO_IMPORTS = {
  group: ["**/dto/**", "**/*.dto"],
  message:
    "DTOs are presentation-layer types and must only be imported by controllers (or other DTOs). Depend on the domain type instead.",
}
const NO_PRISMA_IMPORTS = {
  group: ["@/generated/prisma/**", "@/core/prisma/prisma.service"],
  message: "Only repositories touch Prisma. Use a domain type, or ask a repository.",
}

export default tseslint.config(
  { ignores: ["dist/**", "coverage/**", "node_modules/**", "prisma/**", "src/generated/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": "error",
      "@typescript-eslint/explicit-function-return-type": "warn",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
  {
    // DTOs are presentation-layer types. Only files that own the HTTP boundary
    // (controllers and the DTOs themselves) may reference them. Anywhere else
    // should depend on domain types instead.
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.controller.ts", "src/**/controllers/**", "src/**/dto/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            NO_PARENT_IMPORTS,
            NO_DTO_IMPORTS,
            NO_PRISMA_IMPORTS,
          ],
        },
      ],
    },
  },
  {
    // Controllers and DTOs are exempt from the rule above, so the relative-import
    // ban is restated for them: a later config replaces the rule, never merges.
    files: ["src/**/*.controller.ts", "src/**/controllers/**", "src/**/dto/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            NO_PARENT_IMPORTS,
            NO_PRISMA_IMPORTS,
          ],
        },
      ],
    },
  },
  {
    // Where Prisma belongs: repositories, its own module, the auth adapter and the scripts.
    files: [
      "src/**/repositories/**",
      "src/core/prisma/**",
      "src/shared/auth/providers/**",
      "src/shared/auth/utils/**",
      "src/scripts/**",
    ],
    rules: {
      "no-restricted-imports": ["error", { patterns: [NO_PARENT_IMPORTS, NO_DTO_IMPORTS] }],
    },
  },
  eslintConfigPrettier,
)
