---
layout: page
sidebar: false
aside: false
notice:
  version: v1.6.0
  date: 2026-12-30
  title: GFlow v1.6.0 Released
  items:
    - Process statistics: initiation volume, completion rate, rejection rate, average completion time, trends and approver breakdown in one place
    - Stronger timeout reminders: warnings before the deadline, daily reminders at a fixed time, repeated reminders at an interval
    - Mobile catches up: dictionary and API data sources in forms, plus return, reduce-sign, comment, wake, proxy approval and resubmit
    - Drafts can be edited again and withdrawn requests nobody has handled can be deleted; done and CC lists support time filters
    - Experience upgrades: the approval timeline marks add-sign and approval mode, "delegate" is renamed "collaborate", lists load faster
  link: /en/changelog
  linkText: Full changelog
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
