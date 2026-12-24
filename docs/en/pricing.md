---
sidebar: false
aside: false
---

<script setup>
// SealStamp is registered globally in the theme
</script>

<div class="pricing-hero">
  <div class="pricing-title">
    <h1>Open Source Is Free, Commercial Pricing Is Clear</h1>
    <div class="pricing-seal"><SealStamp :size="76" /></div>
  </div>
  <div class="pricing-body">
    <p>The GFlow Workflow Platform: one-time buyout, full source code delivered — approval platform + rule orchestration platform + AI agent platform, three platforms in one.</p>
    <div class="pricing-tiers">
      <div class="tier-row">
        <span class="tier-name">Standard</span>
        <span class="tier-price"><s class="price-was">¥15,000</s><b class="price-now">50% off at ¥7,500</b></span>
        <span class="tier-desc">permanent license + 1 year of updates</span>
      </div>
      <div class="tier-row">
        <span class="tier-name">Premium</span>
        <span class="tier-price"><s class="price-was">¥25,000</s><b class="price-now">50% off at ¥12,500</b></span>
        <span class="tier-desc">permanent license + <b>lifetime updates</b> + VIP service (dedicated support &amp; priority response)</span>
      </div>
    </div>
    <p>The GFlow Engine is open source forever (Apache-2.0) — no annual fees, no per-seat billing, no feature black boxes, no license verification server.</p>
  </div>
</div>

<div class="pricing-table-wrap">

<table class="price-table">
  <thead>
    <tr>
      <th style="width:46%">Capability</th>
      <th style="width:27%">Open Source GFlow Engine</th>
      <th style="width:27%" class="col-paid">Commercial GFlow Platform<span class="pt-tag">Recommended</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td colspan="3" class="price-section-title">Approval core (identical in both editions)</td></tr>
    <tr><td>OR-sign / countersign / sequential approval / vote (majority · percentage · vote count)</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>Add-sign / remove-sign / transfer / delegate / claim & grab</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>Return to previous node / return to initiator / withdraw / suspend & resume / timeout reminders / CC</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>Conditional / parallel / inclusive branches (switch · fork · join · inclusive)</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>Subprocesses / service tasks / HTTP calls / delay-wait / aiAgent nodes</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td>Process definition versioning / multi-tenant / REST API · Go API</td><td class="pt-yes">✓</td><td class="pt-yes">✓</td></tr>
    <tr><td colspan="3" class="price-section-title">Four in-house designers / AI agents (commercial edition only)</td></tr>
    <tr><td>Process Designer</td><td class="pt-no">✗ hand-write process DSL</td><td class="pt-yes">✓ Tree-style visual orchestration</td></tr>
    <tr><td>Form Designer</td><td class="pt-no">✗ implement it yourself</td><td class="pt-yes">✓ gform-designer + template library</td></tr>
    <tr><td>Rule Chain Designer</td><td class="pt-no">✗ hand-write rule chain JSON</td><td class="pt-yes">✓ visually orchestrate automation rule chains</td></tr>
    <tr><td>AI Agent (AI approval)</td><td class="pt-no">✗ implement it yourself</td><td class="pt-yes">✓ model / agent / skill management</td></tr>
    <tr><td colspan="3" class="price-section-title">Product-grade capabilities (commercial edition only)</td></tr>
    <tr><td>Frontend app</td><td class="pt-no">✗ build your own</td><td class="pt-yes">✓ initiate / todo / done / CC / approval stats / tracking</td></tr>
    <tr><td><a href="/en/guide/features/form-data-stats">Form data statistics</a></td><td class="pt-no">✗ build your own reports</td><td class="pt-yes">✓ zero-config dashboards · numeric sums / option distributions · pivots by department, submitter, month · report export</td></tr>
    <tr><td>Automation orchestration UI</td><td class="pt-no">✗ implement it yourself</td><td class="pt-yes">✓ triggers + HTTP / service task configuration</td></tr>
    <tr><td>Organization / users / roles / positions</td><td class="pt-no">✗ implement IdentityService yourself</td><td class="pt-yes">✓ full admin backend</td></tr>
    <tr><td>Monitoring / notifications / operation audit</td><td class="pt-no">✗ build your own from listener callbacks</td><td class="pt-yes">✓ built in</td></tr>
    <tr><td>IM work notifications (DingTalk / WeCom / Feishu)</td><td class="pt-no">✗ three protocols, self-integrated</td><td class="pt-yes">✓ to-dos pushed to the person · tap the card, approve login-free · directory sync auto-binding</td></tr>
    <tr><td>Multi-instance cluster deployment</td><td class="pt-no">✗ lock / rescue primitives built in, wiring is yours</td><td class="pt-yes">✓ dual-instance active-active · leader election / auto rescue / hot config reload</td></tr>
    <tr><td colspan="3" class="price-section-title">Delivery & services</td></tr>
    <tr><td>License</td><td>Apache-2.0</td><td>Commercial license (one-time)</td></tr>
    <tr><td>Deliverables</td><td>Open source repository</td><td>Full source code for server + frontend</td></tr>
    <tr><td>Code restrictions</td><td>None</td><td>No encryption / no obfuscation / no verification server</td></tr>
    <tr><td>Secondary development</td><td class="pt-no">✗ engine embeds, UI is yours to build</td><td class="pt-yes">✓ Full source, four repositories · clean layering · Swagger API docs in the box</td></tr>
    <tr><td>Documentation</td><td>Docs site + repository README</td><td class="pt-yes">✓ User manual · spec · feature list · deployment &amp; ops · training · customization manual</td></tr>
    <tr><td>Technical support</td><td>Community issues</td><td>One year of remote support and up · VIP service on Premium</td></tr>
    <tr><td>Price</td><td><b>¥ 0</b></td><td class="col-paid"><b>From ¥ 7,500</b><span class="pt-tag">Two editions</span></td></tr>
  </tbody>
