<script setup lang="ts">
import { computed } from 'vue'
import SectionHead from './SectionHead.vue'
import { useI18n } from '../composables/useI18n'

const DEMO_URL = 'http://8.134.32.225:8081'

const { isEn, link } = useI18n()

const T = computed(() =>
  isEn.value
    ? {
        head: {
          title: 'Build on a finished product — far faster, far more stable',
          desc: 'No need to start from zero. Full source is delivered, you build only your own business part; the pitfalls between demo and production are already behind GFlow.',
        },
        proof: [
          { num: '117', unit: '', label: 'features out of the box — the feature list doubles as an acceptance checklist' },
          { num: '4', unit: '', label: 'in-house designers: process · form · rule chain · AI agent' },
          { num: '100', unit: '+', label: 'end-to-end specs — every change has a regression net' },
          { num: '¥7,500', unit: '', label: 'one-time buyout · full source · no annual fee', price: true },
        ],
        ladderTitle: 'Three depths of customization — pick the shallowest one that works',
        ladder: [
          {
            step: '01',
            who: 'Business admins',
            title: 'No code · configure in the designers',
            desc: 'Process, form, rule chain and AI agent designers: approvers, conditional branches, field permissions, notifications and statistics dashboards are all configured on screen. Most customization ends here.',
            tags: ['Process Designer', 'Form Designer', 'Rule Chain Designer', 'AI Agent'],
          },
          {
            step: '02',
            who: 'Backend developers',
            title: 'A little code · nodes and APIs',
            desc: 'httpCall, serviceTask, automation and aiAgent nodes call your systems directly; the REST API, webhooks, JWT trust and API keys embed approval into your ERP, OA or CRM — with your own accounts and your own forms.',
            tags: ['REST API', 'Webhook', 'JWT trust', 'API-Key'],
          },
          {
            step: '03',
            who: 'Your dev team',
            title: 'Change the source · full customization',
            desc: 'Four repositories in Go + Vue 3, full source, no encryption or obfuscation, cleanly layered, Swagger API docs in the box. The Customization Manual spells out the five steps to add an endpoint, the three to add a page, and the database-change discipline.',
            tags: ['Full source', 'Swagger', 'Customization Manual'],
          },
        ],
        vsTitle: 'Same AI assistant, different starting point',
        vsLeft: 'AI, from scratch',
        vsRight: 'On top of GFlow',
        rows: [
          ['Day one', 'A demo that runs: submit, approve, pass', 'A complete platform people can log into and use'],
          [
            'Approval semantics',
            'Countersign, add / remove-sign, return to any node, transfer, delegate, vote — one by one',
            '12+ Chinese-style approval actions out of the box, with documented semantics',
          ],
          [
            'Permissions & isolation',
            'Multi-tenancy, roles, field and button permissions designed from zero',
            'Built in, enforced server-side',
          ],
          [
            'Mobile & IM',
            'Integrate three IM platforms yourself, plus login-free access',
            'DingTalk / WeCom / Feishu built in — tap the card, approve login-free',
          ],
          [
            'Docs & acceptance',
            'Usually none; every change is a manual regression',
            'User manual · spec · 117-item feature list · customization manual · 100+ end-to-end specs',
          ],
          ['What you write', 'The whole system, long tail included', 'Only what is specific to your business'],
        ],
        closing:
          'That is what ¥7,500 buys: skip the stretch between demo and production and build only your own business. Keep your AI coding assistant — writing increments on a finished product is fast and accurate.',
        more: 'Read the customization guide',
        demo: 'Explore the live demo',
      }
    : {
        head: {
          title: '在成品上二次开发，快得多，也稳得多',
          desc: '不用从零写。全源码交付，你只做自己的业务部分；从 Demo 到能上线的那段坑，GFlow 已经走完了。',
        },
        proof: [
          { num: '117', unit: '项', label: '功能开箱即用，功能清单可直接当验收清单' },
          { num: '4', unit: '个', label: '自研设计器：流程 · 表单 · 规则链 · 智能体' },
          { num: '100', unit: '+', label: '端到端 spec，每次改动都有回归兜底' },
          { num: '¥7,500', unit: '', label: '一次买断，全源码交付，没有年费', price: true },
        ],
        ladderTitle: '定制分三层，选够用的最浅一层',
        ladder: [
          {
            step: '01',
            who: '业务管理员',
            title: '不写代码 · 设计器里配',
            desc: '流程、表单、规则链、智能体四个设计器拖拽即配：审批人、条件分支、字段权限、通知、统计看板都在界面上。大多数定制在这一层就完成了。',
            tags: ['流程设计器', '表单设计器', '规则链设计器', '智能体'],
          },
          {
            step: '02',
            who: '后端开发',
            title: '少量代码 · 节点与接口',
            desc: 'httpCall、serviceTask、automation、aiAgent 节点直接调你的系统；REST API、Webhook、JWT 互信、API-Key 把审批嵌进 ERP、OA、CRM，业务系统照样用自己的账号和表单。',
            tags: ['REST API', 'Webhook', 'JWT 互信', 'API-Key'],
          },
          {
            step: '03',
            who: '开发团队',
            title: '改源码 · 全量二开',
            desc: 'Go + Vue 3 四仓全源码，无加密无混淆，分层清楚，接口文档（Swagger）随包。《二次开发手册》写明了加接口五步、加页面三步和数据库变更纪律。',
            tags: ['全源码', 'Swagger', '二次开发手册'],
          },
        ],
        vsTitle: '同样是让 AI 写代码，起点不同',
        vsLeft: 'AI 从零开发',
        vsRight: '基于 GFlow 二次开发',
        rows: [
          ['第一天', '一段能跑通的 Demo：发起、审批、通过', '一套能登录使用的完整平台'],
          [
            '审批语义',
            '会签、加减签、任意退回、转办、委托、票签，逐个实现',
            '12+ 个中国式审批动作开箱即用，语义有文档',
          ],
          ['权限与隔离', '多租户、角色、字段权限、按钮权限从零设计', '内置，服务端强制'],
          [
            '移动端与 IM',
            '三家 IM 各对接一遍，免登自己做',
            '钉钉 / 企微 / 飞书内置，点卡片免登即批',
          ],
          [
            '文档与验收',
            '基本没有，改一处靠人肉回归',
            '用户手册 · 规格说明书 · 功能清单 117 项 · 二次开发手册 · 100+ 端到端 spec',
          ],
          ['你要写的', '整个系统，连同它的长尾', '只写自己的业务差异'],
        ],
        closing:
          '这就是 ¥7,500 买到的：省掉「从 Demo 到上线」这一段，只写自己的业务。AI 编码助手照样用，在成品上写增量又快又准。',
        more: '阅读二次开发指南',
        demo: '先逛演示环境',
      }
)
</script>

