<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  ArrowLeftRight,
  BadgeJapaneseYen,
  BookOpen,
  Languages,
  Sparkles,
  Trash2,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import {
  convertChineseVariant,
  convertHanziToPinyin,
  numberToRmbUppercase,
  RMB_PRESETS,
  rmbUppercaseToNumber,
  type ChineseVariant,
  type PinyinCaseStyle,
  type PinyinMode,
  type PinyinOutputKind,
  type PinyinResult,
  type PinyinToneStyle,
  type VariantConversionDiff,
} from './chineseConverterUtils';

const { t } = useI18n();

type ActiveTab = 'variant' | 'pinyin' | 'rmb';

const activeTab = ref<ActiveTab>('variant');

// ==================== TAB 1: 简繁互转 ====================
const variantFrom = ref<ChineseVariant>('cn');
const variantTo = ref<ChineseVariant>('twp');
const variantInput = ref(
  '软件开发工具箱默认支持离线运行，服务器与内存配置信息均在本地安全处理。',
);
const variantShowDiff = ref(true);
const variantLoading = ref(false);
const variantResult = ref<VariantConversionDiff>({
  converted: '',
  changedCount: 0,
  segments: [],
});

const variantOptions: { value: ChineseVariant; labelKey: string }[] = [
  { value: 'cn', labelKey: 'tools.chineseConverter.variants.cn' },
  { value: 't', labelKey: 'tools.chineseConverter.variants.t' },
  { value: 'tw', labelKey: 'tools.chineseConverter.variants.tw' },
  { value: 'twp', labelKey: 'tools.chineseConverter.variants.twp' },
  { value: 'hk', labelKey: 'tools.chineseConverter.variants.hk' },
];

const variantPresets: { labelKey: string; from: ChineseVariant; to: ChineseVariant }[] = [
  { labelKey: 'tools.chineseConverter.presets.cnToT', from: 'cn', to: 't' },
  { labelKey: 'tools.chineseConverter.presets.cnToTwp', from: 'cn', to: 'twp' },
  { labelKey: 'tools.chineseConverter.presets.cnToHk', from: 'cn', to: 'hk' },
  { labelKey: 'tools.chineseConverter.presets.tToCn', from: 't', to: 'cn' },
  { labelKey: 'tools.chineseConverter.presets.twpToCn', from: 'twp', to: 'cn' },
];

let variantRunId = 0;
async function runVariantConversion() {
  const id = ++variantRunId;
  variantLoading.value = true;
  try {
    const res = await convertChineseVariant(variantInput.value, variantFrom.value, variantTo.value);
    if (id === variantRunId) {
      variantResult.value = res;
    }
  } finally {
    if (id === variantRunId) variantLoading.value = false;
  }
}

function swapVariantDirection() {
  const prevFrom = variantFrom.value;
  variantFrom.value = variantTo.value;
  variantTo.value = prevFrom;
  if (variantResult.value.converted) {
    variantInput.value = variantResult.value.converted;
  }
}

watch([variantInput, variantFrom, variantTo], () => {
  void runVariantConversion();
}, { immediate: true });

// ==================== TAB 2: 汉字转拼音 ====================
const pinyinInput = ref('重庆银行软件开发工具箱\n单于\n曾国藩\n解缙');
const pinyinTone = ref<PinyinToneStyle>('symbol');
const pinyinOutputKind = ref<PinyinOutputKind>('full');
const pinyinCase = ref<PinyinCaseStyle>('lower');
const pinyinMode = ref<PinyinMode>('normal');
const pinyinSeparator = ref(' ');
const pinyinVForUmlaut = ref(false);
const pinyinKeepNonZh = ref(true);
const pinyinLoading = ref(false);
const pinyinResult = ref<PinyinResult>({
  output: '',
  initials: '',
  pairs: [],
  polyphonicItems: [],
});

