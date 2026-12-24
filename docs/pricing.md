---
sidebar: false
aside: false
---

<script setup>
// SealStamp 已在主题中全局注册
</script>

<div class="pricing-hero">
  <div class="pricing-title">
    <h1>开源免费，商用明码</h1>
    <div class="pricing-seal"><SealStamp :size="76" /></div>
  </div>
  <div class="pricing-body">
    <p>极风工作流平台：一次性买断、源码交付——审批工作平台 + 规则编排平台 + 智能体平台，一套顶三套。</p>
    <div class="pricing-tiers">
      <div class="tier-row">
        <span class="tier-name">标准版</span>
        <span class="tier-price"><s class="price-was">原价 ¥ 15,000</s><b class="price-now">限时 5 折 ¥ 7,500</b></span>
        <span class="tier-desc">永久授权 + 1 年更新</span>
      </div>
      <div class="tier-row">
        <span class="tier-name">尊享版</span>
        <span class="tier-price"><s class="price-was">原价 ¥ 25,000</s><b class="price-now">限时 5 折 ¥ 12,500</b></span>
        <span class="tier-desc">永久授权 + <b>永久更新</b> + VIP 服务（专属支持与优先响应）</span>
      </div>
    </div>
    <p>GFlow Engine 引擎永久开源（Apache-2.0）——没有年费、没有按人数计费、没有功能黑箱、没有授权验证服务器。</p>
  </div>
</div>

<div class="pricing-table-wrap">

<table class="price-table">
  <thead>
    <tr>
      <th style="width:46%">能力</th>
      <th style="width:27%">开源版 GFlow Engine</th>
      <th style="width:27%" class="col-paid">商业版 GFlow Platform<span class="pt-tag">推荐</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td colspan="3" class="price-section-title">审批内核（两版相同）</td></tr>
    <tr><td>或签 / 会签 / 顺序审批 / 票签（过半 · 比例 · 票数）</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>加签 / 减签 / 转办 / 委托 / 签收抢单</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>退回上一节点 / 退回发起人 / 撤回 / 挂起恢复 / 超时催办 / 抄送</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>条件 / 并行 / 包容分支（switch · fork · join · inclusive）</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>子流程 / 服务任务 / HTTP 调用 / 延迟等待 / aiAgent 节点</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>流程定义版本化 / 多租户 / REST API · Go API</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td colspan="3" class="price-section-title">四大自研设计器 / 智能体（商业版独有）</td></tr>
    <tr><td>流程设计器</td><td class="pt-no">✗ 手写流程 DSL</td><td class="pt-yes">✓ 树形可视化编排</td></tr>
    <tr><td>表单设计器</td><td class="pt-no">✗ 自行实现</td><td class="pt-yes">✓ gform-designer + 模板库</td></tr>
    <tr><td>规则链设计器</td><td class="pt-no">✗ 手写规则链 JSON</td><td class="pt-yes">✓ 可视化编排自动化规则链</td></tr>
    <tr><td>智能体（AI 审批）</td><td class="pt-no">✗ 自行实现</td><td class="pt-yes">✓ 模型 / 智能体 / 技能管理</td></tr>
    <tr><td colspan="3" class="price-section-title">产品化能力（商业版独有）</td></tr>
    <tr><td>前端应用</td><td class="pt-no">✗ 自行开发</td><td class="pt-yes">✓ 发起/待办/已办/抄送/审批统计/跟踪</td></tr>
    <tr><td><a href="/guide/features/form-data-stats">表单数据统计</a></td><td class="pt-no">✗ 自行开发报表</td><td class="pt-yes">✓ 零配置看板 · 数字合计/选项占比 · 按部门/发起人/月份透视 · 导出统计报告</td></tr>
    <tr><td>自动化编排界面</td><td class="pt-no">✗ 自行实现</td><td class="pt-yes">✓ 触发器 + HTTP/服务任务配置</td></tr>
    <tr><td>组织架构 / 用户 / 角色 / 岗位</td><td class="pt-no">✗ 自行实现 IdentityService</td><td class="pt-yes">✓ 完整后台</td></tr>
    <tr><td>监控 / 通知 / 操作审计</td><td class="pt-no">✗ 监听器回调自建</td><td class="pt-yes">✓ 内置</td></tr>
    <tr><td>IM 工作通知(钉钉 / 企业微信 / 飞书)</td><td class="pt-no">✗ 三套协议自行对接</td><td class="pt-yes">✓ 待办定向到人 · 点卡片免登即批 · 通讯录同步自动绑定</td></tr>
    <tr><td>多实例集群部署</td><td class="pt-no">✗ 锁 / 救援原语内嵌，编排自建</td><td class="pt-yes">✓ 双实例 active-active · 选主 / 自动救援 / 配置热生效</td></tr>
    <tr><td colspan="3" class="price-section-title">交付与服务</td></tr>
    <tr><td>许可证</td><td>Apache-2.0</td><td>商业授权（一次性）</td></tr>
    <tr><td>交付物</td><td>开源仓库</td><td>服务端 + 前端全部源码</td></tr>
    <tr><td>代码限制</td><td>无</td><td>无加密 / 无混淆 / 无验证服务器</td></tr>
    <tr><td>二次开发</td><td class="pt-no">✗ 引擎层可嵌入，界面自己写</td><td class="pt-yes">✓ 四仓全源码 · 分层清晰 · Swagger 接口文档随包</td></tr>
    <tr><td>交付文档</td><td>文档站 + 仓库 README</td><td class="pt-yes">✓ 用户手册 · 规格说明书 · 功能清单 · 部署运维 · 培训 · 二次开发手册</td></tr>
    <tr><td>技术支持</td><td>社区 Issue</td><td>一年远程支持起 · 尊享版享 VIP 服务</td></tr>
    <tr><td>价格</td><td><b>¥ 0</b></td><td class="col-paid"><b>¥ 7,500 起</b><span class="pt-tag">两档任选</span></td></tr>
  </tbody>
