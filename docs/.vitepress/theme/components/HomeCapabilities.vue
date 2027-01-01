<script setup lang="ts">
import { computed } from 'vue'
import SectionHead from './SectionHead.vue'
import { useI18n } from '../composables/useI18n'

const { isEn } = useI18n()

// 六组按用户问题组织（与 v1.6.0 新闻稿「平台特性」同口径），每组一张卡 + 若干子项
const caps = computed(() =>
  isEn.value
    ? [
        {
          icon: '☑',
          red: false,
          title: 'Chinese-style approvals, built in',
          desc: 'Countersign, OR-sign, vote, sequential approval, add/remove-sign, transfer, assist, return to any node, return to initiator, withdraw, recall, out-of-office delegation, timeout reminders — all native nodes, no second development.',
          subs: [
            ['Approval modes', 'single / OR-sign / countersign (one-vote veto) / sequential / vote (majority · ratio · count)'],
            ['Approvers', 'members, roles, departments, department heads, direct managers and multi-level chains, or picked by the initiator'],
            ['Mid-flight actions', 'add/remove-sign, transfer, assist, return to any upstream node, recall your own vote'],
            ['Fallbacks', 'empty approver pool → tenant admin / auto-approve / park; initiator-as-approver → auto-approve or hand to manager'],
          ],
          tags: ['multi-tenant', 'versioned definitions'],
        },
        {
          icon: '✦',
          red: true,
          title: 'AI pre-screens, humans see what matters',
          desc: 'An LLM sits as a node in the flow and reads the request first — it flags amount/reason risk, lets low risk pass straight through and escalates high risk to people.',
          subs: [
            ['Never silent', 'call failures and undecidable output fall back to a human task automatically'],
            ['Fully traceable', 'every verdict and its reason is written to the instance and visible on the approval detail'],
            ['Centrally managed', 'model, prompt, tools and skills live in one agent definition'],
          ],
          tags: ['aiAgent node', 'audit trail'],
        },
        {
          icon: '⚙',
          red: false,
          title: 'Approved, then it just runs',
          desc: 'Approval, automation and AI are peer nodes in the same flow. The moment a request is approved, booking, access grants, notifications and ERP write-back have already started.',
          subs: [
            ['One canvas', 'conditional / parallel / inclusive branches sit next to approval nodes'],
            ['Compose freely', 'HTTP call, service task, sub-process, delay — pick what the step needs'],
            ['Reliable by default', 'transient failures retry automatically; idempotency keys prevent double execution'],
          ],
          tags: ['automation node', 'rule chains'],
        },
        {
          icon: '◎',
          red: false,
          title: 'Lightweight — one file and it runs',
          desc: 'A single Go binary with the frontend embedded. No JVM, no mandatory message queue. Runs on one machine, scales to a multi-replica cluster.',
          subs: [
            ['Three databases out of the box', 'PostgreSQL / MySQL / DM8 — domestic databases become an install option, not a development item'],
            ['Only 7 core tables', 'private deployment, your data stays on your servers'],
            ['2C2G to start', 'with multiple replicas, an in-flight flow is auto-rescued if a replica dies'],
          ],
          tags: ['single binary', 'DM8', '7 tables'],
        },
        {
          icon: '✉',
          red: true,
          title: 'Plugs into your existing systems',
          desc: 'To-dos and CCs are pushed to DingTalk / WeCom / Feishu in real time. Tap the card, land login-free, approve on the phone.',
          subs: [
            ['Directory sync', 'accounts bind automatically by phone number; direct managers are filled in as part of sync'],
            ['Business systems', 'REST API / Webhook / JWT trust, with a runnable Java example'],
            ['Keep your own forms', 'embed via iframe and post the data back — the engine only runs the flow'],
          ],
          tags: ['login-free', 'API', 'Webhook'],
        },
        {
          icon: '▦',
          red: false,
          title: 'Business changed? Change it yourself',
          desc: 'Process, form, rule-chain and agent designers — all self-built. A business admin configures the first flow in 30 minutes.',
          subs: [
            ['Field permissions follow nodes', 'one form, a different view at every node'],
            ['Statistics with zero config', 'form data statistics and process statistics dashboards, one-click export'],
            ['Full source delivered', 'customize on a finished product instead of building from scratch'],
          ],
          tags: ['four designers', 'full source'],
        },
      ]
    : [
        {
          icon: '☑',
          red: false,
          title: '中国式审批，原生支持',
          desc: '会签、或签、票签、顺序审批、加签减签、转办、协办、退回任意节点、退回发起人、撤回、收回、离岗代审、超时催办——都是原生节点，不用二次开发。',
          subs: [
            ['审批方式', '单人 / 或签 / 会签（一票否决）/ 顺序 / 票签（过半 · 比例 · 票数）'],
            ['审批人', '指定成员、角色、部门、部门负责人、直属上级及连续多级，或发起人自选'],
            ['办理中动作', '加签减签、转办、协办、回退任意上游节点、收回自己的一票'],
            ['兜底', '审批人为空转管理员 / 自动通过 / 挂起；发起人兼审批人自动通过或转上级'],
          ],
          tags: ['多租户隔离', '多版本共存'],
        },
        {
          icon: '✦',
          red: true,
          title: 'AI 先审，人只看该看的',
          desc: '大模型作为流程节点先审单，识别金额、事由等风险；低风险自动直通、高风险转人工。',
          subs: [
            ['不静默放行', '调用失败或判定不出时自动转人工兜底'],
            ['全程留痕', '每一次判断与理由写入实例，审批详情可查可复核'],
            ['集中管理', '模型、提示词、工具、技能在智能体定义里统一维护'],
          ],
          tags: ['aiAgent 节点', '全程留痕'],
        },
        {
          icon: '⚙',
          red: false,
          title: '签完自动办，批完即执行',
          desc: '审批、自动化、AI 是同一条流程里的平级节点；审批通过那一刻，入账、开权限、发通知、回写业务系统已经开始执行。',
          subs: [
            ['同一画布', '条件 / 并行 / 包容分支与审批节点一起编排'],
            ['按需组合', 'HTTP 调用、服务任务、子流程、延迟等待'],
            ['默认可靠', '瞬时故障自动重试，幂等键防重复执行'],
          ],
          tags: ['automation 节点', '规则链'],
        },
        {
          icon: '◎',
          red: false,
          title: '轻量，一个文件就能跑',
          desc: 'Go 单二进制内嵌前端，无 JVM、无必须的消息队列；单机即用，也支持多副本集群。',
          subs: [
            ['三库开箱即用', 'PostgreSQL / MySQL / 达梦 DM8，信创从二次开发项变成安装选项'],
            ['只有 7 张核心表', '私有化部署，数据在自己手里'],
            ['2C2G 起步', '多副本时任一副本崩溃，在途流程自动救援'],
          ],
          tags: ['单二进制', '国产数据库', '7 张表'],
        },
        {
          icon: '✉',
          red: true,
          title: '接得进现有系统',
          desc: '待办、抄送实时推送到钉钉 / 企业微信 / 飞书，点卡片免登直达单据，手机上点开就批。',
          subs: [
            ['通讯录同步', '按手机号自动绑定账号，直属上级随同步回填'],
            ['业务系统对接', 'REST API / Webhook / JWT 互信，附可运行的 Java 示例'],
            ['沿用自有表单', 'iframe 嵌入 + postMessage 回传，引擎只管流程'],
          ],
          tags: ['免登直达', 'API', 'Webhook'],
        },
        {
          icon: '▦',
          red: false,
          title: '业务变了，自己就能改',
          desc: '流程、表单、规则链、智能体四大设计器全部自研；业务管理员 30 分钟配置出第一个流程。',
          subs: [
            ['字段权限跟节点走', '同一张表单，不同节点看到不同视图'],
            ['统计零配置', '表单数据统计 + 流程统计一键出看板、导出报告'],
            ['全源码交付', '在成品上二次开发，不用从零写'],
          ],
          tags: ['四大设计器', '全源码交付'],
        },
      ]
)

