<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  CopyPlus,
  Download,
  ImageDown,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import { downloadFile } from '../../utils/download';
import {
  BADGE_COLOR_PRESETS,
  BADGE_LOGOS,
  BADGE_PRESET_PACKS,
  formatBadgeExport,
  renderBadgeRowSvg,
  renderBadgeSvg,
  type BadgeConfig,
  type BadgeExportMode,
  type BadgeStyle,
} from './svgBadgeUtils';

const { t } = useI18n();

type PreviewBackdrop = 'github-dark' | 'light' | 'dark' | 'checker';

let nextBadgeSeq = 1;
function makeBadge(partial: Omit<BadgeConfig, 'id'>): BadgeConfig {
  return { ...partial, id: `badge-${nextBadgeSeq++}` };
}

const badgeRow = ref<BadgeConfig[]>(BADGE_PRESET_PACKS[0].badges.map((b) => makeBadge(b)));
const activeBadgeId = ref<string>(badgeRow.value[0].id);
const previewBackdrop = ref<PreviewBackdrop>('github-dark');
const exportScope = ref<'single' | 'row'>('row');
const exportMode = ref<BadgeExportMode>('svg');
const htmlCentered = ref(true);

const activeIndex = computed(() => {
  const idx = badgeRow.value.findIndex((b) => b.id === activeBadgeId.value);
  return idx >= 0 ? idx : 0;
});

const activeBadge = computed<BadgeConfig>(() => badgeRow.value[activeIndex.value]);

const activeRendered = computed(() => renderBadgeSvg(activeBadge.value, 'active'));

const rowRenderedItems = computed(() =>
  badgeRow.value.map((b, i) => ({
    badge: b,
    rendered: renderBadgeSvg(b, `preview-${i}`),
  })),
);

const exportTargetBadges = computed(() =>
  exportScope.value === 'single' ? [activeBadge.value] : badgeRow.value,
);

const exportCode = computed(() =>
  formatBadgeExport(exportTargetBadges.value, exportMode.value, htmlCentered.value),
);

const exportSvgBundle = computed(() =>
  exportScope.value === 'single'
    ? activeRendered.value
    : renderBadgeRowSvg(badgeRow.value, 8),
);

const styleOptions: { id: BadgeStyle; label: string }[] = [
  { id: 'flat', label: 'Flat' },
  { id: 'flat-square', label: 'Flat Square' },
  { id: 'plastic', label: 'Plastic' },
  { id: 'for-the-badge', label: 'For the Badge' },
  { id: 'social', label: 'Social' },
];

const scaleOptions = [1, 1.25, 1.5, 2];

function loadPresetPack(packId: string) {
  const pack = BADGE_PRESET_PACKS.find((p) => p.id === packId);
  if (!pack) return;
  badgeRow.value = pack.badges.map((b) => makeBadge(b));
  activeBadgeId.value = badgeRow.value[0].id;
}

function addNewBadge() {
  const created = makeBadge({
    label: 'Custom',
    message: 'Awesome',
    labelColor: '#27272A',
    messageColor: '#3B82F6',
    style: activeBadge.value.style,
    logoId: 'sparkles',
    logoColor: '',
    customRadius: activeBadge.value.customRadius,
    scale: activeBadge.value.scale,
    linkUrl: '',
  });
  badgeRow.value.push(created);
  activeBadgeId.value = created.id;
}

function duplicateActiveBadge() {
  const src = activeBadge.value;
  const copy = makeBadge({
    label: src.label,
    message: src.message,
    labelColor: src.labelColor,
    messageColor: src.messageColor,
    style: src.style,
    logoId: src.logoId,
    logoColor: src.logoColor,
    customRadius: src.customRadius,
    scale: src.scale,
    linkUrl: src.linkUrl,
  });
  badgeRow.value.splice(activeIndex.value + 1, 0, copy);
  activeBadgeId.value = copy.id;
}

function removeActiveBadge() {
  if (badgeRow.value.length <= 1) return;
  const idx = activeIndex.value;
  badgeRow.value.splice(idx, 1);
  const next = badgeRow.value[Math.min(idx, badgeRow.value.length - 1)];
  activeBadgeId.value = next.id;
}

function moveActiveBadge(delta: -1 | 1) {
  const idx = activeIndex.value;
  const target = idx + delta;
  if (target < 0 || target >= badgeRow.value.length) return;
  const [item] = badgeRow.value.splice(idx, 1);
  badgeRow.value.splice(target, 0, item);
}

function swapActiveColors() {
  const tmp = activeBadge.value.labelColor;
  activeBadge.value.labelColor = activeBadge.value.messageColor;
  activeBadge.value.messageColor = tmp;
}

