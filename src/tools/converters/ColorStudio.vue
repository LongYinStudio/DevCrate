<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Contrast,
  Palette,
  Pipette,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import {
  analyzeContrast,
  clamp,
  COLOR_PRESETS,
  exportScaleSnippet,
  findNearestTailwindColor,
  formatColorStrings,
  generateColorHarmonies,
  generateColorScale,
  hslToRgba,
  hsvToRgba,
  oklchToRgba,
  parseColorInput,
  rgbaToHex,
  rgbaToHsl,
  rgbaToHsv,
  rgbaToOklch,
  type RgbaColor,
  type ScaleExportFormat,
} from './colorStudioUtils';

const { t } = useI18n();

type StudioTab = 'converter' | 'palette' | 'contrast';
type SliderMode = 'rgb' | 'hsl' | 'oklch';

const activeTab = ref<StudioTab>('converter');
const sliderMode = ref<SliderMode>('oklch');

// 主色状态：同时保留精确 HSV 避免饱和度=0/亮度=0 时色相跳变
const hsvH = ref(217.2);
const hsvS = ref(76.0);
const hsvV = ref(96.5);
const alpha = ref(1);

const colorTextInput = ref('#3B82F6');
const colorInputError = ref('');
const colorHistory = ref<string[]>(['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#F43F5E']);

// SV 2D 画布拖拽
const svPlaneRef = ref<HTMLDivElement | null>(null);
const isDraggingSv = ref(false);

// 色阶导出配置
const scaleTokenName = ref('brand');
const scaleExportFormat = ref<ScaleExportFormat>('tailwind-v4');
const scaleUseOklch = ref(true);
const copiedShadeStep = ref<number | null>(null);

// 对比度校验前景色与背景色
const contrastFgText = ref('#FFFFFF');
const contrastBgText = ref('#2563EB');
const contrastFg = ref<RgbaColor>({ r: 255, g: 255, b: 255, a: 1 });
const contrastBg = ref<RgbaColor>({ r: 37, g: 99, b: 235, a: 1 });

const supportsEyeDropper = computed(
  () => typeof window !== 'undefined' && 'EyeDropper' in window,
);

const currentRgba = computed<RgbaColor>(() =>
  hsvToRgba({ h: hsvH.value, s: hsvS.value, v: hsvV.value, a: alpha.value }),
);

const currentHsl = computed(() => rgbaToHsl(currentRgba.value));
const currentOklch = computed(() => rgbaToOklch(currentRgba.value));
const formatted = computed(() => formatColorStrings(currentRgba.value));
const nearestTailwind = computed(() => findNearestTailwindColor(currentRgba.value));
const harmonies = computed(() => generateColorHarmonies(currentRgba.value));
const paletteShades = computed(() => generateColorScale(currentRgba.value));

const scaleSnippet = computed(() =>
  exportScaleSnippet(
    paletteShades.value,
    scaleTokenName.value,
    scaleExportFormat.value,
    scaleUseOklch.value,
  ),
);

const contrastResult = computed(() => analyzeContrast(contrastFg.value, contrastBg.value));

const pureHueCss = computed(() => `hsl(${hsvH.value.toFixed(1)}, 100%, 50%)`);
const previewCss = computed(() => formatted.value.rgb);

const formatCards = computed(() => [
  { id: 'hex', label: 'HEX', value: formatted.value.hex },
  { id: 'hex8', label: 'HEX8 (Alpha)', value: formatted.value.hex8 },
  { id: 'rgb', label: 'RGB / RGBA', value: formatted.value.rgb },
  { id: 'rgbModern', label: 'CSS Color 4 RGB', value: formatted.value.rgbModern },
  { id: 'hsl', label: 'HSL / HSLA', value: formatted.value.hsl },
  { id: 'oklch', label: 'OKLCH', value: formatted.value.oklch },
  { id: 'hsv', label: 'HSV / HSB', value: formatted.value.hsv },
  { id: 'cmyk', label: 'CMYK', value: formatted.value.cmyk },
  { id: 'android', label: 'Android / Flutter', value: formatted.value.androidHex },
  { id: 'swift', label: 'SwiftUI', value: formatted.value.swiftUi },
]);

