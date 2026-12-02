<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AlertTriangle,
  Binary,
  Calculator,
  RotateCcw,
  Sigma,
  Sparkles,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import {
  evaluateBitwiseExpression,
  FLOAT_PRESETS,
  inspectFloatBits,
  numberToBits,
  parseFloatInputExpression,
  parseHexToFloatBits,
  parseIntegerLiteral,
  stepFloatBitsByUlp,
  summarizeBigInt,
  toUnsigned,
  type BitWidth,
  type FloatWidth,
} from './floatBitwiseUtils';

const { t, locale } = useI18n();
const isZh = computed(() => locale.value.startsWith('zh'));

const activeTab = ref<'ieee754' | 'bitwise'>('ieee754');

// ==================== TAB 1: IEEE-754 浮点数透视 ====================
const floatWidth = ref<FloatWidth>(32);
const floatInput = ref('0.1');
const hexInput = ref('0x3DCCCCCD');
const floatBits = ref<bigint>(numberToBits(0.1, 32));
const floatInputError = ref('');
const hexInputError = ref('');

const breakdown = computed(() => inspectFloatBits(floatBits.value, floatWidth.value));

function syncInputsFromBits(bits: bigint) {
  const b = inspectFloatBits(bits, floatWidth.value);
  floatInput.value = b.displayValue;
  hexInput.value = b.hexBigEndian;
  floatInputError.value = '';
  hexInputError.value = '';
}

function switchFloatWidth(w: FloatWidth) {
  if (floatWidth.value === w) return;
  const currentNum = breakdown.value.jsNumber;
  floatWidth.value = w;
  const newBits = numberToBits(currentNum, w);
  floatBits.value = newBits;
  syncInputsFromBits(newBits);
}

function handleFloatDecimalInput() {
  floatInputError.value = '';
  const num = parseFloatInputExpression(floatInput.value);
  if (num === null) {
    floatInputError.value = t('tools.floatBitwise.invalidFloatExpr');
    return;
  }
  const bits = numberToBits(num, floatWidth.value);
  floatBits.value = bits;
  hexInput.value = inspectFloatBits(bits, floatWidth.value).hexBigEndian;
  hexInputError.value = '';
}

function handleFloatHexInput() {
  hexInputError.value = '';
  const bits = parseHexToFloatBits(hexInput.value, floatWidth.value);
  if (bits === null) {
    hexInputError.value = t('tools.floatBitwise.invalidHex', { digits: floatWidth.value / 4 });
    return;
  }
  floatBits.value = bits;
  floatInput.value = inspectFloatBits(bits, floatWidth.value).displayValue;
  floatInputError.value = '';
}

function toggleFloatBit(bitIndexFromMsb: number) {
  const bitPos = BigInt(floatWidth.value - 1 - bitIndexFromMsb);
  const next = floatBits.value ^ (1n << bitPos);
  floatBits.value = next;
  syncInputsFromBits(next);
}

function stepUlp(delta: -1 | 1) {
  const next = stepFloatBitsByUlp(floatBits.value, delta, floatWidth.value);
  floatBits.value = next;
  syncInputsFromBits(next);
}

function applyFloatPreset(expr: string) {
  floatInput.value = expr;
  handleFloatDecimalInput();
}

function formatFloatBinaryCopy(): string {
  return breakdown.value.binaryGrouped;
}

const precisionSumComparison = computed(() => {
  const a = 0.1;
  const b = 0.2;
  const sum = a + b;
  const target = 0.3;
  return {
    sumBits: inspectFloatBits(numberToBits(sum, floatWidth.value), floatWidth.value),
    targetBits: inspectFloatBits(numberToBits(target, floatWidth.value), floatWidth.value),
  };
});

// ==================== TAB 2: 64-Bit 位运算实验室 ====================
const bitWidth = ref<BitWidth>(32);
const signedMode = ref(true);
const operandAText = ref('0xDEADBEEF');
const operandBText = ref('0x00FF00FF');
const bitExpr = ref('(A & B) ^ (A >> 4)');

const operandAVal = computed(() => {
  try {
    return toUnsigned(parseIntegerLiteral(operandAText.value), bitWidth.value);
  } catch {
    return 0n;
  }
});

