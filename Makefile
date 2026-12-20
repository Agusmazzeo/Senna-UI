.PHONY: help dev dev-local dev-develop

.DEFAULT_GOAL := help

help:
	@echo "Senna-UI - Available Commands:"
	@echo ""
	@echo "  make dev            - Start dev server (local)"
	@echo "  make dev-local      - Start dev server pointing to localhost APIs"
	@echo "  make dev-develop    - Start dev server pointing to develop APIs"

dev: dev-local

dev-local:
	cp environments/.env.local .env.local
	npm run dev

dev-develop:
	cp environments/.env.develop .env.local
	npm run dev