<template>
  <section class="home-section paper-section">
    <div class="home-inner">
      <SectionHead
        eyebrow="Section 09 · Build on GFlow"
        :title="T.head.title"
        :desc="T.head.desc"
      />

      <!-- 拿到手就有的：功能 / 设计器 / 测试 / 价格 -->
      <div class="proof-strip">
        <div
          v-for="p in T.proof"
          :key="p.label"
          class="proof-cell"
          :class="{ price: p.price }"
        >
          <div class="proof-num">{{ p.num }}<em v-if="p.unit">{{ p.unit }}</em></div>
          <div class="proof-label">{{ p.label }}</div>
        </div>
      </div>

      <h3 class="sub-head">{{ T.ladderTitle }}</h3>
      <div class="gf-grid cols-3">
        <div v-for="s in T.ladder" :key="s.step" class="gf-card ladder-card">
          <div class="ladder-top">
            <span class="ladder-step">{{ s.step }}</span>
            <span class="ladder-who">{{ s.who }}</span>
          </div>
          <h3>{{ s.title }}</h3>
          <p>{{ s.desc }}</p>
          <div class="cap-tags">
            <span v-for="t in s.tags" :key="t" class="cap-tag">{{ t }}</span>
          </div>
        </div>
      </div>

      <h3 class="sub-head vs-sub">{{ T.vsTitle }}</h3>
      <div class="vs-table">
        <div class="vs-cell vs-head vs-dim"></div>
        <div class="vs-cell vs-head vs-l">{{ T.vsLeft }}</div>
        <div class="vs-cell vs-head vs-r">{{ T.vsRight }}</div>
        <template v-for="r in T.rows" :key="r[0]">
          <div class="vs-cell vs-dim">{{ r[0] }}</div>
          <div class="vs-cell vs-l" :data-col="T.vsLeft">{{ r[1] }}</div>
          <div class="vs-cell vs-r" :data-col="T.vsRight">{{ r[2] }}</div>
        </template>
      </div>
      <p class="vs-note">{{ T.closing }}</p>

      <div class="build-actions">
        <a :href="link('/guide/introduction/secondary-development')" class="gf-btn gf-btn-primary">
          {{ T.more }}
          <span aria-hidden="true">→</span>
        </a>
        <a :href="DEMO_URL" target="_blank" rel="noopener" class="gf-btn gf-btn-ghost ghost-light">
          {{ T.demo }}
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* 拿到手就有的数字条：四格，价格格用印章红 */
.proof-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--gf-line);
  border-radius: 10px;
  overflow: hidden;
  background: #fffdf9;
  margin-bottom: 44px;
}

.proof-cell {
  padding: 18px 20px 16px;
  border-left: 1px solid var(--gf-line);
  min-width: 0;
}

.proof-cell:first-child {
  border-left: none;
}

.proof-num {
  font-family: var(--gf-serif);
  font-size: 30px;
  font-weight: 900;
  line-height: 1.15;
  color: #17211b;
}

.proof-num em {
  font-style: normal;
  font-size: 15px;
  color: var(--gf-green-strong);
  margin-left: 2px;
}

.proof-label {
  margin-top: 6px;
  font-size: 12.5px;
  line-height: 1.6;
  color: #5f6f64;
}

.proof-cell.price .proof-num {
  color: var(--gf-seal);
}

