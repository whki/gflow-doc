# 环境要求

## 引擎（GFlow Engine）

| 依赖 | 要求 |
|---|---|
| Go | 1.26+（以仓库 `go.mod` 为准） |
| RuleGo | v1.0.1+（`go mod tidy` 自动拉取） |
| 数据库 | PostgreSQL / MySQL 开箱内置；达梦 DM8 方言随 GFlow Platform 提供（引擎侧经 DialectProvider 注册）；其它数据库（人大金仓、GaussDB 等）同样经 DialectProvider 扩展接入，见[自定义数据库方言](/guide/deployment/custom-dialect)。单元测试经自定义方言跑 SQLite 内存库，可不装数据库 |

## 平台（gflow）

| 依赖 | 要求 |
|---|---|
| 操作系统 | Linux / Windows / macOS（Go 交叉编译随便换） |
| Go | 1.26+（源码编译服务端，以仓库 `go.mod` 为准） |
| Node.js | ≥ 20.19（Vite 7 下限；推荐 24.x）。前端仓库 gflow-ui 使用 pnpm（preinstall 强制校验，用 npm 会直接失败），且构建时需同级存在 rulego-editor 仓库（编辑器源码，构建期引用） |
| 数据库 | PostgreSQL ≥13（生产推荐）、MySQL ≥8 或达梦 DM8（实例要求见[部署指南](/guide/deployment/production#达梦-dm8)）；SQLite 仅开发测试（FOR UPDATE 行锁为空实现，禁用于生产/多实例）；其它国产数据库等经方言扩展接入，见[自定义数据库方言](/guide/deployment/custom-dialect) |
| 硬件 | 2C2G 起步即可运行（演示环境 1.9G 内存的云主机跑得很稳） |
| 可选 | Redis（多实例部署时的分布式锁） |

## 端口

- gflow 服务端默认 `:8080`（REST API；`make release` 的嵌入版单二进制同时托管前端静态资源）
- 前端开发模式（二开时）`:9521`
