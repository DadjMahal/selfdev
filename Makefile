# Усі команди запускаються з кореня репозиторію на хості (Ubuntu).
DC = docker compose
DC_E2E = docker compose --profile e2e --profile prod
WEB = $(DC) exec web pnpm --dir apps/web
.PHONY: up up-prod up-e2e down logs shell contracts lint typecheck test build e2e screens check review-bundle

# Локальні цілі конкретної машини (HTTPS через спільний проксі тощо) живуть поза
# репозиторієм: Makefile.local. Приклад — infra/local/Makefile.local.example.
-include Makefile.local

up: ## Запустити середовище розробки (http://localhost:3000)
	@test -f .env || cp .env.example .env
	$(DC) up -d --build

up-e2e: ## Зібрати образ Playwright (потрібно для make e2e / make screens)
	$(DC_E2E) build e2e

up-prod: ## Production-збирання на http://localhost:3100 (те саме, що перевіряє CI)
	$(DC) --profile prod up -d --build web-prod
	@echo "Чекаю /health…"; for i in $$(seq 1 60); do \
	  curl -fsS http://localhost:$${WEB_PROD_PORT:-3100}/health >/dev/null && { echo "Готово: http://localhost:$${WEB_PROD_PORT:-3100}"; exit 0; }; \
	  sleep 2; done; echo "web-prod не відповів"; exit 1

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

e2e: ## Playwright проти production-збирання (T-108)
	$(DC) --profile prod up -d --build web-prod
	$(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web e2e"

screens: ## Знімки всіх екранів у apps/web/.screens проти production-збирання (T-105, T-108)
	$(DC) --profile prod up -d --build web-prod
	$(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web screens"

check: contracts lint typecheck test build ## Усе, що має бути зеленим перед PR

review-bundle: ## Зібрати пакет для рев'ю ліда у review-out/
	python3 tools/review_bundle.py