const operandBVal = computed(() => {
  try {
    return toUnsigned(parseIntegerLiteral(operandBText.value), bitWidth.value);
  } catch {
    return 0n;
  }
});

const operandAError = computed(() => {
  try {
    parseIntegerLiteral(operandAText.value);
    return '';
  } catch (e: unknown) {
    return e instanceof Error ? e.message : String(e);
  }
});

const operandBError = computed(() => {
  try {
    parseIntegerLiteral(operandBText.value);
    return '';
  } catch (e: unknown) {
    return e instanceof Error ? e.message : String(e);
  }
});

const exprEval = computed(() => {
  try {
    const val = evaluateBitwiseExpression(bitExpr.value, bitWidth.value, signedMode.value, {
      A: operandAVal.value,
      B: operandBVal.value,
    });
    return {
      ok: true as const,
      summary: summarizeBigInt(val, bitWidth.value),
      error: '',
    };
  } catch (e: unknown) {
    return {
      ok: false as const,
      summary: summarizeBigInt(0n, bitWidth.value),
      error: e instanceof Error ? e.message : String(e),
    };
  }
});

const summaryA = computed(() => summarizeBigInt(operandAVal.value, bitWidth.value));
const summaryB = computed(() => summarizeBigInt(operandBVal.value, bitWidth.value));

function toggleOperandBit(target: 'A' | 'B', bitIdxFromMsb: number) {
  const bitPos = BigInt(bitWidth.value - 1 - bitIdxFromMsb);
  if (target === 'A') {
    const next = toUnsigned(operandAVal.value ^ (1n << bitPos), bitWidth.value);
    operandAText.value = `0x${next.toString(16).toUpperCase().padStart(bitWidth.value / 4, '0')}`;
  } else {
    const next = toUnsigned(operandBVal.value ^ (1n << bitPos), bitWidth.value);
    operandBText.value = `0x${next.toString(16).toUpperCase().padStart(bitWidth.value / 4, '0')}`;
  }
}

watch(bitWidth, (w) => {
  operandAText.value = `0x${toUnsigned(operandAVal.value, w).toString(16).toUpperCase().padStart(w / 4, '0')}`;
  operandBText.value = `0x${toUnsigned(operandBVal.value, w).toString(16).toUpperCase().padStart(w / 4, '0')}`;
});

const quickBitExprs = [
  'A & B',
  'A | B',
  'A ^ B',
  '~A',
  'A << 4',
  'A >> 4',
  'A >>> 4',
  'bswap(A)',
  'rotl(A, 8)',
  'popcnt(A)',
];

function getClassificationStyle(cls: string): string {
  switch (cls) {
    case 'normal':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60';
    case 'subnormal':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60';
    case 'zero':
      return 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
    case 'infinity':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60';
    default:
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60';
  }
}
</script>