</table>

<div class="tier-table-wrap">

<table class="price-table">
  <thead>
    <tr>
      <th style="width:36%">商业版两档 · 一次买断</th>
      <th style="width:32%">标准版</th>
      <th style="width:32%" class="col-paid">尊享版<span class="pt-tag">推荐</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>价格</td><td><s class="pt-was">¥ 15,000</s> <b>¥ 7,500</b><span class="pt-tag">限时 5 折</span></td><td class="col-paid"><s class="pt-was">¥ 25,000</s> <b>¥ 12,500</b><span class="pt-tag">限时 5 折</span></td></tr>
    <tr><td>授权</td><td class="pt-yes">✓ 永久授权 · 不限人数 / 实例</td><td class="pt-yes">✓ 永久授权 · 不限人数 / 实例</td></tr>
    <tr><td>版本更新</td><td>12 个月免费更新</td><td class="pt-yes">✓ <b>永久免费更新</b></td></tr>
    <tr><td>技术支持</td><td>一年远程支持 · 工单响应</td><td class="pt-yes">✓ <b>VIP 服务</b> · 专属支持群 · 优先响应</td></tr>
    <tr><td>源码交付</td><td class="pt-yes">✓ 服务端 + 前端全源码</td><td class="pt-yes">✓ 服务端 + 前端全源码</td></tr>
  </tbody>
</table>

</div>

<div class="price-actions">
  <a class="gf-btn gf-btn-primary" href="http://8.134.32.225:8081" target="_blank" rel="noopener">先逛演示环境 →</a>
  <a class="gf-btn gf-btn-ghost ghost-light" href="https://gitee.com/rulego/gflow-engine" target="_blank" rel="noopener">Gitee 获取源码</a>
</div>

</div>

## 常见问题

**Q：开源版能直接用吗？**

能。引擎、REST API、全部审批语义都开源。但你需要按 [DSL 规范](/guide/dsl)手写流程 JSON、自己实现 `IdentityService` 和前端页面——适合已有系统只想加审批能力的团队。

**Q：¥7,500 之后还有费用吗？**

没有。一次性买断。标准版含 12 个月更新与一年远程支持，第二年起可自愿续保获取新版本优先支持；尊享版（¥12,500）含永久更新与 VIP 服务，之后同样没有任何费用。无论哪档、是否续保，已交付的代码永久是你的。

