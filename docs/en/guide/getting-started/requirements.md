# Environment Requirements

## Engine (GFlow Engine)

| Dependency | Requirement |
|---|---|
| Go | 1.26+ (per the repository `go.mod`) |
| RuleGo | v1.0.1+ (pulled automatically by `go mod tidy`) |
| Database | PostgreSQL / MySQL built in; the Dameng DM8 dialect ships with GFlow Platform (registered on the engine side through DialectProvider); other databases (KingbaseES, GaussDB, etc.) are supported via DialectProvider extensions as well — see [Custom Database Dialect](/en/guide/deployment/custom-dialect). Unit tests run against an in-memory SQLite database through a custom dialect, so no database installation is required |

## Platform (gflow)

| Dependency | Requirement |
|---|---|
| Operating system | Linux / Windows / macOS (switch freely via Go cross-compilation) |
| Go | 1.26+ (to build the server from source; per the repository `go.mod`) |
| Node.js | ≥ 20.19 (the minimum for Vite 7; 24.x recommended). The frontend repo gflow-ui uses pnpm (enforced by a preinstall check — npm will simply fail) and requires the rulego-editor repo cloned as a sibling (editor sources, referenced at build time) |
| Database | PostgreSQL ≥13 (recommended for production), MySQL ≥8, or Dameng DM8 (instance requirements in the [Deployment Guide](/en/guide/deployment/production#dameng-dm8)); SQLite is for development/testing only (its FOR UPDATE row lock is a no-op — never use it in production or multi-instance setups); other domestic Chinese databases and others connect via dialect extensions — see [Custom Database Dialect](/en/guide/deployment/custom-dialect) |
| Hardware | 2 CPU cores and 2 GB RAM are enough to get started (the demo environment runs steadily on a cloud instance with 1.9 GB of memory) |
| Optional | Redis (distributed locking for multi-instance deployments) |

## Ports

- The gflow server listens on `:8080` by default (REST API; the `make release` single binary with the embedded frontend also serves the frontend static assets)
- Frontend dev mode (when customizing the frontend): `:9521`
