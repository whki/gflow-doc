# 二次开发手册

<div class="lead">
给拿到 GFlow 源码、要在上面做定制的开发者：代码结构是什么、怎么加接口加页面、数据库怎么升级、怎么让 AI 在成品上写代码、怎么跟进官方新版本。采购相关的内容见[基于 GFlow 二次开发](/guide/introduction/secondary-development)。
</div>

## 源码结构

四个仓库，约定放在同一父目录下：

| 仓库 | 内容 | 技术栈 |
| --- | --- | --- |
| `gflow` | 主后端：RBAC、审批、表单、租户 | Go + Gin |
| `gflow-engine` | 审批引擎（Apache-2.0 开源） | Go |
| `gflow-ui` | 管理端（桌面）+ 手机端 | Vue 3 + TypeScript + Vite |
| `rulego-editor` | 规则链 / 智能体编辑器，以源码形态接入前端构建 | Vue |

引用关系：

- `gflow` 按版本号（tag）引用 `gflow-engine`，发版时三仓版本对齐；
- `gflow-ui` 通过 vite alias 把 `@rulego/editor` 指向同级的 `rulego-editor/src`，改编辑器源码即时生效；
- 宿主只经 `service.WorkflowEngine` 接口使用引擎，不引用引擎内部包。

### 引擎扩展点与宿主桥接

- 引擎扩展契约（`IdentityService`、`DialectProvider`、`Locker`、`Stores`、`RuleChainExecutor`、事件监听、`ActionInterceptor`、`FormPolicy` 等）的接口定义、调用时机与事务内约束见 `gflow-engine/docs/extending.md`；
- 宿主侧桥接代码集中在 `internal/bridge`（自动化执行器、附件解析、缓存失效广播）、`internal/adapter`（任务 DTO 适配）与 `internal/bpm`（审批编排、审批人解析）；
- 二次开发优先改宿主扩展实现和新增文件，尽量不动引擎内核；升级引擎时按 `docs/migration.md` 处理 schema 变更。

## 本地跑起来

1. 复制 `configs/config.yaml.example` 为 `configs/config.yaml`，填好数据库连接和 JWT 密钥（`config.yaml` 不入库）
2. `make db-init` 建库并执行初始化脚本，默认连本机 PostgreSQL，`DB_*` 环境变量可覆盖（达梦用 `DB_DRIVER=dm`）
3. `make run` 启动后端，默认 `:8080`
4. 前端：先在同级的 `rulego-editor` 里 `npm install`，再到 `gflow-ui` 里 `pnpm install && pnpm dev`（根目录必须用 pnpm），默认 `:9521`，接口代理到后端

初始账号 `admin / admin123`，生产务必修改。后端 Swagger 接口文档设 `GFLOW_SERVER_SWAGGER_ENABLED=true` 后访问 `/swagger/index.html`。

## 加一个接口（后端）

`internal/` 按资源域分包：`controller`（HTTP 处理）→ `service`（业务）→ `dao`（数据访问），另有 `model` / `dto`、`router`（路由与中间件装配）、`middleware`（RBAC 等）、`integration`（API-Key、Webhook）、`bridge`（宿主与引擎桥接）、`bpm`（审批编排）。

1. `internal/service/` 写业务逻辑
2. `internal/controller/` 加 handler，带 Swagger 注解
3. `internal/router/router.go` 挂路由，需要权限位时挂 RBAC 中间件
4. `make swagger` 重新生成接口文档
5. 补单测（service 层测试连本地库）

## 加一个页面（前端）

`src/api`（axios 封装）、`src/views`（页面）、`src/components`、`src/stores`（Pinia）、`src/composables`、`src/constants`。手机端在 `mobile/` 子目录，是独立的 Vant 4 工程。路由由静态 `constantRoutes` 加后端下发的菜单树动态生成。

1. `src/views/<域>/index.vue` 写页面
2. 管理端「系统管理 → 菜单管理」新增菜单记录，组件路径按页面字段说明映射到 `views/` 下的组件文件
3. 按钮级权限用 `v-permission` 指令，权限位由后端接口下发

## 数据库变更

业务表不走 GORM AutoMigrate，新增表 / 列统一走版本化随包迁移：

1. 在 `internal/database/migration/files/` 新增 `V<N>__<slug>.{mysql,postgres,dm}.sql`，三种方言各一份
2. 同步更新初始化脚本 `00.init_*.sql`，保证新装用户一次到位
3. 已部署环境替换二进制重启即自动执行未应用的版本；缺当前方言的迁移文件时拒绝启动

## 测试

| 范围 | 命令 | 前提 |
| --- | --- | --- |
| gflow 单测 | `make test` | 本机 PostgreSQL |
| gflow 全量（含审批场景） | `make test-all` | 同上，耗时较长 |
| 引擎单测 | `go test ./...` | 无（内存 SQLite） |
| 前端单测 | `pnpm test` | 无 |
| 前端端到端 | `npx playwright test` | 先起后端与前端 |

## 让 AI 在成品上写代码

AI 写代码有个规律：**项目结构越清楚，它改得越准。** GFlow 的交付包正好是这样：

- **接口有契约**：`/swagger/doc.json` 是完整的 OpenAPI 规范，AI 不用翻遍 controller 就知道有哪些接口、什么形状
- **流程有规范**：[流程 DSL](/guide/dsl) 是 JSON，节点、连线、审批人、字段权限都在里面，UI 只是 DSL 的视图
- **数据有模型**：引擎只有 7 张核心表，[每一张都有文档](/guide/data-model/)
- **改动有套路**：加接口五步、加页面三步、数据库变更纪律，就是本页上面写的内容

把源码和这一页一起交给 AI 助手，它写的是边界清楚的一小块，而不是凭空生成一个系统。改完用上面的测试命令验证。

一句话：**让 AI 写你要的那部分，不要让它重写审批内核。**

## 跟进官方新版本

- **改动落在扩展点和新增文件上。** 新增的接口、页面、迁移脚本，以及 `IdentityService`、`DialectProvider` 这类扩展点，都是留给二次开发的位置；尽量不动引擎内核和既有文件的既有逻辑，跟进新版本时要合并的差异就最小
- **宿主与引擎解耦。** 宿主只经 `service.WorkflowEngine` 接口使用引擎，引擎可单独运行、单独测试，升级引擎的影响面因此可控
- **数据库变更只走迁移。** 不手工改库，新增表 / 列按版本化迁移提交，升级有据可查

## 延伸阅读

- [外部系统对接指南](/guide/integration/api-integration)：认证三选一、幂等发起、Webhook 终态推送、OpenAPI 客户端生成
- [流程 DSL](/guide/dsl) 与 [节点类型总览](/guide/features/nodes)
- [自定义数据库方言](/guide/deployment/custom-dialect)
- [部署指南](/guide/deployment/production)
