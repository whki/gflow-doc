# 部署指南

<div class="lead">
gflow 是 Go 单二进制 + 前端静态资源，2C2G 起步即可。推荐 systemd 裸机部署；Docker Compose 也可一键起全栈。
</div>

## 部署形态一览

| | 裸机 / systemd | Docker Compose | 多副本集群（商业版） |
|---|---|---|---|
| 适合 | 单机生产（推荐） | 快速试用 / 演示 / 小规模 | 滚动发布不中断、进程级高可用 |
| 组成 | gflow-server 单二进制（前端已嵌入） | postgres + redis + gflow 三容器 | 共享数据库 + Redis + 负载均衡 + ≥2 副本 |
| 数据库 | 自备 PostgreSQL / MySQL / DM8 | compose 自带 postgres | 共享 PostgreSQL / MySQL |
| 前置条件 | systemd + make release 构建（或交付包二进制） | Node + Docker 构建镜像 | Redis（建议 AOF）+ HTTP 健康检查负载均衡 |
| 升级 | 换二进制重启，schema 自动迁移 | 换镜像重启 | 滚动逐副本替换 |

## 裸机 / systemd（推荐）

```bash
# 推荐：单二进制全栈（前端已内嵌，直接访问 :8080/gflow/，无需 nginx）。
# 前置：gflow 同级摆放 gflow-ui（包管理器 pnpm）与 rulego-editor（编辑器源码，构建期引用），
# 首次构建自动安装依赖；拿到预编译交付包的可用其二进制跳过构建。
cd gflow && make release      # 产出 dist/gflow-server

# 配置并启动（仓库只带样例文件，先复制再改数据库连接等必填项）
cp configs/config.yaml.example configs/config.yaml
./dist/gflow-server           # 在 gflow 目录运行，自动读取 configs/config.yaml

# 备选：前后端分离（前端需独立发布/扩容时）——make build 为 API-only 版（不嵌入前端），
# 前端 make web 构建产物由 nginx 托管（/gflow/、/m/、/api/、/api/v1/ws/、/rulego/ 五个 location）
cd gflow && make build && make web
```

`deploy/systemd/` 提供服务单元模板；`deploy/nginx/` 提供前端反代配置（含 `/rulego/`——规则链/智能体编辑器接口）。服务端默认监听 `:8080`。

