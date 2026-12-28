# 基于 GFlow 二次开发

<div class="lead">
与其花几个月从零写一套审批系统，不如拿走一套开箱即用的成品——部署就能用，想定制再定制。这一页按你关心的顺序讲：拿到手是什么、省了什么、值不值、怎么定制、怎么开始。
</div>

## 先说结论

- **开箱即用。** 部署好就是一个能登录、能发起、能审批的完整平台，不写代码也能当天用起来。
- **想定制时改得动。** 多数定制在界面上配一配就完成；要写代码有详细的对接文档；要改源码，全部源码都在你手里。
- **比从零写省得多。** Demo 很快，但从 Demo 到能上线的那段路最难走——这段 GFlow 已经走完了。
- **¥7,500 一次买断。** 没有年费，不按人数收费，代码交付后永久是你的。

## 拿到手是什么

一个完整的审批平台，不是框架，也不是半成品。

| 你能直接用的 | 说明 |
| --- | --- |
| 发起与审批 | 电脑端 + 手机端，待办、已办、抄送、我发起的集中处理 |
| 流程设计器 | 拖拽配流程：审批人、条件分支、会签规则，业务管理员自己就能配 |
| 表单设计器 | 拖拽做表单，带模板库，字段权限跟着节点走 |
| 组织与权限 | 部门、角色、岗位、多租户，按钮级权限 |
| 通知 | 钉钉 / 企微 / 飞书直接推到人，点卡片免登即批 |
| 统计 | 选一个流程，自动生成统计看板，一键导出 |

共 117 项功能，每一项都列在《功能清单》里，可以直接当验收清单用。

## 算一笔账

| | 从零开发（含让 AI 生成） | 基于 GFlow |
| --- | --- | --- |
| 第 1 天 | 一个能跑通的 Demo | 一个能登录使用的完整平台 |
| 上线前 | 117 项功能、四个设计器、手机端、三家 IM 对接，逐项补齐 | 对照需求配流程、调权限，接上自己的系统 |
| 上线后 | 边界问题陆续冒出来，逐个排查 | 这些问题 GFlow 已经处理过 |
| 费用 | 人力 × 月数 | ¥7,500 一次买断（限时 5 折，原价 ¥15,000） |

## 为什么不从零写

写一个「发起 → 审批 → 通过」，一个下午就够，AI 还能更快。难的是上线之后。举个例子：

| 上线后才会遇到的事 | GFlow 的处理 |
| --- | --- |
| 审批中途加签进来的人，打开审批页 | 表单是完整的，不会是空的 |
| 会签节点减签与表决分母 | 流程配置审批人不可被参与人减掉，加签人只能移除自己加签的未办任务，不会把会签减成单人通过或减到卡死 |
| 退回到前面某个节点重审 | 之前投的票作废并留痕，不会重复计票 |
| 多台服务器部署，同一张单被处理两次 | 只处理一次，不会重复入账 |
| 服务器在不同时区 | 审批时间不会差 8 小时 |
| 系统连续运行几个月后，老单办结 | 不会因为计时溢出而报错 |
| 员工离职，账号停用 | 他的登录立即失效 |
| 表单里复制粘贴了一个字段 | 填一处不会全表跟着变 |

这些事没写进任何需求文档，只有上线后才会遇到。从零写，意味着这张表要你自己重新经历一遍。

## 想定制，从哪下手

由浅入深，够用就好：

| 想做什么 | 怎么做 | 谁来做 |
| --- | --- | --- |
| 新流程、新表单、改审批规则、加字段权限、配通知 | 在设计器里拖拽配置，不写代码 | 业务管理员 |
| 审批通过后回写业务系统；自己的系统发起审批；沿用自有账号或表单 | 调 REST API、收 Webhook、JWT 互信，或用 httpCall 节点，有详细的[对接文档](/guide/integration/api-integration) | 后端开发 |
| 加全新的业务页面；深度改界面；接新的数据库 | 改源码：四个仓库全源码，加接口五步、加页面三步 | 开发团队 |

## 引擎扩展点

引擎核心不绑定任何产品概念；GFlow Platform 通过扩展契约层注入实现，二次开发也可以按需替换：