function pushHistory(hex: string) {
  const upper = hex.toUpperCase();
  colorHistory.value = [upper, ...colorHistory.value.filter((h) => h !== upper)].slice(0, 10);
}

function applyRgba(rgba: RgbaColor, syncInput = true, recordHistory = false) {
  const hsv = rgbaToHsv(rgba);
  // 保持无彩度时的当前色相不跳零
  if (hsv.s > 0.5 && hsv.v > 0.5) {
    hsvH.value = hsv.h;
  }
  hsvS.value = hsv.s;
  hsvV.value = hsv.v;
  alpha.value = rgba.a;
  colorInputError.value = '';
  const hex = rgbaToHex(rgba, rgba.a < 0.999);
  if (syncInput) {
    colorTextInput.value = hex;
  }
  if (recordHistory) {
    pushHistory(rgbaToHex(rgba, false));
  }
}

function handleTextInput() {
  const parsed = parseColorInput(colorTextInput.value);
  if (!parsed) {
    colorInputError.value = t('tools.colorStudio.invalidColor');
    return;
  }
  applyRgba(parsed, false, false);
}

function commitCurrentToHistory() {
  pushHistory(formatted.value.hex);
}

function handleNativeColorInput(e: Event) {
  const val = (e.target as HTMLInputElement).value;
  const parsed = parseColorInput(val);
  if (parsed) applyRgba({ ...parsed, a: alpha.value }, true, true);
}

function updateSvFromPointer(e: PointerEvent) {
  const el = svPlaneRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
  const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
  hsvS.value = x * 100;
  hsvV.value = (1 - y) * 100;
  colorTextInput.value = formatted.value.hex;
  colorInputError.value = '';
}

function handleSvPointerDown(e: PointerEvent) {
  isDraggingSv.value = true;
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  updateSvFromPointer(e);
}

function handleSvPointerMove(e: PointerEvent) {
  if (!isDraggingSv.value) return;
  updateSvFromPointer(e);
}

