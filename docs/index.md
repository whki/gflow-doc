---
layout: page
sidebar: false
aside: false
notice:
  version: v1.5.0
  date: 2026-12-20
  title: GFlow v1.5.0 发布
  items:
    - 退回发起人：审批驳回或智能体拒绝可退回发起人，修改表单后重新提交或放弃，桌面端与移动端同步
    - 审批人去重：同一审批人重复出现自动通过，流程级开关默认关闭
    - 流程定义草稿：已发布流程的修改可存草稿，发布才生效，线上运行版本不受影响
    - 达梦 DM8 数据库适配：PostgreSQL / MySQL / 达梦三库开箱即用
    - 体验升级：审批时间线后续节点提前可见、退回重审按顺序重排；表单设计器支持外部数据源与输入联想
  link: /changelog
  linkText: 查看完整更新日志
---

<script setup>
import { onMounted } from 'vue'
</script>

<HomeHero />
<HomeDemo />
<HomeRepos />
<HomeCapabilities />
<HomeProducts />
<HomePreview />
<HomeShots />
<HomeDataModel />
<HomeArchitecture />
<HomeQuickstart />
<HomeBuild />
<HomePricingTeaser />
<HomeCta />

<style scoped>
:global(.main .container) {
  max-width: 100%;
  padding: 0;
  margin: 0;
}

:global(.content) {
  padding: 0 !important;
  padding-bottom: 0 !important;
}

:global(.content-container) {
  max-width: 100% !important;
}
</style>
