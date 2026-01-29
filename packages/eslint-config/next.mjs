import base from "./base.mjs";

export default [
  ...base,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    rules: {
      // Next/React projects: keep practical defaults here
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
];
