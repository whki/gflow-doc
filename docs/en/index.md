---
layout: page
sidebar: false
aside: false
notice:
  version: v1.5.0
  date: 2026-12-20
  title: GFlow v1.5.0 Released
  items:
    - Return to initiator: a rejection (or AI refusal) can send the request back to the initiator — revise and resubmit or abandon, on desktop and mobile
    - Approver dedup: when the same approver shows up again, it auto-passes (per-process switch, off by default)
    - Process definition drafts: changes to published processes can be saved as drafts and take effect only on publish
    - Dameng DM8 database support: PostgreSQL / MySQL / DM8 ready out of the box
    - Experience upgrades: upcoming approval nodes visible ahead of time; form designer gains external data sources and input autocomplete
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
