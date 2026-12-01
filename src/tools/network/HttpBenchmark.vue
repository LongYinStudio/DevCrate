<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Square,
  Terminal,
  Trash2,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CustomSelect, { type SelectOption } from '../../components/common/CustomSelect.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import { createKvRow, formatByteSize, isTauriRuntime } from './restClientUtils';
import {
  buildCliCommands,
  buildMarkdownSummary,
  createDefaultBenchmarkConfig,
  executeBenchmark,
  formatMs,
  formatThroughputBytes,
  stopBenchmarkExecution,
  type BenchmarkProgress,
  type BenchmarkReport,
  type BenchmarkUiConfig,
} from './httpBenchmarkUtils';

const { t } = useI18n();

// ==================== 核心状态 ====================
const config = ref<BenchmarkUiConfig>(createDefaultBenchmarkConfig());
const isRunning = ref(false);
const errorMsg = ref('');
const progress = ref<BenchmarkProgress>({
  completed: 0,
  totalTarget: 500,
  elapsedMs: 0,
  currentQps: 0,
  errorCount: 0,
});
const report = ref<BenchmarkReport | null>(null);
const prevReport = ref<BenchmarkReport | null>(null);
const activeAdvancedTab = ref<'headers' | 'body' | 'cli'>('headers');
const showAdvanced = ref(false);

const tauriMode = isTauriRuntime();

// ==================== 下拉选项 ====================
const methodOptions: SelectOption[] = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'PATCH', value: 'PATCH' },
  { label: 'DELETE', value: 'DELETE' },
  { label: 'HEAD', value: 'HEAD' },
];

// ==================== 派生数据 ====================
const progressPercent = computed(() => {
  if (!isRunning.value) return report.value ? 100 : 0;
  if (config.value.mode === 'duration') {
    const targetMs = Math.max(1000, config.value.durationSecs * 1000);
    return Math.min(100, Math.round((progress.value.elapsedMs / targetMs) * 100));
  }
  const target = Math.max(1, config.value.totalRequests);
  return Math.min(100, Math.round((progress.value.completed / target) * 100));
});

const maxHistogramCount = computed(() => {
  if (!report.value || report.value.histogram.length === 0) return 1;
  return Math.max(1, ...report.value.histogram.map((b) => b.count));
});

const successRatePercent = computed(() => {
  if (!report.value || report.value.totalCompleted === 0) return '0.0';
  return ((report.value.success2xx / report.value.totalCompleted) * 100).toFixed(1);
});

const qpsDeltaPercent = computed(() => {
  if (!report.value || !prevReport.value || prevReport.value.qps <= 0) return null;
  const pct = ((report.value.qps - prevReport.value.qps) / prevReport.value.qps) * 100;
  return pct;
});

const cliCommands = computed(() => buildCliCommands(config.value));
const markdownReport = computed(() =>
  report.value ? buildMarkdownSummary(config.value, report.value) : ''
);

// ==================== 预设与操作 ====================
function applyPreset(kind: 'mock' | 'local-get' | 'local-post') {
  if (isRunning.value) return;
  errorMsg.value = '';
  if (kind === 'mock') {
    config.value.method = 'GET';
    config.value.url = 'mock://benchmark/api/users';
    config.value.mode = 'requests';
    config.value.concurrency = 20;
    config.value.totalRequests = 300;
    config.value.body = '';
  } else if (kind === 'local-get') {
    config.value.method = 'GET';
    config.value.url = 'http://127.0.0.1:3000/api/health';
    config.value.mode = 'requests';
    config.value.concurrency = 32;
    config.value.totalRequests = 1000;
    config.value.body = '';
  } else {
    config.value.method = 'POST';
    config.value.url = 'http://127.0.0.1:8080/api/items';
    config.value.mode = 'duration';
    config.value.concurrency = 16;
    config.value.durationSecs = 10;
    config.value.headers = [createKvRow('Content-Type', 'application/json', true)];
    config.value.body = '{"name":"bench","count":1}';
    showAdvanced.value = true;
    activeAdvancedTab.value = 'body';
  }
}

