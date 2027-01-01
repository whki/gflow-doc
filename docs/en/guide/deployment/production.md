# Deployment Guide

<div class="lead">
gflow is a single Go binary plus frontend static assets — 2 vCPU / 2 GB RAM is enough to get started. Bare-metal deployment with systemd is recommended; Docker Compose can also bring up the full stack in one command.
</div>

## Deployment Options at a Glance

| | Bare metal / systemd | Docker Compose | Multi-replica cluster (Commercial Edition) |
|---|---|---|---|
| Best for | single-machine production (recommended) | quick trials / demos / small scale | zero-downtime rollouts, process-level HA |
| Components | single gflow-server binary (frontend embedded) | postgres + redis + gflow containers | shared database + Redis + load balancer + ≥2 replicas |
| Database | bring your own PostgreSQL / MySQL / DM8 | compose-provided postgres | shared PostgreSQL / MySQL |
| Prerequisites | systemd + make release build (or delivery-package binary) | Node + Docker to build the image | Redis (AOF recommended) + HTTP health-check load balancer |
| Upgrades | swap the binary and restart, schema migrates automatically | swap the image and restart | rolling per-replica replacement |

## Bare Metal / systemd (Recommended)

```bash
# Recommended: all-in-one single binary (frontend embedded; visit :8080/gflow/ directly, no nginx).
# Prerequisite: gflow-ui (pnpm) and rulego-editor (editor sources) cloned as siblings of gflow;
# dependencies are installed automatically on the first build.
cd gflow && make release      # produces dist/gflow-server

# Configure and start (the repo only ships a sample file — copy it first, then edit the
# database connection and other required fields)
cp configs/config.yaml.example configs/config.yaml
./dist/gflow-server           # run from the gflow directory; automatically loads configs/config.yaml

# Alternative: separated frontend/backend (when the frontend needs independent scaling) —
# `make build` produces the API-only binary; `make web` artifacts are served by nginx
# (five locations: /gflow/, /m/, /api/, /api/v1/ws/, /rulego/)
cd gflow && make build && make web
```

`deploy/systemd/` provides systemd service unit templates; `deploy/nginx/` provides the frontend reverse-proxy configuration (including `/rulego/` — the rule-chain/agent editor API). The server listens on `:8080` by default.