.sub-head {
  font-family: var(--gf-serif);
  font-size: 19px;
  font-weight: 700;
  margin: 36px 0 16px;
}

/* 定制三层卡：序号淡绿大字 + 由谁来干的胶囊 */
.ladder-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.ladder-step {
  font-family: var(--gf-mono);
  font-size: 24px;
  font-weight: 700;
  line-height: 1;
  color: rgba(0, 168, 107, 0.38);
}

.ladder-who {
  font-size: 12px;
  color: #7b7768;
  border: 1px solid var(--gf-line);
  border-radius: 999px;
  padding: 3px 10px;
}

/* 对比表：grid 三列（维度 / 从零 / 基于 GFlow），右列整列高亮 */
.vs-sub {
  margin-top: 44px;
}

.vs-table {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr) minmax(0, 1.08fr);
  border: 1px solid var(--gf-line);
  border-radius: 10px;
  overflow: hidden;
  background: #fffdf9;
  font-size: 13.5px;
  line-height: 1.7;
}

.vs-cell {
  padding: 12px 16px;
  border-bottom: 1px solid var(--gf-line);
  min-width: 0;
}

/* 第 2、3 列左侧竖线；最后一行去掉底边 */
.vs-cell:nth-child(3n),
.vs-cell:nth-child(3n + 2) {
  border-left: 1px solid var(--gf-line);
}

.vs-cell:nth-last-child(-n + 3) {
  border-bottom: none;
}

.vs-dim {
  display: flex;
  align-items: center;
  font-family: var(--gf-mono);
  font-size: 12px;
  color: #7b7768;
  background: var(--gf-paper-2);
}

.vs-l {
  color: #5b6b60;
}

.vs-r {
  color: #1c2420;
  background: rgba(0, 168, 107, 0.06);
}

.vs-head {
  font-family: var(--gf-serif);
  font-size: 15px;
  font-weight: 700;
  background: var(--gf-paper-2);
}

.vs-head.vs-r {
  color: #04784f;
  background: rgba(0, 168, 107, 0.14);
}

.vs-note {
  margin: 18px 0 0;
  padding: 14px 18px;
  border-left: 3px solid var(--gf-green);
  background: rgba(0, 168, 107, 0.045);
  border-radius: 0 8px 8px 0;
  font-size: 13.5px;
  line-height: 1.85;
  color: #4c5a51;
}

.build-actions {
  margin-top: 28px;
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

/* 窄屏：对比表改为逐行堆叠，列名挪进每个单元格的 ::before */
@media (max-width: 720px) {
  .proof-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .proof-cell:nth-child(3) {
    border-left: none;
  }

  .proof-cell:nth-child(n + 3) {
    border-top: 1px solid var(--gf-line);
  }

  .vs-table {
    grid-template-columns: minmax(0, 1fr);
  }

  .vs-head {
    display: none;
  }

  .vs-cell:nth-child(3n),
  .vs-cell:nth-child(3n + 2) {
    border-left: none;
  }

  .vs-dim {
    padding: 12px 16px 4px;
    background: transparent;
    border-bottom: none;
  }

  .vs-table > .vs-dim:not(:nth-child(4)) {
    border-top: 1px solid var(--gf-line);
  }

  .vs-l::before,
  .vs-r::before {
    content: attr(data-col);
    display: block;
    font-family: var(--gf-serif);
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 2px;
  }

  .vs-l {
    padding-top: 6px;
  }

  .vs-l::before {
    color: #8a8577;
  }

  .vs-r {
    padding-top: 6px;
  }

  .vs-r::before {
    color: #04784f;
  }
}

/* 暗色模式：纸白表格换墨色系（与 custom.css 的 html.dark 纸白段规则同值） */
html.dark .proof-strip {
  background: rgba(255, 255, 255, 0.025);
}

html.dark .proof-num {
  color: #f2f6f0;
}

html.dark .proof-num em {
  color: var(--gf-green-bright);
}

html.dark .proof-label {
  color: #9db1a3;
}

html.dark .proof-cell.price .proof-num {
  color: #e0685f;
}

html.dark .vs-table {
  background: rgba(255, 255, 255, 0.025);
}

html.dark .vs-dim {
  color: #8a9a8e;
  background: rgba(255, 255, 255, 0.03);
}

html.dark .vs-head {
  background: rgba(255, 255, 255, 0.03);
}

html.dark .vs-head.vs-r {
  color: #8fe3c2;
  background: rgba(45, 212, 160, 0.12);
}

html.dark .vs-l {
  color: #9db1a3;
}

html.dark .vs-r {
  color: #dfe7e0;
  background: rgba(45, 212, 160, 0.06);
}

html.dark .vs-note {
  color: #9db1a3;
  background: rgba(45, 212, 160, 0.05);
}

html.dark .ladder-step {
  color: rgba(45, 212, 160, 0.42);
}

html.dark .ladder-who {
  color: #9db1a3;
}

@media (max-width: 720px) {
  html.dark .vs-dim {
    background: transparent;
  }

  html.dark .vs-l::before {
    color: #8a9a8e;
  }

  html.dark .vs-r::before {
    color: #8fe3c2;
  }
}
</style>
