import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default [
  // ✅ Ignore outputs & artifacts
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/out/**",
      "**/coverage/**",
      "**/*.d.ts",
    ],
  },

  // ✅ JS base
  js.configs.recommended,

  // ✅ TS base (flat config)
  ...tseslint.configs.recommended,

  // ✅ Monorepo runtime globals: worker(Node) + web(Next/browser)
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },

  // ✅ Scope: only lint real source (keeps repo calm)
  {
    files: ["**/src/**/*.{js,jsx,ts,tsx}"],
    rules: {
      // Mets ici tes règles "maison" si besoin.
      // Exemple:
      // "no-console": "warn",
    },
  },

  // ✅ Prettier last (disable conflicting stylistic rules)
  prettier,
];
