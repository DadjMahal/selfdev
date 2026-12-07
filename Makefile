# Усі команди запускаються з кореня репозиторію на хості (Ubuntu).
DC = docker compose
WEB = $(DC) exec web pnpm --dir apps/web

.PHONY: up down logs shell contracts lint typecheck test build e2e screens check review-bundle

up: ## Запустити середовище розробки (http://localhost:3000)
	@test -f .env || cp .env.example .env
	$(DC) up -d --build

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

e2e: ## Playwright smoke (додається у T-009)
	$(WEB) e2e

screens: ## Знімки всіх екранів у apps/web/.screens (додається у T-009)
	$(WEB) screens

check: contracts lint typecheck test build ## Усе, що має бути зеленим перед PR

review-bundle: ## Зібрати пакет для рев'ю ліда у review-out/
	python3 tools/review_bundle.py
