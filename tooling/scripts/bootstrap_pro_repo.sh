#!/usr/bin/env bash
set -euo pipefail

ROOT="$(pwd)"

echo "==> SlideForge: bootstrap pro repo in $ROOT"

mkdir -p \
  .github/workflows \
  .github/ISSUE_TEMPLATE \
  .github/PULL_REQUEST_TEMPLATE \
  .github \
  docs/adr \
  docs/runbooks \
  packages/eslint-config \
  packages/tsconfig \
  tooling/scripts

# ---------------------------
# Repo hygiene
# ---------------------------
cat > .editorconfig <<'EOF'
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
EOF

cat > .gitattributes <<'EOF'
* text=auto eol=lf
*.png binary
*.jpg binary
*.jpeg binary
*.gif binary
*.pdf binary
*.pptx binary
EOF

# root .gitignore (pro)
cat > .gitignore <<'EOF'
# deps
node_modules
.pnp
.pnp.js

# next
.next
out

# builds
dist
build
coverage

# logs
*.log
npm-debug.log*
pnpm-debug.log*
yarn-debug.log*
yarn-error.log*

# env
.env
.env.*
!.env.example

# OS
.DS_Store
Thumbs.db

# turbo
.turbo

# misc
*.swp
EOF

# ---------------------------
# Prettier
# ---------------------------
cat > prettier.config.mjs <<'EOF'
/** @type {import("prettier").Config} */
export default {
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 100,
  tabWidth: 2,
  arrowParens: "always",
};
EOF

cat > .prettierignore <<'EOF'
node_modules
.next
dist
out
coverage
.turbo
EOF

# ---------------------------
# Shared tsconfig package
# ---------------------------
cat > packages/tsconfig/package.json <<'EOF'
{
  "name": "@slideforge/tsconfig",
  "version": "0.0.0",
  "private": true,
  "type": "module"
}
EOF

cat > packages/tsconfig/base.json <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true
  }
}
EOF

# ---------------------------
# Shared ESLint config package (flat config)
# ---------------------------
cat > packages/eslint-config/package.json <<'EOF'
{
  "name": "@slideforge/eslint-config",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./base": "./base.mjs",
    "./next": "./next.mjs"
  },
  "dependencies": {
    "@eslint/js": "^9.19.0",
    "eslint": "^9.19.0",
    "typescript-eslint": "^8.21.0",
    "eslint-config-prettier": "^9.1.0"
  }
}
EOF

cat > packages/eslint-config/base.mjs <<'EOF'
import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module"
    },
    rules: {
      "no-console": ["warn", { "allow": ["warn", "error"] }],
      "no-debugger": "error"
    }
  }
];
EOF

cat > packages/eslint-config/next.mjs <<'EOF'
import base from "./base.mjs";

export default [
  ...base,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    rules: {
      // Next/React projects: keep practical defaults here
      "@typescript-eslint/no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }]
    }
  }
];
EOF

# ---------------------------
# Commitlint + Husky + lint-staged
# ---------------------------
cat > commitlint.config.cjs <<'EOF'
module.exports = {
  extends: ["@commitlint/config-conventional"],
};
EOF

# ---------------------------
# GitHub: CODEOWNERS, templates
# ---------------------------
cat > .github/CODEOWNERS <<'EOF'
* @vince
EOF

cat > .github/pull_request_template.md <<'EOF'
## What
- 

## Why
- 

## How
- 

## Checklist
- [ ] Tests added/updated
- [ ] Typecheck passes
- [ ] Lint passes
- [ ] Docs updated (if needed)
EOF

cat > .github/ISSUE_TEMPLATE/bug_report.md <<'EOF'
---
name: Bug report
about: Report a bug
title: "[bug] "
labels: bug
---

## Context
- What were you doing?

## Expected
- 

## Actual
- 

## Repro steps
1.
2.

## Logs / screenshots
-
EOF

cat > .github/ISSUE_TEMPLATE/feature_request.md <<'EOF'
---
name: Feature request
about: Suggest a feature
title: "[feat] "
labels: enhancement
---

