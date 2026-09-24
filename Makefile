.DEFAULT_GOAL := help
.PHONY: help build up down restart install vendor-install cc fixtures schema schema-update test-db sh logs php composer tailwind tailwind-watch test e2e

COMPOSE = docker compose
PHP     = $(COMPOSE) exec -T php

# Le service php tourne sous l'UID/GID de l'hôte (voir compose.yaml) ; ?= laisse
# passer une valeur déjà exportée par l'appelant.
export HOST_UID ?= $(shell id -u)
export HOST_GID ?= $(shell id -g)

##
## Démarrage
##

help: ## Affiche cette aide
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| sort \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

build: ## Construit les images Docker
	$(COMPOSE) build --no-cache

up: ## Démarre les conteneurs en arrière-plan
	$(COMPOSE) up -d

down: ## Arrête et supprime les conteneurs
	$(COMPOSE) down

restart: down up ## Redémarre les conteneurs

install: build up vendor-install ## build → up → composer → schema → fixtures → tailwind
	$(PHP) php bin/console doctrine:database:create --if-not-exists
	$(PHP) php bin/console doctrine:schema:update --force
	$(PHP) php bin/console doctrine:fixtures:load --no-interaction
	$(PHP) php bin/console tailwind:build
	@echo ""
	@echo "\033[32m✓ Démo LumineAdminBundle prête !\033[0m"
	@echo "\033[36m→ http://localhost:$${HTTP_PORT:-8081}/login\033[0m"
	@echo "\033[36m→ admin@example.com / admin\033[0m"

vendor-install: ## Installe les dépendances Composer
	$(PHP) composer install

##
## Base de données
##

schema: ## Synchronise le schéma Doctrine
	$(PHP) php bin/console doctrine:schema:update --force

fixtures: ## Recharge les fixtures (recrée la base)
	$(PHP) php bin/console doctrine:database:drop --force --if-exists
	$(PHP) php bin/console doctrine:database:create
	$(PHP) php bin/console doctrine:schema:update --force
	$(PHP) php bin/console doctrine:fixtures:load --no-interaction

test-db: ## Crée la base de test (app_test) et synchronise son schéma
	$(PHP) php bin/console doctrine:database:create --env=test --if-not-exists
	$(PHP) php bin/console doctrine:schema:update --env=test --force

##
## Symfony
##

cc: ## Vide le cache Symfony
	$(PHP) php bin/console cache:clear

tailwind: ## Compile Tailwind CSS (une fois)
	$(PHP) php bin/console tailwind:build

tailwind-watch: ## Compile Tailwind CSS en mode watch
	$(PHP) php bin/console tailwind:build --watch

##
## Utilitaires
##

sh: ## Shell dans le conteneur PHP
	$(PHP) sh

logs: ## Logs en temps réel
	$(COMPOSE) logs -f

php: ## Exécute une commande PHP (ex: make php CMD="php -v")
	$(PHP) $(CMD)

composer: ## Exécute composer (ex: make composer CMD="require foo/bar")
	$(PHP) composer $(CMD)

test: ## Lance la suite PHPUnit (dont le garde-fou de docs/demo-coverage.md)
	$(PHP) vendor/bin/phpunit

e2e: ## Lance la suite E2E Playwright sur l'hôte (l'app doit tourner)
	npm run test:e2e
