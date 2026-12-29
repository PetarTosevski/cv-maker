// Lint rules: the reasons are in docs/best-practices.md.
import convex from "@convex-dev/eslint-plugin";
import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import playwright from "eslint-plugin-playwright";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/** Layers point one way: protocol <- core <- adapters <- hosts. */
const OUTSIDE_CORE = [
  {
    regex: "^(react|react-dom|next|next-intl|convex|@convex-dev|@anthropic-ai|node:)(/|$|[a-z])",
    message: "protocol and core are framework-free. Put this in an adapter or a host.",
  },
  {
    regex: "^@cv/(?!protocol$|core(/|$))",
    message: "protocol and core never import an adapter or a host.",
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/coverage/**",
      "**/_generated/**",
      "**/next-env.d.ts",
      "**/playwright-report/**",
      "**/test-results/**",
      ".agents/**",
      ".beads/**",
      ".claude/**",
      ".omc/**",
      ".vercel/**",
      "private/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["*.config.ts", "packages/*/vitest.config.ts"],
          // One small test config per package; the default allows eight.
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 16,
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    // A reminder, never a blocker: is this file doing more than one job?
    files: ["packages/**/*.ts", "apps/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts", "**/*.spec.ts", "**/data/**"],
    rules: { "max-lines": ["warn", { max: 500, skipBlankLines: true, skipComments: true }] },
  },
  {
    files: ["packages/protocol/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "^(?!zod$)[^.]", message: "protocol imports only zod." }] },
      ],
    },
  },
  {
    files: ["packages/core/src/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: OUTSIDE_CORE }],
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "Use the Clock port." },
        { object: "Math", property: "random", message: "Use the IdGenerator port." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Use the Clock port.",
        },
      ],
    },
  },
  ...convex.configs.recommended.map((config) => ({
    ...config,
    files: ["packages/backend/convex/**/*.ts"],
  })),
  {
    // Convex reads this file on its own, before the typed `env` exists.
    files: ["packages/backend/convex/auth.config.ts"],
    rules: { "@convex-dev/no-process-env": "off" },
  },
  {
    // CVs are private: a public function must go through a signed-in builder.
    files: ["packages/backend/convex/**/*.ts"],
    ignores: ["packages/backend/convex/lib/functions.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^|/)_generated/server$",
              importNames: ["query", "mutation", "action", "httpAction"],
              message: "Use the signed-in builders from lib/functions.ts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "@next/next": next },
    rules: { ...next.configs.recommended.rules, ...next.configs["core-web-vitals"].rules },
    settings: { next: { rootDir: "apps/web" } },
  },
  {
    files: ["apps/web/src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          "JSXText[value=/\\p{L}/u]",
          "JSXElement > JSXExpressionContainer > Literal[value=/\\p{L}/u]",
          "JSXAttribute[name.name=/^(alt|title|placeholder|label|hint|text|aria-label|aria-description)$/] Literal[value=/\\p{L}/u]:not(CallExpression > Literal, CallExpression > ConditionalExpression > Literal, BinaryExpression > Literal)",
        ].map((selector) => ({
          selector,
          message: "UI text belongs in messages/, in both languages.",
        })),
      ],
    },
  },
  { files: ["apps/web/src/**/*.{ts,tsx}"], ...reactHooks.configs.flat["recommended-latest"] },
  { files: ["apps/web/e2e/**/*.ts"], ...playwright.configs["flat/recommended"] },
  {
    files: ["**/*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },
);
