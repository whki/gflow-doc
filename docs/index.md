---
layout: page
sidebar: false
aside: false
notice:
  version: v1.6.0
  date: 2026-12-30
  title: GFlow v1.6.0 发布
  items:
    - 流程统计：发起量、办结率、拒绝率、均办结时长与趋势、审批人分布一站查看
    - 限时审批提醒增强：到期前预警、每日定点提醒、按间隔重复提醒
    - 移动端补齐：表单支持字典与接口数据源，新增回退、减签、评论、唤醒、代审、重新发起
    - 发起草稿可再次编辑，撤回后无人经手的申请可删除；已办与抄送支持时间筛选
    - 体验优化：审批时间线标识加签与审批模式，「委派」更名「协办」；列表查询更快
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
