<script setup lang="ts">
import { computed } from 'vue'
import SectionHead from './SectionHead.vue'
import { useI18n } from '../composables/useI18n'

const { isEn, link } = useI18n()

const T = computed(() =>
  isEn.value
    ? {
        head: {
          title: 'Two shapes, one core',
          desc: 'Embed GFlow Engine into your existing systems, or take away a ready-to-use GFlow Workflow Platform.',
        },
        openTitle: 'Open-Source Approval Engine',
        openDesc:
          'For developers. One Go library plus 7 tables embeds Chinese-style approval into any existing system — Apache-2.0, modify it freely.',
        freeNote: 'Apache-2.0 · Free forever',
        openItems: [
          'Full approval-engine semantics: countersign / add-sign / reject / transfer / withdraw / suspend',
          'Rule chain DSL process definitions (ruleChain + metadata)',
          'Multi-tenant tenant_id isolation end to end',
          'Versioned process definitions — existing instances keep running the old version',
          'Pluggable identity via IdentityService',
          'Runtime / history table separation',
        ],
        viewSource: 'View source',
        badge: 'COMMERCIAL',
        paidTitle: 'GFlow Workflow Platform',
        paidDesc:
          'For enterprises. A ready-made product out of the box: server + frontend + designers, delivered with source — a business admin configures the first process in 30 minutes.',
        wasPrice: '¥ 15,000',
        offBadge: '50% OFF · Limited time',
        paidNote: 'One-time license · Source delivery · Premium ¥12,500 adds lifetime updates + VIP service',
        paidItems: [
          'Four in-house designers: process · form · rule chain · AI agent',
          'Desktop + mobile app: initiate / todo / done / CC / statistics',
          'DingTalk / WeCom / Feishu notifications — approve from the card, login-free',
          'Organization, roles, multi-tenant admin console',
          'Integration docs + API keys / webhooks to connect your own systems',
          'Full source delivered — most customization needs no code',
          'Docs in the box: user manual · spec · feature list · customization manual',
        ],
        compare: 'Pricing & license',
      }
    : {
        head: {
          title: '两种形态，一套内核',
          desc: '把 GFlow Engine 嵌进你现有的系统，或者直接拿走一个能用的 GFlow 极风工作流平台。',
        },
        openTitle: '开源审批引擎',
        openDesc:
          '面向开发者。一个 Go 库加 7 张表，把中国式审批能力嵌进任何现有系统，Apache-2.0 随便改。',
        freeNote: 'Apache-2.0 · 永久免费',
        openItems: [
          '审批引擎全部语义：会签/加签/驳回/转办/撤回/挂起',
          '规则链 DSL 流程定义（ruleChain + metadata）',
          '多租户 tenant_id 全链路隔离',
          '流程定义版本化，存量实例继续跑旧版',
          '可插拔身份体系 IdentityService',
          '运行时/历史双表分离',
        ],
        viewSource: '查看源码',
        badge: '商 用',
        paidTitle: '极风工作流平台',
        paidDesc:
          '面向企业。开箱即用的成品：服务端 + 前端 + 设计器，源码交付，业务管理员 30 分钟配出第一个流程。',
        wasPrice: '¥ 15,000',
        offBadge: '限时 5 折',
        paidNote: '一次性授权 · 源码交付 · 尊享版 ¥12,500 含永久更新 + VIP 服务',
        paidItems: [
          '四个自研设计器：流程 · 表单 · 规则链 · 智能体',
          '桌面端 + 移动端：发起 / 待办 / 已办 / 抄送 / 统计',
          '钉钉 / 企微 / 飞书通知，点卡片免登即批',
          '组织架构、角色、多租户管理后台',
          '对接文档 + API-Key / Webhook，接自己的系统',
          '全源码交付，多数定制不用写代码',
          '随包文档：用户手册 · 规格说明书 · 功能清单 · 二次开发手册',
        ],
        compare: '价格与授权',
      }
)
</script>

<template>
  <section class="home-section paper-section">
    <div class="home-inner">
      <SectionHead
        eyebrow="Section 03 · Products"
        :title="T.head.title"
        :desc="T.head.desc"
      />

      <div class="product-grid">
        <div class="product-card opensource">
          <div class="product-name">GFLOW / ENGINE</div>
          <h3 class="product-title">{{ T.openTitle }}</h3>
          <p class="product-desc">{{ T.openDesc }}</p>
          <div class="product-price">
            <span class="price-num free">¥ 0</span>
            <span class="price-note">{{ T.freeNote }}</span>
          </div>
          <ul class="product-list">
            <li v-for="i in T.openItems" :key="i">{{ i }}</li>
          </ul>
          <a class="gf-btn gf-btn-ghost ghost-light" style="justify-content: center"
             href="https://gitee.com/rulego/gflow-engine" target="_blank" rel="noopener">
            {{ T.viewSource }}
          </a>
        </div>

        <div class="product-card commercial">
          <span class="corner-badge">{{ T.badge }}</span>
          <div class="product-name">GFLOW / PLATFORM</div>
          <h3 class="product-title">{{ T.paidTitle }}</h3>
          <p class="product-desc">{{ T.paidDesc }}</p>
          <div class="product-price">
            <s class="price-was">{{ T.wasPrice }}</s>
            <span class="price-num paid">{{ isEn ? 'From ¥ 7,500' : '¥ 7,500 起' }}</span>
            <span class="price-badge">{{ T.offBadge }}</span>
            <span class="price-note" style="flex-basis: 100%">{{ T.paidNote }}</span>
          </div>
          <ul class="product-list">
            <li v-for="i in T.paidItems" :key="i">{{ i }}</li>
          </ul>
          <a :href="link('/pricing')" class="gf-btn gf-btn-primary" style="justify-content: center">
            {{ T.compare }}
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