let pinyinRunId = 0;
async function runPinyinConversion() {
  const id = ++pinyinRunId;
  pinyinLoading.value = true;
  try {
    const res = await convertHanziToPinyin(pinyinInput.value, {
      toneStyle: pinyinTone.value,
      outputKind: pinyinOutputKind.value,
      caseStyle: pinyinCase.value,
      mode: pinyinMode.value,
      separator: pinyinSeparator.value,
      vForUmlaut: pinyinVForUmlaut.value,
      keepNonZh: pinyinKeepNonZh.value,
    });
    if (id === pinyinRunId) {
      pinyinResult.value = res;
    }
  } finally {
    if (id === pinyinRunId) pinyinLoading.value = false;
  }
}

function loadPinyinSurnameSample() {
  pinyinMode.value = 'surname';
  pinyinInput.value = '单雄信\n仇英\n解缙\n区星\n曾参\n查良镛';
}

function loadPinyinPolyphoneSample() {
  pinyinMode.value = 'normal';
  pinyinInput.value = '重庆银行行长重申重要行业规范，长远发展需要绿色旅游策略。';
}

watch(
  [
    pinyinInput,
    pinyinTone,
    pinyinOutputKind,
    pinyinCase,
    pinyinMode,
    pinyinSeparator,
    pinyinVForUmlaut,
    pinyinKeepNonZh,
  ],
  () => {
    void runPinyinConversion();
  },
  { immediate: true },
);

// ==================== TAB 3: 人民币金额大写 ====================
const rmbDirection = ref<'to-upper' | 'to-number'>('to-upper');
const rmbNumberInput = ref('123456.78');
const rmbZhengAfterJiao = ref(true);
const rmbReverseInput = ref('壹拾贰万叁仟肆佰伍拾陆元柒角捌分');

const rmbForwardResult = computed(() =>
  numberToRmbUppercase(rmbNumberInput.value, {
    zhengAfterJiao: rmbZhengAfterJiao.value,
  }),
);

const rmbReverseResult = computed(() => rmbUppercaseToNumber(rmbReverseInput.value));

function syncForwardToReverse() {
  if (rmbForwardResult.value.valid) {
    rmbReverseInput.value = rmbForwardResult.value.rmbUppercase;
    rmbDirection.value = 'to-number';
  }
}

function syncReverseToForward() {
  if (rmbReverseResult.value.valid) {
    rmbNumberInput.value = rmbReverseResult.value.amount;
    rmbDirection.value = 'to-upper';
  }
}
</script>