</table>

<div class="tier-table-wrap">

<table class="price-table">
  <thead>
    <tr>
      <th style="width:36%">Commercial editions · one-time buyout</th>
      <th style="width:32%">Standard</th>
      <th style="width:32%" class="col-paid">Premium<span class="pt-tag">Recommended</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Price</td><td><s class="pt-was">¥ 15,000</s> <b>¥ 7,500</b><span class="pt-tag">50% OFF</span></td><td class="col-paid"><s class="pt-was">¥ 25,000</s> <b>¥ 12,500</b><span class="pt-tag">50% OFF</span></td></tr>
    <tr><td>License</td><td class="pt-yes">✓ Permanent · unlimited users / instances</td><td class="pt-yes">✓ Permanent · unlimited users / instances</td></tr>
    <tr><td>Version updates</td><td>12 months of free updates</td><td class="pt-yes">✓ <b>Lifetime free updates</b></td></tr>
    <tr><td>Technical support</td><td>One year remote support · ticket-based response</td><td class="pt-yes">✓ <b>VIP service</b> · dedicated support group · priority response</td></tr>
    <tr><td>Source code</td><td class="pt-yes">✓ Full server + frontend source</td><td class="pt-yes">✓ Full server + frontend source</td></tr>
  </tbody>
</table>

</div>

<div class="price-actions">
  <a class="gf-btn gf-btn-primary" href="http://8.134.32.225:8081" target="_blank" rel="noopener">Explore the live demo →</a>
  <a class="gf-btn gf-btn-ghost ghost-light" href="https://gitee.com/rulego/gflow-engine" target="_blank" rel="noopener">Get the source on Gitee</a>
</div>

</div>

## Frequently Asked Questions

**Q: Can I use the open source edition directly?**

Yes. The engine, the REST API, and the full set of approval semantics are all open source. However, you need to hand-write your process JSON following the [DSL specification](/en/guide/dsl) and implement `IdentityService` and the frontend pages yourself — a good fit for teams that already have a system and only want to add approval capabilities.

**Q: Are there any further costs beyond ¥7,500?**

No. It is a one-time buyout. The Standard edition includes 12 months of updates and one year of remote support; from the second year onward you can optionally renew maintenance for priority support on new versions. The Premium edition (¥12,500) includes lifetime updates and VIP service, with no further costs either. Whichever edition you pick, and whether or not you renew, the delivered code is yours forever.

**Q: How long does the 50% off discount last?**

Prices return to the regular rates (Standard ¥15,000 / Premium ¥25,000) when the promotion ends. Purchases completed during the promotion are locked in at the discounted one-time buyout price — delivered licenses and source code are never affected by future price changes.

**Q: How do code update rights work?**

The engine (GFlow Engine) is open source, with free code updates forever. For the commercial edition there are two tiers: with Standard, platform versions released within 12 months of purchase are free to obtain (new features + bug fixes, in sync with open source engine upgrades), and you can optionally renew to keep receiving them; with Premium, platform version updates are free forever. Whichever tier you choose, and whether or not you renew, the delivered code remains yours forever and keeps running as usual — the worst case is that you stop receiving new platform versions, never that the system stops working.

**Q: Standard or Premium — which should I choose?**

Both editions come with a permanent license — the system keeps running forever — and they are functionally identical, differing only in update rights and service, so Standard never means fewer features. Choose Standard to get started first: it includes 12 months of updates, and if you still want new features after that, simply renew; choose Premium if you would rather keep receiving new versions forever with no renewal to think about, plus dedicated support with priority response.

**Q: How is the license counted? By number of servers? By users?**

Neither. One license covers any internal deployment, with no limit on instances and no limit on users.

**Q: My staff all work in DingTalk / WeCom / Feishu — can approvals be pushed straight into the IM?**