const head = computed(() =>
  isEn.value
    ? {
        title: 'Countersign everything, then let it run',
        desc: 'Countersign, add-sign, reject, transfer, withdraw — Chinese-style approval semantics are the complete foundation. What others cannot tell you is the automation that kicks in after approval.',
        kicker: 'DIFFERENTIATOR · AFTER APPROVAL',
        fcTitle: 'The moment a request is approved, the work is already running',
        fcDesc:
          'The automation node calls rule chains: booking, permission grants, notifications and ERP write-back execute together; AI nodes can even pre-screen the risk before a human signs — all written in the same DSL as the approval nodes.',
        steps: ['✦ AI judges risk', '✓ Humans sign', '⚙ Auto-execute'],
      }
    : {
        title: '会签会批，批完自动办',
        desc: '会签、加签、驳回、转办、撤回 —— 中国式审批语义是完备的地基；批完之后的自动化执行，才是别人讲不出的差异。',
        kicker: 'DIFFERENTIATOR · 批完之后',
        fcTitle: '审批通过的那一刻，活儿已经在干了',
        fcDesc:
          'automation 节点调用规则链：入账、开权限、发通知、回写 ERP 同步执行；AI 节点还能在人工审批之前先替你把风险审一遍 —— 全部与审批节点写在同一条 DSL 里。',
        steps: ['✦ AI 判风险', '✓ 人来签', '⚙ 自动执行'],
      }
)
</script>

