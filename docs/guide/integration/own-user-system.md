# 自有用户体系接入说明

<div class="lead">
你方已有自己的用户与组织架构（OA / ERP / CRM / 自建系统），希望用户在自有系统中完成审批操作，或免登跳转 / 嵌入 GFlow 审批页面？GFlow 通过「组织人员快照 + SSO JWT 互信」完成对接：用户无需在 GFlow 注册、无需另记一套密码，组织、人员（含部门负责人、直属上级）、角色（可选）、账号绑定自动同步。服务间接口调用另见<a href="/guide/integration/api-integration">外部系统对接指南</a>。
</div>

## 一句话方案

GFlow 与你方系统对接只需做两件事：

1. **组织人员**：你方提供一个只读的「组织人员快照」GET 接口，GFlow 每天自动拉取（也可在管理页手动触发），自动同步部门、人员、部门负责人、直属上级（可选 `role_codes` 角色同步），并建立账号与身份绑定。按部门负责人 / 直属上级审批时无需配置角色。
2. **用户免登**：你方后端用 RSA 私钥为当前登录用户签发 5 分钟短票（JWT），调用 GFlow 换票接口换取该用户的登录态。

其余（账号创建、身份绑定、部门对账、可选角色同步、免登入口、待办与审批记录）由 GFlow 自动完成。

## 你方需要做的两件事

### 1. 组织人员快照接口

- **接口**：`GET https://your-system.example.com/api/directory-snapshot`（地址与路径由你方决定）
- **鉴权**：GFlow 拉取时携带 `Authorization: Bearer <快照令牌>`；令牌由你方生成并配置到 GFlow，需长期有效（每日无人值守自动同步）
- **响应**：HTTP 200 + 全量 JSON（超时 30 秒、体积上限 16MB）

```json
{
  "departments": [
    {
      "external_id": "D001",
      "parent_external_id": "",
      "name": "销售部",
      "leader_external_id": "U001",
      "sort_order": 1
    }
  ],
  "users": [
    {
      "external_id": "U001",
      "name": "张三",
      "mobile": "13800000000",
      "avatar": "https://your-cdn.example.com/avatar/U001.png",
      "department_ids": ["D001"],
      "manager_external_id": "U002",
      "role_codes": ["USER", "FINANCE_APPROVER"]
    }
  ]
}
```

| 对象 | 字段 | 必填 | 说明 |
| --- | --- | --- | --- |
| departments[] | external_id | 是 | 部门唯一 ID（你方系统的主键，稳定不变） |
| departments[] | parent_external_id | 否 | 上级部门 ID；根部门留空 |
| departments[] | name / sort_order | 是 / 否 | 部门名称 / 排序 |
| departments[] | leader_external_id | 否 | 部门负责人的用户 external_id |
| users[] | external_id | 是 | 用户唯一 ID；**也是免登短票里的 `sub`** |
| users[] | name | 是 | 姓名 |
| users[] | mobile / avatar | 否 | 手机号（用于认领 GFlow 已有账号）/ 头像 URL |
| users[] | department_ids | 否 | 所属部门列表，第一个为主部门；为空表示直属企业 |
| users[] | manager_external_id | 否 | 直属上级的用户 external_id（可空） |
| users[] | role_codes | 否 | 角色编码集合（字符串数组，可空）。缺省/`null` 沿用「同步账号默认角色」；空数组清空同步自建账号角色；非空为权威集合整体替换（先按下文「权限如何对接」在 GFlow 建好对应角色）。未知/停用/受保护编码跳过并计数告警；仅作用于同步自建账号，本地账号角色不改动 |

**同步行为**：

- 全量对账：新成员自动创建（可配置开关）、同步自建账号资料刷新、部门调整与人员调动生效；
- 角色对账：同步自建账号按快照 `role_codes` 整体替换角色（未提供时沿用「同步账号默认角色」）；同步记录展示「角色同步 / 角色未匹配」计数；
- 手机号匹配你方在 GFlow 已有的账号时只建立绑定，**不改动本地账号的资料与角色**；
- 快照中消失的同步自建账号会被**停用（不删除）**，历史审批记录保留；重新出现会自动恢复；
- 为你方每个用户建立身份绑定（provider=`generic`，external_id=你方用户 ID），免登时按 `sub` 自动对应。
- 可与 IM 同时启用：通用身份源与 IM 平台（三选一）互不排斥——人员按手机号合并到同一账号，部门树各自独立，「自有系统管组织、IM 管消息」是常见组合；

**注意事项**：