首次部署先执行 `make db-init`（scripts/init-db.sh）完成建库建表——**程序启动不建核心表，两个脚本缺一不可**，见下文[数据库初始化](#数据库初始化)。注意 init-db.sh 的连接信息取自 `DB_*` 环境变量（默认 `localhost` + postgres/postgres/gflow；MySQL 默认账号 root；达梦默认账号 GFLOW、默认端口 5236 且不建库），**不读 config.yaml**。

## Docker Compose 一键部署

```bash
cd gflow

# 1. 构建全栈单镜像（前端已嵌入二进制；构建机需 Node + Docker，无需 Go）
make docker-build

# 2. 配置环境变量（至少改 GFLOW_JWT_SECRET（≥32 字符随机串，release 模式弱密钥拒绝启动）/ POSTGRES_PASSWORD）
cp .env.example .env && vi .env

# 3. 启动全栈
docker compose up -d
```

compose 拉起三个容器：

| 服务 | 说明 |
|---|---|
| `postgres` | 首次启动自动按序执行引擎建表脚本 `00.init_bpm_pg.sql`（7 张 wf_* 表）+ `00.init_pg.sql`（宿主表 + 种子数据） |
| `redis` | 缓存与（多实例时）分布式锁 |
| `gflow` | gflow-server 全栈单镜像：桌面 `/gflow/`、移动 H5 `/m/`、REST API、WebSocket 同端口对外，无 nginx |

访问 `http://localhost/gflow/`，默认账号 **admin / admin123**（首次登录改密）。宿主机 80 被占时在 `.env` 改 `APP_PORT`；对外访问地址记得同步改 `GFLOW_APP_BASE_URL`（IM 免登链接、密码重置回跳都用它）。

> 双实例/多副本集群部署是**商业版（GFlow Platform）能力**，不使用此 compose，完整步骤见仓库 `docs/deploy/deployment.md` 第七节。

## 集群部署（商业版）

GFlow Platform 支持多实例 active-active 集群部署：同一份代码同时支持单机与多副本，单机行为不变；任一副本崩溃，在途流程自动救援，服务不断。适用于滚动发布不中断、单进程故障自动恢复的场景（同机双进程形态；防的是进程级故障，不防整机故障）。

集群形态下平台自动处理跨副本一致性：

| 能力 | 说明 |
|---|---|
| 集群选主 | Redis 租约选主，恢复/巡检类后台任务只在 leader 执行 |
| 跨副本执行互斥 | 流程实例级分布式门闩（持锁续期），与 DB 行锁双层兜底 |
| 卡死实例自动救援 | 副本崩溃后在途实例与超期延迟任务由 leader 巡检自动重驱（≤7 分钟），连续失败转人工告警 |
| 定时任务恰好一次 | 定时规则链按「计划触发时刻」分布式去重，misfire 跳过不补跑 |
| 通知实时跨副本 | WebSocket 推送经 Redis 广播，负载均衡无须粘性会话 |
| 配置热生效 | 规则链 / LLM 供应商变更广播失效，各副本秒级重载，无须重启 |
| 雪花 ID 防撞 | machine_id 启动注册制，冲突拒绝启动并报出持有者 |
| 文件存储三选一 | local（同机共享路径 / NFS）、s3（MinIO 自建或云 S3）、oss（阿里云别名） |

依赖：共享 PostgreSQL/MySQL + Redis（建议开 AOF 持久化）+ 前置负载均衡（HTTP 健康检查）。部署清单（Redis 配置与降级语义、存储切换、存量库唯一约束、开机自启、验证项）见仓库 `docs/deploy/deployment.md` 第七节。引擎开源版内嵌分布式锁与救援原语，但集群编排（选主 / 巡检 / 广播 / 存储切换）需自行搭建。

## 生产清单

- [ ] 修改 `GFLOW_JWT_SECRET`（≥32 字符随机串）、数据库口令，勿用默认值
- [ ] `server.swagger_enabled: false`（Swagger 含完整 API 面且无需认证，生产保持关闭）、`captcha.enable_universal_code: false`
- [ ] 默认管理员 `admin / admin123` 首次登录立即改密
- [ ] 生产数据库实例（PostgreSQL / MySQL / 达梦 DM8）+ 定期备份（历史表只增不减）
- [ ] HTTPS：nginx 前置证书
- [ ] 多副本集群部署时 `cache.global.type: redis` + `cluster.enabled: true`（分布式门闩、选主、WS 广播、token 黑名单共用该 Redis；Redis 建议 AOF），详见仓库部署文档第七节
- [ ] 日志收集；`logs/` 目录磁盘水位告警
- [ ] 演示/生产账号分离，管理员开启操作审计

## 数据库初始化

- **GFlow Platform**：postgres 容器首启自动按序执行 `scripts/engine/00.init_bpm_pg.sql`（引擎 7 张表）与 `scripts/00.init_pg.sql`（应用系统表 + 种子）；裸机部署用 `make db-init`（scripts/init-db.sh）完成同样动作——**程序启动不建核心表，两个脚本缺一不可**；达梦部署同样走 init-db.sh（`DB_DRIVER=dm`），见下文[达梦 DM8](#达梦-dm8)。初始化之后的增量 schema 变更由启动期自动迁移接管，见下文[升级与自动迁移](#升级与自动迁移)
- **仅引擎**：执行 gflow-engine 的 `scripts/00.init_bpm_pg.sql` / `00.init_bpm_mysql.sql` / `00.init_bpm_dm.sql`
- **非内置数据库（人大金仓、GaussDB 等）**：经 `DialectProvider` 扩展接入，见[自定义数据库方言](/guide/deployment/custom-dialect)

### 达梦 DM8

达梦已内置：宿主二进制自带达梦驱动（纯 Go、无 CGO，体积约 +3.6MB，依赖 `github.com/godoes/gorm-dameng`，MIT，内含达梦官方 Go 驱动），`driver: dm` 或 `dameng` 即可直连，无须自定义 DialectProvider。

**已验证环境**（其它小版本可能有差异，部署前先对齐版本）：

| 项 | 要求 / 说明 |
|---|---|
| 版本 | DM8 V8（2025-01 构建，构建号 03134284336-20250117-257733-20132，官方 docker 镜像） |
| 字符集 | UTF-8 |
| `COMPATIBLE_MODE` | 必须为 0（仅在该兼容模式下验证；Oracle 兼容模式下空串语义不同） |
| 页大小 | 16K（实测值） |
| `CASE_SENSITIVE` | 敏感 / 不敏感实例都支持，程序启动自动探测，无需配置 |
| `ENABLE_BLOB_CMP_FLAG` | 取值任意（含大字段的集合运算已做分支处理） |

**初始化**（达梦不建库，先由 DBA 建好用户（即模式）并授予 RESOURCE，脚本在该用户模式下建表；执行机要求：装 disql、locale 为 UTF-8、disql 能找到自带动态库——裸机执行报 `libdisql_dll.so` 找不到时，把达梦 bin 目录加进库搜索路径）：

```bash
# 方式一：init-db.sh（自动按序执行引擎脚本 + 宿主脚本）
DB_DRIVER=dm DB_USER=GFLOW DB_PASSWORD=你的密码 DB_HOST=<主机> DB_PORT=5236 bash scripts/init-db.sh

# 方式二：手工 disql 依次执行（开头一个反引号表示执行脚本文件；脚本幂等，重复执行只补缺失表）
disql 'GFLOW/你的密码@<主机>:5236' '`scripts/engine/00.init_bpm_dm.sql'   # 引擎 7 张 wf_* 表
disql 'GFLOW/你的密码@<主机>:5236' '`scripts/00.init_dm.sql'              # 宿主表 + 种子数据（尾部带迁移账本盖章段）
```

**连接配置**（`configs/config.yaml`，schema 就是用户名）：

```yaml
database:
  driver: dm   # 或 dameng
  dsn: dm://GFLOW:你的密码@DB主机:5236?schema=GFLOW
```

**运维行为差异**：

- 被数据库锁阻塞的语句**不响应应用层的超时取消**（驱动行为）。行锁等待上限已由引擎写进语句（`FOR UPDATE WAIT n`）兜底；其余慢 SQL 要靠数据库侧超时控制。
- 数据比较是否区分大小写随实例：敏感实例同 PostgreSQL，不敏感实例同 MySQL 默认排序规则；两个只在大小写上不同的用户名 / 编码能否共存取决于实例。
- 中文排序顺序可能与 MySQL 不同（列表按名称排序时的顺序差异）。
- 空串与 NULL 的关系同 PostgreSQL / MySQL（`''` 不等于 NULL）。

**升级**：达梦库同样走启动期版本化自动迁移，达梦方言的专用实现见下文[升级与自动迁移](#升级与自动迁移)。

**验证状态**：引擎与宿主的现有单元测试、端到端用例已在敏感 / 不敏感两种实例上跑通；性能基准尚未在达梦上重新测得，容量规划请先在自己的实例上压测。达梦链路已有真实生产使用——麒麟软件公司是 GFlow 的客户，数据库采用达梦 DM8。

## 升级与自动迁移

替换二进制重启即完成升级——**schema 增量由启动期版本化 SQL 迁移自动执行**，不再需要手工跑 patch 脚本：

1. 停旧进程（或滚动停一个副本），替换 `gflow-server`，重启。
2. 启动时与 `schema_migrations` 账本比对，按版本序号自动执行未应用的迁移；多副本部署靠数据库锁互斥，同一版本恰好执行一次。
3. 任一语句失败即拒绝启动（不吞错、不留半截 schema），修复后重启续跑；此前手工先跑过补丁的库，"列已存在"类错误按已应用对账，不重复执行。

- **首次部署仍先 `make db-init`**：迁移管理的是基线之后的**增量**版本，不替代初始化脚本。
- **当前迁移序列**：V1 审批意见附件列、V2 `duration` 扩为 BIGINT、V3 `users.manager_id`（直属上级用户ID，可空）、V4 `rc_rule_chain.scope`（全局智能体标记，存量链默认 `tenant`）、V5 租户 ADMIN 角色补授智能体 / 技能菜单（幂等，技能写按钮不分配）。V3-V5 在启动时自动执行，存量库升级无需手工 patch；全新安装的三方言 init 脚本已包含相应列与授权。DBA 手工模式可按内嵌 `V3__user-manager-id` / `V4__rule-chain-scope` / `V5__tenant-admin-agent-skill-menus.{mysql|postgres|dm}.sql` 执行，或对已有库手工执行对应 `ALTER TABLE` / `INSERT` 并补列注释。
- 账本按基线哨兵起账：基线之前的历史 patch 一概不重放；从未打过补丁的存量库首次启动会按序自动补齐。
- 已应用版本的脚本事后被改动（checksum 漂移）同样拒绝启动，防止两套迁移清单分叉。
- 配置开关（`configs/config.yaml` 的 `migration` 段）：
  - `mode: auto`（默认）——启动自动应用；
  - `mode: manual`——只读检查并打印待应用清单，不执行（DBA 环境手工执行时用）；
  - `mode: off`——完全跳过迁移检查；
  - `lock_timeout`——账本锁等待时长（默认 30 秒）。
- 达梦库同样自动迁移：迁移框架对达梦有专用实现（锁、账本、V1/V2 均已有达梦文件）；从 V3 起每个迁移版本 mysql / postgres / dm 三方言各一份，启动只要求当前连接数据库方言的迁移文件——达梦库缺了对应版本会拒绝启动（该库无法自动升级），三方言齐备由测试把关、不影响其它方言的启动。

## 环境要求

见[环境要求](/guide/getting-started/requirements)。演示环境参考：1.9G 内存云主机运行 gflow 全栈稳定。
