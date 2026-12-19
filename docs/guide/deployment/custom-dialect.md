# 自定义数据库方言

<div class="lead">
GFlow 内置 PostgreSQL、MySQL 与达梦 DM8；人大金仓、GaussDB 等数据库通过 <code>DialectProvider</code> 扩展点接入：实现三个方法、一处注册、改一行配置，无需改动任何连接逻辑。扩展驱动须为纯 Go 实现，不引入 CGO/GCC 依赖。
</div>

## 支持范围

| 数据库 | 状态 | driver 别名 |
|---|---|---|
| PostgreSQL | 内置 | `postgres`、`postgresql` |
| MySQL | 内置 | `mysql` |
| 达梦 DM8 | 内置 | `dm`、`dameng` |
| 人大金仓、GaussDB、OceanBase 等 | 经方言扩展接入 | 由自定义 Provider 决定 |

两类产品共用同一套扩展机制：

- **GFlow Engine（开源引擎库）**：`service.DialectProvider` 接口 + 全局方言注册表，可运行示例见仓库 `gflow-engine/examples/custom_dialect`；
- **GFlow Platform（gflow 主应用）**：数据库连接统一走引擎的方言注册表，扩展入口透传为 `internal/database.RegisterDialectProvider`。

> 达梦的驱动与方言注册随宿主（GFlow Platform）发行版内置，开源引擎包不含达梦依赖——单独引用引擎库接达梦时仍需自行注册 Provider，写法与下文人大金仓示例相同。达梦的实例要求与初始化见[部署指南](/guide/deployment/production#达梦-dm8)。

## 原理

引擎包内维护一张全局 `DialectRegistry`：import 引擎 `service` 包时自动注册内置的 postgres / mysql 方言，宿主另在内置包中注册达梦方言；主应用 `InitDatabase` 拿到配置中的 `driver` 后向注册表解析出 GORM `Dialector`，再建连接。未知驱动直接报错，不会静默回退。

```
config.yaml (driver=kingbase) → RegisterDialectProvider 注册的 Provider → gorm.Dialector → gorm.Open
```

## 接入步骤（以人大金仓为例，gflow 主应用）

gflow 是单二进制应用，注册代码需要进入你自己的构建（fork 仓库后按下述步骤加入一个文件再编译）。

### 1. 引入纯 Go 的 GORM 驱动

以人大金仓官方或社区提供的 GORM 驱动为准（须确认无 CGO 依赖）：

```bash
cd gflow && go get your-kingbase-driver-module
```

### 2. 实现 DialectProvider 并注册

在 `gflow/internal/database/` 下新增一个文件（如 `dialect_kingbase.go`）：

```go
package database

import (
	kb "your-kingbase-driver-module" // 人大金仓的纯 Go GORM 驱动
	"gorm.io/gorm"
)

type kingbaseDialectProvider struct{}

func (k *kingbaseDialectProvider) GetName() string { return "kingbase" }

func (k *kingbaseDialectProvider) CreateDialector(dsn string) (gorm.Dialector, error) {
	return kb.Open(dsn), nil
}

func (k *kingbaseDialectProvider) GetSupportedDrivers() []string {
	return []string{"kingbase", "kdb"}
}

// 必须在 InitDatabase 之前完成注册
func init() { _ = RegisterDialectProvider(&kingbaseDialectProvider{}) }
```

### 3. 修改配置

```yaml
database:
  driver: kingbase   # 或 kdb，取 GetSupportedDrivers 中任一别名
  dsn: <按所选驱动要求的格式填写>
```

### 4. 重新编译

```bash
cd gflow && CGO_ENABLED=0 make build
```

## 仅使用 GFlow Engine（库形态）

引擎库的接入方式更直接，两种注册方式任选：

```go
// 方式一：构建器注入（仅当前引擎实例生效）
engine, err := service.NewWorkflowEngineBuilder().
    SetConfig(cfg).
    SetDialectProvider(&KingbaseDialectProvider{}).
    Build()

// 方式二：全局注册表（进程内生效，建议放在 init()）
err := service.RegisterDialectProvider(&KingbaseDialectProvider{})
```

完整可运行示例见仓库 `gflow-engine/examples/custom_dialect`（含达梦、人大金仓的 Provider 骨架）。

## 约束与注意事项

1. **驱动必须纯 Go（无 CGO）**。gflow 保持 `CGO_ENABLED=0` 可构建、无需 GCC、可交叉编译；引入任何 CGO 驱动都会破坏这一点。反例：`gorm.io/driver/sqlite` 基于 mattn/go-sqlite3（需 GCC）；纯 Go 替代是 `github.com/glebarez/sqlite`。
2. **SQL 兼容性：达梦已内置并随包提供脚本，其余国产库需自行验证**。达梦随包提供 `scripts/00.init_dm.sql` 建表脚本与迁移的达梦方言文件，建表与增量迁移无须自研（实例要求与初始化见[部署指南](/guide/deployment/production#达梦-dm8)）。其余数据库：gflow 的建表脚本 `scripts/00.init_pg.sql` 与增量迁移 `internal/database/migration` 针对 MySQL/PostgreSQL 编写，其中用到 `CONCAT`、`CAST(... AS CHAR)`、`row_number() OVER` 等语法；接入时需在目标库逐条验证，必要时改写。人大金仓提供 MySQL/PG 兼容模式，可显著降低适配成本。
3. **SQLite 未内置，请勿在主应用配置 `driver: sqlite`**。建表与迁移 SQL 不兼容 SQLite；引擎单元测试通过自注册纯 Go SQLite 方言跑内存库，属测试专用路径。

## 常见问题

**启动报 `unsupported database driver "xxx"`**

配置的 `driver` 在注册表中无匹配：检查拼写与大小写（匹配是精确的）、Provider 的 `GetSupportedDrivers()` 是否包含该别名、注册是否发生在 `InitDatabase` 之前（建议 `init()`）。报错信息同时会列出内置驱动与扩展入口提示。

**报 `dialect provider 'xxx' is already registered`**

方言名称重复：`GetName()` 返回值在注册表内必须唯一，内置的 `postgres`、`mysql`（宿主内还有 `dameng`）已被占用。