function handleSvPointerUp(e: PointerEvent) {
  if (!isDraggingSv.value) return;
  isDraggingSv.value = false;
  (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  commitCurrentToHistory();
}

function handleHueInput(e: Event) {
  hsvH.value = Number((e.target as HTMLInputElement).value);
  colorTextInput.value = formatted.value.hex;
  colorInputError.value = '';
}

function handleAlphaInput(e: Event) {
  alpha.value = Number((e.target as HTMLInputElement).value) / 100;
  colorTextInput.value = alpha.value < 0.999 ? formatted.value.hex8 : formatted.value.hex;
  colorInputError.value = '';
}

function updateRgbChannel(channel: 'r' | 'g' | 'b', val: number) {
  const next = { ...currentRgba.value, [channel]: clamp(val, 0, 255) };
  applyRgba(next, true, false);
}

function updateHslChannel(channel: 'h' | 's' | 'l', val: number) {
  const next = { ...currentHsl.value, [channel]: val };
  applyRgba(hslToRgba(next), true, false);
}

function updateOklchChannel(channel: 'l' | 'c' | 'h', val: number) {
  const next = { ...currentOklch.value, [channel]: val };
  applyRgba(oklchToRgba(next), true, false);
}

function pickRandomColor() {
  const h = Math.random() * 360;
  const s = 55 + Math.random() * 35;
  const v = 65 + Math.random() * 30;
  hsvH.value = h;
  hsvS.value = s;
  hsvV.value = v;
  alpha.value = 1;
  colorTextInput.value = formatted.value.hex;
  colorInputError.value = '';
  commitCurrentToHistory();
}

async function openEyeDropper() {
  const EyeDropperCtor = (window as unknown as {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }).EyeDropper;
  if (!EyeDropperCtor) return;
  try {
    const dropper = new EyeDropperCtor();
    const res = await dropper.open();
    const parsed = parseColorInput(res.sRGBHex);
    if (parsed) applyRgba({ ...parsed, a: 1 }, true, true);
  } catch {
    // 用户取消取色
  }
}

async function copyShadeHex(hex: string, step: number) {
  try {
    await navigator.clipboard.writeText(hex);
    copiedShadeStep.value = step;
    setTimeout(() => {
      if (copiedShadeStep.value === step) copiedShadeStep.value = null;
    }, 1200);
  } catch {
    // ignore
  }
}

function selectSwatchHex(hex: string) {
  const parsed = parseColorInput(hex);
  if (parsed) applyRgba({ ...parsed, a: 1 }, true, true);
}

// 对比度双向同步
function handleContrastFgInput() {
  const p = parseColorInput(contrastFgText.value);
  if (p) contrastFg.value = p;
}

function handleContrastBgInput() {
  const p = parseColorInput(contrastBgText.value);
  if (p) contrastBg.value = p;
}

function swapContrastColors() {
  const tmpColor = contrastFg.value;
  contrastFg.value = contrastBg.value;
  contrastBg.value = tmpColor;
  contrastFgText.value = rgbaToHex(contrastFg.value, contrastFg.value.a < 0.999);
  contrastBgText.value = rgbaToHex(contrastBg.value, contrastBg.value.a < 0.999);
}

function applyCurrentToContrast(target: 'fg' | 'bg') {
  const c = { ...currentRgba.value };
  const hex = rgbaToHex(c, c.a < 0.999);
  if (target === 'fg') {
    contrastFg.value = c;
    contrastFgText.value = hex;
  } else {
    contrastBg.value = c;
    contrastBgText.value = hex;
  }
}

function applySuggestedForeground(color: RgbaColor) {
  contrastFg.value = color;
  contrastFgText.value = rgbaToHex(color, false);
}
</script>

<template>
  <ToolContainer
    toolId="color-studio"
    nameKey="tools.colorStudio.name"
    descKey="tools.colorStudio.desc"
    :icon="Palette"
    :wide="true"
    :fullHeight="false"
  >
    <div class="space-y-4">
      <!-- 顶部分页切换 -->
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="inline-flex rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1 border border-zinc-200/80 dark:border-zinc-700/70 text-xs">
          <button
            type="button"
            @click="activeTab = 'converter'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
            :class="
              activeTab === 'converter'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <SlidersHorizontal class="w-3.5 h-3.5" />
            <span>{{ t('tools.colorStudio.tabs.converter') }}</span>
          </button>

          <button
            type="button"
            @click="activeTab = 'palette'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
            :class="
              activeTab === 'palette'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Sparkles class="w-3.5 h-3.5" />
            <span>{{ t('tools.colorStudio.tabs.palette') }}</span>
          </button>

          <button
            type="button"
            @click="activeTab = 'contrast'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
            :class="
              activeTab === 'contrast'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Contrast class="w-3.5 h-3.5" />
            <span>{{ t('tools.colorStudio.tabs.contrast') }}</span>
          </button>
        </div>

        <!-- 快捷操作：屏幕吸管 / 随机色 -->
        <div class="flex items-center gap-2">
          <button
            v-if="supportsEyeDropper"
            type="button"
            @click="openEyeDropper"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
          >
            <Pipette class="w-3.5 h-3.5 text-blue-500" />
            <span>{{ t('tools.colorStudio.eyeDropper') }}</span>
          </button>
          <button
            type="button"
            @click="pickRandomColor"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
          >
            <Shuffle class="w-3.5 h-3.5 text-violet-500" />
            <span>{{ t('tools.colorStudio.randomColor') }}</span>
          </button>
        </div>
      </div>

      <!-- 主工作区：左侧通用取色台 + 右侧分标签内容 -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- 左侧：交互式取色器 -->
        <div class="lg:col-span-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3.5">
          <!-- 2D Saturation/Value 拾色板 -->
          <div
            ref="svPlaneRef"
            class="relative w-full h-44 rounded-xl overflow-hidden cursor-crosshair select-none touch-none border border-black/10 dark:border-white/10 shadow-inner"
            :style="{ backgroundColor: pureHueCss }"
            @pointerdown="handleSvPointerDown"
            @pointermove="handleSvPointerMove"
            @pointerup="handleSvPointerUp"
          >
            <div class="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div class="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div
              class="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45),0_2px_6px_rgba(0,0,0,0.4)] pointer-events-none"
              :style="{
                left: `${hsvS}%`,
                top: `${100 - hsvV}%`,
                backgroundColor: formatted.hex,
              }"
            />
          </div>

          <!-- 色相滑块 (Hue) & 透明度滑块 (Alpha) -->
          <div class="space-y-2.5">
            <div class="space-y-1">
              <div class="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Hue</span>
                <span class="font-mono">{{ Math.round(hsvH) }}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="360"
                step="0.5"
                :value="hsvH"
                @input="handleHueInput"
                @change="commitCurrentToHistory"
                class="color-slider w-full h-3 rounded-full appearance-none cursor-pointer"
                style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)"
              />
            </div>

            <div class="space-y-1">
              <div class="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Alpha</span>
                <span class="font-mono">{{ Math.round(alpha * 100) }}%</span>
              </div>
              <div class="relative h-3 rounded-full overflow-hidden checkerboard-bg border border-zinc-200 dark:border-zinc-700">
                <div
                  class="absolute inset-0 pointer-events-none"
                  :style="{
                    background: `linear-gradient(to right, transparent, ${formatted.hex})`,
                  }"
                />
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  :value="Math.round(alpha * 100)"
                  @input="handleAlphaInput"
                  class="color-slider relative z-10 w-full h-3 bg-transparent appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          <!-- 色块预览 + 万能颜色输入框 -->
          <div class="flex items-center gap-2.5">
            <label
              class="relative w-11 h-10 rounded-xl overflow-hidden shrink-0 checkerboard-bg border border-zinc-200 dark:border-zinc-700 cursor-pointer shadow-xs"
              :title="t('tools.colorStudio.nativePicker')"
            >
              <span class="absolute inset-0 block" :style="{ backgroundColor: previewCss }" />
              <input
                type="color"
                :value="formatted.hex"
                @input="handleNativeColorInput"
                class="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
              />
            </label>

            <div class="flex-1 min-w-0">
              <input
                v-model="colorTextInput"
                type="text"
                spellcheck="false"
                :placeholder="t('tools.colorStudio.inputPlaceholder')"
                @input="handleTextInput"
                @blur="commitCurrentToHistory"
                class="w-full px-3 py-2 rounded-xl border bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                :class="
                  colorInputError
                    ? 'border-rose-400 dark:border-rose-500'
                    : 'border-zinc-200 dark:border-zinc-700 focus:border-blue-500'
                "
              />
            </div>
          </div>
          <p v-if="colorInputError" class="text-[11px] text-rose-500">{{ colorInputError }}</p>

          <!-- 最近匹配 Tailwind 色彩 -->
          <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 text-xs">
            <span class="text-zinc-500 dark:text-zinc-400">{{ t('tools.colorStudio.nearestTailwind') }}</span>
            <button
              type="button"
              @click="selectSwatchHex(nearestTailwind.hex)"
              class="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-800 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              <span
                class="w-3 h-3 rounded-full border border-black/15"
                :style="{ backgroundColor: nearestTailwind.hex }"
              />
              <span>{{ nearestTailwind.name }}</span>
            </button>
          </div>

          <!-- 预设色板 & 历史色板 -->
          <div class="space-y-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            <div class="text-[11px] font-medium text-zinc-500">{{ t('tools.colorStudio.presets') }}</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="preset in COLOR_PRESETS"
                :key="preset.hex"
                type="button"
                :title="`${preset.name} (${preset.hex})`"
                @click="selectSwatchHex(preset.hex)"
                class="w-6 h-6 rounded-lg border border-black/15 dark:border-white/15 hover:scale-110 transition-transform cursor-pointer"
                :style="{ backgroundColor: preset.hex }"
              />
            </div>

            <div class="text-[11px] font-medium text-zinc-500 pt-1">{{ t('tools.colorStudio.recent') }}</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="hex in colorHistory"
                :key="hex"
                type="button"
                :title="hex"
                @click="selectSwatchHex(hex)"
                class="w-6 h-6 rounded-lg border border-black/15 dark:border-white/15 hover:scale-110 transition-transform cursor-pointer"
                :style="{ backgroundColor: hex }"
              />
            </div>
          </div>
        </div>

        <!-- 右侧：三标签内容区 -->
        <div class="lg:col-span-8 space-y-4">
          <!-- TAB 1: 多格式转换 + 通道微调 + 配色方案 -->
          <template v-if="activeTab === 'converter'">
            <!-- 全格式输出网格 -->
            <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
              <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {{ t('tools.colorStudio.formatsTitle') }}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  v-for="item in formatCards"
                  :key="item.id"
                  class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800"
                >
                  <div class="min-w-0">
                    <div class="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                      {{ item.label }}
                    </div>
                    <div class="font-mono text-xs text-zinc-900 dark:text-zinc-100 truncate select-all mt-0.5">
                      {{ item.value }}
                    </div>
                  </div>
                  <CopyButton :text="item.value" variant="icon" />
                </div>
              </div>
            </div>

            <!-- 精细通道滑块 (OKLCH / HSL / RGB) -->
            <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {{ t('tools.colorStudio.channelSliders') }}
                </span>
                <div class="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-[11px]">
                  <button
                    v-for="m in (['oklch', 'hsl', 'rgb'] as SliderMode[])"
                    :key="m"
                    type="button"
                    @click="sliderMode = m"
                    class="px-2.5 py-0.5 rounded-md font-mono uppercase transition-colors cursor-pointer"
                    :class="
                      sliderMode === m
                        ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 font-semibold shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                    "
                  >
                    {{ m }}
                  </button>
                </div>
              </div>

              <div v-if="sliderMode === 'oklch'" class="space-y-2.5 text-xs">
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Lightness (L)</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="0.5"
                    :value="(currentOklch.l * 100).toFixed(1)"
                    @input="updateOklchChannel('l', Number(($event.target as HTMLInputElement).value) / 100)"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ (currentOklch.l * 100).toFixed(1) }}%</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Chroma (C)</span>
                  <input
                    type="range"
                    min="0"
                    max="0.37"
                    step="0.002"
                    :value="currentOklch.c.toFixed(3)"
                    @input="updateOklchChannel('c', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ currentOklch.c.toFixed(3) }}</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Hue (H)</span>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="1"
                    :value="currentOklch.h.toFixed(0)"
                    @input="updateOklchChannel('h', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ currentOklch.h.toFixed(1) }}°</span>
                </div>
              </div>

              <div v-else-if="sliderMode === 'hsl'" class="space-y-2.5 text-xs">
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Hue (H)</span>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    :value="Math.round(currentHsl.h)"
                    @input="updateHslChannel('h', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ Math.round(currentHsl.h) }}°</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Saturation (S)</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    :value="Math.round(currentHsl.s)"
                    @input="updateHslChannel('s', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ Math.round(currentHsl.s) }}%</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-zinc-500">Lightness (L)</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    :value="Math.round(currentHsl.l)"
                    @input="updateHslChannel('l', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-600 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ Math.round(currentHsl.l) }}%</span>
                </div>
              </div>

              <div v-else class="space-y-2.5 text-xs">
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-rose-500 font-medium">Red (R)</span>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    :value="currentRgba.r"
                    @input="updateRgbChannel('r', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-rose-500 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ currentRgba.r }}</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-emerald-500 font-medium">Green (G)</span>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    :value="currentRgba.g"
                    @input="updateRgbChannel('g', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-emerald-500 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ currentRgba.g }}</span>
                </div>
                <div class="grid grid-cols-12 items-center gap-2">
                  <span class="col-span-3 text-blue-500 font-medium">Blue (B)</span>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    :value="currentRgba.b"
                    @input="updateRgbChannel('b', Number(($event.target as HTMLInputElement).value))"
                    class="col-span-7 accent-blue-500 cursor-pointer"
                  />
                  <span class="col-span-2 text-right font-mono">{{ currentRgba.b }}</span>
                </div>
              </div>
            </div>

            <!-- 色彩搭配方案 (OKLCH Harmonies) -->
            <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {{ t('tools.colorStudio.harmoniesTitle') }}
                </span>
                <span class="text-[11px] text-zinc-400">{{ t('tools.colorStudio.clickToApply') }}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div
                  v-for="group in harmonies"
                  :key="group.id"
                  class="rounded-xl border border-zinc-200/70 dark:border-zinc-800 p-2.5 space-y-2 bg-zinc-50/60 dark:bg-zinc-950/40"
                >
                  <div class="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                    {{ t(`tools.colorStudio.harmonies.${group.id}`) }}
                  </div>
                  <div class="flex rounded-lg overflow-hidden h-10 border border-black/10 dark:border-white/10">
                    <button
                      v-for="(swatch, sIdx) in group.colors"
                      :key="`${group.id}-${sIdx}`"
                      type="button"
                      :title="`${swatch.label}: ${swatch.hex}`"
                      @click="selectSwatchHex(swatch.hex)"
                      class="flex-1 h-full relative group/sw cursor-pointer transition-transform hover:scale-y-105"
                      :style="{ backgroundColor: swatch.hex }"
                    >
                      <span class="opacity-0 group-hover/sw:opacity-100 transition-opacity absolute inset-x-0 bottom-0.5 text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {{ swatch.hex.slice(1) }}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- TAB 2: OKLCH 50-950 色阶生成与导出 -->
          <template v-else-if="activeTab === 'palette'">
            <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {{ t('tools.colorStudio.scaleTitle') }}
                  </div>
                  <p class="text-[11px] text-zinc-500 mt-0.5">
                    {{ t('tools.colorStudio.scaleDesc') }}
                  </p>
                </div>

                <div class="flex items-center gap-2">
                  <input
                    v-model="scaleTokenName"
                    type="text"
                    placeholder="brand"
                    class="w-28 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                  />
                  <label class="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
                    <input v-model="scaleUseOklch" type="checkbox" class="rounded text-blue-600" />
                    <span>OKLCH</span>
                  </label>
                </div>
              </div>

              <!-- 11 级色卡 -->
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                <button
                  v-for="shade in paletteShades"
                  :key="shade.step"
                  type="button"
                  @click="copyShadeHex(scaleUseOklch ? shade.oklchCss : shade.hex, shade.step)"
                  class="group relative flex flex-col justify-between p-2.5 h-24 rounded-xl border border-black/10 dark:border-white/10 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                  :style="{ backgroundColor: shade.hex, color: shade.recommendedText }"
                >
                  <div class="flex items-center justify-between gap-1">
                    <span class="text-xs font-bold font-mono">{{ shade.step }}</span>
                    <span
                      v-if="shade.isBase"
                      class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-black/20 backdrop-blur-xs"
                    >
                      BASE
                    </span>
                    <Check v-else-if="copiedShadeStep === shade.step" class="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div class="font-mono text-[11px] font-semibold">
                      {{ copiedShadeStep === shade.step ? t('common.copied') : shade.hex }}
                    </div>
                    <div class="font-mono text-[9px] opacity-75">
                      W {{ shade.contrastWhite.toFixed(1) }} · B {{ shade.contrastBlack.toFixed(1) }}
                    </div>
                  </div>
                </button>
              </div>

              <!-- 导出代码框 -->
              <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-[11px]">
                    <button
                      v-for="fmt in ([
                        { id: 'tailwind-v4', label: 'Tailwind v4 @theme' },
                        { id: 'css', label: 'CSS Variables' },
                        { id: 'tailwind-v3', label: 'Tailwind v3' },
                        { id: 'json', label: 'JSON' },
                      ] as { id: ScaleExportFormat; label: string }[])"
                      :key="fmt.id"
                      type="button"
                      @click="scaleExportFormat = fmt.id"
                      class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer"
                      :class="
                        scaleExportFormat === fmt.id
                          ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                          : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                      "
                    >
                      {{ fmt.label }}
                    </button>
                  </div>
                  <CopyButton :text="scaleSnippet" />
                </div>

                <pre class="p-3.5 rounded-xl bg-zinc-950 text-zinc-100 font-mono text-xs overflow-x-auto leading-relaxed">{{ scaleSnippet }}</pre>
              </div>
            </div>
          </template>

          <!-- TAB 3: WCAG 2.1 / APCA 无障碍对比度校验 -->
          <template v-else>
            <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
              <!-- 前景色 / 背景色输入 -->
              <div class="grid grid-cols-1 sm:grid-cols-11 gap-2.5 items-end">
                <div class="sm:col-span-5 space-y-1.5">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-zinc-700 dark:text-zinc-300">{{ t('tools.colorStudio.foreground') }}</span>
                    <button
                      type="button"
                      @click="applyCurrentToContrast('fg')"
                      class="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {{ t('tools.colorStudio.useCurrent') }}
                    </button>
                  </div>
                  <div class="flex items-center gap-2">
                    <span
                      class="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 shrink-0"
                      :style="{ backgroundColor: rgbaToHex(contrastFg, contrastFg.a < 0.999) }"
                    />
                    <input
                      v-model="contrastFgText"
                      type="text"
                      @input="handleContrastFgInput"
                      class="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div class="sm:col-span-1 flex justify-center pb-1">
                  <button
                    type="button"
                    @click="swapContrastColors"
                    class="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    :title="t('tools.colorStudio.swapColors')"
                  >
                    <ArrowLeftRight class="w-4 h-4" />
                  </button>
                </div>

                <div class="sm:col-span-5 space-y-1.5">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-zinc-700 dark:text-zinc-300">{{ t('tools.colorStudio.background') }}</span>
                    <button
                      type="button"
                      @click="applyCurrentToContrast('bg')"
                      class="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {{ t('tools.colorStudio.useCurrent') }}
                    </button>
                  </div>
                  <div class="flex items-center gap-2">
                    <span
                      class="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 shrink-0"
                      :style="{ backgroundColor: rgbaToHex(contrastBg, contrastBg.a < 0.999) }"
                    />
                    <input
                      v-model="contrastBgText"
                      type="text"
                      @input="handleContrastBgInput"
                      class="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <!-- 实时文字与组件预览 -->
              <div
                class="rounded-2xl p-5 border border-black/10 dark:border-white/10 space-y-2.5 transition-colors"
                :style="{
                  backgroundColor: rgbaToHex(contrastBg, contrastBg.a < 0.999),
                  color: rgbaToHex(contrastFg, contrastFg.a < 0.999),
                }"
              >
                <div class="text-lg font-bold tracking-tight">
                  {{ t('tools.colorStudio.previewHeading') }}
                </div>
                <p class="text-sm leading-relaxed opacity-95">
                  {{ t('tools.colorStudio.previewBody') }}
                </p>
                <div class="pt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    class="px-2.5 py-1 rounded-lg font-semibold border"
                    :style="{ borderColor: rgbaToHex(contrastFg, false) }"
                  >
                    Primary Badge
                  </span>
                  <span class="font-mono opacity-85">14px Regular · 18px Bold</span>
                </div>
              </div>

              <!-- WCAG 2.1 + APCA 指标读数 -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3.5 text-center">
                  <div class="text-[11px] text-zinc-500">WCAG 2.1 Contrast</div>
                  <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
                    {{ contrastResult.ratioFormatted }}
                  </div>
                </div>
                <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3.5 text-center">
                  <div class="text-[11px] text-zinc-500">APCA Perceptual (WCAG 3)</div>
                  <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
                    {{ contrastResult.apcaFormatted }}
                  </div>
                </div>
                <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3.5 flex flex-col justify-center gap-1.5 text-xs">
                  <div class="flex items-center justify-between">
                    <span>AA Normal (≥ 4.5)</span>
                    <CheckCircle2 v-if="contrastResult.aaNormal" class="w-4 h-4 text-emerald-500" />
                    <XCircle v-else class="w-4 h-4 text-rose-500" />
                  </div>
                  <div class="flex items-center justify-between">
                    <span>AA Large / UI (≥ 3.0)</span>
                    <CheckCircle2 v-if="contrastResult.aaLarge" class="w-4 h-4 text-emerald-500" />
                    <XCircle v-else class="w-4 h-4 text-rose-500" />
                  </div>
                  <div class="flex items-center justify-between">
                    <span>AAA Normal (≥ 7.0)</span>
                    <CheckCircle2 v-if="contrastResult.aaaNormal" class="w-4 h-4 text-emerald-500" />
                    <XCircle v-else class="w-4 h-4 text-rose-500" />
                  </div>
                </div>
              </div>

              <!-- 未达标时一键推荐最接近的达标前景色 -->
              <div
                v-if="contrastResult.suggestedAA || contrastResult.suggestedAAA"
                class="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <span class="text-amber-700 dark:text-amber-300 font-medium">
                  {{ t('tools.colorStudio.autoFixHint') }}
                </span>
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    v-if="contrastResult.suggestedAA"
                    type="button"
                    @click="applySuggestedForeground(contrastResult.suggestedAA)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500 font-mono cursor-pointer"
                  >
                    <span
                      class="w-3 h-3 rounded-full border border-black/15"
                      :style="{ backgroundColor: rgbaToHex(contrastResult.suggestedAA) }"
                    />
                    <span>AA: {{ rgbaToHex(contrastResult.suggestedAA) }}</span>
                  </button>
                  <button
                    v-if="contrastResult.suggestedAAA"
                    type="button"
                    @click="applySuggestedForeground(contrastResult.suggestedAAA)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-blue-500 font-mono cursor-pointer"
                  >
                    <span
                      class="w-3 h-3 rounded-full border border-black/15"
                      :style="{ backgroundColor: rgbaToHex(contrastResult.suggestedAAA) }"
                    />
                    <span>AAA: {{ rgbaToHex(contrastResult.suggestedAAA) }}</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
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
  background-size: 10px 10px;
  background-position: 0 0, 0 5px, 5px -5px, -5px 0;
}

:global(.dark) .checkerboard-bg {
  background-image:
    linear-gradient(45deg, #3f3f46 25%, transparent 25%),
    linear-gradient(-45deg, #3f3f46 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #3f3f46 75%),
    linear-gradient(-45deg, transparent 75%, #3f3f46 75%);
}

.color-slider::-webkit-slider-thumb {
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  background: #ffffff;
  border: 2px solid #2563eb;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  cursor: pointer;
}

.color-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 9999px;
  background: #ffffff;
  border: 2px solid #2563eb;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  cursor: pointer;
}
</style>
