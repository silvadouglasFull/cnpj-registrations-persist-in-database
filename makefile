.PHONY: help run

SERVICE := cli
DEFAULT_FILE := estabelecimentos.csv

help: ## Exibe os comandos disponíveis
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z0-9_-]+:.*?## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

run: ## Executa o CLI no Docker para um arquivo em ./data (ex: make run estabelecimentos.csv)
	$(eval ARGS := $(filter-out run,$(MAKECMDGOALS)))
	$(eval FILE := $(if $(ARGS),$(firstword $(ARGS)),$(DEFAULT_FILE)))
	docker compose run --rm $(SERVICE) --skip-api --file=$(FILE)

%:
	@:
