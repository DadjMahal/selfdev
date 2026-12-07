# Усі команди запускаються з кореня репозиторію на хості (Ubuntu).
DC = docker compose
DC_E2E = docker compose --profile e2e
WEB = $(DC) exec web pnpm --dir apps/web
# Спільний HTTPS-вхід для всіх локальних проєктів; порти 80/443 належать йому, не цьому стеку.
EDGE ?= $(HOME)/projects/_edge

.PHONY: up up-lan up-e2e down logs shell contracts lint typecheck test build e2e screens check review-bundle

up: ## Запустити середовище розробки (http://localhost:3000)
	@test -f .env || cp .env.example .env
	$(DC) up -d --build

up-e2e: ## Зібрати образ Playwright (потрібно для make e2e / make screens)
	$(DC_E2E) build e2e

up-lan: ## Локальний HTTPS https://selfdev.local через спільний edge-проксі (~/projects/_edge)
	@test -x "$(EDGE)/edge.sh" || (echo "Спільний edge не знайдено: $(EDGE) — див. $(EDGE)/TEAM-RULES.md"; exit 1)
	$(DC) up -d --build
	$(EDGE)/edge.sh up
	@echo "Відкрий https://selfdev.local (hosts: 127.0.0.1 selfdev.local)"

down: ## Зупинити
	$(DC) down

logs: ## Логи web
	$(DC) logs -f web

shell: ## Оболонка всередині контейнера web
	$(DC) exec web bash

contracts: ## Перевірити контракти та синхронізувати похідні файли
	python3 tools/validate_contracts.py
	python3 tools/sync_contracts.py

lint:
	$(WEB) lint

typecheck:
	$(WEB) typecheck

test:
	$(WEB) test

build:
	$(WEB) build

e2e: ## Playwright: димові тести маршрутів і axe (T-009)
	$(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web e2e"

screens: ## Знімки всіх екранів у apps/web/.screens (T-009)
	$(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web screens"

check: contracts lint typecheck test build ## Усе, що має бути зеленим перед PR

review-bundle: ## Зібрати пакет для рев'ю ліда у review-out/
	python3 tools/review_bundle.py