## Problem
-

## Proposed solution
-

## Alternatives
-
EOF

# ---------------------------
# Docs: ADR template
# ---------------------------
cat > docs/adr/0000-template.md <<'EOF'
# ADR-0000: Title

## Status
Proposed

## Context
What is the problem we are solving?

## Decision
What did we decide?

## Consequences
Positive/negative outcomes, trade-offs, risks.

## Links
- 
EOF

cat > docs/runbooks/README.md <<'EOF'
# Runbooks

Operational procedures (deploy, rollback, incident response, data fix).
EOF

# ---------------------------
# Turbo config (ensure test exists)
# ---------------------------
if [ ! -f turbo.json ]; then
cat > turbo.json <<'EOF'
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "lint": { "dependsOn": ["^lint"] },
    "typecheck": { "dependsOn": ["^typecheck"] },
    "test": { "dependsOn": ["^test"] },
    "build": { "dependsOn": ["^build"], "outputs": [".next/**", "dist/**"] },
    "dev": { "cache": false, "persistent": true }
  }
}
EOF
else
  # best effort: do nothing; user already has it
  :
fi

# ---------------------------
# GitHub Actions CI
# ---------------------------
cat > .github/workflows/ci.yml <<'EOF'
name: CI

on:
  pull_request:
  push:
    branches: [ main, master ]

jobs:
  ci:
    runs-on: ubuntu-latest
    timeout-minutes: 15

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v4
        with:
          version: 10

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: "pnpm"

      - name: Install
        run: pnpm install --frozen-lockfile

      - name: Lint
        run: pnpm lint

      - name: Typecheck
        run: pnpm typecheck

      - name: Test
        run: pnpm test

      - name: Build
        run: pnpm build
EOF

# Dependabot (pnpm lock)
cat > .github/dependabot.yml <<'EOF'
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 10
EOF

# ---------------------------
# Patch package.json files via Node (no jq dependency)
# ---------------------------
node <<'NODE'
import fs from "node:fs";
import path from "node:path";

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}
function writeJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + "\n", "utf8");
}
function ensureScripts(pkg, scripts) {
  pkg.scripts ??= {};
  for (const [k, v] of Object.entries(scripts)) {
    pkg.scripts[k] ??= v;
  }
}
function ensureDevDeps(pkg, deps) {
  pkg.devDependencies ??= {};
  for (const [k, v] of Object.entries(deps)) {
    pkg.devDependencies[k] ??= v;
  }
}
function ensureDeps(pkg, deps) {
  pkg.dependencies ??= {};
  for (const [k, v] of Object.entries(deps)) {
    pkg.dependencies[k] ??= v;
  }
}

const rootPkgPath = path.join(process.cwd(), "package.json");
const rootPkg = readJson(rootPkgPath);

rootPkg.private = true;
rootPkg.packageManager = rootPkg.packageManager ?? "pnpm@10.28.2";

// Root scripts: turbo wrappers + format + prepare(husky)
ensureScripts(rootPkg, {
  dev: "turbo dev",
  build: "turbo build",
  lint: "turbo lint",
  typecheck: "turbo typecheck",
  test: "turbo test",
  format: "prettier . --write",
  "format:check": "prettier . --check",
  prepare: "husky"
});

ensureDevDeps(rootPkg, {
  turbo: "^2.8.0",
  prettier: "^3.4.2",
  lint-staged: "^15.3.0",
  husky: "^9.1.6",
  "@commitlint/cli": "^19.6.0",
  "@commitlint/config-conventional": "^19.6.0",
  "typescript": "^5.7.3",
  "eslint": "^9.19.0"
});

writeJson(rootPkgPath, rootPkg);

// Ensure workspace packages have scripts
const targets = [
  "apps/web/package.json",
  "packages/core/package.json",
  "packages/contracts/package.json",
  "services/worker/package.json"
];