<template>
  <ToolContainer
    toolId="chinese-converter"
    nameKey="tools.chineseConverter.name"
    descKey="tools.chineseConverter.desc"
    :icon="Languages"
    :wide="true"
    :fullHeight="false"
  >
    <div class="space-y-4">
      <!-- 顶部三模式分页 -->
      <div class="inline-flex flex-wrap rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1 border border-zinc-200/80 dark:border-zinc-700/70 text-xs">
        <button
          type="button"
          @click="activeTab = 'variant'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
          :class="
            activeTab === 'variant'
              ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          "
        >
          <Languages class="w-3.5 h-3.5" />
          <span>{{ t('tools.chineseConverter.tabs.variant') }}</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'pinyin'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
          :class="
            activeTab === 'pinyin'
              ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          "
        >
          <BookOpen class="w-3.5 h-3.5" />
          <span>{{ t('tools.chineseConverter.tabs.pinyin') }}</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'rmb'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
          :class="
            activeTab === 'rmb'
              ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          "
        >
          <BadgeJapaneseYen class="w-3.5 h-3.5" />
          <span>{{ t('tools.chineseConverter.tabs.rmb') }}</span>
        </button>
      </div>

      <!-- ==================== TAB 1: 简繁互转 ==================== -->
      <div v-if="activeTab === 'variant'" class="space-y-4">
        <!-- 快捷预设与方向选择 -->
        <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <select
              v-model="variantFrom"
              class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
            >
              <option v-for="opt in variantOptions" :key="opt.value" :value="opt.value">
                {{ t(opt.labelKey) }}
              </option>
            </select>

            <button
              type="button"
              @click="swapVariantDirection"
              class="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
              :title="t('tools.chineseConverter.swap')"
            >
              <ArrowLeftRight class="w-3.5 h-3.5" />
            </button>

            <select
              v-model="variantTo"
              class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
            >
              <option v-for="opt in variantOptions" :key="opt.value" :value="opt.value">
                {{ t(opt.labelKey) }}
              </option>
            </select>

            <label class="ml-auto inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
              <input v-model="variantShowDiff" type="checkbox" class="rounded text-blue-600" />
              <span>{{ t('tools.chineseConverter.highlightDiff') }}</span>
            </label>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="p in variantPresets"
              :key="`${p.from}-${p.to}`"
              type="button"
              @click="variantFrom = p.from; variantTo = p.to"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer"
              :class="
                variantFrom === p.from && variantTo === p.to
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              "
            >
              {{ t(p.labelKey) }}
            </button>
          </div>
        </div>

        <!-- 双栏编辑与转换输出 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ t('common.input') }}</span>
              <div class="flex items-center gap-2">
                <span class="font-mono text-[11px] text-zinc-400">{{ variantInput.length }} {{ t('common.chars') }}</span>
                <button
                  type="button"
                  @click="variantInput = ''"
                  class="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 cursor-pointer"
                  :title="t('common.clear')"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <textarea
              v-model="variantInput"
              rows="9"
              :placeholder="t('tools.chineseConverter.variantPlaceholder')"
              class="w-full flex-1 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500 resize-y leading-relaxed"
            />
          </div>

          <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between text-xs">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ t('common.output') }}</span>
                <span class="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-mono">
                  {{ t('tools.chineseConverter.changedCount', { count: variantResult.changedCount }) }}
                </span>
              </div>
              <CopyButton :text="variantResult.converted" />
            </div>

            <div
              v-if="variantShowDiff"
              class="w-full flex-1 min-h-[212px] p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed whitespace-pre-wrap break-words selectable-text overflow-y-auto"
            >
              <span v-if="variantLoading" class="text-xs text-zinc-400">...</span>
              <template v-else-if="variantResult.segments.length">
                <template v-for="(seg, idx) in variantResult.segments" :key="idx">
                  <span
                    v-if="seg.changed"
                    class="rounded-xs px-0.5 bg-blue-500/15 dark:bg-blue-400/25 text-blue-700 dark:text-blue-200 font-medium"
                  >{{ seg.text }}</span>
                  <template v-else>{{ seg.text }}</template>
                </template>
              </template>
              <span v-else class="text-xs text-zinc-400">{{ t('tools.chineseConverter.emptyOutput') }}</span>
            </div>

            <textarea
              v-else
              :value="variantResult.converted"
              readonly
              rows="9"
              class="w-full flex-1 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 outline-none resize-y leading-relaxed"
            />
          </div>
        </div>
      </div>

      <!-- ==================== TAB 2: 汉字转拼音 ==================== -->
      <div v-else-if="activeTab === 'pinyin'" class="space-y-4">
        <!-- 拼音配置面板 -->
        <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <!-- 输出格式 -->
            <div class="inline-flex flex-wrap rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5">
              <button
                v-for="k in ([
                  { id: 'full', label: t('tools.chineseConverter.pinyinKinds.full') },
                  { id: 'initials', label: t('tools.chineseConverter.pinyinKinds.initials') },
                  { id: 'ruby', label: t('tools.chineseConverter.pinyinKinds.ruby') },
                  { id: 'slug-kebab', label: 'kebab-case' },
                  { id: 'slug-snake', label: 'snake_case' },
                  { id: 'slug-camel', label: 'camelCase' },
                ] as { id: PinyinOutputKind; label: string }[])"
                :key="k.id"
                type="button"
                @click="pinyinOutputKind = k.id"
                class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer"
                :class="
                  pinyinOutputKind === k.id
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                "
              >
                {{ k.label }}
              </button>
            </div>

            <!-- 示例速填 -->
            <div class="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                @click="loadPinyinPolyphoneSample"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                <Sparkles class="w-3 h-3 text-amber-500" />
                <span>{{ t('tools.chineseConverter.polyphoneSample') }}</span>
              </button>
              <button
                type="button"
                @click="loadPinyinSurnameSample"
                class="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
              >
                {{ t('tools.chineseConverter.surnameSample') }}
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <!-- 识别模式 -->
            <label class="inline-flex items-center gap-1.5">
              <span class="text-zinc-500">{{ t('tools.chineseConverter.modeLabel') }}</span>
              <select
                v-model="pinyinMode"
                class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
              >
                <option value="normal">{{ t('tools.chineseConverter.modes.normal') }}</option>
                <option value="surname">{{ t('tools.chineseConverter.modes.surname') }}</option>
              </select>
            </label>

            <!-- 声调风格 -->
            <label class="inline-flex items-center gap-1.5">
              <span class="text-zinc-500">{{ t('tools.chineseConverter.toneLabel') }}</span>
              <select
                v-model="pinyinTone"
                class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
              >
                <option value="symbol">{{ t('tools.chineseConverter.tones.symbol') }}</option>
                <option value="num">{{ t('tools.chineseConverter.tones.num') }}</option>
                <option value="none">{{ t('tools.chineseConverter.tones.none') }}</option>
              </select>
            </label>

            <!-- 大小写 -->
            <label class="inline-flex items-center gap-1.5">
              <span class="text-zinc-500">{{ t('tools.chineseConverter.caseLabel') }}</span>
              <select
                v-model="pinyinCase"
                class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
              >
                <option value="lower">lowercase</option>
                <option value="capitalize">Capitalize</option>
                <option value="upper">UPPERCASE</option>
              </select>
            </label>

            <!-- 分隔符 -->
            <label class="inline-flex items-center gap-1.5">
              <span class="text-zinc-500">{{ t('tools.chineseConverter.sepLabel') }}</span>
              <select
                v-model="pinyinSeparator"
                class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
              >
                <option value=" ">{{ t('tools.chineseConverter.seps.space') }}</option>
                <option value="">{{ t('tools.chineseConverter.seps.none') }}</option>
                <option value="-">-</option>
                <option value="_">_</option>
              </select>
            </label>

            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-zinc-600 dark:text-zinc-300">
              <input v-model="pinyinVForUmlaut" type="checkbox" class="rounded text-blue-600" />
              <span>ü → v</span>
            </label>

            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none text-zinc-600 dark:text-zinc-300">
              <input v-model="pinyinKeepNonZh" type="checkbox" class="rounded text-blue-600" />
              <span>{{ t('tools.chineseConverter.keepNonZh') }}</span>
            </label>
          </div>
        </div>

        <!-- 拼音输入输出 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ t('common.input') }}</span>
              <button
                type="button"
                @click="pinyinInput = ''"
                class="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 cursor-pointer"
                :title="t('common.clear')"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              v-model="pinyinInput"
              rows="8"
              :placeholder="t('tools.chineseConverter.pinyinPlaceholder')"
              class="w-full flex-1 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500 resize-y leading-relaxed"
            />
          </div>

          <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ t('common.output') }}</span>
              <div class="flex items-center gap-2">
                <CopyButton :text="pinyinResult.initials" :label="t('tools.chineseConverter.copyInitials')" />
                <CopyButton :text="pinyinResult.output" />
              </div>
            </div>

            <!-- Ruby 逐字注音视图 -->
            <div
              v-if="pinyinOutputKind === 'ruby'"
              class="w-full flex-1 min-h-[188px] p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 leading-10 overflow-y-auto selectable-text"
            >
              <template v-for="(item, idx) in pinyinResult.pairs" :key="idx">
                <br v-if="item.char === '\n'" />
                <ruby
                  v-else-if="item.isHanzi"
                  class="mx-0.5 inline-flex flex-col-reverse items-center align-bottom"
                >
                  <span
                    class="text-base font-medium text-zinc-900 dark:text-zinc-100"
                    :class="item.polyphonic.length > 1 ? 'underline decoration-amber-500/70 decoration-dotted underline-offset-4' : ''"
                  >{{ item.char }}</span>
                  <rt class="text-[11px] font-mono text-blue-600 dark:text-blue-400 leading-none mb-0.5">
                    {{ item.pinyin }}
                  </rt>
                </ruby>
                <span v-else class="text-base text-zinc-600 dark:text-zinc-400">{{ item.char }}</span>
              </template>
            </div>

            <!-- 文本拼音输出 -->
            <textarea
              v-else
              :value="pinyinLoading ? '...' : pinyinResult.output"
              readonly
              rows="6"
              class="w-full flex-1 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-sm text-zinc-900 dark:text-zinc-100 outline-none resize-y leading-relaxed"
            />

            <!-- 首字母缩写快捷栏 -->
            <div
              v-if="pinyinResult.initials"
              class="px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0">
                <span class="text-[10px] font-semibold uppercase text-zinc-400 mr-2">
                  {{ t('tools.chineseConverter.initialsQuick') }}
                </span>
                <span class="font-mono text-zinc-800 dark:text-zinc-200 break-all">
                  {{ pinyinResult.initials.replace(/\n/g, ' / ') }}
                </span>
              </div>
              <CopyButton :text="pinyinResult.initials" variant="icon" />
            </div>
          </div>
        </div>

        <!-- 多音字核对面板 -->
        <div
          v-if="pinyinResult.polyphonicItems.length > 0"
          class="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2"
        >
          <div class="text-xs font-semibold text-amber-700 dark:text-amber-300">
            {{ t('tools.chineseConverter.polyphonicDetected', { count: pinyinResult.polyphonicItems.length }) }}
          </div>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="item in pinyinResult.polyphonicItems"
              :key="item.char"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-800/50 text-xs"
            >
              <span class="font-bold text-zinc-900 dark:text-zinc-100">{{ item.char }}</span>
              <span class="font-mono text-[11px] text-zinc-500">{{ item.readings.join(' / ') }}</span>
            </span>
          </div>
        </div>
      </div>

      <!-- ==================== TAB 3: 人民币财务金额大写 ==================== -->
      <div v-else class="space-y-4">
        <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5 text-xs">
              <button
                type="button"
                @click="rmbDirection = 'to-upper'"
                class="px-3 py-1 rounded-md font-medium transition-colors cursor-pointer"
                :class="
                  rmbDirection === 'to-upper'
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                "
              >
                {{ t('tools.chineseConverter.rmbToUpper') }}
              </button>
              <button
                type="button"
                @click="rmbDirection = 'to-number'"
                class="px-3 py-1 rounded-md font-medium transition-colors cursor-pointer"
                :class="
                  rmbDirection === 'to-number'
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                "
              >
                {{ t('tools.chineseConverter.rmbToNumber') }}
              </button>
            </div>

            <label
              v-if="rmbDirection === 'to-upper'"
              class="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none"
            >
              <input v-model="rmbZhengAfterJiao" type="checkbox" class="rounded text-blue-600" />
              <span>{{ t('tools.chineseConverter.zhengAfterJiao') }}</span>
            </label>
          </div>

          <!-- 正向：阿拉伯数字 -> 人民币大写 -->
          <template v-if="rmbDirection === 'to-upper'">
            <div class="space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <input
                  v-model="rmbNumberInput"
                  type="text"
                  spellcheck="false"
                  :placeholder="t('tools.chineseConverter.rmbNumberPlaceholder')"
                  class="flex-1 min-w-52 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-base text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                />
                <button
                  v-if="rmbForwardResult.valid"
                  type="button"
                  @click="syncForwardToReverse"
                  class="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <ArrowLeftRight class="w-3.5 h-3.5" />
                  <span>{{ t('tools.chineseConverter.verifyReverse') }}</span>
                </button>
              </div>

              <!-- 边界测试快捷金额 -->
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="p in RMB_PRESETS"
                  :key="p.value"
                  type="button"
                  @click="rmbNumberInput = p.value"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {{ p.label }} ({{ p.value }})
                </button>
              </div>
            </div>

            <div
              v-if="!rmbForwardResult.valid"
              class="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-xs text-rose-600 dark:text-rose-400"
            >
              {{
                rmbForwardResult.error === 'overflow'
                  ? t('tools.chineseConverter.rmbOverflow')
                  : t('tools.chineseConverter.rmbInvalid')
              }}
            </div>

            <template v-else>
              <!-- 大号财务大写主卡片 -->
              <div class="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 flex flex-wrap items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {{ t('tools.chineseConverter.rmbUppercaseLabel') }}
                  </div>
                  <div class="text-lg sm:text-xl font-bold tracking-wide text-zinc-900 dark:text-zinc-100 break-all select-all">
                    {{ rmbForwardResult.rmbUppercase }}
                  </div>
                </div>
                <CopyButton :text="rmbForwardResult.rmbUppercase" variant="primary" />
              </div>

              <!-- 辅助格式：千分位金额 + 普通中文 -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-[10px] font-semibold uppercase text-zinc-400">
                      {{ t('tools.chineseConverter.currencyFormatted') }}
                    </div>
                    <div class="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                      {{ rmbForwardResult.formattedCurrency }}
                    </div>
                  </div>
                  <CopyButton :text="rmbForwardResult.formattedCurrency" variant="icon" />
                </div>

                <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-[10px] font-semibold uppercase text-zinc-400">
                      {{ t('tools.chineseConverter.chinesePlainLabel') }}
                    </div>
                    <div class="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                      {{ rmbForwardResult.chinesePlain }}
                    </div>
                  </div>
                  <CopyButton :text="rmbForwardResult.chinesePlain" variant="icon" />
                </div>
              </div>

              <!-- 财务票据拆位核对格 -->
              <div class="space-y-1.5">
                <div class="text-[11px] font-semibold text-zinc-500">
                  {{ t('tools.chineseConverter.ledgerGridTitle') }}
                </div>
                <div class="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <div class="grid grid-cols-14 min-w-[560px] divide-x divide-zinc-200 dark:divide-zinc-800 text-center">
                    <div
                      v-for="(cell, idx) in rmbForwardResult.ledgerCells"
                      :key="idx"
                      class="py-2 px-1"
                      :class="
                        cell.active
                          ? 'bg-white dark:bg-zinc-900'
                          : 'bg-zinc-50/70 dark:bg-zinc-950/40 opacity-45'
                      "
                    >
                      <div class="text-[10px] text-zinc-400 font-medium">{{ cell.unit }}</div>
                      <div
                        class="text-sm font-bold mt-1"
                        :class="
                          cell.active
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-zinc-400'
                        "
                      >
                        {{ cell.char || '—' }}
                      </div>
                      <div class="text-[10px] font-mono text-zinc-500 mt-0.5">{{ cell.digit || ' ' }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </template>

          <!-- 反向：人民币大写 -> 阿拉伯数字 -->
          <template v-else>
            <div class="flex flex-wrap items-center gap-2">
              <input
                v-model="rmbReverseInput"
                type="text"
                :placeholder="t('tools.chineseConverter.rmbReversePlaceholder')"
                class="flex-1 min-w-60 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-base text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
              />
              <button
                v-if="rmbReverseResult.valid"
                type="button"
                @click="syncReverseToForward"
                class="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                <ArrowLeftRight class="w-3.5 h-3.5" />
                <span>{{ t('tools.chineseConverter.backToForward') }}</span>
              </button>
            </div>

            <div
              v-if="!rmbReverseResult.valid"
              class="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-xs text-rose-600 dark:text-rose-400"
            >
              {{ t('tools.chineseConverter.rmbReverseInvalid') }}
            </div>

            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 flex items-center justify-between gap-2">
                <div>
                  <div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {{ t('tools.chineseConverter.parsedAmount') }}
                  </div>
                  <div class="text-xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {{ rmbReverseResult.amount }}
                  </div>
                </div>
                <CopyButton :text="rmbReverseResult.amount" variant="primary" />
              </div>

              <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-4 flex items-center justify-between gap-2">
                <div>
                  <div class="text-[11px] font-semibold text-zinc-500">
                    {{ t('tools.chineseConverter.currencyFormatted') }}
                  </div>
                  <div class="text-xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {{ rmbReverseResult.formattedCurrency }}
                  </div>
                </div>
                <CopyButton :text="rmbReverseResult.formattedCurrency" />
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>
