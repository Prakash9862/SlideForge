# ============================================
# SlideForge — Makefile (béton armé)
# Monorepo: PNPM + Turborepo + Next.js + Worker + Postgres (Docker)
# ============================================

SHELL := /usr/bin/env bash
.ONESHELL:
.SHELLFLAGS := -eu -o pipefail -c

# --- Tools
PNPM ?= pnpm
TURBO ?= turbo
DOCKER ?= docker
COMPOSE ?= docker compose

# --- Files
COMPOSE_FILE ?= docker-compose.yml

# --- Packages (Turbo scopes)
PKG_WEB := web
PKG_WORKER := @slideforge/worker
PKG_CORE := @slideforge/core
PKG_CONTRACTS := @slideforge/contracts

# --- UX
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
	@echo -e "$(YELLOW)Core$(NC)"
	@echo "  make doctor         - checks toolchain (node/pnpm/docker)"
	@echo "  make install         - pnpm install (workspace)"
	@echo "  make clean           - remove node_modules + turbo cache (safe-ish)"
	@echo
	@echo -e "$(YELLOW)Quality$(NC)"
	@echo "  make lint            - turbo lint"
	@echo "  make typecheck       - turbo typecheck"
	@echo "  make test            - turbo test"
	@echo "  make check           - lint + typecheck + test"
	@echo
	@echo -e "$(YELLOW)DB (Docker)$(NC)"
	@echo "  make db-up           - start postgres via docker compose"
	@echo "  make db-down         - stop postgres"
	@echo "  make db-logs         - tail postgres logs"
	@echo "  make db-ps           - show compose services"
	@echo
	@echo -e "$(YELLOW)Dev$(NC)"
	@echo "  make dev             - turbo dev (web + worker, etc.)"
	@echo "  make dev-web         - dev only web"
	@echo "  make dev-worker      - dev only worker"
	@echo
	@echo -e "$(YELLOW)Build/Run$(NC)"
	@echo "  make build           - turbo build"
	@echo "  make build-worker    - build worker only"
	@echo "  make start-worker    - start compiled worker (dist)"
	@echo

.PHONY: _check_root
_check_root:
	@test -f package.json || (echo -e "$(RED)ERROR$(NC): run from repo root (package.json not found)"; exit 1)
	@test -f pnpm-workspace.yaml || (echo -e "$(RED)ERROR$(NC): pnpm-workspace.yaml missing (not SlideForge root?)"; exit 1)

.PHONY: doctor
doctor: _check_root
	@echo -e "$(GREEN)→ Checking toolchain...$(NC)"
	command -v node >/dev/null || (echo -e "$(RED)ERROR$(NC): node not found"; exit 1)
	command -v $(PNPM) >/dev/null || (echo -e "$(RED)ERROR$(NC): pnpm not found"; exit 1)
	command -v $(DOCKER) >/dev/null || (echo -e "$(RED)ERROR$(NC): docker not found"; exit 1)
	@node -v
	@$(PNPM) -v
	@$(DOCKER) version >/dev/null 2>&1 || (echo -e "$(RED)ERROR$(NC): docker daemon not running or no permissions"; exit 1)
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
	@rm -rf node_modules
	@rm -rf .turbo
	@find . -name "node_modules" -type d -prune -exec rm -rf {} +
	@echo -e "$(GREEN)✓ Clean done$(NC)"

# ============================================
# Quality
# ============================================
.PHONY: lint
lint: _check_root
	@echo -e "$(GREEN)→ Lint$(NC)"
	@$(PNPM) -w lint

.PHONY: typecheck
typecheck: _check_root
	@echo -e "$(GREEN)→ Typecheck$(NC)"
	@$(PNPM) -w typecheck

.PHONY: test
test: _check_root
	@echo -e "$(GREEN)→ Test$(NC)"
	@$(PNPM) -w test

.PHONY: check
check: lint typecheck test
	@echo -e "$(GREEN)✓ All checks passed$(NC)"

# ============================================
# DB (Docker Compose)
# ============================================
.PHONY: db-up
db-up: _check_root
	@test -f $(COMPOSE_FILE) || (echo -e "$(RED)ERROR$(NC): $(COMPOSE_FILE) not found. Set COMPOSE_FILE=..."; exit 1)
	@echo -e "$(GREEN)→ Starting DB via docker compose$(NC)"
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d
	@echo -e "$(GREEN)✓ DB up$(NC)"

.PHONY: db-down
db-down: _check_root
	@test -f $(COMPOSE_FILE) || (echo -e "$(RED)ERROR$(NC): $(COMPOSE_FILE) not found. Set COMPOSE_FILE=..."; exit 1)
	@echo -e "$(YELLOW)→ Stopping DB$(NC)"
	@$(COMPOSE) -f $(COMPOSE_FILE) down
	@echo -e "$(GREEN)✓ DB down$(NC)"

.PHONY: db-logs
db-logs: _check_root
	@test -f $(COMPOSE_FILE) || (echo -e "$(RED)ERROR$(NC): $(COMPOSE_FILE) not found. Set COMPOSE_FILE=..."; exit 1)
	@$(COMPOSE) -f $(COMPOSE_FILE) logs -f --tail=200

.PHONY: db-ps
db-ps: _check_root
	@test -f $(COMPOSE_FILE) || (echo -e "$(RED)ERROR$(NC): $(COMPOSE_FILE) not found. Set COMPOSE_FILE=..."; exit 1)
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
	@$(PNPM) --filter $(PKG_WEB) dev

.PHONY: dev-worker
dev-worker: _check_root
	@echo -e "$(GREEN)→ Dev worker only$(NC)"
	@$(PNPM) --filter $(PKG_WORKER) dev

# ============================================
# Build / Run
# ============================================
.PHONY: build
build: _check_root
	@echo -e "$(GREEN)→ Build (turbo)$(NC)"
	@$(PNPM) -w run build

.PHONY: build-worker
build-worker: _check_root
	@echo -e "$(GREEN)→ Build worker$(NC)"
	@$(PNPM) --filter $(PKG_WORKER) run build

.PHONY: start-worker
start-worker: _check_root
	@echo -e "$(GREEN)→ Start worker (dist)$(NC)"
	@$(PNPM) --filter $(PKG_WORKER) run start

# ============================================
# One-shot bootstrap (for fresh machine)
# ============================================
.PHONY: bootstrap
bootstrap: doctor install db-up
	@echo -e "$(GREEN)✓ Bootstrap complete$(NC)"
	@echo -e "$(YELLOW)Now run: make dev (or make dev-web)$(NC)"

