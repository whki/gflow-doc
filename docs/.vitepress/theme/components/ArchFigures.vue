<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '../composables/useI18n'

const { isEn } = useI18n()
type Kind = 'platform' | 'engine'
const active = ref<Kind>('platform')
const previewOpen = ref(false)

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

function openPreview() {
  previewOpen.value = true
}

function closePreview() {
  previewOpen.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && previewOpen.value) closePreview()
}

watch(previewOpen, (open) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = open ? 'hidden' : ''
  }
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})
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
      <span class="arch-figure-hint">{{ isEn ? 'Switch tabs — click a diagram to enlarge' : '切换页签查看 · 点击图片放大预览' }}</span>
    </div>
    <figure v-for="t in tabs" v-show="active === t.key" :key="t.key" class="arch-figure">
      <button
        type="button"
        class="arch-figure-zoom"
        :aria-label="(isEn ? 'Enlarge ' : '放大预览 ') + altOf(t.key)"
        :title="isEn ? 'Click to enlarge' : '点击放大预览'"
        @click="openPreview"
      >
        <img :src="imgSrc(t.key)" :alt="altOf(t.key)" loading="lazy" />
      </button>
    </figure>

    <Teleport to="body">
      <div
        v-if="previewOpen"
        class="arch-preview"
        role="dialog"
        aria-modal="true"
        :aria-label="altOf(active)"
        @click.self="closePreview"
      >
        <button
          type="button"
          class="arch-preview-close"
          :aria-label="isEn ? 'Close preview' : '关闭预览'"
          @click="closePreview"
        >
          ×
        </button>
        <img class="arch-preview-img" :src="imgSrc(active)" :alt="altOf(active)" />
        <div class="arch-preview-caption">
          {{ isEn ? 'Click the backdrop or press Esc to close' : '点击空白处或按 Esc 关闭' }}
        </div>
      </div>
    </Teleport>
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

.arch-figure-zoom {
  appearance: none;
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}

.arch-figure-zoom img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: min(620px, calc(100vh - 190px));
  margin: 0 auto;
  border-radius: 12px;
  border: 1px solid rgba(255, 246, 238, 0.12);
  background: #0b1512;
  transition: border-color 0.15s ease;
}

.arch-figure-zoom:hover img,
.arch-figure-zoom:focus-visible img {
  border-color: rgba(45, 212, 138, 0.55);
}

.arch-figure-zoom:focus-visible {
  outline: 2px solid rgba(45, 212, 138, 0.65);
  outline-offset: 4px;
  border-radius: 12px;
}

.arch-preview {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  background: rgba(5, 10, 8, 0.94);
  backdrop-filter: blur(6px);
  cursor: zoom-out;
}

.arch-preview-img {
  display: block;
  width: auto;
  height: auto;
  max-width: 96vw;
  max-height: calc(100vh - 96px);
  border-radius: 12px;
  border: 1px solid rgba(255, 246, 238, 0.18);
  background: #0b1512;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
  cursor: default;
}

.arch-preview-close {
  position: fixed;
  top: 18px;
  right: 22px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 246, 238, 0.25);
  background: rgba(11, 21, 18, 0.9);
  color: #fff6ee;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}

.arch-preview-close:hover {
  border-color: rgba(45, 212, 138, 0.6);
  color: #2dd48a;
}

.arch-preview-caption {
  font-size: 12px;
  color: rgba(255, 246, 238, 0.65);
  text-align: center;
}

@media (max-width: 640px) {
  .arch-figure-zoom img {
    max-height: none;
  }
  .arch-figure-hint {
    display: none;
  }
  .arch-preview {
    padding: 12px;
  }
  .arch-preview-img {
    max-height: calc(100vh - 110px);
  }
}
</style>