| 类别 | 扩展点 | 用途 |
| --- | --- | --- |
| 身份与组织 | `IdentityService` 及可选扩展接口（租户归属、租户管理员、启用用户校验、直属上级、一级部门负责人、部门负责人层级） | 按角色/部门/部门负责人/直属上级/连续多级解析审批人 |
| 表单与附件 | `FormPolicy`、`AttachmentPolicy`、`FormSchemaResolver`、`AttachmentResolver` | 字段权限、填写人、数值归一、动作开关、附件策略与解析 |
| 流程与选人 | `ApproverResolver`、`AssigneeRedirectResolver`、`RuleChainExecutor` | 自定义审批人类型、指派期改投、规则链/智能体执行桥接 |
| 基础设施 | `DialectProvider`、`Locker`、`IDGenerator`、`Stores` | 自定义数据库方言、分布式锁、ID 生成、DAO 装饰 |
| 事件与切面 | 任务/抄送事件监听、事务内事件监听、`ActionInterceptor`、超时动作、挂起节点类型、节点监听器 | 通知、审计、outbox、风控拦截与自定义节点行为 |
| 国际化与观测 | `MessageCatalog`、`LocaleProvider`、`Clock`、`MetricsListener` | 文案/语言/时区，以及实例事务、门闩、引擎池与驱动指标 |

完整接口签名、调用时机与事务内约束以 GFlow Engine 仓库 `docs/extending.md` 为准；未注入的扩展回落默认实现或 Noop，不影响既有行为。

## 交付包里有什么

- **全部源码**：后端、引擎、管理端 + 手机端、规则链编辑器，四个仓库
- **七份文档**：用户操作手册、软件规格说明书、功能清单、部署运维手册、使用培训、源码交付说明、二次开发手册
- **对接文档**：认证方式、幂等发起、审批闭环、Webhook 推送、生成客户端代码，附可运行的 Java 示例
- **接口文档（Swagger）**：内置在软件里，打开就能在线调试

想看代码结构、怎么加接口加页面、数据库怎么升级、怎么让 AI 在成品上写代码：见[二次开发手册](/guide/introduction/customization-manual)。

## 两种情况请先看清楚

- **只想给现有系统加一个审批环节，不需要界面。** 用开源版 GFlow Engine 就够了：一个 Go 库加 7 张表，免费，见[快速开始](/guide/getting-started/quickstart)。
- **必须用 BPMN 2.0 标准、与已有的 BPM 系统互通。** GFlow 用 JSON 描述流程，不解析 BPMN XML，见[与其他方案对比](/guide/introduction/comparison)。

授权范围（源码能否分发、能否交付给客户）以[价格页](/pricing)的授权说明为准。

## 怎么开始

<div class="start-box">
  <ol class="start-steps">
    <li><strong>逛演示环境。</strong><a href="http://8.134.32.225:8081" target="_blank" rel="noopener">8.134.32.225:8081</a>，账号 <code>admin / admin123</code>——就是你拿到手的那套东西，从配流程到审批走一遍。</li>
    <li><strong>对一遍需求。</strong>把你的需求在演示环境里试一遍，看看哪些是现成的。</li>
    <li><strong>联系商务。</strong>报价、合同、发票、对公转账都可以：微信 <code>rulegoteam</code> · 邮箱 <a href="mailto:rulego@outlook.com">rulego@outlook.com</a>。</li>
  </ol>
  <div class="start-actions">
    <a class="gf-btn gf-btn-primary" href="http://8.134.32.225:8081" target="_blank" rel="noopener">进入在线演示 →</a>
    <a class="gf-btn gf-btn-ghost ghost-light" href="/pricing">价格与授权</a>
  </div>
</div>

<style scoped>
.start-box {
  border: 1.5px solid rgba(0, 168, 107, 0.5);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(0, 168, 107, 0.07), rgba(0, 168, 107, 0.015));
  padding: 22px 26px;
  margin: 8px 0 8px;
}

.start-steps {
  margin: 0;
  padding-left: 22px;
}

.start-steps li {
  margin: 8px 0;
  line-height: 1.85;
}

.start-steps strong {
  margin-right: 4px;
}

.start-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 18px;
}
</style>