<template>
  <ToolContainer
    toolId="float-bitwise-lab"
    nameKey="tools.floatBitwise.name"
    descKey="tools.floatBitwise.desc"
    :icon="Sigma"
    :wide="true"
    :fullHeight="false"
  >
    <!-- 顶部分页切换 -->
    <div class="flex flex-wrap items-center justify-between gap-2.5">
      <div class="inline-flex rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1 border border-zinc-200/80 dark:border-zinc-700/70 text-xs">
        <button
          type="button"
          @click="activeTab = 'ieee754'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
          :class="activeTab === 'ieee754' ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'"
        >
          <Sigma class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.floatBitwise.tabIeee') }}</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'bitwise'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
          :class="activeTab === 'bitwise' ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'"
        >
          <Binary class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.floatBitwise.tabBitwise') }}</span>
        </button>
      </div>

      <!-- 精度切换 / 位宽切换 -->
      <div v-if="activeTab === 'ieee754'" class="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 border border-zinc-200 dark:border-zinc-700 text-xs">
        <button
          type="button"
          @click="switchFloatWidth(32)"
          class="px-3 py-1 rounded-lg font-mono font-medium cursor-pointer transition-colors whitespace-nowrap"
          :class="floatWidth === 32 ? 'bg-blue-600 text-white shadow-2xs' : 'text-zinc-600 dark:text-zinc-400'"
        >
          Float32 (32-bit)
        </button>
        <button
          type="button"
          @click="switchFloatWidth(64)"
          class="px-3 py-1 rounded-lg font-mono font-medium cursor-pointer transition-colors whitespace-nowrap"
          :class="floatWidth === 64 ? 'bg-blue-600 text-white shadow-2xs' : 'text-zinc-600 dark:text-zinc-400'"
        >
          Float64 (64-bit)
        </button>
      </div>

      <div v-else class="flex flex-wrap items-center gap-2 text-xs">
        <div class="inline-flex rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 border border-zinc-200 dark:border-zinc-700">
          <button
            v-for="w in ([8, 16, 32, 64] as BitWidth[])"
            :key="w"
            type="button"
            @click="bitWidth = w"
            class="px-2.5 py-1 rounded-lg font-mono font-medium cursor-pointer transition-colors whitespace-nowrap"
            :class="bitWidth === w ? 'bg-blue-600 text-white shadow-2xs' : 'text-zinc-600 dark:text-zinc-400'"
          >
            {{ w }}-bit
          </button>
        </div>

        <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 cursor-pointer select-none whitespace-nowrap">
          <input v-model="signedMode" type="checkbox" class="rounded text-blue-600" />
          <span>{{ t('tools.floatBitwise.signedLabel') }}</span>
        </label>
      </div>
    </div>

    <!-- ==================== TAB 1: IEEE-754 ==================== -->
    <div v-if="activeTab === 'ieee754'" class="space-y-4">
      <!-- 输入与快捷示例卡片 -->
      <div class="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1 mr-1 whitespace-nowrap">
              <Sparkles class="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{{ t('tools.floatBitwise.presetsLabel') }}:</span>
            </span>
            <button
              v-for="p in FLOAT_PRESETS"
              :key="p.id"
              type="button"
              @click="applyFloatPreset(p.expr)"
              class="px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-blue-50 dark:bg-zinc-800 dark:hover:bg-blue-950/40 text-zinc-700 hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400 font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {{ t(p.labelKey) }}
            </button>
          </div>

          <div class="flex items-center gap-1.5">
            <span
              class="px-2 py-0.5 rounded-md border text-[11px] font-semibold uppercase whitespace-nowrap"
              :class="getClassificationStyle(breakdown.classification)"
            >
              {{ breakdown.classification }}
            </span>
            <button
              type="button"
              @click="stepUlp(-1)"
              class="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 font-mono text-[11px] cursor-pointer whitespace-nowrap"
              :title="breakdown.prevFloat"
            >
              -1 ULP
            </button>
            <button
              type="button"
              @click="stepUlp(1)"
              class="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 font-mono text-[11px] cursor-pointer whitespace-nowrap"
              :title="breakdown.nextFloat"
            >
              +1 ULP
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-between">
              <span>{{ t('tools.floatBitwise.decimalInputLabel') }}</span>
              <CopyButton :text="breakdown.displayValue" variant="ghost" />
            </label>
            <input
              v-model="floatInput"
              type="text"
              @input="handleFloatDecimalInput"
              placeholder="0.1 + 0.2"
              class="w-full px-3 py-2 rounded-lg border font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1"
              :class="floatInputError ? 'border-rose-400 focus:ring-rose-500' : 'border-zinc-200 dark:border-zinc-700 focus:ring-blue-500'"
            />
            <p v-if="floatInputError" class="text-[11px] text-rose-500">{{ floatInputError }}</p>
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-between">
              <span>{{ t('tools.floatBitwise.hexInputLabel') }} (Big-Endian)</span>
              <CopyButton :text="breakdown.hexBigEndian" variant="ghost" />
            </label>
            <input
              v-model="hexInput"
              type="text"
              @input="handleFloatHexInput"
              placeholder="0x3DCCCCCD"
              class="w-full px-3 py-2 rounded-lg border font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-blue-600 dark:text-blue-400 focus:outline-none focus:ring-1"
              :class="hexInputError ? 'border-rose-400 focus:ring-rose-500' : 'border-zinc-200 dark:border-zinc-700 focus:ring-blue-500'"
            />
            <p v-if="hexInputError" class="text-[11px] text-rose-500">{{ hexInputError }}</p>
          </div>
        </div>
      </div>

      <!-- 交互式位图卡片：符号位 / 指数位 / 尾数位 -->
      <div class="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <span class="font-semibold text-zinc-800 dark:text-zinc-200">
              {{ t('tools.floatBitwise.interactiveBitsTitle') }}
            </span>
            <span class="inline-flex items-center gap-1 text-[11px]">
              <span class="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
              <span class="text-zinc-500">{{ t('tools.floatBitwise.signLabel') }} (1)</span>
            </span>
            <span class="inline-flex items-center gap-1 text-[11px]">
              <span class="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
              <span class="text-zinc-500">{{ t('tools.floatBitwise.exponentLabel') }} ({{ floatWidth === 32 ? 8 : 11 }})</span>
            </span>
            <span class="inline-flex items-center gap-1 text-[11px]">
              <span class="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
              <span class="text-zinc-500">{{ t('tools.floatBitwise.mantissaLabel') }} ({{ floatWidth === 32 ? 23 : 52 }})</span>
            </span>
          </div>

          <CopyButton :text="formatFloatBinaryCopy()" :label="t('tools.floatBitwise.copyBinary')" />
        </div>

        <!-- 位格显示区 -->
        <div class="flex flex-wrap items-start gap-3">
          <!-- Sign -->
          <div class="space-y-1">
            <div class="text-[10px] font-mono text-rose-600 dark:text-rose-400 font-semibold">S</div>
            <button
              type="button"
              @click="toggleFloatBit(0)"
              class="w-8 h-9 rounded-lg font-mono text-sm font-bold border transition-all cursor-pointer"
              :class="breakdown.signBit === 1
                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60 hover:border-rose-400'"
            >
              {{ breakdown.signBit }}
            </button>
          </div>

          <!-- Exponent -->
          <div class="space-y-1">
            <div class="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-semibold">
              E = {{ breakdown.exponentRaw }} (bias {{ breakdown.exponentBias }} → 2^{{ breakdown.exponentUnbiased }})
            </div>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="(bit, eIdx) in breakdown.exponentBits"
                :key="`exp-${eIdx}`"
                type="button"
                @click="toggleFloatBit(1 + eIdx)"
                class="w-7 h-9 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer"
                :class="bit === 1
                  ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                  : 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:border-amber-400'"
              >
                {{ bit }}
              </button>
            </div>
          </div>

          <!-- Mantissa -->
          <div class="space-y-1 flex-1 min-w-[260px]">
            <div class="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              M ({{ t('tools.floatBitwise.hiddenBit') }}: {{ breakdown.classification === 'normal' ? '1' : '0' }})
            </div>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="(bit, mIdx) in breakdown.mantissaBits"
                :key="`mant-${mIdx}`"
                type="button"
                @click="toggleFloatBit(1 + breakdown.exponentBits.length + mIdx)"
                class="w-7 h-9 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer"
                :class="[
                  bit === 1
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-400',
                  mIdx > 0 && mIdx % 4 === 0 ? 'ml-1' : ''
                ]"
              >
                {{ bit }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 数学公式、精确存储值与相邻可表示数 -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 text-xs">
        <div class="lg:col-span-7 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-2.5">
          <div class="font-semibold text-zinc-800 dark:text-zinc-200">
            {{ t('tools.floatBitwise.exactStorageTitle') }}
          </div>

          <div class="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <div class="text-[11px] text-zinc-400">{{ t('tools.floatBitwise.formulaLabel') }}</div>
            <div class="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 break-all">
              {{ breakdown.formulaExpr }}
            </div>
          </div>

          <div class="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
            <div class="flex items-center justify-between text-[11px] text-zinc-400">
              <span>{{ t('tools.floatBitwise.exactDecimalLabel') }}</span>
              <CopyButton :text="breakdown.exactDecimal" variant="ghost" />
            </div>
            <div class="font-mono text-xs text-zinc-900 dark:text-zinc-100 break-all leading-relaxed select-all">
              {{ breakdown.exactDecimal }}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
            <div class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800">
              <div class="text-zinc-400">ULP</div>
              <div class="font-semibold text-zinc-800 dark:text-zinc-200 truncate" :title="breakdown.ulpText">{{ breakdown.ulpText }}</div>
            </div>
            <div class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800">
              <div class="text-zinc-400">Little-Endian</div>
              <div class="font-semibold text-zinc-800 dark:text-zinc-200 truncate">{{ breakdown.hexLittleEndian }}</div>
            </div>
            <div class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800">
              <div class="text-zinc-400">Prev / Next</div>
              <div class="font-semibold text-zinc-800 dark:text-zinc-200 truncate" :title="`${breakdown.prevFloat} | ${breakdown.nextFloat}`">
                {{ breakdown.nextFloat }}
              </div>
            </div>
          </div>
        </div>

        <!-- 经典 0.1 + 0.2 !== 0.3 对照卡 -->
        <div class="lg:col-span-5 p-4 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 space-y-2.5">
          <div class="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
            <AlertTriangle class="w-4 h-4 text-amber-500 shrink-0" />
            <span>{{ t('tools.floatBitwise.trapTitle') }}</span>
          </div>
          <p class="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
            {{ t('tools.floatBitwise.trapDesc') }}
          </p>
          <div class="space-y-1.5 font-mono text-[11px]">
            <div class="p-2 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-amber-200/70 dark:border-amber-800/40">
              <div class="text-zinc-400">0.1 + 0.2 ({{ floatWidth }}-bit): {{ precisionSumComparison.sumBits.hexBigEndian }}</div>
              <div class="text-rose-600 dark:text-rose-400 break-all">{{ precisionSumComparison.sumBits.exactDecimal }}</div>
            </div>
            <div class="p-2 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-amber-200/70 dark:border-amber-800/40">
              <div class="text-zinc-400">0.3 ({{ floatWidth }}-bit): {{ precisionSumComparison.targetBits.hexBigEndian }}</div>
              <div class="text-emerald-600 dark:text-emerald-400 break-all">{{ precisionSumComparison.targetBits.exactDecimal }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 2: 64-BIT BITWISE LAB ==================== -->
    <div v-else class="space-y-4">
      <!-- 表达式与 A/B 操作数输入 -->
      <div class="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3 text-xs">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-between">
              <span>{{ t('tools.floatBitwise.operandA') }} (A)</span>
              <span class="font-mono text-zinc-400">{{ signedMode ? summaryA.signed : summaryA.unsigned }}</span>
            </label>
            <input
              v-model="operandAText"
              type="text"
              placeholder="0xDEADBEEF / 0b1010 / 42"
              class="w-full px-3 py-1.5 rounded-lg border font-mono text-xs bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-1"
              :class="operandAError ? 'border-rose-400 focus:ring-rose-500' : 'border-zinc-200 dark:border-zinc-700 focus:ring-blue-500'"
            />
            <p v-if="operandAError" class="text-[11px] text-rose-500">{{ operandAError }}</p>
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-between">
              <span>{{ t('tools.floatBitwise.operandB') }} (B)</span>
              <span class="font-mono text-zinc-400">{{ signedMode ? summaryB.signed : summaryB.unsigned }}</span>
            </label>
            <input
              v-model="operandBText"
              type="text"
              placeholder="0x00FF00FF"
              class="w-full px-3 py-1.5 rounded-lg border font-mono text-xs bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-1"
              :class="operandBError ? 'border-rose-400 focus:ring-rose-500' : 'border-zinc-200 dark:border-zinc-700 focus:ring-blue-500'"
            />
            <p v-if="operandBError" class="text-[11px] text-rose-500">{{ operandBError }}</p>
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5">
              <Calculator class="w-3.5 h-3.5 text-blue-500" />
              <span>{{ t('tools.floatBitwise.exprLabel') }}</span>
            </label>
            <button
              type="button"
              @click="bitExpr = '(A & B) ^ (A >> 4)'"
              class="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <RotateCcw class="w-3 h-3" />
              <span>{{ t('common.reset') }}</span>
            </button>
          </div>

          <input
            v-model="bitExpr"
            type="text"
            placeholder="(A & B) | (1 << 7)"
            class="w-full px-3 py-2 rounded-lg border font-mono text-sm bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1"
            :class="!exprEval.ok ? 'border-rose-400 focus:ring-rose-500' : 'border-zinc-200 dark:border-zinc-700 focus:ring-blue-500'"
          />
          <p v-if="!exprEval.ok" class="text-[11px] text-rose-500">{{ exprEval.error }}</p>

          <div class="flex flex-wrap gap-1.5 pt-0.5">
            <button
              v-for="q in quickBitExprs"
              :key="q"
              type="button"
              @click="bitExpr = q"
              class="px-2 py-0.5 rounded bg-zinc-100 hover:bg-blue-50 dark:bg-zinc-800 dark:hover:bg-blue-950/40 text-[11px] font-mono text-zinc-700 hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
            >
              {{ q }}
            </button>
          </div>
        </div>
      </div>

      <!-- 结果指标摘要卡 -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] font-sans text-zinc-400 flex items-center justify-between">
            <span>{{ signedMode ? 'Signed' : 'Unsigned' }}</span>
            <CopyButton :text="String(signedMode ? exprEval.summary.signed : exprEval.summary.unsigned)" variant="ghost" />
          </div>
          <div class="text-sm font-bold text-blue-600 dark:text-blue-400 break-all">
            {{ signedMode ? exprEval.summary.signed : exprEval.summary.unsigned }}
          </div>
        </div>

        <div class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] font-sans text-zinc-400 flex items-center justify-between">
            <span>Hex</span>
            <CopyButton :text="exprEval.summary.hex" variant="ghost" />
          </div>
          <div class="text-sm font-bold text-zinc-900 dark:text-zinc-100 break-all">
            {{ exprEval.summary.hex }}
          </div>
        </div>

        <div class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] font-sans text-zinc-400">popcnt / clz / ctz</div>
          <div class="text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {{ exprEval.summary.popcount }} / {{ exprEval.summary.clz }} / {{ exprEval.summary.ctz }}
          </div>
        </div>

        <div class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] font-sans text-zinc-400 flex items-center justify-between">
            <span>bswap (Endian)</span>
            <CopyButton :text="exprEval.summary.byteSwappedHex" variant="ghost" />
          </div>
          <div class="text-sm font-bold text-zinc-900 dark:text-zinc-100 break-all">
            {{ exprEval.summary.byteSwappedHex }}
          </div>
        </div>
      </div>

      <!-- 交互式 A / B / Result 位对齐矩阵 -->
      <div class="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
        <div class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          {{ t('tools.floatBitwise.bitMatrixTitle') }}
        </div>

        <div
          v-for="row in [
            { key: 'A', label: 'A', bits: summaryA.bits, interactive: true, accent: 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' },
            { key: 'B', label: 'B', bits: summaryB.bits, interactive: true, accent: 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900' },
            { key: 'R', label: isZh ? '结果' : 'Result', bits: exprEval.summary.bits, interactive: false, accent: 'bg-blue-600 text-white border-blue-600' },
          ]"
          :key="row.key"
          class="space-y-1"
        >
          <div class="text-[11px] font-mono font-semibold text-zinc-500">{{ row.label }}</div>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="(bit, bIdx) in row.bits"
              :key="`${row.key}-${bIdx}`"
              type="button"
              :disabled="!row.interactive"
              @click="row.interactive && toggleOperandBit(row.key as 'A' | 'B', bIdx)"
              class="w-7 h-8 rounded font-mono text-[11px] font-bold border transition-colors flex flex-col items-center justify-center leading-none"
              :class="[
                bit === 1 ? row.accent : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-400 border-zinc-200 dark:border-zinc-800',
                row.interactive ? 'cursor-pointer hover:border-blue-400' : 'cursor-default',
                bIdx > 0 && bIdx % 8 === 0 ? 'ml-1.5' : ''
              ]"
              :title="`bit ${bitWidth - 1 - bIdx}`"
            >
              <span>{{ bit }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>
