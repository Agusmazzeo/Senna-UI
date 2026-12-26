.PHONY: help install dev dev-local dev-develop build lint type-check test test-watch

.DEFAULT_GOAL := help

help:
	@echo "Senna-UI — Available Commands:"
	@echo ""
	@echo "  make install        - Install dependencies"
	@echo "  make dev            - Start dev server (local env)"
	@echo "  make dev-local      - Start dev server pointing to localhost APIs"
	@echo "  make dev-develop    - Start dev server pointing to develop APIs"
	@echo "  make build          - Type-check and build for production"
	@echo "  make lint           - Run ESLint"
	@echo "  make type-check     - Run TypeScript type checker"
	@echo "  make test           - Run tests once"
	@echo "  make test-watch     - Run tests in watch mode"

install:
	npm install --registry https://registry.npmjs.org

dev: dev-local

dev-local:
	cp environments/.env.local .env.local
	npm run dev

dev-develop:
	cp environments/.env.develop .env.local
	npm run dev

build:
	npm run build

lint:
	npm run lint

type-check:
	npm run type-check

test:
	npm run test

test-watch:
	npm run test:watch
