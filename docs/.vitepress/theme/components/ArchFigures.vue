<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from '../composables/useI18n'

const { isEn } = useI18n()
type Kind = 'platform' | 'engine'
const active = ref<Kind>('platform')

const tabs = [
  { key: 'platform' as const, zh: 'GFlow Platform 架构', en: 'GFlow Platform' },
  { key: 'engine' as const, zh: 'GFlow Engine 架构', en: 'GFlow Engine' },
]

function imgSrc(kind: Kind): string {
  const suffix = isEn.value ? '.en.svg' : '.svg'
  return `/arch/arch-${kind === 'platform' ? 'gflow' : 'engine'}-compact${suffix}`
}

function altOf(kind: Kind): string {
  if (kind === 'platform') {
    return isEn.value ? 'GFlow Platform architecture diagram' : 'GFlow Platform 架构图'
  }
  return isEn.value ? 'GFlow Engine architecture diagram' : 'GFlow Engine 架构图'
}
</script>

<template>
  <div class="arch-figures">
    <div class="arch-figure-tabs" role="tablist" :aria-label="isEn ? 'Architecture views' : '架构视图'">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        role="tab"
        class="arch-figure-tab"
        :class="{ active: active === t.key }"
        :aria-selected="active === t.key"
        @click="active = t.key"
      >
        {{ isEn ? t.en : t.zh }}
      </button>
      <span class="arch-figure-hint">{{ isEn ? 'Switch tabs — each diagram fits one screen' : '切换页签查看，每张图一屏完整展示' }}</span>
    </div>
    <figure v-for="t in tabs" v-show="active === t.key" :key="t.key" class="arch-figure">
      <img :src="imgSrc(t.key)" :alt="altOf(t.key)" loading="lazy" />
    </figure>
  </div>
</template>

<style scoped>
.arch-figures {
  margin: 18px 0 10px;
}

.arch-figure-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.arch-figure-tab {
  appearance: none;
  border: 1px solid rgba(255, 246, 238, 0.16);
  border-radius: 999px;
  padding: 5px 14px;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.4;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.arch-figure-tab:hover {
  color: var(--vp-c-text-1);
  border-color: rgba(45, 212, 138, 0.4);
}

.arch-figure-tab.active {
  color: #2dd48a;
  border-color: rgba(45, 212, 138, 0.55);
  background: rgba(45, 212, 138, 0.1);
}

.arch-figure-hint {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.arch-figure {
  margin: 0;
}

.arch-figure img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: min(620px, calc(100vh - 190px));
  margin: 0 auto;
  border-radius: 12px;
  border: 1px solid rgba(255, 246, 238, 0.12);
  background: #0b1512;
}

@media (max-width: 640px) {
  .arch-figure img {
    max-height: none;
  }
  .arch-figure-hint {
    display: none;
  }
}
</style>