<template>
  <section class="home-section paper-section">
    <div class="home-inner">
      <SectionHead
        eyebrow="Section 02 · Capabilities"
        :title="head.title"
        :desc="head.desc"
      />

      <!-- 差异化特写：批完自动办 -->
      <div class="featured-cap">
        <div class="fc-left">
          <div class="fc-kicker">{{ head.kicker }}</div>
          <h3 class="fc-title">{{ head.fcTitle }}</h3>
          <p>{{ head.fcDesc }}</p>
        </div>
        <div class="fc-steps">
          <span class="fc-step ai">{{ head.steps[0] }}</span>
          <span class="fc-arrow">→</span>
          <span class="fc-step human">{{ head.steps[1] }}</span>
          <span class="fc-arrow">→</span>
          <span class="fc-step auto">{{ head.steps[2] }}</span>
        </div>
      </div>

      <div class="gf-grid cols-3">
        <div v-for="c in caps" :key="c.title" class="gf-card cap-card">
          <div class="cap-icon" :class="{ red: c.red }">{{ c.icon }}</div>
          <h3><span class="ok-tick" aria-hidden="true">✓</span>{{ c.title }}</h3>
          <p class="cap-desc">{{ c.desc }}</p>
          <ul class="cap-sub">
            <li v-for="[k, v] in c.subs" :key="k">
              <b>{{ k }}</b><span>{{ v }}</span>
            </li>
          </ul>
          <div class="cap-tags">
            <span v-for="t in c.tags" :key="t" class="cap-tag">{{ t }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured-cap {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  border: 1.5px solid rgba(0, 168, 107, 0.5);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(0, 168, 107, 0.06), rgba(0, 168, 107, 0.015));
  padding: 24px 28px;
  margin-bottom: 34px;
}

.fc-kicker {
  font-family: var(--gf-mono);
  font-size: 11.5px;
  letter-spacing: 0.2em;
  color: #04784f;
  margin-bottom: 9px;
}

.fc-title {
  font-family: var(--gf-serif);
  font-size: 21px;
  font-weight: 900;
  margin: 0 0 9px;
  color: #152b21;
}

.fc-left p {
  font-size: 13.5px;
  line-height: 1.85;
  opacity: 0.75;
  margin: 0;
  max-width: 580px;
}

.fc-steps {
  display: flex;
  align-items: center;
  gap: 10px;
  /* 允许收缩：nowrap 的步骤胶囊在窄屏会把 flex 父容器撑出横向溢出 */
  min-width: 0;
  flex-wrap: wrap;
}

.fc-step {
  font-size: 13px;
  font-weight: 600;
  padding: 9px 15px;
  border-radius: 999px;
  border: 1px solid;
  white-space: nowrap;
}

.fc-step.ai {
  color: #5d3fb0;
  border-color: rgba(124, 92, 200, 0.4);
  background: rgba(124, 92, 200, 0.06);
}

.fc-step.human {
  color: #04784f;
  border-color: rgba(0, 168, 107, 0.4);
  background: rgba(0, 168, 107, 0.06);
}

.fc-step.auto {
  color: #2f6ba8;
  border-color: rgba(96, 150, 210, 0.45);
  background: rgba(96, 150, 210, 0.07);
}

.fc-arrow {
  color: #9aa89e;
  font-size: 15px;
}

.ok-tick {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  margin-right: 7px;
  border-radius: 50%;
  background: var(--gf-green);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
  vertical-align: 1px;
}

/* 六组能力卡：卡片等高、子项列表撑满、标签贴底 */
.cap-card {
  display: flex;
  flex-direction: column;
}

.cap-desc {
  margin-bottom: 12px !important;
}

.cap-sub {
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1;
  border-top: 1px dashed rgba(0, 0, 0, 0.08);
}

.cap-sub li {
  display: flex;
  gap: 8px;
  padding: 7px 0;
  font-size: 12.5px;
  line-height: 1.6;
  border-bottom: 1px dashed rgba(0, 0, 0, 0.08);
}

.cap-sub li:last-child {
  border-bottom: 0;
}

.cap-sub b {
  flex: 0 0 auto;
  color: #04784f;
  font-weight: 600;
  white-space: nowrap;
}

.cap-sub span {
  opacity: 0.72;
}

:global(html.dark) .cap-sub {
  border-top-color: rgba(255, 255, 255, 0.08);
}

:global(html.dark) .cap-sub li {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

:global(html.dark) .cap-sub b {
  color: #8fe3c2;
}
</style>