For a first deployment, run `make db-init` (scripts/init-db.sh) to create the database and tables — **program startup does not create the core tables; both scripts are required**; see [Database Initialization](#database-initialization) below. Note that init-db.sh takes its connection info from `DB_*` env vars (defaults: localhost + postgres/postgres/gflow; MySQL default account root; Dameng default account GFLOW on port 5236 with no database creation) and does NOT read config.yaml.

## Docker Compose One-Command Deployment

```bash
cd gflow

# 1. Build the full-stack single image (frontend embedded; build host needs Node + Docker, no Go)
make docker-build

# 2. Configure environment variables (change at least GFLOW_JWT_SECRET (random, >=32 chars; weak keys are rejected in release mode) / POSTGRES_PASSWORD)
cp .env.example .env && vi .env

# 3. Start the full stack
docker compose up -d
```

Compose brings up three containers:

| Service | Description |
|---|---|
| `postgres` | On first startup, automatically executes the engine table-creation script `00.init_bpm_pg.sql` (7 `wf_*` tables) and `00.init_pg.sql` (host tables + seed data) in order |
| `redis` | Cache and (in multi-instance deployments) distributed lock |
| `gflow` | gflow-server all-in-one image: desktop `/gflow/`, mobile H5 `/m/`, REST API and WebSocket on a single port — no nginx needed |

Open `http://localhost/gflow/` and sign in with the default account **admin / admin123** (change the password on first login). If host port 80 is taken, set `APP_PORT` in `.env`; for access from other machines also update `GFLOW_APP_BASE_URL` (used by IM quick-login links and password-reset callbacks).

> Dual-instance / multi-replica cluster deployment is a **commercial-edition (GFlow Platform) capability** and does not use this compose file; see section 7 of `docs/deploy/deployment.md` in the repository.

## Cluster Deployment (Commercial Edition)

GFlow Platform supports multi-instance active-active cluster deployment: the same codebase serves both single-node and multi-replica forms with unchanged single-node behavior; if any replica crashes, in-flight process instances are rescued automatically and the service stays up. It fits rolling releases without downtime and automatic recovery from single-process failures (same-host dual-process form; it protects against process-level failures, not whole-machine failures).

Under the cluster form the platform handles cross-replica consistency automatically:

| Capability | Description |
|---|---|
| Leader election | Redis-lease based; recovery/sweeper background jobs run on the leader only |
| Cross-replica execution mutex | Per-instance distributed gate (renewed while held), layered on top of DB row locks |
| Stuck-instance auto rescue | After a replica crash, in-flight instances and overdue delay tasks are re-driven by the leader sweeper (≤7 min); repeated failures escalate to manual alerting |
| Scheduled tasks exactly once | Scheduled rule chains are deduplicated by planned fire time across replicas; misfires are skipped, not replayed |
| Real-time notifications across replicas | WebSocket pushes are broadcast via Redis; no sticky sessions needed at the load balancer |
| Hot config reload | Rule chain / LLM provider changes are broadcast and reloaded on every replica within seconds — no restarts |
| Snowflake ID collision guard | machine_id startup registration; a conflict refuses to boot and reports the holder |
| File storage, three options | local (shared path / NFS), s3 (self-hosted MinIO or cloud S3), oss (Aliyun alias) |

Dependencies: shared PostgreSQL/MySQL + Redis (AOF persistence recommended) + a fronting load balancer with HTTP health checks. The full checklist (Redis configuration and degradation semantics, storage switching, the uniqueness constraint for existing databases, auto-start on boot, verification items) is section 7 of `docs/deploy/deployment.md` in the repository. The open-source engine ships the distributed-lock and rescue primitives, but the cluster orchestration (election / sweeping / broadcasting / storage switching) is yours to build.

## Production Checklist

- [ ] Change `GFLOW_JWT_SECRET` (random, ≥32 chars — weak keys are rejected in release mode) and the database password — never keep the defaults
- [ ] `server.swagger_enabled: false` (Swagger exposes the full API surface without authentication) and `captcha.enable_universal_code: false`
- [ ] Change the default `admin / admin123` password on first login
- [ ] A production database instance (PostgreSQL / MySQL / Dameng DM8) with scheduled backups (history tables are append-only)
- [ ] HTTPS: terminate certificates at a fronting nginx
- [ ] In multi-instance deployments, set `cache.global.type: redis` + `cluster.enabled: true` (the distributed gate, leader election, WS broadcast and token blacklist share that Redis; AOF recommended) — see section 7 of the repository deployment doc
- [ ] Log collection; disk-usage alerting for the `logs/` directory
- [ ] Separate demo/production accounts; enable operation auditing for administrators

## Database Initialization

- **GFlow Platform**: the postgres container automatically executes `scripts/engine/00.init_bpm_pg.sql` (7 engine tables) and `scripts/00.init_pg.sql` (application system tables + seed data) in order on first startup; for bare-metal deployments, run `make db-init` (scripts/init-db.sh) to do the same — **program startup does not create the core tables; both scripts are required**. Dameng deployments use the same init-db.sh with `DB_DRIVER=dm` — see [Dameng DM8](#dameng-dm8) below. Incremental schema changes after initialization are handled by startup auto-migration — see [Upgrade & Auto-Migration](#upgrade-auto-migration) below
- **Engine only**: run gflow-engine's `scripts/00.init_bpm_pg.sql` / `00.init_bpm_mysql.sql` / `00.init_bpm_dm.sql`
- **Non-built-in databases (KingbaseES, GaussDB, etc.)**: integrate via the `DialectProvider` extension point — see [Custom Database Dialects](/en/guide/deployment/custom-dialect)

### Dameng DM8

Dameng support is built in: the host binary ships with the DM driver (pure Go, no CGO, about +3.6 MB; dependency `github.com/godoes/gorm-dameng`, MIT, which embeds Dameng's official Go driver). Set `driver: dm` or `dameng` to connect directly — no custom DialectProvider needed.

**Verified environment** (other minor builds may differ — align the version before deployment):

| Item | Requirement / Notes |
|---|---|
| Version | DM8 V8 (2025-01 build, build number 03134284336-20250117-257733-20132, official Docker image) |
| Charset | UTF-8 |
| `COMPATIBLE_MODE` | Must be 0 (verified only in this compatibility mode; the Oracle compatibility mode changes empty-string semantics) |
| Page size | 16K (verified value) |
| `CASE_SENSITIVE` | Both case-sensitive and case-insensitive instances are supported; auto-detected at startup, no configuration needed |
| `ENABLE_BLOB_CMP_FLAG` | Any value (set operations involving large fields have a dedicated code path) |

**Initialization** (DM has no "create database" step: have the DBA create the user — which is the schema — and grant RESOURCE first; the script creates tables in that user's schema. The machine running the scripts needs: disql installed, a UTF-8 locale, and disql must find its bundled dynamic libraries — if a bare-metal run reports `libdisql_dll.so` not found, add the Dameng bin directory to the library search path):

```bash
# Option 1: init-db.sh (runs the engine script + host script in order automatically)
DB_DRIVER=dm DB_USER=GFLOW DB_PASSWORD=your-password DB_HOST=<host> DB_PORT=5236 bash scripts/init-db.sh

# Option 2: run the two scripts manually with disql (a single leading backtick means
# "execute this script file"; the scripts are idempotent — re-runs only fill in missing tables)
disql 'GFLOW/your-password@<host>:5236' '`scripts/engine/00.init_bpm_dm.sql'   # the engine's 7 wf_* tables
disql 'GFLOW/your-password@<host>:5236' '`scripts/00.init_dm.sql'              # host tables + seed data (ends with a migration-ledger stamp section)
```

**Connection configuration** (`configs/config.yaml`; the schema is the username):

```yaml
database:
  driver: dm   # or dameng
  dsn: dm://GFLOW:your-password@db-host:5236?schema=GFLOW
```

**Operational behavior differences**:

- Statements blocked by a database lock **do not respond to application-level timeout cancellation** (driver behavior). The engine writes the row-lock wait cap into its statements (`FOR UPDATE WAIT n`) as a backstop; other slow SQL must be controlled by database-side timeouts.
- Whether data comparisons are case-sensitive follows the instance: a case-sensitive instance behaves like PostgreSQL, a case-insensitive one like MySQL's default collation; whether two usernames/codes that differ only in case can coexist depends on the instance.
- Chinese sort order may differ from MySQL (ordering differences when lists sort by name).
- Empty string vs NULL behaves the same as PostgreSQL / MySQL (`''` is not NULL).

**Upgrades**: DM8 databases use the same versioned startup auto-migration; see the DM-specific implementation notes under [Upgrade & Auto-Migration](#upgrade-auto-migration) below.

**Verification status**: the existing engine and host unit tests and end-to-end cases pass on both case-sensitive and case-insensitive instances; performance benchmarks have not yet been re-run on Dameng, so run your own load tests against your instance for capacity planning. The Dameng path is also in real production use — GFlow runs with DM8 as its database in production today.

## Upgrade & Auto-Migration

Replace the binary and restart — that's the whole upgrade. **Incremental schema changes are applied automatically by versioned SQL migrations at startup**; no manual patch scripts anymore:

1. Stop the old process (or roll one replica at a time), replace `gflow-server`, restart.
2. At startup the binary compares against the `schema_migrations` ledger and applies any pending versions in order; multi-replica deployments serialize through a database lock so each version runs exactly once.
3. Any failing statement refuses startup (no swallowed errors, no half-applied schema); fix and restart to resume. Databases where the patch was already applied manually are reconciled — "already exists" errors count as applied and are not re-run.

- **First deployment still needs `make db-init`**: migrations manage *incremental* versions after the baseline; they do not replace the initialization scripts.
- **Current migration sequence**: V1 comment-attachment column, V2 `duration` widened to BIGINT, V3 `users.manager_id` (direct manager user ID, nullable), V4 `rc_rule_chain.scope` (global-agent marker, existing chains default to `tenant`), V5 grants the agent / skill menus to every tenant's ADMIN role (idempotent; skill-write buttons excluded). V3-V5 run automatically at startup, so existing databases need no manual patch; the per-dialect init scripts already include the columns and grants for fresh installs. In DBA manual mode run the embedded `V3__user-manager-id` / `V4__rule-chain-scope` / `V5__tenant-admin-agent-skill-menus.{mysql|postgres|dm}.sql`, or manually apply the corresponding `ALTER TABLE` / `INSERT` with a column comment on an existing database.
- The ledger starts from a baseline sentinel: historical patches before the baseline are never replayed; a stock database that never received patches catches up automatically in order on first startup.
- If an already-applied script is modified afterwards (checksum drift), startup is refused as well — preventing two diverging migration lists.
- Configuration switches (the `migration` section of `configs/config.yaml`):
  - `mode: auto` (default) — apply automatically at startup;
  - `mode: manual` — read-only check that prints the pending list without executing (for DBA-managed environments);
  - `mode: off` — skip migration checks entirely;
  - `lock_timeout` — ledger lock wait (default 30 seconds).
- Dameng databases migrate the same way: the migration framework has a dedicated Dameng implementation (lock, ledger; V1/V2 already have DM files). From V3 on, every migration version ships one file per dialect — mysql / postgres / dm. At startup only the files for the currently connected database's dialect are required; startup is refused only when one of those is missing (that database cannot be auto-upgraded). Three-dialect completeness is enforced by tests and does not affect startup for other dialects.

## Requirements

See [Requirements](/en/guide/getting-started/requirements). For reference, the demo environment runs the full gflow stack stably on a 1.9 GB RAM cloud VM.