function applyStyleToAll() {
  const st = activeBadge.value.style;
  const rad = activeBadge.value.customRadius;
  const sc = activeBadge.value.scale;
  for (const b of badgeRow.value) {
    b.style = st;
    b.customRadius = rad;
    b.scale = sc;
  }
}

function handleDownloadSvg() {
  const name =
    exportScope.value === 'single'
      ? `${(activeBadge.value.label || activeBadge.value.message || 'badge').toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}.svg`
      : 'badges-row.svg';
  downloadFile(exportSvgBundle.value.svg, name, 'image/svg+xml;charset=utf-8');
}

function handleDownloadPng() {
  const bundle = exportSvgBundle.value;
  if (!bundle.svg || !bundle.width || !bundle.height) return;
  const dpr = 3;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = bundle.width * dpr;
    canvas.height = bundle.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.drawImage(img, 0, 0, bundle.width, bundle.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const name =
        exportScope.value === 'single'
          ? `${(activeBadge.value.label || activeBadge.value.message || 'badge').toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}@3x.png`
          : 'badges-row@3x.png';
      downloadFile(blob, name, 'image/png');
    }, 'image/png');
  };
  img.src = bundle.dataUri;
}

const backdropClass = computed(() => {
  switch (previewBackdrop.value) {
    case 'light':
      return 'bg-white border-zinc-200 text-zinc-700';
    case 'dark':
      return 'bg-zinc-900 border-zinc-800 text-zinc-300';
    case 'checker':
      return 'checkerboard-bg border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200';
    default:
      return 'bg-[#0D1117] border-[#30363D] text-zinc-300';
  }
});
</script>