for (const rel of targets) {
  const p = path.join(process.cwd(), rel);
  if (!fs.existsSync(p)) continue;
  const pkg = readJson(p);

  // common scripts
  ensureScripts(pkg, {
    lint: "eslint .",
    typecheck: "tsc --noEmit",
    test: "echo \"(test) not implemented\""
  });

  // Web: keep Next scripts if present
  if (rel.startsWith("apps/web")) {
    ensureScripts(pkg, {
      dev: "next dev",
      build: "next build"
    });
    // Ensure eslint config uses shared config (flat)
    pkg.devDependencies ??= {};
    pkg.devDependencies["@slideforge/eslint-config"] ??= "workspace:*";
    pkg.devDependencies["@slideforge/tsconfig"] ??= "workspace:*";
  } else {
    // non-web packages should not pretend to have a dev server; keep output clean
    ensureScripts(pkg, {
      dev: pkg.scripts?.dev ?? "echo \"(dev) no dev\""
    });
    pkg.devDependencies ??= {};
    pkg.devDependencies["@slideforge/eslint-config"] ??= "workspace:*";
    pkg.devDependencies["@slideforge/tsconfig"] ??= "workspace:*";
  }

  writeJson(p, pkg);
}

NODE

# ---------------------------
# Add local eslint config files that consume shared config
# ---------------------------
# Root eslint (so lint can run at root)
cat > eslint.config.mjs <<'EOF'
import base from "@slideforge/eslint-config/base";

export default [
  ...base,
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/dist/**",
      "**/out/**",
      "**/.turbo/**"
    ]
  }
];
EOF

# Web eslint: extend shared next config
cat > apps/web/eslint.config.mjs <<'EOF'
import nextConfig from "@slideforge/eslint-config/next";

export default [
  ...nextConfig,
  {
    ignores: ["node_modules/**", ".next/**", "out/**"]
  }
];
EOF

# tsconfig references
cat > apps/web/tsconfig.json <<'EOF'
{
  "extends": "@slideforge/tsconfig/base.json",
  "compilerOptions": {
    "jsx": "preserve",
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["next-env.d.ts", "src/**/*.ts", "src/**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
EOF

# core/contracts/worker use shared base
cat > packages/core/tsconfig.json <<'EOF'
{
  "extends": "@slideforge/tsconfig/base.json",
  "include": ["src"]
}
EOF

cat > packages/contracts/tsconfig.json <<'EOF'
{
  "extends": "@slideforge/tsconfig/base.json",
  "include": ["src"]
}
EOF

cat > services/worker/tsconfig.json <<'EOF'
{
  "extends": "@slideforge/tsconfig/base.json",
  "include": ["src"]
}
EOF

# ---------------------------
# Install deps at root
# ---------------------------
pnpm add -D -w prettier lint-staged husky @commitlint/cli @commitlint/config-conventional typescript eslint
pnpm add -D -w @eslint/js typescript-eslint eslint-config-prettier

# Ensure shared config packages are linked
pnpm install

# Husky hooks
pnpm dlx husky init >/dev/null 2>&1 || true

mkdir -p .husky
cat > .husky/pre-commit <<'EOF'
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

pnpm -w format:check
pnpm -w lint
pnpm -w typecheck
EOF
chmod +x .husky/pre-commit

cat > .husky/commit-msg <<'EOF'
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

pnpm -w commitlint --edit "$1"
EOF
chmod +x .husky/commit-msg

# lint-staged config in package.json (root) via node patch
node <<'NODE'
import fs from "node:fs";
const p = "package.json";
const pkg = JSON.parse(fs.readFileSync(p, "utf8"));
pkg["lint-staged"] ??= {
  "*.{js,jsx,ts,tsx,json,md,yaml,yml,css,scss}": ["prettier --write"]
};
pkg.scripts ??= {};
pkg.scripts.commitlint ??= "commitlint";
fs.writeFileSync(p, JSON.stringify(pkg, null, 2) + "\n", "utf8");
NODE

echo "✅ Pro repo bootstrap complete."
echo "Next: run -> pnpm dev"
