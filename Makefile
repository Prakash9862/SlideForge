# ============================================
# SlideForge — Makefile (béton armé)
# Monorepo: PNPM + Turborepo + Next.js + Worker + Postgres (Docker)
# GNU Make compatible (no SHELL args)
# ============================================

SHELL := /bin/bash
.ONESHELL:
.SHELLFLAGS := -eu -o pipefail -c

# ---- Tools (override if needed: make PNPM=pnpm@... etc.)
PNPM ?= pnpm
DOCKER ?= docker
COMPOSE ?= docker compose

# ---- Files
COMPOSE_FILE ?= docker-compose.yml

# ---- Workspace filters
WEB_PKG := web
WORKER_PKG := @slideforge/worker
CORE_PKG := @slideforge/core

# ---- Colors (optional)
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m

.DEFAULT_GOAL := help

# ============================================
# Helpers
# ============================================
.PHONY: help
help:
	@echo -e "$(GREEN)SlideForge Makefile$(NC)"
	@echo
	@echo -e "$(YELLOW)Tooling$(NC)"
	@echo "  make doctor            Check node/pnpm/docker availability"
	@echo
	@echo -e "$(YELLOW)Install / Clean$(NC)"
	@echo "  make install           pnpm install (workspace)"
	@echo "  make clean             remove node_modules + turbo cache"
	@echo
	@echo -e "$(YELLOW)Quality$(NC)"
	@echo "  make fmt               prettier --write"
	@echo "  make fmt-check          prettier --check"
	@echo "  make lint              turbo lint"
	@echo "  make typecheck         turbo typecheck"
	@echo "  make check             fmt-check + lint + typecheck"
	@echo
	@echo -e "$(YELLOW)DB (Docker)$(NC)"
	@echo "  make db-up             docker compose up -d"
	@echo "  make db-down           docker compose down"
	@echo "  make db-logs           docker compose logs -f"
	@echo "  make db-ps             docker compose ps"
	@echo
	@echo -e "$(YELLOW)Dev$(NC)"
	@echo "  make dev               turbo dev (all apps/services)"
	@echo "  make dev-web           dev only web"
	@echo "  make dev-worker        dev only worker"
	@echo
	@echo -e "$(YELLOW)Build$(NC)"
	@echo "  make build             turbo build"
	@echo "  make build-web         build only web"
	@echo "  make build-worker      build only worker"
	@echo
	@echo -e "$(YELLOW)Power moves$(NC)"
	@echo "  make bootstrap         doctor + install + db-up"
	@echo "  make reset             clean + install"
	@echo

.PHONY: _check_root
_check_root:
	@test -f package.json || (echo -e "$(RED)ERROR$(NC): run from repo root (package.json missing)"; exit 1)
	@test -f pnpm-workspace.yaml || (echo -e "$(RED)ERROR$(NC): pnpm-workspace.yaml missing (not SlideForge root?)"; exit 1)

.PHONY: _check_compose
_check_compose:
	@test -f $(COMPOSE_FILE) || (echo -e "$(RED)ERROR$(NC): $(COMPOSE_FILE) not found. Use: make db-up COMPOSE_FILE=compose.yaml"; exit 1)

# ============================================
# Tooling
# ============================================
.PHONY: doctor
doctor: _check_root
	@echo -e "$(GREEN)→ Checking toolchain...$(NC)"
	command -v node >/dev/null || (echo -e "$(RED)ERROR$(NC): node not found"; exit 1)
	command -v $(PNPM) >/dev/null || (echo -e "$(RED)ERROR$(NC): pnpm not found"; exit 1)
	command -v $(DOCKER) >/dev/null || (echo -e "$(RED)ERROR$(NC): docker not found"; exit 1)
	@node -v
	@$(PNPM) -v
	@$(DOCKER) version >/dev/null 2>&1 || (echo -e "$(RED)ERROR$(NC): docker daemon not running or permissions missing"; exit 1)
	@echo -e "$(GREEN)✓ Toolchain OK$(NC)"

# ============================================
# Install / Clean
# ============================================
.PHONY: install
install: _check_root
	@echo -e "$(GREEN)→ pnpm install$(NC)"
	@$(PNPM) -w install

.PHONY: clean
clean: _check_root
	@echo -e "$(YELLOW)→ Cleaning node_modules + turbo cache...$(NC)"
	@rm -rf node_modules .turbo
	@find . -name "node_modules" -type d -prune -exec rm -rf {} +
	@echo -e "$(GREEN)✓ Clean done$(NC)"

.PHONY: reset
reset: clean install
	@echo -e "$(GREEN)✓ Reset done$(NC)"

# ============================================
# Quality
# ============================================
.PHONY: fmt
fmt: _check_root
	@echo -e "$(GREEN)→ Prettier write$(NC)"
	@$(PNPM) -w exec prettier . --write

.PHONY: fmt-check
fmt-check: _check_root
	@echo -e "$(GREEN)→ Prettier check$(NC)"
	@$(PNPM) -w exec prettier . --check

.PHONY: lint
lint: _check_root
	@echo -e "$(GREEN)→ Lint$(NC)"
	@$(PNPM) -w lint

.PHONY: typecheck
typecheck: _check_root
	@echo -e "$(GREEN)→ Typecheck$(NC)"
	@$(PNPM) -w typecheck

.PHONY: check
check: fmt-check lint typecheck
	@echo -e "$(GREEN)✓ All checks passed$(NC)"

# ============================================
# DB (Docker Compose)
# ============================================
.PHONY: db-up
db-up: _check_root _check_compose
	@echo -e "$(GREEN)→ Starting DB via docker compose$(NC)"
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d
	@echo -e "$(GREEN)✓ DB up$(NC)"

.PHONY: db-down
db-down: _check_root _check_compose
	@echo -e "$(YELLOW)→ Stopping DB$(NC)"
	@$(COMPOSE) -f $(COMPOSE_FILE) down
	@echo -e "$(GREEN)✓ DB down$(NC)"

.PHONY: db-logs
db-logs: _check_root _check_compose
	@$(COMPOSE) -f $(COMPOSE_FILE) logs -f --tail=200

.PHONY: db-ps
db-ps: _check_root _check_compose
	@$(COMPOSE) -f $(COMPOSE_FILE) ps

# ============================================
# Dev
# ============================================
.PHONY: dev
dev: _check_root
	@echo -e "$(GREEN)→ Dev (turbo)$(NC)"
	@$(PNPM) dev

.PHONY: dev-web
dev-web: _check_root
	@echo -e "$(GREEN)→ Dev web only$(NC)"
	@$(PNPM) --filter $(WEB_PKG) dev

.PHONY: dev-worker
dev-worker: _check_root
	@echo -e "$(GREEN)→ Dev worker only$(NC)"
	@$(PNPM) --filter $(WORKER_PKG) dev

# ============================================
# Build
# ============================================
.PHONY: build
build: _check_root
	@echo -e "$(GREEN)→ Build (turbo)$(NC)"
	@$(PNPM) -w run build

.PHONY: build-web
build-web: _check_root
	@echo -e "$(GREEN)→ Build web only$(NC)"
	@$(PNPM) --filter $(WEB_PKG) run build

.PHONY: build-worker
build-worker: _check_root
	@echo -e "$(GREEN)→ Build worker only$(NC)"
	@$(PNPM) --filter $(WORKER_PKG) run build

# ============================================
# Bootstrap
# ============================================
.PHONY: bootstrap
bootstrap: doctor install db-up
	@echo -e "$(GREEN)✓ Bootstrap complete$(NC)"
	@echo -e "$(YELLOW)Next: make dev (or make dev-web)$(NC)"