- 部门 `external_id` 需唯一；`department_ids` 引用了不存在的部门、父部门缺失、ID 重复时，整轮同步会失败且不写入任何数据（防止错挂组织）；
- 部门负责人 `leader_external_id` 必须是快照 `users[]` 中存在且已同步绑定的用户，否则该部门负责人不更新；直属上级 `manager_external_id` 仅对同步自建账号（`generic_` 前缀）对账，手机号匹配的本地账号资料与直属上级不触碰；
- `role_codes` 里的角色编码必须先按下文「权限如何对接」在 GFlow 角色管理建好（大小写敏感、首尾空白忽略）；未建好的编码会跳过不授予并在同步记录中计数；
- 令牌请使用 ≥32 位随机串并保密，GFlow 与你方快照接口之间使用 HTTPS；快照令牌持有者可为同步账号分配任意非受保护角色（能力等价于租户管理员），务必妥善保管。

### 2. 用户免登（SSO JWT 互信）

1. 你方生成 RSA 2048 密钥对，**私钥自留**，公钥 PEM 录入 GFlow 管理界面（系统管理 → 集成配置 → SSO JWT 互信）。
2. 用户已在你方系统登录后，你方后端为该用户签发短期 JWT：
   - 算法：`RS256`
   - `sub`：该用户的 `external_id`
   - `aud`：`gflow`
   - 有效期：**≤ 5 分钟**
3. 调换票接口：

```http
POST /api/v1/auth/exchange/trusted
Content-Type: application/json

{ "external_jwt": "<你方签发的JWT>" }
```

响应结构与登录接口一致，`data.token` 即该用户的 GFlow 登录态；用它调用 GFlow 的待办、详情、审批等接口，权限与该用户在 GFlow 的角色一致。快照同步建立的 `generic` 绑定会自动生效，无需手工建 `jwt-trust` 绑定。

4. 如需打开 GFlow 审批页面（跳转或 iframe 嵌入），用该 token 调 `POST /api/v1/auth/tickets` 为本人签发一次性入口链接（10 分钟有效）：

```json
{ "ticket": "...", "entryUrl": "http://<host>:8081/m/entry?ticket=...&target=<可选实例ID>", "expiresAt": "..." }
```

`entryUrl` 是普通的免登入口链接，**不强制 iframe 嵌套**：当前页 302 跳转、`window.location` / `window.open` 新窗口打开、或 `<iframe src>` 嵌入三种方式都走同一套免登流程，按需选择即可。移动设备自动落移动版，桌面端自动跳桌面版；`target` 传实例 ID 直达审批详情，留空进待办列表。入口链接一次性有效（10 分钟），请在用户点击 / 加载前即时签发。

```mermaid
sequenceDiagram
    participant U as 用户浏览器
    participant CRM as 你方系统后端（持 RS256 私钥）
    participant GF as GFlow
    U->>CRM: 在你方系统已登录，点「去审批 / 我的待办」
    CRM->>CRM: 为该用户签 JWT（sub=external_id, aud=gflow, exp≤5min）
    CRM->>GF: POST /api/v1/auth/exchange/trusted external_jwt
    GF->>GF: 公钥验签 → 绑定定位用户
    GF-->>CRM: 该用户 token（data.token）
    CRM->>GF: POST /api/v1/auth/tickets（Bearer 用户 token，target 可选）
    GF-->>CRM: ticket + entryUrl + expiresAt
    CRM-->>U: 302 / 新窗口打开 或 iframe src=entryUrl
    U->>GF: 打开 /m/entry?ticket=...
    GF->>GF: 一次性消费票据 → 建立登录态
    GF-->>U: 审批详情（target）或待办列表，移动 / 桌面自动分流
    U->>GF: 在该页面完成审批
```

> 参考实现（Java 目录快照服务端样例 + 签发短票 + 换票 + 发起 + 审批闭环 + Webhook 验签）：见产品仓库 `examples/java-demo`。

## 权限如何对接

- GFlow 使用**角色权限模型**：角色决定菜单/功能权限（如发起、审批、查询）。流程本身另有发起范围、审批人规则（可按角色、部门主管、指定成员配置）。
- **部门负责人 / 直属上级审批无需建角色**：审批人规则直接按同步回填的组织关系解析（`departments.leader_external_id` → 部门负责人、`users[].manager_external_id` → 直属上级），不依赖角色；同步自建账号默认挂内置「普通用户」角色（含审批中心基础权限：发起 / 待办 / 审批），开箱即可走这两类组织审批。
- **只有以下场景才需要建角色**：流程使用了「指定角色」审批节点（可改用部门负责人 / 直属上级）；需要按角色做菜单/接口最小权限隔离；或要按你方角色体系自动同步（`role_codes`）。此时在系统管理 → 角色管理建立对应 GFlow 角色（`code` 自定义，如 `FINANCE_APPROVER`）并勾选菜单/接口权限。
- **人员-角色关系可以随组织快照自动同步**：在快照 `users[]` 中提供 `role_codes`（GFlow 角色编码数组）：
  - 缺省 / `null`：沿用「同步账号默认角色」（建号或历史零角色自建账号补挂默认角色，已有角色不动）；
  - 非空数组：作为同步自建账号（用户名 `generic_` 前缀）的权威角色集合整体替换，增删均生效；
  - 空数组：清空该同步自建账号的角色，不兜底默认角色；
  - 未知/停用/受保护（`SUPER_ADMIN`/`ADMIN`）编码跳过不授予（fail-closed），计入同步记录「角色未匹配」；全部不可解析时回退默认角色；
  - 手机号匹配到的 GFlow 本地账号角色归管理员，同步永不触碰；管理员手工给同步自建账号配的角色会被下一轮同步按快照覆盖。
  - 如不使用快照角色同步，也可在管理界面手工维护角色，或由你方系统通过 GFlow 管理接口批量同步。