<template>
  <ToolContainer
    toolId="svg-badge-generator"
    nameKey="tools.svgBadge.name"
    descKey="tools.svgBadge.desc"
    :icon="Award"
    :wide="true"
    :fullHeight="false"
  >
    <div class="space-y-4">
      <!-- 顶部实时预览舞台与徽章墙组合栏 -->
      <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <!-- 快捷预设套组 -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="text-[11px] font-medium text-zinc-500 mr-1 inline-flex items-center gap-1">
              <Sparkles class="w-3.5 h-3.5 text-amber-500" />
              {{ t('tools.svgBadge.presetPacks') }}
            </span>
            <button
              v-for="pack in BADGE_PRESET_PACKS"
              :key="pack.id"
              type="button"
              @click="loadPresetPack(pack.id)"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
            >
              {{ t(`tools.svgBadge.packs.${pack.id}`) }}
            </button>
          </div>

          <!-- 画布背景切换 -->
          <div class="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-[11px]">
            <button
              v-for="bg in ([
                { id: 'github-dark', label: 'GitHub Dark' },
                { id: 'light', label: t('tools.svgBadge.bgLight') },
                { id: 'dark', label: t('tools.svgBadge.bgDark') },
                { id: 'checker', label: t('tools.svgBadge.bgChecker') },
              ] as { id: PreviewBackdrop; label: string }[])"
              :key="bg.id"
              type="button"
              @click="previewBackdrop = bg.id"
              class="px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer"
              :class="
                previewBackdrop === bg.id
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              "
            >
              {{ bg.label }}
            </button>
          </div>
        </div>

        <!-- 实时渲染画布 -->
        <div
          class="rounded-xl border p-5 min-h-[108px] flex flex-col items-center justify-center gap-4 transition-colors"
          :class="backdropClass"
        >
          <!-- 徽章组整行预览（点击切换正在编辑的徽章） -->
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button
              v-for="{ badge, rendered } in rowRenderedItems"
              :key="badge.id"
              type="button"
              @click="activeBadgeId = badge.id"
              class="inline-flex items-center p-1 rounded-lg transition-all cursor-pointer"
              :class="
                badge.id === activeBadgeId
                  ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-transparent scale-105'
                  : 'opacity-85 hover:opacity-100'
              "
            >
              <img
                :src="rendered.dataUri"
                :alt="[badge.label, badge.message].filter(Boolean).join(': ')"
                :width="rendered.width"
                :height="rendered.height"
                class="block select-none pointer-events-none"
              />
            </button>
          </div>

          <div class="text-[11px] font-mono opacity-75">
            {{ t('tools.svgBadge.currentSize', { w: activeRendered.width, h: activeRendered.height }) }}
            ·
            {{ t('tools.svgBadge.rowCount', { count: badgeRow.length }) }}
          </div>
        </div>

        <!-- 徽章组行管理工具栏 -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              @click="addNewBadge"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium cursor-pointer"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>{{ t('tools.svgBadge.addBadge') }}</span>
            </button>
            <button
              type="button"
              @click="duplicateActiveBadge"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              <CopyPlus class="w-3.5 h-3.5" />
              <span>{{ t('tools.svgBadge.duplicate') }}</span>
            </button>
            <button
              type="button"
              :disabled="activeIndex <= 0"
              @click="moveActiveBadge(-1)"
              class="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              :title="t('tools.svgBadge.moveLeft')"
            >
              <ArrowLeft class="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              :disabled="activeIndex >= badgeRow.length - 1"
              @click="moveActiveBadge(1)"
              class="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              :title="t('tools.svgBadge.moveRight')"
            >
              <ArrowRight class="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              :disabled="badgeRow.length <= 1"
              @click="removeActiveBadge"
              class="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-zinc-500 hover:text-rose-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              :title="t('tools.svgBadge.deleteBadge')"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            v-if="badgeRow.length > 1"
            type="button"
            @click="applyStyleToAll"
            class="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {{ t('tools.svgBadge.syncStyleAll') }}
          </button>
        </div>
      </div>

      <!-- 主编辑区：左参数配置 + 右代码导出 -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- 左侧配置项 -->
        <div class="lg:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
          <!-- 文案与链接 -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {{ t('tools.svgBadge.labelText') }}
              </label>
              <input
                v-model="activeBadge.label"
                type="text"
                :placeholder="t('tools.svgBadge.labelPlaceholder')"
                class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {{ t('tools.svgBadge.messageText') }}
              </label>
              <input
                v-model="activeBadge.message"
                type="text"
                placeholder="v0.7.0 / Passing / MIT"
                class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {{ t('tools.svgBadge.linkUrl') }}
            </label>
            <input
              v-model="activeBadge.linkUrl"
              type="text"
              placeholder="https://github.com/..."
              class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
            />
          </div>

          <!-- 样式与尺寸 -->
          <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {{ t('tools.svgBadge.styleLabel') }}
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="st in styleOptions"
                :key="st.id"
                type="button"
                @click="activeBadge.style = st.id"
                class="px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                :class="
                  activeBadge.style === st.id
                    ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
                "
              >
                {{ st.label }}
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div class="space-y-1">
                <div class="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>{{ t('tools.svgBadge.borderRadius') }}</span>
                  <button
                    v-if="activeBadge.customRadius !== null"
                    type="button"
                    @click="activeBadge.customRadius = null"
                    class="text-blue-500 hover:underline cursor-pointer"
                  >
                    {{ t('common.reset') }}
                  </button>
                  <span v-else class="font-mono">{{ t('tools.svgBadge.defaultVal') }}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="14"
                  step="1"
                  :value="activeBadge.customRadius ?? (activeBadge.style === 'flat-square' || activeBadge.style === 'for-the-badge' ? 0 : 3)"
                  @input="activeBadge.customRadius = Number(($event.target as HTMLInputElement).value)"
                  class="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div class="space-y-1">
                <div class="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>{{ t('tools.svgBadge.scaleLabel') }}</span>
                  <span class="font-mono">{{ activeBadge.scale }}x</span>
                </div>
                <div class="flex gap-1">
                  <button
                    v-for="sc in scaleOptions"
                    :key="sc"
                    type="button"
                    @click="activeBadge.scale = sc"
                    class="flex-1 py-1 rounded-lg text-[11px] font-mono border cursor-pointer"
                    :class="
                      activeBadge.scale === sc
                        ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                    "
                  >
                    {{ sc }}x
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 颜色配置 -->
          <div class="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {{ t('tools.svgBadge.colorsLabel') }}
              </span>
              <button
                type="button"
                @click="swapActiveColors"
                class="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-blue-600 cursor-pointer"
              >
                <ArrowLeftRight class="w-3 h-3" />
                <span>{{ t('tools.svgBadge.swapColors') }}</span>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <span class="text-[11px] text-zinc-500">{{ t('tools.svgBadge.labelColor') }}</span>
                <div class="flex items-center gap-2">
                  <input
                    v-model="activeBadge.labelColor"
                    type="color"
                    class="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent"
                  />
                  <input
                    v-model="activeBadge.labelColor"
                    type="text"
                    class="flex-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <span class="text-[11px] text-zinc-500">{{ t('tools.svgBadge.messageColor') }}</span>
                <div class="flex items-center gap-2">
                  <input
                    v-model="activeBadge.messageColor"
                    type="color"
                    class="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent"
                  />
                  <input
                    v-model="activeBadge.messageColor"
                    type="text"
                    class="flex-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="c in BADGE_COLOR_PRESETS"
                :key="c.name"
                type="button"
                :title="`${c.name} (${c.hex})`"
                @click="activeBadge.messageColor = c.hex"
                class="w-5 h-5 rounded-md border border-black/15 dark:border-white/15 hover:scale-110 transition-transform cursor-pointer"
                :style="{ backgroundColor: c.hex }"
              />
            </div>
          </div>

          <!-- 内置矢量 Logo 图标选择 -->
          <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-zinc-700 dark:text-zinc-300">
                {{ t('tools.svgBadge.logoLabel') }}
              </span>
              <div class="flex items-center gap-2 text-[11px]">
                <span class="text-zinc-500">{{ t('tools.svgBadge.logoColor') }}</span>
                <input
                  :value="activeBadge.logoColor || '#FFFFFF'"
                  @input="activeBadge.logoColor = ($event.target as HTMLInputElement).value"
                  type="color"
                  class="w-5 h-5 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                />
                <button
                  v-if="activeBadge.logoColor"
                  type="button"
                  @click="activeBadge.logoColor = ''"
                  class="text-blue-500 hover:underline cursor-pointer"
                >
                  {{ t('tools.svgBadge.auto') }}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
              <button
                v-for="logo in BADGE_LOGOS"
                :key="logo.id"
                type="button"
                :title="logo.name"
                @click="activeBadge.logoId = logo.id"
                class="flex flex-col items-center justify-center p-1.5 rounded-lg border text-[10px] transition-colors cursor-pointer"
                :class="
                  activeBadge.logoId === logo.id
                    ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                "
              >
                <svg
                  v-if="logo.path"
                  class="w-4 h-4 fill-current"
                  :viewBox="logo.viewBox"
                >
                  <path :d="logo.path" />
                </svg>
                <span v-else class="text-[11px] font-mono leading-4">—</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 右侧代码与文件导出 -->
        <div class="lg:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-xs">
              <button
                type="button"
                @click="exportScope = 'row'"
                class="px-2.5 py-1 rounded-md font-medium cursor-pointer"
                :class="
                  exportScope === 'row'
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-500'
                "
              >
                {{ t('tools.svgBadge.scopeRow', { count: badgeRow.length }) }}
              </button>
              <button
                type="button"
                @click="exportScope = 'single'"
                class="px-2.5 py-1 rounded-md font-medium cursor-pointer"
                :class="
                  exportScope === 'single'
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-500'
                "
              >
                {{ t('tools.svgBadge.scopeSingle') }}
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                @click="handleDownloadSvg"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                <Download class="w-3.5 h-3.5" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                @click="handleDownloadPng"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
              >
                <ImageDown class="w-3.5 h-3.5" />
                <span>PNG @3x</span>
              </button>
            </div>
          </div>

          <!-- 导出格式切换 -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="inline-flex flex-wrap rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-[11px]">
              <button
                v-for="m in ([
                  { id: 'svg', label: 'Inline SVG' },
                  { id: 'markdown-shields', label: 'Markdown (Shields)' },
                  { id: 'markdown-data-uri', label: 'Markdown (Offline)' },
                  { id: 'html', label: 'HTML' },
                ] as { id: BadgeExportMode; label: string }[])"
                :key="m.id"
                type="button"
                @click="exportMode = m.id"
                class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer"
                :class="
                  exportMode === m.id
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                "
              >
                {{ m.label }}
              </button>
            </div>

            <CopyButton :text="exportCode" />
          </div>

          <label
            v-if="exportMode === 'html'"
            class="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none"
          >
            <input v-model="htmlCentered" type="checkbox" class="rounded text-blue-600" />
            <span>{{ t('tools.svgBadge.htmlCenter') }}</span>
          </label>

          <pre class="p-3.5 rounded-xl bg-zinc-950 text-zinc-100 font-mono text-[11px] leading-relaxed max-h-[380px] overflow-auto whitespace-pre-wrap break-all selectable-text">{{ exportCode }}</pre>

          <p class="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {{ t('tools.svgBadge.offlineNote') }}
          </p>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>

<style scoped>
.checkerboard-bg {
  background-image:
    linear-gradient(45deg, #d4d4d8 25%, transparent 25%),
    linear-gradient(-45deg, #d4d4d8 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #d4d4d8 75%),
    linear-gradient(-45deg, transparent 75%, #d4d4d8 75%);
  background-size: 12px 12px;
  background-position: 0 0, 0 6px, 6px -6px, -6px 0;
}

:global(.dark) .checkerboard-bg {
  background-image:
    linear-gradient(45deg, #27272a 25%, transparent 25%),
    linear-gradient(-45deg, #27272a 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #27272a 75%),
    linear-gradient(-45deg, transparent 75%, #27272a 75%);
}
</style>
