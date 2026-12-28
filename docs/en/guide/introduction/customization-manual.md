# Customization Manual

<div class="lead">
For developers who have the GFlow source and need to customize it: how the code is organized, how to add endpoints and pages, how to upgrade the database, how to let AI write code on top of the product, and how to follow official releases. For purchasing questions see [Build on GFlow](/en/guide/introduction/secondary-development).
</div>

## Source Layout

Four repositories, by convention placed under the same parent directory:

| Repository | Contents | Stack |
| --- | --- | --- |
| `gflow` | Main backend: RBAC, approvals, forms, tenants | Go + Gin |
| `gflow-engine` | Approval engine (Apache-2.0 open source) | Go |
| `gflow-ui` | Admin (desktop) + mobile frontend | Vue 3 + TypeScript + Vite |
| `rulego-editor` | Rule chain / AI agent editor, pulled into the frontend build as source | Vue |

How they reference each other:

- `gflow` depends on `gflow-engine` by version (tag); the three repositories are released on aligned versions
- `gflow-ui` points the `@rulego/editor` alias at the sibling `rulego-editor/src` through vite, so editor changes take effect immediately
- The host uses the engine only through the `service.WorkflowEngine` interface and never imports the engine's internal packages

### Engine Extension Points and Host Bridge

- Engine extension contracts (`IdentityService`, `DialectProvider`, `Locker`, `Stores`, `RuleChainExecutor`, event listeners, `ActionInterceptor`, `FormPolicy`, etc.) are defined in `gflow-engine/docs/extending.md`, including call sites and in-transaction constraints;
- Host-side bridge code lives in `internal/bridge` (automation executor, attachment resolver, cache invalidation broadcast), `internal/adapter` (task DTO adaptation) and `internal/bpm` (approval orchestration, approver resolution);
- Prefer extending host implementations and adding files over changing the engine core; handle schema changes on engine upgrades as described in `docs/migration.md`.

## Run It Locally

1. Copy `configs/config.yaml.example` to `configs/config.yaml` and fill in the database connection and JWT secret (`config.yaml` is not committed)
2. `make db-init` creates the database and runs the init scripts — local PostgreSQL by default, overridable with `DB_*` environment variables (Dameng: `DB_DRIVER=dm`)
3. `make run` starts the backend on `:8080` by default
4. Frontend: run `npm install` in the sibling `rulego-editor` first, then `pnpm install && pnpm dev` in `gflow-ui` (pnpm is mandatory at the root) — `:9521` by default, with the API proxied to the backend

Initial account `admin / admin123` — change it in production. For the backend Swagger docs set `GFLOW_SERVER_SWAGGER_ENABLED=true` and open `/swagger/index.html`.

## Add an Endpoint (Backend)

`internal/` is split by resource domain: `controller` (HTTP handlers) → `service` (business logic) → `dao` (data access), plus `model` / `dto`, `router` (routes and middleware wiring), `middleware` (RBAC etc.), `integration` (API keys, webhooks), `bridge` (host ↔ engine) and `bpm` (approval orchestration).

1. Write the business logic in `internal/service/`
2. Add a handler in `internal/controller/`, with Swagger annotations
3. Mount the route in `internal/router/router.go`; attach the RBAC middleware when a permission key is needed
4. Run `make swagger` to regenerate the API docs
5. Add unit tests (service-layer tests need a local database)

## Add a Page (Frontend)

`src/api` (axios wrappers), `src/views` (pages), `src/components`, `src/stores` (Pinia), `src/composables`, `src/constants`. The mobile app lives in the `mobile/` subdirectory as a standalone Vant 4 project. Routes are the static `constantRoutes` plus a menu tree delivered by the backend.

1. Write the page in `src/views/<domain>/index.vue`
2. In the admin UI go to "System → Menus" and add a menu record; the component path maps to the component file under `views/` as described in the form
3. Button-level permissions use the `v-permission` directive; permission keys are delivered by the backend

## Database Changes

Business tables do not go through GORM AutoMigrate. New tables or columns always travel as versioned, bundled migrations:

1. Add `V<N>__<slug>.{mysql,postgres,dm}.sql` under `internal/database/migration/files/` — one file per dialect, all three
2. Update the init scripts `00.init_*.sql` as well, so fresh installs get everything in one go
3. Deployed environments pick up unapplied versions automatically on restart with the new binary; if the migration file for the current dialect is missing, startup is refused

## Tests

| Scope | Command | Prerequisite |
| --- | --- | --- |
| gflow unit tests | `make test` | Local PostgreSQL |
| gflow full suite (incl. approval scenarios) | `make test-all` | Same; takes a while |
| Engine unit tests | `go test ./...` | None (in-memory SQLite) |
| Frontend unit tests | `pnpm test` | None |
| Frontend end-to-end | `npx playwright test` | Backend and frontend running |

## Let AI Write Code on the Product

AI coding assistants have a pattern: **the clearer the project structure, the more accurate its changes.** The GFlow delivery is built that way:

- **Endpoints have a contract**: `/swagger/doc.json` is a complete OpenAPI spec, so AI knows every endpoint and its shape without reading the controllers
- **Processes have a spec**: the [process DSL](/en/guide/dsl) is JSON — nodes, edges, approvers and field permissions all live in it; the UI is just a view of the DSL
- **Data has a model**: the engine has only 7 core tables, [each one documented](/en/guide/data-model/)
- **Changes have a recipe**: five steps for an endpoint, three for a page, and the database migration discipline — exactly what this page covers

Hand the source and this page to an AI assistant, and it writes one clearly bounded piece instead of generating a system out of thin air. Verify the result with the test commands above.

In one sentence: **let AI write the part you need; do not let it rewrite the approval core.**

## Following Official Releases

- **Keep changes in extension points and new files.** New endpoints, pages and migrations, plus extension points like `IdentityService` and `DialectProvider`, are the places reserved for customization. Avoid touching the engine core or the existing logic in existing files, and the diff to merge on each release stays small
- **Host and engine are decoupled.** The host uses the engine only through the `service.WorkflowEngine` interface; the engine runs and tests on its own, so upgrading it has a contained blast radius
- **Database changes only through migrations.** Never patch the database by hand; submit new tables and columns as versioned migrations, so every upgrade has a record

## Further Reading

- [Integration guide](/en/guide/integration/api-integration): three authentication options, idempotent start, terminal-state webhooks, OpenAPI client generation
- [Process DSL](/en/guide/dsl) and [Node Reference](/en/guide/features/nodes)
- [Custom database dialect](/en/guide/deployment/custom-dialect)
- [Deployment guide](/en/guide/deployment/production)