async function startBenchmark() {
  if (isRunning.value) return;
  const url = config.value.url.trim();
  if (!url) {
    errorMsg.value = t('tools.httpBenchmark.emptyUrlError');
    return;
  }
  if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('mock://')) {
    config.value.url = `http://${url}`;
  }

  if (report.value) {
    prevReport.value = report.value;
  }

  isRunning.value = true;
  errorMsg.value = '';
  progress.value = {
    completed: 0,
    totalTarget: config.value.mode === 'requests' ? config.value.totalRequests : null,
    elapsedMs: 0,
    currentQps: 0,
    errorCount: 0,
  };

  try {
    const res = await executeBenchmark(config.value, (p) => {
      progress.value = p;
    });
    report.value = res;
  } catch (err: unknown) {
    errorMsg.value = err instanceof Error ? err.message : String(err);
  } finally {
    isRunning.value = false;
  }
}

async function stopBenchmark() {
  if (!isRunning.value) return;
  await stopBenchmarkExecution(config.value);
}

function getStatusBadgeClass(status: number): string {
  if (status >= 200 && status < 300) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60';
  }
  if (status >= 300 && status < 400) {
    return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60';
  }
  if (status >= 400 && status < 500) {
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60';
  }
  return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60';
}
</script>

<template>
  <ToolContainer
    toolId="http-benchmark"
    nameKey="tools.httpBenchmark.name"
    descKey="tools.httpBenchmark.desc"
    :icon="Activity"
    :wide="true"
    :fullHeight="true"
  >
    <template #actions>
      <div class="flex flex-wrap items-center gap-2">
        <CopyButton
          v-if="report"
          :text="markdownReport"
          :label="t('tools.httpBenchmark.copyReportBtn')"
        />
      </div>
    </template>

    <!-- 顶部压测目标与参数配置卡片 -->
    <div class="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3.5 shrink-0">
      <!-- URL 与启停按钮 -->
      <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div class="w-28 shrink-0">
          <CustomSelect v-model="config.method" :options="methodOptions" size="sm" fullWidth />
        </div>

        <input
          v-model="config.url"
          type="text"
          :disabled="isRunning"
          @keydown.enter="startBenchmark"
          :placeholder="t('tools.httpBenchmark.urlPlaceholder')"
          class="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
        />

        <button
          v-if="!isRunning"
          type="button"
          @click="startBenchmark"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.httpBenchmark.startBtn') }}</span>
        </button>

        <button
          v-else
          type="button"
          @click="stopBenchmark"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Square class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.httpBenchmark.stopBtn') }}</span>
        </button>
      </div>

      <!-- 并发与压测模式参数行 -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div class="flex flex-col gap-1">
          <label class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.modeLabel') }}
          </label>
          <div class="grid grid-cols-2 rounded-lg p-0.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700">
            <button
              type="button"
              :disabled="isRunning"
              @click="config.mode = 'requests'"
              class="py-1 rounded font-medium cursor-pointer transition-colors whitespace-nowrap"
              :class="config.mode === 'requests' ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-2xs' : 'text-zinc-500'"
            >
              {{ t('tools.httpBenchmark.modeRequests') }}
            </button>
            <button
              type="button"
              :disabled="isRunning"
              @click="config.mode = 'duration'"
              class="py-1 rounded font-medium cursor-pointer transition-colors whitespace-nowrap"
              :class="config.mode === 'duration' ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-2xs' : 'text-zinc-500'"
            >
              {{ t('tools.httpBenchmark.modeDuration') }}
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.concurrencyLabel') }} (1 - 256)
          </label>
          <input
            v-model.number="config.concurrency"
            type="number"
            min="1"
            max="256"
            :disabled="isRunning"
            class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>

        <div v-if="config.mode === 'requests'" class="flex flex-col gap-1">
          <label class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.totalRequestsLabel') }} (1 - 50,000)
          </label>
          <input
            v-model.number="config.totalRequests"
            type="number"
            min="1"
            max="50000"
            :disabled="isRunning"
            class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>

        <div v-else class="flex flex-col gap-1">
          <label class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.durationLabel') }} (1 - 120s)
          </label>
          <input
            v-model.number="config.durationSecs"
            type="number"
            min="1"
            max="120"
            :disabled="isRunning"
            class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.timeoutLabel') }} (ms)
          </label>
          <input
            v-model.number="config.timeoutMs"
            type="number"
            min="200"
            max="60000"
            step="500"
            :disabled="isRunning"
            class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>
      </div>

      <!-- 开关、示例与高级设置切换 -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
        <div class="flex flex-wrap items-center gap-3 text-zinc-600 dark:text-zinc-300">
          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input v-model="config.keepAlive" type="checkbox" :disabled="isRunning" class="rounded text-blue-600" />
            <span>Keep-Alive</span>
          </label>

          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input v-model="config.followRedirects" type="checkbox" :disabled="isRunning" class="rounded text-blue-600" />
            <span>{{ t('tools.httpBenchmark.followRedirects') }}</span>
          </label>

          <label class="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input v-model="config.insecureTls" type="checkbox" :disabled="isRunning" class="rounded text-amber-600" />
            <span class="inline-flex items-center gap-1">
              <ShieldAlert class="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{{ t('tools.httpBenchmark.insecureTls') }}</span>
            </span>
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-zinc-400 inline-flex items-center gap-1 whitespace-nowrap">
            <Sparkles class="w-3.5 h-3.5 text-amber-500 shrink-0" />
          </span>
          <button
            type="button"
            @click="applyPreset('mock')"
            class="px-2 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer whitespace-nowrap"
          >
            {{ t('tools.httpBenchmark.presetMock') }}
          </button>
          <button
            type="button"
            @click="applyPreset('local-get')"
            class="px-2 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer whitespace-nowrap"
          >
            {{ t('tools.httpBenchmark.presetLocalGet') }}
          </button>
          <button
            type="button"
            @click="applyPreset('local-post')"
            class="px-2 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer whitespace-nowrap"
          >
            {{ t('tools.httpBenchmark.presetLocalPost') }}
          </button>

          <button
            type="button"
            @click="showAdvanced = !showAdvanced"
            class="px-2.5 py-0.5 rounded border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-medium cursor-pointer whitespace-nowrap ml-1"
          >
            {{ showAdvanced ? t('tools.httpBenchmark.hideAdvanced') : t('tools.httpBenchmark.showAdvanced') }}
          </button>

          <span
            class="px-2 py-0.5 rounded text-[10px] font-mono border whitespace-nowrap"
            :class="tauriMode
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'"
          >
            {{ tauriMode ? 'Rust Async Engine' : 'Browser Fetch' }}
          </span>
        </div>
      </div>

      <!-- 展开的高级配置：Headers / Body / CLI 等价命令 -->
      <div
        v-if="showAdvanced"
        class="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5 text-xs"
      >
        <div class="flex flex-wrap items-center gap-1">
          <button
            v-for="tab in [
              { id: 'headers', label: `Headers (${config.headers.filter(h => h.enabled && h.key.trim()).length})` },
              { id: 'body', label: 'Body' },
              { id: 'cli', label: 'hey / oha CLI' },
            ]"
            :key="tab.id"
            type="button"
            @click="activeAdvancedTab = tab.id as any"
            class="px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap"
            :class="activeAdvancedTab === tab.id ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400' : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
          >
            {{ tab.label }}
          </button>
        </div>

        <div v-if="activeAdvancedTab === 'headers'" class="space-y-2">
          <div
            v-for="(row, idx) in config.headers"
            :key="row.id"
            class="flex items-center gap-2"
          >
            <input v-model="row.enabled" type="checkbox" class="rounded text-blue-600 shrink-0" />
            <input
              v-model="row.key"
              type="text"
              placeholder="Header Name"
              class="w-2/5 min-w-0 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
            />
            <input
              v-model="row.value"
              type="text"
              placeholder="Value"
              class="flex-1 min-w-0 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
            />
            <button
              type="button"
              @click="config.headers.splice(idx, 1)"
              class="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer shrink-0"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            @click="config.headers.push(createKvRow('', '', true))"
            class="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            <Plus class="w-3 h-3" />
            <span>{{ t('tools.httpBenchmark.addHeader') }}</span>
          </button>
        </div>

        <div v-else-if="activeAdvancedTab === 'body'">
          <textarea
            v-model="config.body"
            rows="4"
            placeholder='{"hello":"world"}'
            class="w-full p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          <div class="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
            <div class="flex items-center justify-between text-[11px] text-zinc-500">
              <span class="inline-flex items-center gap-1 font-semibold"><Terminal class="w-3 h-3" /> hey</span>
              <CopyButton :text="cliCommands.hey" variant="ghost" />
            </div>
            <pre class="font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-all">{{ cliCommands.hey }}</pre>
          </div>
          <div class="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
            <div class="flex items-center justify-between text-[11px] text-zinc-500">
              <span class="inline-flex items-center gap-1 font-semibold"><Terminal class="w-3 h-3" /> oha</span>
              <CopyButton :text="cliCommands.oha" variant="ghost" />
            </div>
            <pre class="font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-all">{{ cliCommands.oha }}</pre>
          </div>
        </div>
      </div>
    </div>

    <!-- 实时进度条（运行中） -->
    <div
      v-if="isRunning"
      class="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-2 shrink-0"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-300">
          <Activity class="w-4 h-4 animate-pulse shrink-0" />
          <span>{{ t('tools.httpBenchmark.runningStatus') }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
          <span>{{ progress.completed }} {{ progress.totalTarget ? `/ ${progress.totalTarget}` : 'reqs' }}</span>
          <span>{{ progress.currentQps.toFixed(1) }} req/s</span>
          <span>{{ (progress.elapsedMs / 1000).toFixed(1) }}s</span>
          <span v-if="progress.errorCount > 0" class="text-rose-600 dark:text-rose-400">Err: {{ progress.errorCount }}</span>
        </div>
      </div>
      <div class="w-full h-2 rounded-full bg-blue-100 dark:bg-blue-950 overflow-hidden">
        <div
          class="h-full bg-blue-600 transition-all duration-150"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
    </div>

    <!-- 错误提示 -->
    <div
      v-if="errorMsg"
      class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 shrink-0"
    >
      <AlertCircle class="w-4 h-4 shrink-0" />
      <span class="font-mono break-all">{{ errorMsg }}</span>
    </div>

    <!-- 空状态提示 -->
    <div
      v-if="!report && !isRunning"
      class="flex-1 min-h-[220px] rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/40 flex flex-col items-center justify-center text-center p-6 gap-2.5 text-xs text-zinc-400 dark:text-zinc-500"
    >
      <BarChart3 class="w-10 h-10 opacity-30" />
      <p class="max-w-md leading-relaxed">{{ t('tools.httpBenchmark.emptyHint') }}</p>
      <button
        type="button"
        @click="applyPreset('mock'); startBenchmark()"
        class="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium cursor-pointer transition-colors"
      >
        {{ t('tools.httpBenchmark.runMockDemoBtn') }}
      </button>
    </div>

    <!-- 压测结果仪表板 -->
    <div v-else-if="report" class="space-y-3.5 shrink-0">
      <!-- KPI 4 卡片 -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-1">
            <span>QPS ({{ t('tools.httpBenchmark.kpiRps') }})</span>
            <span
              v-if="qpsDeltaPercent !== null"
              class="font-mono text-[10px] px-1.5 py-0.2 rounded"
              :class="qpsDeltaPercent >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'"
            >
              {{ qpsDeltaPercent >= 0 ? '+' : '' }}{{ qpsDeltaPercent.toFixed(1) }}%
            </span>
          </div>
          <div class="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
            {{ report.qps.toFixed(1) }} <span class="text-xs font-normal text-zinc-400">req/s</span>
          </div>
        </div>

        <div class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.kpiSuccessRate') }}
          </div>
          <div class="text-xl font-bold font-mono" :class="Number(successRatePercent) >= 99 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'">
            {{ successRatePercent }}%
            <span class="text-xs font-normal text-zinc-400">({{ report.success2xx }}/{{ report.totalCompleted }})</span>
          </div>
        </div>

        <div class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.kpiP95') }}
          </div>
          <div class="text-xl font-bold font-mono text-zinc-900 dark:text-zinc-100">
            {{ formatMs(report.p95Ms) }}
          </div>
        </div>

        <div class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-1">
          <div class="text-[11px] text-zinc-500 dark:text-zinc-400">
            {{ t('tools.httpBenchmark.kpiThroughput') }}
          </div>
          <div class="text-xl font-bold font-mono text-zinc-900 dark:text-zinc-100">
            {{ formatThroughputBytes(report.bytesPerSec) }}
            <span class="text-xs font-normal text-zinc-400 block sm:inline">({{ formatByteSize(report.totalBytes) }})</span>
          </div>
        </div>
      </div>

      <!-- 延迟分位数 & 分布直方图 -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <!-- 延迟分位指标 + 状态码 -->
        <div class="lg:col-span-5 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5">
              <Clock class="w-3.5 h-3.5 text-blue-500" />
              <span>{{ t('tools.httpBenchmark.latencyPercentiles') }}</span>
            </span>
            <span class="font-mono text-[11px] text-zinc-400">
              {{ (report.totalElapsedMs / 1000).toFixed(2) }}s · {{ report.engine }}
            </span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 text-xs font-mono">
            <div
              v-for="metric in [
                { label: 'Min', val: formatMs(report.minMs) },
                { label: 'Avg', val: formatMs(report.avgMs) },
                { label: 'P50', val: formatMs(report.p50Ms) },
                { label: 'P90', val: formatMs(report.p90Ms) },
                { label: 'P95', val: formatMs(report.p95Ms) },
                { label: 'P99', val: formatMs(report.p99Ms) },
                { label: 'Max', val: formatMs(report.maxMs) },
                { label: 'Net Err', val: String(report.networkErrors) },
              ]"
              :key="metric.label"
              class="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2"
            >
              <span class="text-zinc-400">{{ metric.label }}</span>
              <span class="font-semibold text-zinc-800 dark:text-zinc-200">{{ metric.val }}</span>
            </div>
          </div>

          <!-- 状态码分布 -->
          <div class="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <div class="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {{ t('tools.httpBenchmark.statusDistribution') }}
            </div>
            <div class="flex flex-wrap gap-1.5 font-mono text-xs">
              <span
                v-for="sc in report.statusCounts"
                :key="sc.status"
                class="px-2 py-0.5 rounded-md border font-semibold"
                :class="getStatusBadgeClass(sc.status)"
              >
                {{ sc.status }} × {{ sc.count }}
              </span>
              <span
                v-if="report.networkErrors > 0"
                class="px-2 py-0.5 rounded-md border font-semibold bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60"
              >
                Network Error × {{ report.networkErrors }}
              </span>
            </div>
          </div>
        </div>

        <!-- 延迟分布直方图 -->
        <div class="lg:col-span-7 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5">
              <BarChart3 class="w-3.5 h-3.5 text-blue-500" />
              <span>{{ t('tools.httpBenchmark.latencyHistogram') }}</span>
            </span>
            <span
              v-if="report.cancelled"
              class="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px]"
            >
              {{ t('tools.httpBenchmark.cancelledBadge') }}
            </span>
            <span
              v-else
              class="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>{{ t('tools.httpBenchmark.completedBadge') }}</span>
            </span>
          </div>

          <div v-if="report.histogram.length === 0" class="py-10 text-center text-xs text-zinc-400">
            {{ t('tools.httpBenchmark.noHistogramData') }}
          </div>

          <div v-else class="space-y-1.5 font-mono text-[11px]">
            <div
              v-for="(bucket, bIdx) in report.histogram"
              :key="bIdx"
              class="grid grid-cols-12 items-center gap-2"
            >
              <span class="col-span-4 sm:col-span-3 text-right text-zinc-500 dark:text-zinc-400 truncate">
                {{ formatMs(bucket.fromMs) }} – {{ formatMs(bucket.toMs) }}
              </span>
              <div class="col-span-6 sm:col-span-7 h-4 rounded bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  class="h-full rounded bg-blue-500/85 dark:bg-blue-500 transition-all duration-300"
                  :style="{ width: `${Math.max(bucket.count > 0 ? 2 : 0, (bucket.count / maxHistogramCount) * 100)}%` }"
                />
              </div>
              <span class="col-span-2 text-right text-zinc-700 dark:text-zinc-300 font-semibold">
                {{ bucket.count }}
              </span>
            </div>
          </div>

          <!-- 错误明细 -->
          <div
            v-if="report.errorSamples.length > 0"
            class="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5 text-xs"
          >
            <div class="font-semibold text-rose-600 dark:text-rose-400">
              {{ t('tools.httpBenchmark.errorDetails') }}
            </div>
            <div
              v-for="(es, eIdx) in report.errorSamples"
              :key="eIdx"
              class="px-2.5 py-1.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40 font-mono text-[11px] flex items-center justify-between gap-2"
            >
              <span class="text-rose-800 dark:text-rose-200 break-all">{{ es.message }}</span>
              <span class="font-bold text-rose-600 dark:text-rose-400 shrink-0">×{{ es.count }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>
