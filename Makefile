# Усі команди запускаються з кореня репозиторію на хості (Ubuntu).
DC = docker compose
DC_E2E = docker compose --profile e2e --profile prod
WEB = $(DC) exec web pnpm --dir apps/web
.PHONY: up up-prod up-e2e down logs shell contracts lint typecheck test build e2e screens check review-bundle doctor

# Локальні цілі конкретної машини (HTTPS через спільний проксі тощо) живуть поза
# репозиторієм: Makefile.local. Приклад — infra/local/Makefile.local.example.
-include Makefile.local

up: ## Запустити середовище розробки (http://localhost:3000)
	@test -f .env || cp .env.example .env
	$(DC) up -d --build

up-e2e: ## Зібрати образ Playwright (потрібно для make e2e / make screens)
	$(DC_E2E) build e2e

up-prod: ## Production-збирання на http://localhost:3100 (те саме, що перевіряє CI)
	@NEXT_PUBLIC_BUILD_SHA=$$(git rev-parse --short HEAD) GIT_BRANCH=$$(git rev-parse --abbrev-ref HEAD) \
	  $(DC) --profile prod up -d --build --force-recreate --wait --wait-timeout 420 web-prod || { \
	  echo "web-prod не став здоровим"; $(DC) --profile prod ps -a; \
	  $(DC) --profile prod logs --tail 120 web-prod; exit 1; }
	@echo "Готово: http://localhost:$${WEB_PROD_PORT:-3100}"

ci-local: ## Те саме, що в CI: збирання, сервер, e2e і знімки в одному контейнері (T-133)
	@echo "ci-local має межу 30 хвилин; після збою дивись вивід вище й review-out/"
	timeout 30m $(DC_E2E) run --rm --no-deps -e NEXT_DIST_DIR=.next-ci -e NEXT_PUBLIC_DEV_TOOLS=1 \
	  -e PLAYWRIGHT_BASE_URL=http://localhost:3000 e2e sh -lc '\
	    cd apps/web && pnpm install --frozen-lockfile && pnpm build && \
	    (pnpm start --hostname 127.0.0.1 --port 3000 > /tmp/next.log 2>&1 &) && \
	    for i in $$(seq 1 90); do curl -sf http://127.0.0.1:3000/health >/dev/null && break; sleep 2; done && \
	    pnpm e2e && pnpm screens'

doctor: ## Стан контейнерів і ресурсів (нічого не змінює, T-131)
	@$(DC) --profile prod --profile e2e ps -a
	@echo "\n— журнал web (останні 60 рядків) —"
	@$(DC) logs --tail 60 web 2>&1 | tail -60 || true
	@echo "\n— журнал web-prod (останні 60 рядків) —"
	@$(DC) --profile prod logs --tail 60 web-prod 2>&1 | tail -60 || true
	@echo "\n— пам'ять і диск —"
	@free -h
	@df -h .

down: ## Зупинити
	$(DC) --profile prod --profile e2e down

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

e2e: up-prod ## Playwright проти production-збирання (T-108, T-131)
	timeout 25m $(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web e2e"

screens: up-prod ## Знімки всіх екранів у apps/web/.screens проти production-збирання (T-105, T-108)
	timeout 25m $(DC_E2E) run --rm e2e sh -lc "pnpm --dir apps/web install --frozen-lockfile >/dev/null && pnpm --dir apps/web screens"

check: contracts lint typecheck test build ## Усе, що має бути зеленим перед PR

review-bundle: ## Зібрати пакет для рев'ю ліда у review-out/
	python3 tools/review_bundle.py