Yes — that is a core commercial-edition capability. Built-in targeted work notifications for all three platforms: to-dos reach the assignee in real time, cards open the form login-free, approvals happen right on the phone. Directory sync binds accounts automatically, and credentials entered in the admin page take effect immediately. No per-seat charges — pushing to everyone costs nothing extra.

**Q: Do approval data pass through DingTalk / WeCom / Feishu servers?**

Nothing stays there. The IM side only receives a notification card (title + action link); amounts, reasons and other business details stay inside by default. Documents, attachments and audit trails remain entirely on your self-hosted gflow servers — fully private deployment.

**Q: Do you support Xinchuang (domestic / localized IT) environments?**

Yes. The engine is a single Go binary with no JVM dependency, and both linux-amd64 and linux-arm64 binaries are provided. Dameng DM8 is a built-in dialect that works out of the box alongside PostgreSQL / MySQL.

**Q: Can I modify the source code I receive?**

Yes. Modify the UI, the processes, even the engine — no encryption, no obfuscation, no runtime license checks. Even if the vendor disappears, the system keeps running. Where to start is covered in [Build on GFlow: Secondary Development](/en/guide/introduction/secondary-development).

**Q: We have developers — why not build it ourselves, or just have AI generate it?**

You can, but the expensive part is everything after the demo: how votes are recounted after add-sign or remove-sign on a countersign node, what happens to old votes when a request returns three nodes back, which replica wins when two instances drive the same request at once, how long a disabled account's session stays alive. None of these come up until after go-live, and every one has to be diagnosed in production. GFlow has already been through that stretch, and it is all recorded in the [changelog](/en/changelog), with every release noting what was fixed. Do the math: months of recurring staffing spend become a one-time ¥7,500 buyout, and it buys 117 features, four designers, desktop plus mobile, and the full source. Keep using your AI coding assistant — writing an increment on top of a finished product is fast and accurate. See [Build on GFlow: Secondary Development](/en/guide/introduction/secondary-development).

**Q: Where do I start with secondary development?**

Walk through the [live demo](http://8.134.32.225:8081) (`admin / admin123`) first and check your customization list against the finished product: most customization needs no source changes — the process, form, rule chain and AI agent designers handle it on screen. To connect your own systems, use the REST API, webhooks, JWT trust or an `httpCall` node. When you genuinely need to change the source, the [Customization Manual](/en/guide/introduction/customization-manual) spells out the four-repository structure, the five steps to add an endpoint, the three steps to add a page and the database-change discipline, with Swagger API docs in the box.

**Q: Can I distribute the source code to customers or third parties?**

No. The commercial license is limited to the purchaser's own use, and the source code must not be distributed externally. Providing services to others (SaaS, internal deployments) is completely unaffected — as long as you do not hand the source code over to your customers. Note: if buyer A distributes the source code to B, then B must also obtain a separate license from us.

**Q: Can you issue invoices? Do you accept corporate bank transfers?**

Yes. Contact sales to get a quotation and a contract.

**Q: If the engine upgrades in the future, will the commercial edition keep up?**

GFlow Platform and GFlow Engine evolve on the same core, and the commercial license includes synchronized engine updates.

## Contact Sales

- **Demo environment**: <http://8.134.32.225:8081> (admin / admin123)
- **QQ**: [2215016127](tencent://message/?uin=2215016127&Site=&Menu=yes)
- **WeChat**: `rulegoteam`
- **Email**: [rulego@outlook.com](mailto:rulego@outlook.com)
- **Gitee**: [rulego/gflow-engine](https://gitee.com/rulego/gflow-engine)

> When reaching out, please let us know what you need (GFlow commercial edition purchase / licensing inquiry).

<style scoped>
/* Tighten the top padding of the VitePress content container so no large gap
   is left between the header seal and the navbar */
:global(.VPContent .container:has(.pricing-hero)) {
  padding-top: 8px;
}

/* VitePress defaults sidebar-less pages to .container 1104px / .content 784px,
   which squeezes the comparison table to 744px and causes heavy wrapping;
   widen it here to match the table width */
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
  margin: 14px 0 12px;
}

/* The seal sits at the top-right of the title without taking up its own line */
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

/* Centered title, left-aligned body block: one line per message
   (delivery form / the two tiers / the open-source engine) */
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
  min-width: 92px;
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

/* Hero strikethrough original price + discounted price */
.price-was {
  color: #8a8577;
}

.price-now {
  color: var(--gf-seal);
  font-size: 17px;
}

/* Price row in the comparison table: mute the struck-through original price */
.pt-was {
  font-weight: 400;
  color: #8a8577;
  text-decoration-thickness: 1.5px;
  text-decoration-color: rgba(194, 55, 47, 0.55);
}

/* Comparison table body: widen to a width that fits the viewport, keep cells
   on one line, and reduce the overall height */
.pricing-table-wrap {
  max-width: 1240px;
  margin: 32px auto 56px;
  padding: 0 20px;
  overflow-x: auto;
}

/* Two-tier price table sits right after the comparison table */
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