- **审批动作必须由实际审批人本人的身份发起**（认人不认系统）；无人值守的系统级调用（定时发起、查询、对账）另用 [API-Key](/guide/integration/api-integration#api-key-服务账号) 服务账号。
- GFlow 管理后台的权限仍由 GFlow 平台管理员 / 租户管理员管理。

## 接入步骤清单

1. 双方确认 GFlow 租户与服务地址，拿到租户管理员账号。
2. 你方实现组织人员快照接口（字段见上；至少提供部门、人员、部门负责人 `leader_external_id` 与直属上级 `manager_external_id`，按组织关系审批时无需 `role_codes`；可参考 `examples/java-demo` 的快照服务样例）。
3. GFlow 管理界面 → 系统管理 → 集成配置 → 通用身份源：填快照地址、令牌，保持「未匹配成员自动建号」开启与「同步账号默认角色＝普通用户」（仅在快照未提供 `role_codes` 时生效），点击「立即同步」，查看同步记录（绑定数 / 未匹配数 / 失败原因；提供 `role_codes` 时另显示角色同步 / 角色未匹配）。
4. （可选）需要按角色审批或按角色隔离权限时：在 GFlow 角色管理建好对应角色（`code` 与快照 `role_codes` 一致）并配置权限点。
5. 生成 RSA 密钥对：私钥留在你方密钥库，公钥录入「SSO JWT 互信」。
6. 你方后端接入换票接口（`POST /api/v1/auth/exchange/trusted`），以及可选的免登票据 / iframe 入口。
7. 联调验收：换票拿到 token → 查待办 → 发起审批 → 审批页免登打开 → 审批结果回写（Webhook，可选）。
8. 上线检查：HTTPS（若嵌入页面为 HTTPS，GFlow 也需 HTTPS 或由你方网关代理）；密钥/令牌放入密钥管理，不进前端代码。

## 常见问题

| 问题 | 说明 |
| --- | --- |
| 用户要先在 GFlow 有账号吗？ | 不需要。快照同步会自动建号/按手机号绑定，用户不用知道 GFlow 密码。若既未匹配到已有账号也未开启自动建号，该成员会显示在「未匹配」计数中。 |
| 已有 GFlow 本地账号的人怎么办？ | 按手机号自动匹配并建立绑定；本地账号的资料、角色不会被同步改动。 |
| 用户离职了怎么办？ | 快照中不再出现 → 下次同步自动停用（不删除），历史审批记录保留；重新出现自动恢复。 |
| 权限没生效？ | 检查该用户在 GFlow 是否已分配角色、角色是否配置了对应权限。 |
| 部门负责人 / 直属上级审批要配角色吗？ | 不需要。审批人按快照回填的 `leader_external_id` / `manager_external_id` 解析，同步账号默认挂「普通用户」角色即可发起与审批；只有「指定角色」审批节点或按角色隔离权限时才需建角色。 |
| 组织架构在客户内网，GFlow 访问不到快照地址？ | 私有化部署在同一内网时可直接访问；如为跨网 / SaaS 部署，请联系实施顾问确认接入方式。 |
| 嵌入页面的跨域问题？ | 浏览器跨域调用接口请走你方后端代理（BFF）；iframe 嵌入需保证 GFlow 与你方页面同为 HTTPS。 |
| 用户角色也要以我们系统为准怎么办？ | 支持：在快照 `users[].role_codes` 提供角色编码，同步时整体替换同步自建账号的角色（先在 GFlow 角色管理建好同 code 的角色并配权限点；两边权限模型不同，权限点映射需设计一次）。也可沿用管理界面维护或走 GFlow 管理接口同步。 |

## 参考资料

- 服务间 API 对接（认证、幂等发起、审批闭环、Webhook、Java 示例）：[外部系统对接指南](/guide/integration/api-integration)
- IM 工作通知与卡片免登：[IM 工作通知与卡片免登](/guide/features/im-notify)；电脑端扫码 / 自有系统 OAuth2 / SSO JWT 登录：[登录与单点登录](/guide/features/login)
- 字段级完整对接指南（`第三方系统集成指南.md`）与可运行样例（`examples/java-demo`）：见产品仓库