**Q：限时 5 折持续到什么时候？**

折扣结束后恢复原价（标准版 ¥ 15,000 / 尊享版 ¥ 25,000）。折扣期内完成购买即按折扣价一次性买断，已交付的授权与源码不受调价影响。

**Q：代码更新权限是怎样的？**

引擎（GFlow Engine）开源，代码永久免费更新。商业版分两档：标准版购买后 12 个月内的平台版本更新免费获取（新功能 + 缺陷修复，同步开源引擎升级），到期后可自愿续费继续获取；尊享版永久免费获取平台版本更新。无论哪档、是否续费，已交付的代码永久归你、照常运行——最坏情况只是不再收到平台新版本，而不是系统停用。

**Q：标准版和尊享版怎么选？**

两档都是永久授权，系统永久可用；功能完全相同，差别只在更新权与服务——不会买了标准版就少功能。想先用起来、预算优先，选标准版：含 12 个月更新，一年后想继续拿到新功能，自愿续费即可；不想再操心续费、希望一直免费拿到新版本，再加专属支持与优先响应，选尊享版。

**Q：授权按什么计？服务器台数？用户数？**

都不按。一次授权，内部任意部署，不限实例数、不限用户数。

**Q：员工都在钉钉 / 企业微信 / 飞书上办公，审批能直接推进 IM 吗？**

能，这正是商业版的核心能力之一。内置三家的工作通知定向推送：待办实时到人，卡片免登直达单据，手机上点开就能批；通讯录同步自动完成账号绑定，管理页录入凭证即生效。不按人数加钱——全员推送不另收费。

**Q：审批数据会流经钉钉 / 企微 / 飞书的服务器吗？**

不会留在那里。IM 只收到一张通知卡片（标题 + 去处理链接），金额、事由等业务摘要默认不出 IM；单据、附件与审批审计全部留在你自建的 gflow 服务器上，完全私有化部署。

**Q：信创 / 国产化环境支持吗？**

支持。Go 单二进制无 JVM 依赖，提供 linux-amd64 与 linux-arm64 两类二进制；数据库内置达梦 DM8 方言，与 PostgreSQL / MySQL 同级开箱即用。麒麟软件公司是 GFlow 的客户，数据库采用达梦 DM8。

**Q：拿到的源码可以改吗？**

可以。改界面、改流程、改引擎都行——无加密、无混淆、无运行时授权校验，供应商消失系统照跑。怎么下手见[基于 GFlow 二次开发](/guide/introduction/secondary-development)。

**Q：我们有开发团队，为什么不自己写，或者直接让 AI 生成？**

可以写，但贵的是 Demo 之后的那一段：会签里加减签后票数怎么算、退回到三个节点之前旧票怎么处理、两个副本同时驱动一张单谁算数、账号停用后登录态还能活多久——这些只有上线后才会遇到，每一条都要在生产环境里排查。GFlow 把这一段走完了，而且全部记在[更新日志](/changelog)里，每一版都写着修了什么。算下来，把按月计的人力投入换成 ¥7,500 的一次买断，换来的是 117 项功能、四个设计器、桌面端加移动端和全部源码。AI 编码助手照样用——在成品上写增量，又快又准。详见[基于 GFlow 二次开发](/guide/introduction/secondary-development)。

**Q：二次开发从哪里下手？**

