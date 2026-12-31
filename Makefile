# KB pipeline — Docker lifecycle, knowledge-base operations, local development.
# `make help` lists every target.

.DEFAULT_GOAL := help
SHELL := /bin/bash

# ── Which services run ──────────────────────────────────────────────────────────
# kb itself (kb-pipeline, kb-ui and kb-api: docker-compose.yml, the app file) always runs. Its copies of
# the shared components (docker-compose.standalone.yml) are COMPOSE_PROFILES in .env
# (comma-separated): server (pacod-qdrant), db (pacod-postgres), id (bundled pacod-id),
# mailpit (its mail catcher), dev-gateway (pacod-gw, gw-lite + mock providers). When unset, it
# is inferred from .env: server when QDRANT_MODE=server; db when pacod-postgres is the DB host;
# id (+ mailpit) unless PACOD_ID_INTERNAL_URL names another pacod-id; dev-gateway unless
# PACOD_GW_URL names another gateway. The old names pipeline, ui and kb-levels are accepted and
# ignored.
# Override per command: make up PROFILES=server,db
# All of it joins the shared network pacod-net (pacod-stack/docs/NETWORK.md).
comma := ,
hash  := \#
env_get = $(shell sed -n 's/^$(1)=\([^ $(hash)]*\).*/\1/p' .env 2>/dev/null | tail -n 1)
INFERRED_ID = $(if $(filter-out http://pacod-id-internal:8071,$(call env_get,PACOD_ID_INTERNAL_URL)),,$(comma)id$(if $(filter-out pacod-mailpit,$(call env_get,PID_SMTP_HOST)),,$(comma)mailpit))
INFERRED_PROFILES = $(if $(filter server,$(call env_get,QDRANT_MODE)),server)$(if $(filter pacod-postgres,$(call env_get,KB_DATABASE_HOST)),$(comma)db)$(INFERRED_ID)$(if $(filter-out http://pacod-gw:8080,$(call env_get,PACOD_GW_URL)),,$(comma)dev-gateway)
PROFILES ?= $(or $(COMPOSE_PROFILES),$(call env_get,COMPOSE_PROFILES),$(patsubst $(comma)%,%,$(INFERRED_PROFILES)))
PROFILE_LIST = $(subst $(comma), ,$(PROFILES))

# The app file plus kb's copies of the shared components; .env is read for interpolation.
COMPOSE_FILES := -f docker-compose.yml -f docker-compose.standalone.yml
DC     := COMPOSE_PROFILES=$(PROFILES) docker compose $(COMPOSE_FILES)
DC_ALL := COMPOSE_PROFILES= docker compose $(COMPOSE_FILES) --profile server --profile db \
          --profile id --profile mailpit --profile dev-gateway
RUN    := docker exec kb-pipeline
# Compose's project name: named volumes are <project>_<name>.
PROJECT := $(shell printf '%s' "$${COMPOSE_PROJECT_NAME:-$(notdir $(CURDIR))}" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9_-')

# pacod-id and the development gateway run from images built out of their own checkouts.
PACOD_ID_SRC        ?= ../pacod-id
PACOD_ID_IMAGE      ?= pacod-kb-id:dev
PACOD_GW_SRC        ?= ../pacod-gw
PACOD_GW_LITE_IMAGE ?= pacod-gw-lite:dev
PACOD_GW_MOCK_IMAGE ?= pacod-gw-mock:dev

# What the configured profiles cannot start without (make check-env), and variables of the
# direct-provider era that nothing reads any more.
REQUIRED_ENV = PIPELINE_API_SECRET PIPELINE_LEVELS_SECRET UI_SESSION_SECRET KB_ID_UI_SECRET \
  KB_ID_SERVICE_SECRET \
  $(if $(filter db id,$(PROFILE_LIST)),KB_DATABASE_PASSWORD) \
  $(if $(filter id,$(PROFILE_LIST)),PID_DB_PASSWORD PID_KEK PID_TOKEN_PEPPER ID_ADMIN_PASSWORD) \
  $(if $(filter dev-gateway,$(PROFILE_LIST)),PACOD_GW_API_KEY)
LEGACY_ENV = ANTHROPIC_API_KEY LLM_CONVERTER_API_KEY LLM_CONVERTER_BASE_URL SECRETS_KEY \
  TABLE_RECONSTRUCTION_MODEL VLM_TABLE_RECONSTRUCTION_ENABLED ADMIN_PASSWORD UI_SECRET \
  GOOGLE_OAUTH_CLIENT_ID GOOGLE_OAUTH_CLIENT_SECRET OAUTH_REDIRECT_BASE_URL \
  PID_PG_SUPERUSER_PASSWORD
# Values from before the shared networks: these hosts no longer exist, or no longer answer
# (pacod-id's internal listener moved to pacod-admin-net, as pacod-id-internal).
STALE_HOSTS = KB_DATABASE_HOST=postgres KB_DATABASE_HOST=kb-postgres PID_SMTP_HOST=mailpit \
  QDRANT_URL=http://kb-qdrant:6333 QDRANT_URL=http://qdrant:6333 PACOD_GW_URL=http://gw:8080 \
  PACOD_ID_INTERNAL_URL=http://id:8071 PACOD_ID_INTERNAL_URL=http://pacod-id:8071
# The data mounts' sources (docker-compose*.yml): a host directory, made by make setup, or a
# value without a slash, a named volume <project>_<name>. KB_DATA falls back to KB_ROOT.
DATA_ENV = KB_DATA=/data/kb KB_MODEL_CACHE=/data/model-cache KB_QDRANT_DATA=/data/qdrant/storage \
  KB_POSTGRES_DATA=/data/postgres

# Per-target variables (e.g. make ingest URL="https://..." DOC_TYPE=legal_code)
URL      ?=
FILE     ?=
DOC      ?=
Q        ?=
S        ?= kb-pipeline
OUT      ?= /data/kb
DOC_TYPE ?= web_page
TOP_K    ?= 5
INTERVAL ?= 3600
# Tests run on this many processes; IMAGE is what make image-check builds (ui | api | pipeline).
WORKERS  ?= 4
PYTEST    = uv run pytest -q -n $(WORKERS) --dist loadgroup
IMAGE    ?=
# Retrieval evaluation (make eval / eval-docker / rerank-probe)
EVAL_ARGS   ?=
CPUS        ?= 4
KB_MODEL_CACHE_V = $(or $(call env_get,KB_MODEL_CACHE),/data/model-cache)
MODEL_CACHE ?= $(if $(findstring /,$(KB_MODEL_CACHE_V)),$(KB_MODEL_CACHE_V),$(PROJECT)_$(KB_MODEL_CACHE_V))

.PHONY: help setup network images check-env up down restart ps logs shell db-shell \
        build build-fresh update upgrade upgrade-db upgrade-ui clean \
        fetch ingest ingest-file query status watch watch-loop reindex index-rebuild index-rebuild-all \
        install lint typecheck test test-pg check openapi openapi-check coverage audit image-check \
        eval eval-smoke eval-integrity \
        eval-docker rerank-probe ui-check authz authz-check vendor-npm vendor-check

##@ Setup

setup: network ## Write or complete .env (generated secrets, never printed); create host directories
	@COMPOSE_PROFILES="$(PROFILES)" scripts/init-env.sh
	@get() { sed -n "s/^$$1=\([^ #]*\).*/\1/p" .env 2>/dev/null | tail -n 1; }; \
	for pair in $(DATA_ENV); do \
		key=$${pair%%=*}; dir=$$(get $$key); \
		[ "$$key" != KB_DATA ] || dir=$${dir:-$$(get KB_ROOT)}; \
		dir=$${dir:-$${pair#*=}}; \
		case "$$dir" in \
			*/*) mkdir -p "$$dir" 2>/dev/null && echo "Host directory: $$dir ($$key)" \
				|| echo "note: cannot create $$dir ($$key); create it, or name a volume (see .env.example)";; \
			*) echo "Named volume: $(PROJECT)_$$dir ($$key)";; \
		esac; \
	done

# The shared networks every pacod stack joins; created once, kept by "down". pacod-admin-net
# carries the listeners only servers reach (pacod-id's internal one) and must be internal, with
# no route out; compose never checks that, so this does.
network: ## Create the shared Docker networks pacod-net and pacod-admin-net, if missing
	@docker network inspect pacod-net >/dev/null 2>&1 || docker network create pacod-net >/dev/null
	@docker network inspect pacod-admin-net >/dev/null 2>&1 || docker network create --internal pacod-admin-net >/dev/null
	@test "$$(docker network inspect -f '{{.Internal}}' pacod-admin-net)" = true || \
		{ echo "pacod-admin-net is not internal: remove it (docker network rm pacod-admin-net) and run make network" >&2; exit 1; }

images: ## Build pacod-id's image (profile id) and the dev gateway's (dev-gateway) if missing; FORCE=1 rebuilds
	@case " $(PROFILE_LIST) " in *" id "*) ;; *) exit 0;; esac; \
	if [ -z "$(FORCE)" ] && docker image inspect "$(PACOD_ID_IMAGE)" >/dev/null 2>&1; then exit 0; fi; \
	test -f "$(PACOD_ID_SRC)/deploy/docker/pacod-id.Dockerfile" \
		|| { echo "no image $(PACOD_ID_IMAGE) and no pacod-id sources at PACOD_ID_SRC=$(PACOD_ID_SRC)"; exit 1; }; \
	echo "building $(PACOD_ID_IMAGE) from $(PACOD_ID_SRC) -- a Rust build, slow the first time"; \
	docker build -f "$(PACOD_ID_SRC)/deploy/docker/pacod-id.Dockerfile" --target pacod-id -t "$(PACOD_ID_IMAGE)" "$(PACOD_ID_SRC)"
	@case " $(PROFILE_LIST) " in *" dev-gateway "*) ;; *) exit 0;; esac; \
	for pair in "$(PACOD_GW_LITE_IMAGE):lite" "$(PACOD_GW_MOCK_IMAGE):mock"; do \
		image=$${pair%:*}; target=$${pair##*:}; \
		if [ -z "$(FORCE)" ] && docker image inspect "$$image" >/dev/null 2>&1; then continue; fi; \
		test -f "$(PACOD_GW_SRC)/deploy/docker/rust.Dockerfile" \
			|| { echo "no image $$image and no pacod-gw sources at PACOD_GW_SRC=$(PACOD_GW_SRC)"; exit 1; }; \
		echo "building $$image from $(PACOD_GW_SRC) -- a Rust build, slow the first time"; \
		docker build -f "$(PACOD_GW_SRC)/deploy/docker/rust.Dockerfile" --target "$$target" -t "$$image" "$(PACOD_GW_SRC)" || exit 1; \
	done

check-env: ## Check that .env holds what the configured services need (and name ignored variables)
	@missing=""; \
	for k in $(REQUIRED_ENV); do \
		v=$$(sed -n "s/^$$k=\([^ #]*\).*/\1/p" .env 2>/dev/null | tail -n 1); \
		[ -n "$$v$${!k:-}" ] || missing="$$missing $$k"; \
	done; \
	for k in $(LEGACY_ENV); do \
		v=$$(sed -n "s/^$$k=\([^ #]*\).*/\1/p" .env 2>/dev/null | tail -n 1); \
		[ -z "$$v" ] || echo "note: $$k is set in .env but nothing reads it any more (see MIGRATIONS.md)"; \
	done; \
	if [ -n "$$missing" ]; then \
		echo "missing for profiles $(PROFILES):$$missing -- run make setup"; exit 1; \
	fi; \
	stale=""; \
	for pair in $(STALE_HOSTS); do \
		k=$${pair%%=*}; v=$$(sed -n "s/^$$k=\([^ #]*\).*/\1/p" .env 2>/dev/null | tail -n 1); \
		[ "$$v" != "$${pair#*=}" ] || stale="$$stale $$pair"; \
	done; \
	if [ -n "$$stale" ]; then \
		echo "in .env, hosts from before the shared network pacod-net:$$stale"; \
		echo "use pacod-postgres, pacod-mailpit, http://pacod-qdrant:6333, http://pacod-gw:8080, http://pacod-id-internal:8071 (MIGRATIONS.md)"; \
		exit 1; \
	fi; \
	case " $(PROFILE_LIST) " in *" id "*) \
		if docker volume inspect "$(PROJECT)_kb-id-pg-data" >/dev/null 2>&1; then \
			echo "pacod-id's old database volume $(PROJECT)_kb-id-pg-data still exists: pacod-id now keeps"; \
			echo "its data on pacod-postgres. Move it first (MIGRATIONS.md), then docker volume rm it."; \
			exit 1; \
		fi;; \
	esac

##@ Lifecycle (services = PROFILES)

up: check-env network images ## Start the configured services (builds images if missing)
	@echo "Profiles: $(PROFILES)"
	$(DC) up -d

down: ## Stop and remove ALL containers of every profile
	$(DC_ALL) down

restart: down up ## Stop everything, then start the configured services

ps: ## List containers and their status
	$(DC_ALL) ps -a

logs: ## Follow logs of one service — make logs [S=kb-pipeline|kb-ui|kb-api|pacod-qdrant|pacod-postgres|pacod-id|pacod-gw]
	$(DC_ALL) logs -f $(S)

shell: ## Open a shell in a running service — make shell [S=kb-pipeline|kb-ui|kb-api]
	$(DC_ALL) exec $(S) /bin/bash

db-shell: ## Open psql in the running PostgreSQL container (pacod-postgres)
	docker exec -it pacod-postgres psql -U $${KB_DATABASE_USER:-kb} -d $${KB_DATABASE_NAME:-kb}

##@ Build & upgrade

build: ## Build the images of the configured services
	$(DC) build

build-fresh: ## Rebuild the images from scratch (no layer cache, fresh base images)
	$(DC) build --no-cache --pull

update: ## Pull the latest source (git pull)
	git pull

upgrade: update check-env network ## Upgrade: stop all, rebuild kb's images, pull the rest, start again
	@echo "Profiles: $(PROFILES)"
	$(DC_ALL) down
	$(DC) build --pull
	$(DC) pull --ignore-buildable --ignore-pull-failures
	@$(MAKE) --no-print-directory images
	$(DC) up -d
	@echo "pacod-id and the dev gateway keep their images; make images FORCE=1 rebuilds them"

upgrade-db: update ## Upgrade only PostgreSQL: pull its image and recreate the container
	$(DC_ALL) pull pacod-postgres
	$(DC_ALL) up -d --no-deps --force-recreate pacod-postgres

upgrade-ui: update ## Upgrade only the UI: rebuild its image and recreate the container
	$(DC_ALL) build --pull kb-ui
	$(DC_ALL) up -d --no-deps --force-recreate kb-ui

clean: ## Remove kb's own images
	-docker rmi kb-pipeline kb-ui kb-api

##@ Knowledge base (runs inside the pipeline container)

fetch: ## Fetch URL(s) to Markdown files — make fetch URL="https://..." [DOC_TYPE=] [OUT=]
	@test -n "$(URL)" || (echo 'Usage: make fetch URL="https://..." [DOC_TYPE=legal_code] [OUT=/dir]'; exit 1)
	$(RUN) kb fetch $(URL) --doc-type $(DOC_TYPE) --output-dir $(OUT)

# DOC_TYPE is a reading option, which a space's policy may not offer: sent only when given.
ingest: ## Ingest a URL — make ingest URL="https://..." [DOC_TYPE=web_page]
	@test -n "$(URL)" || (echo 'Usage: make ingest URL="https://..." [DOC_TYPE=web_page]'; exit 1)
	$(RUN) kb ingest $(URL) $(if $(filter-out file,$(origin DOC_TYPE)),--doc-type $(DOC_TYPE))

ingest-file: ## Ingest a host file, keeping its name — make ingest-file FILE=/path/file.pdf
	@test -n "$(FILE)" || (echo "Usage: make ingest-file FILE=/absolute/path/to/file"; exit 1)
	docker cp "$(FILE)" "kb-pipeline:/tmp/$(notdir $(FILE))"
	$(RUN) kb ingest "/tmp/$(notdir $(FILE))"; status=$$?; \
	    $(RUN) rm -f "/tmp/$(notdir $(FILE))"; exit $$status

query: ## Search — make query Q="search text" [TOP_K=10]
	@test -n "$(Q)" || (echo 'Usage: make query Q="search text" [TOP_K=10]'; exit 1)
	$(RUN) kb query "$(Q)" --top-k $(TOP_K)

status: ## Show document/chunk counts and the review queue
	$(RUN) kb status

watch: ## Run one watch pass over KB_ROOT/watch.json
	$(RUN) kb watch --once

watch-loop: ## Run the watch loop — make watch-loop [INTERVAL=1800]
	$(RUN) kb watch --interval $(INTERVAL)

reindex: ## Re-index one document — make reindex DOC=<doc-id-prefix>
	@test -n "$(DOC)" || (echo "Usage: make reindex DOC=<doc-id-prefix>"; exit 1)
	$(RUN) kb reindex $(DOC)

index-rebuild: ## Rebuild the default project's index
	$(RUN) kb rebuild

index-rebuild-all: ## Rebuild every project's index (needed once after the chunk-id change)
	$(RUN) kb rebuild --all-projects

##@ Local development (uv, no Docker)

install: ## Install dependencies incl. dev tools
	uv sync

lint: ## Run ruff
	uv run ruff check .

typecheck: ## Run mypy --strict on pipeline/, kblog/ and kb_api/
	uv run mypy --strict pipeline/
	uv run mypy --strict kblog/
	uv run mypy --strict kb_api/

test: ## Run the test suite — make test [WORKERS=4]
	$(PYTEST) tests/

test-pg: ## Run every test's PostgreSQL case; KB_TEST_PG_URL names the server (it needs psycopg2)
	@test -n "$$KB_TEST_PG_URL" || { echo "KB_TEST_PG_URL is not set, e.g. postgresql+psycopg2://kb:kb@localhost:5432/kb"; exit 1; }
	$(PYTEST) tests/ -k "postgres or pg_fts"

check: lint typecheck test ui-check ## Lint + typecheck + tests, and the UI's checks

# The UI in ui/ (SvelteKit), compose's kb-ui. Node 24 and npm.
ui/node_modules: ui/package.json ui/package-lock.json
	cd ui && npm ci --silent
	@touch $@

ui-check: ## The UI: types and permissions as generated, then format, svelte-check, unit tests, build
	cd ui && npm ci --silent
	cd ui && npm run api:types >/dev/null && npm run authz:gen >/dev/null
	git diff --exit-code -- ui/src/lib/api/kb-api.d.ts ui/src/lib/api/pipeline.d.ts ui/src/lib/authz.generated.ts
	cd ui && npm run lint && npm run check && npm test && npm run build

openapi: ui/node_modules ## Write kb-api's and the pipeline's OpenAPI documents and the UI's types from them (ui/src/lib/api/)
	uv run python -m scripts.openapi
	cd ui && npm run api:types >/dev/null

openapi-check: ui/node_modules ## Fail when those documents or the UI's types are not what the code says
	uv run pytest tests/test_openapi_files.py -q
	cd ui && npm run api:types >/dev/null
	git diff --exit-code -- ui/src/lib/api/kb-api.d.ts ui/src/lib/api/pipeline.d.ts

authz: ui/node_modules ## The UI's permissions from authz/kb.yaml (ui/src/lib/authz.generated.ts)
	cd ui && npm run authz:gen >/dev/null

authz-check: authz ## Fail when the UI's permissions are not authz/kb.yaml's
	git diff --exit-code -- ui/src/lib/authz.generated.ts

vendor-npm: ## Pack pacod-id's npm packages for the UI (ui/vendor/) from the commit vendor/PACOD_ID_VERSION records
	scripts/vendor-pacod-id.sh --npm

vendor-check: ## Fail when the vendored pacod-id (wheel, the UI's packages) differs from what is committed
	@git diff --quiet HEAD -- vendor ui/vendor || { echo "vendored pacod-id differs from what is committed" >&2; exit 1; }

coverage: ## Run the tests with a coverage report
	$(PYTEST) tests/ --cov=pipeline --cov=kblog --cov=kb_api --cov-report=term-missing:skip-covered

# Findings the audit passes over, each with its reason; take one out once a release fixes it.
# CVE-2026-137940: Pillow's ImageMath can be crashed by a crafted image. No fixed release (Pillow
# 13.0.0), and nothing here uses ImageMath.
AUDIT_IGNORE = CVE-2026-137940

# Linux locks torch from PyTorch's CPU index as 2.x.y+cpu, a version PyPI (and so pip-audit) does
# not know: it is audited as 2.x.y.
audit: ## Check locked dependencies for known vulnerabilities
	uv export --frozen --all-extras --no-hashes --no-emit-project --no-emit-package pacod-id --no-emit-package pacod-broker-client -o /tmp/kb-locked.txt
	sed 's/+cpu / /' /tmp/kb-locked.txt > /tmp/kb-requirements.txt
	uv run pip-audit --strict --disable-pip --no-deps $(addprefix --ignore-vuln ,$(AUDIT_IGNORE)) -r /tmp/kb-requirements.txt

image-check: ## Build one image and check that its container starts — make image-check IMAGE=ui|api|pipeline
	scripts/check-image.sh "$(IMAGE)"

##@ Retrieval evaluation (docs/retrieval-eval.md)

eval-smoke: ## Eval smoke test: mock embedder over the fixtures (what CI runs)
	KB_ROOT=$$(mktemp -d) GIT_AUTOCOMMIT=false QDRANT_MODE=embedded PYTHONHASHSEED=0 \
	  uv run python -m eval.run_eval --fixtures-dir tests/fixtures

eval-integrity: ## Corpus and golden labels still resolve: the v2 suite, mock embedder (what CI runs)
	PYTHONHASHSEED=0 uv run python -m eval.run_eval --suite v2 --embedder mock --no-latency \
	  --output "$$(mktemp -d)"

eval: ## Multilingual retrieval eval with BGE-M3 on CPU — make eval [EVAL_ARGS="--split dev"]
	uv run python -m eval.run_eval --suite v2 --embedder bge-m3 --device cpu $(EVAL_ARGS)

# As root, unlike the service: it writes both into the model cache, which is the service's, and into
# this checkout, which is yours. kb-volumes hands over what it adds to the cache at the next start.
eval-docker: ## The same eval inside the pipeline image, CPU-capped — make eval-docker [CPUS=4]
	docker run --rm --user 0:0 --cpus $(CPUS) -e HF_HOME=/model-cache -v "$(MODEL_CACHE):/model-cache" \
	  -v $(CURDIR)/eval:/app/eval kb-pipeline \
	  python -m eval.run_eval --suite v2 --embedder bge-m3 --device cpu --threads $(CPUS) $(EVAL_ARGS)

rerank-probe: ## Cross-encoder CPU latency probe — make rerank-probe [EVAL_ARGS="--threads 4"]
	uv run python -m eval.rerank_probe --device cpu $(EVAL_ARGS)

##@ Help

help: ## Show this help
	@echo "Usage: make <target> [VAR=value ...]   (profiles: $(PROFILES))"
	@awk 'BEGIN {FS = ":.*## "} \
	    /^##@/ {printf "\n%s\n", substr($$0, 5)} \
	    /^[a-z][a-z-]*:.*## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)