先逛[演示环境](http://8.134.32.225:8081)（`admin / admin123`），把定制需求在成品上对一遍：多数定制不用改源码，流程、表单、规则链、智能体四个设计器在界面上配。要对接自己的系统，用 REST API、Webhook、JWT 互信或 `httpCall` 节点。确实要改源码时，[《二次开发手册》](/guide/introduction/customization-manual)写明了四仓结构、加接口五步、加页面三步和数据库变更纪律，接口文档（Swagger）随包。

**Q：源码可以分发给客户或第三方吗？**

不可以。商业授权仅限购买方自身使用，源码不得对外分发。对外提供服务（SaaS、内部部署）完全不受影响——只要不把源码交付给你的客户。注意：若 A 购买后将源码分发给 B，则 B 也需要单独获得我们的授权。

**Q：能开发票吗？对公转账吗？**

可以，联系商务获取报价单与合同。

**Q：引擎以后升级，商业版跟得上吗？**

GFlow Platform 与 GFlow Engine 同内核演进，商业授权含引擎更新同步。

## 联系商务

- **演示环境**：<http://8.134.32.225:8081>（admin / admin123）
- **QQ**：[2215016127](tencent://message/?uin=2215016127&Site=&Menu=yes)
- **微信**：`rulegoteam`
- **邮箱**：[rulego@outlook.com](mailto:rulego@outlook.com)
- **Gitee**：[rulego/gflow-engine](https://gitee.com/rulego/gflow-engine)

> 添加烦请注明来意（GFlow 商业版采购 / 授权咨询）。

<style scoped>
/* 收紧 VitePress 内容容器的顶部内边距，页头印章与导航栏之间不留大段空白：
   内层 .container 之外，.VPDoc 自身还有 48px 顶部 padding，同样要覆盖 */
:global(.VPContent .container:has(.pricing-hero)) {
  padding-top: 8px;
}

:global(.VPDoc:has(.pricing-hero)) {
  padding-top: 12px;
}

/* VitePress 对无侧栏页面默认 .container 1104px / .content 784px，
   会把对比表压到 744px 导致大量换行，这里放开到与表格同宽 */
:global(.VPDoc:has(.pricing-hero) .container) {
  max-width: 1280px !important;
}

:global(.VPDoc:has(.pricing-hero) .content) {
  max-width: 100% !important;
}

.pricing-hero {
  text-align: center;
  padding: 4px 20px 0;
}

.pricing-hero h1 {
  font-family: var(--gf-serif);
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 900;
  margin: 6px 0 12px;
}

/* 印章贴在标题右上角，不单独占一行 */
.pricing-title {
  position: relative;
  display: inline-block;
}

.pricing-seal {
  position: absolute;
  top: -22px;
  right: -92px;
  opacity: 0.9;
}

@media (max-width: 820px) {
  .pricing-seal {
    display: none;
  }
}

.pricing-hero p {
  font-size: 15.5px;
  line-height: 1.9;
  opacity: 0.72;
  margin: 0 auto 8px;
  max-width: 860px;
}

/* 标题居中、正文块左对齐：三件事各占一行（交付形态 / 两档价 / 开源引擎），一眼扫清 */
.pricing-body {
  max-width: 780px;
  margin: 2px auto 0;
  text-align: left;
}

.pricing-tiers {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 10px 0 12px;
}

.tier-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  padding: 10px 18px;
  border: 1px solid var(--gf-line);
  border-radius: 8px;
  background: #fffdf9;
}

.tier-name {
  font-family: var(--gf-serif);
  font-weight: 700;
  font-size: 16.5px;
  min-width: 68px;
}

.tier-price {
  white-space: nowrap;
}

.tier-price .price-was {
  margin-right: 8px;
}

.tier-desc {
  font-size: 13.5px;
  opacity: 0.72;
}

html.dark .tier-row {
  border-color: rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.025);
}

html.dark .price-now {
  color: #e0685f;
}

/* hero 划线原价 + 折扣价（折扣价提亮、加深，跳出段落灰） */
.price-was {
  color: #8a8577;
}

.price-now {
  color: var(--gf-seal);
  font-size: 17px;
}

/* 对比表价格行：原价划线弱化，折扣价保持加粗印章红 */
.pt-was {
  font-weight: 400;
  color: #8a8577;
  text-decoration-thickness: 1.5px;
  text-decoration-color: rgba(194, 55, 47, 0.55);
}

/* 对比表主体：拉宽到与视口协调的宽度，单元格不换行、压低总高 */
.pricing-table-wrap {
  max-width: 1240px;
  margin: 32px auto 56px;
  padding: 0 20px;
  overflow-x: auto;
}

/* 两档价目表紧跟对比表之后，拉开间距 */
.tier-table-wrap {
  margin-top: 44px;
}

.price-actions {
  margin-top: 28px;
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

:global(h2) {
  font-family: var(--gf-serif);
}
</style>
