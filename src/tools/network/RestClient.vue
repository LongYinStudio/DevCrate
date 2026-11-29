<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Globe,
  History,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CustomSelect, { type SelectOption } from '../../components/common/CustomSelect.vue';
import TextEditorBox from '../../components/common/TextEditorBox.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import {
  COMMON_HEADER_SUGGESTIONS,
  REST_CLIENT_PRESETS,
  SAMPLE_CURL_SNIPPET,
} from './restClientPresets';
import {
  buildFinalUrl,
  createEmptyRequestState,
  createKvRow,
  executeRestRequest,
  formatByteSize,
  formatResponseBody,
  generateRequestCode,
  isTauriRuntime,
  parseCurlCommand,
  parseQueryFromUrl,
  type BodyMode,
  type CodeTargetLang,
  type RestHistoryItem,
  type RestRequestState,
  type RestResponseResult,
} from './restClientUtils';

const { t, locale } = useI18n();
const isZh = computed(() => locale.value.startsWith('zh'));

const HISTORY_STORAGE_KEY = 'devcrate_rest_client_history_v1';

// ==================== 核心状态 ====================
const state = ref<RestRequestState>(REST_CLIENT_PRESETS[0].build());
const reqTab = ref<'params' | 'auth' | 'headers' | 'body' | 'options'>('params');
const respTab = ref<'body' | 'headers' | 'code'>('body');
const codeLang = ref<CodeTargetLang>('curl');
const bodyPretty = ref(true);

const isLoading = ref(false);
const requestError = ref('');
const response = ref<RestResponseResult | null>(null);
const headerSearch = ref('');

const showCurlModal = ref(false);
const curlInputText = ref('');
const curlParseError = ref('');

const showHistoryDrawer = ref(false);
const historyList = ref<RestHistoryItem[]>([]);

const toastMessage = ref('');
const tauriMode = isTauriRuntime();

function showToast(msg: string) {
  toastMessage.value = msg;
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = '';
  }, 2500);
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) historyList.value = parsed;
    }
  } catch {
    // ignore storage errors
  }
});

function saveHistory(item: RestHistoryItem) {
  historyList.value = [item, ...historyList.value.slice(0, 19)];
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyList.value));
  } catch {
    // ignore
  }
}

function clearHistory() {
  historyList.value = [];
  localStorage.removeItem(HISTORY_STORAGE_KEY);
}

function loadHistoryItem(item: RestHistoryItem) {
  state.value = JSON.parse(JSON.stringify(item.request));
  showHistoryDrawer.value = false;
}

// ==================== 选项 ====================
const methodOptions: SelectOption[] = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'PATCH', value: 'PATCH' },
  { label: 'DELETE', value: 'DELETE' },
  { label: 'HEAD', value: 'HEAD' },
  { label: 'OPTIONS', value: 'OPTIONS' },
];

const authTypeOptions = computed<SelectOption[]>(() => [
  { label: isZh.value ? '无鉴权 (None)' : 'No Auth', value: 'none' },
  { label: 'Bearer Token', value: 'bearer' },
  { label: 'Basic Auth', value: 'basic' },
  { label: 'API Key', value: 'apikey' },
]);

const codeLangTabs: { id: CodeTargetLang; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'fetch', label: 'fetch' },
  { id: 'axios', label: 'axios' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
  { id: 'rust', label: 'Rust' },
];

// ==================== 派生数据 ====================
const activeQueryCount = computed(
  () => state.value.queryParams.filter((q) => q.enabled && q.key.trim()).length
);
const activeHeaderCount = computed(
  () => state.value.headers.filter((h) => h.enabled && h.key.trim()).length
);

const finalPreviewUrl = computed(() =>
  buildFinalUrl(state.value.url, state.value.queryParams, state.value.auth)
);

const generatedCode = computed(() => generateRequestCode(state.value, codeLang.value));

const formattedResponse = computed(() => {
  if (!response.value) return { text: '', isJson: false };
  const res = formatResponseBody(response.value.body);
  return {
    text: bodyPretty.value ? res.formatted : response.value.body,
    isJson: res.isJson,
  };
});

const filteredResponseHeaders = computed(() => {
  if (!response.value) return [];
  const q = headerSearch.value.trim().toLowerCase();
  if (!q) return response.value.headers;
  return response.value.headers.filter(
    (h) => h.key.toLowerCase().includes(q) || h.value.toLowerCase().includes(q)
  );
});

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

// ==================== 交互操作 ====================
function syncUrlQueryParamsOnBlur() {
  if (!state.value.url.includes('?')) return;
  const { baseUrl, params } = parseQueryFromUrl(state.value.url);
  state.value.url = baseUrl;
  if (params.length > 0) {
    state.value.queryParams = params;
  }
}

function applyPreset(presetId: string) {
  const found = REST_CLIENT_PRESETS.find((p) => p.id === presetId);
  if (!found) return;
  state.value = found.build();
  requestError.value = '';
  response.value = null;
}

function addQueryRow() {
  state.value.queryParams.push(createKvRow('', '', true));
}

function addHeaderRow(key = '', value = '') {
  if (key) {
    const existing = state.value.headers.find(
      (h) => h.key.trim().toLowerCase() === key.toLowerCase()
    );
    if (existing) {
      existing.value = value;
      existing.enabled = true;
      return;
    }
  }
  state.value.headers.push(createKvRow(key, value, true));
}

function addFormRow() {
  state.value.formParams.push(createKvRow('', '', true));
}

function formatJsonBody() {
  if (!state.value.bodyText.trim()) return;
  try {
    const parsed = JSON.parse(state.value.bodyText);
    state.value.bodyText = JSON.stringify(parsed, null, 2);
  } catch (err: unknown) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

async function handleSend() {
  syncUrlQueryParamsOnBlur();
  if (!state.value.url.trim()) {
    requestError.value = t('tools.restClient.emptyUrlError');
    return;
  }

  isLoading.value = true;
  requestError.value = '';
  try {
    const res = await executeRestRequest(state.value);
    response.value = res;
    if (respTab.value === 'code') respTab.value = 'body';
    saveHistory({
      id: `hist-${Date.now()}`,
      timestamp: Date.now(),
      method: state.value.method,
      url: finalPreviewUrl.value || state.value.url,
      status: res.status,
      elapsedMs: res.elapsedMs,
      request: JSON.parse(JSON.stringify(state.value)),
    });
  } catch (err: unknown) {
    requestError.value = err instanceof Error ? err.message : String(err);
  } finally {
    isLoading.value = false;
  }
}

function openCurlModal() {
  curlInputText.value = '';
  curlParseError.value = '';
  showCurlModal.value = true;
}

function confirmCurlImport() {
  curlParseError.value = '';
  try {
    const parsed = parseCurlCommand(curlInputText.value);
    state.value = parsed;
    showCurlModal.value = false;
    requestError.value = '';
    if (!response.value) {
      respTab.value = 'code';
    }
    showToast(t('tools.restClient.curlImportedToast'));
  } catch (err: unknown) {
    curlParseError.value = err instanceof Error ? err.message : String(err);
  }
}

function handleUrlPaste(e: ClipboardEvent) {
  const pasted = e.clipboardData?.getData('text')?.trim() || '';
  if (!/^curl(\s|$)/i.test(pasted)) return;
  e.preventDefault();
  try {
    const parsed = parseCurlCommand(pasted);
    state.value = parsed;
    requestError.value = '';
    if (!response.value) {
      respTab.value = 'code';
    }
    showToast(t('tools.restClient.curlImportedToast'));
  } catch (err: unknown) {
    curlInputText.value = pasted;
    curlParseError.value = err instanceof Error ? err.message : String(err);
    showCurlModal.value = true;
  }
}

function resetRequest() {
  state.value = createEmptyRequestState();
  requestError.value = '';
  response.value = null;
}
</script>

<template>
  <ToolContainer
    toolId="rest-client"
    nameKey="tools.restClient.name"
    descKey="tools.restClient.desc"
    :icon="Send"
    :wide="true"
    :fullHeight="true"
  >
    <template #actions>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="openCurlModal"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Upload class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.restClient.importCurlBtn') }}</span>
        </button>

        <button
          type="button"
          @click="showHistoryDrawer = !showHistoryDrawer"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
          :class="showHistoryDrawer
            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400'
            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
        >
          <History class="w-3.5 h-3.5 shrink-0" />
          <span>{{ t('tools.restClient.historyBtn') }} ({{ historyList.length }})</span>
        </button>

        <button
          type="button"
          @click="respTab = 'code'"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Code2 class="w-3.5 h-3.5 shrink-0 text-blue-500" />
          <span>{{ t('tools.restClient.exportCodeBtn') }}</span>
        </button>
      </div>
    </template>

    <!-- Toast 提示 -->
    <div
      v-if="toastMessage"
      class="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2 shrink-0"
    >
      <CheckCircle2 class="w-4 h-4 shrink-0" />
      <span>{{ toastMessage }}</span>
    </div>

    <!-- 历史记录折叠条 -->
    <div
      v-if="showHistoryDrawer"
      class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-2 shrink-0"
    >
      <div class="flex items-center justify-between text-xs">
        <span class="font-semibold text-zinc-800 dark:text-zinc-200">
          {{ t('tools.restClient.recentHistory') }}
        </span>
        <div class="flex items-center gap-2">
          <button
            v-if="historyList.length > 0"
            type="button"
            @click="clearHistory"
            class="text-[11px] text-rose-500 hover:underline cursor-pointer"
          >
            {{ t('common.clear') }}
          </button>
          <button
            type="button"
            @click="showHistoryDrawer = false"
            class="p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div v-if="historyList.length === 0" class="py-3 text-center text-xs text-zinc-400">
        {{ t('tools.restClient.emptyHistory') }}
      </div>

      <div v-else class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
        <button
          v-for="item in historyList"
          :key="item.id"
          type="button"
          @click="loadHistoryItem(item)"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 hover:border-blue-400 text-xs cursor-pointer max-w-full"
        >
          <span class="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">{{ item.method }}</span>
          <span class="font-mono truncate max-w-[240px] text-zinc-700 dark:text-zinc-300">{{ item.url }}</span>
          <span
            v-if="item.status"
            class="px-1 py-0.2 rounded text-[10px] font-mono border shrink-0"
            :class="getStatusBadgeClass(item.status)"
          >
            {{ item.status }}
          </span>
        </button>
      </div>
    </div>

    <!-- 顶部请求栏：Method + URL + 发送 + 示例预设 -->
    <div class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-2.5 shrink-0">
      <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div class="w-28 shrink-0">
          <CustomSelect v-model="state.method" :options="methodOptions" size="sm" fullWidth />
        </div>

        <input
          v-model="state.url"
          type="text"
          @paste="handleUrlPaste"
          @blur="syncUrlQueryParamsOnBlur"
          @keydown.enter="handleSend"
          :placeholder="t('tools.restClient.urlPlaceholder')"
          class="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        <button
          type="button"
          @click="openCurlModal"
          class="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          :title="t('tools.restClient.curlModalHint')"
        >
          <Upload class="w-3.5 h-3.5 shrink-0" />
          <span class="hidden sm:inline">{{ t('tools.restClient.importCurlBtn') }}</span>
        </button>

        <button
          type="button"
          @click="handleSend"
          :disabled="isLoading"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send class="w-3.5 h-3.5 shrink-0" />
          <span>{{ isLoading ? t('tools.restClient.sending') : t('tools.restClient.sendBtn') }}</span>
        </button>
      </div>

      <!-- 快捷预设与有效 URL 预览 -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-zinc-400 inline-flex items-center gap-1 whitespace-nowrap">
            <Sparkles class="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{{ t('tools.restClient.presetsLabel') }}:</span>
          </span>
          <button
            v-for="p in REST_CLIENT_PRESETS"
            :key="p.id"
            type="button"
            @click="applyPreset(p.id)"
            class="px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {{ t(p.labelKey) }}
          </button>
          <button
            type="button"
            @click="resetRequest"
            class="px-2 py-0.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer whitespace-nowrap"
          >
            {{ t('common.reset') }}
          </button>
        </div>

        <div class="flex items-center gap-2 min-w-0">
          <span
            class="px-2 py-0.5 rounded-md text-[10px] font-mono border shrink-0 whitespace-nowrap"
            :class="tauriMode
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'"
          >
            {{ tauriMode ? 'Native HTTP (No CORS)' : 'Browser Fetch' }}
          </span>
          <span
            v-if="finalPreviewUrl"
            class="hidden md:inline-block font-mono text-[11px] text-zinc-400 truncate max-w-[340px]"
            :title="finalPreviewUrl"
          >
            → {{ finalPreviewUrl }}
          </span>
        </div>
      </div>
    </div>

    <!-- 主分栏：左侧请求构造 + 右侧响应与代码导出 -->
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-3.5 xl:flex-1 xl:min-h-0">
      <!-- 左侧：请求参数配置 -->
      <div class="xl:col-span-6 flex flex-col xl:min-h-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
        <!-- 请求 Tabs -->
        <div class="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 flex flex-wrap items-center gap-1 text-xs shrink-0 select-none">
          <button
            v-for="tab in [
              { id: 'params', label: `Params${activeQueryCount ? ` (${activeQueryCount})` : ''}` },
              { id: 'auth', label: state.auth.type !== 'none' ? `Auth •` : 'Auth' },
              { id: 'headers', label: `Headers${activeHeaderCount ? ` (${activeHeaderCount})` : ''}` },
              { id: 'body', label: state.bodyMode !== 'none' && state.method !== 'GET' ? `Body •` : 'Body' },
              { id: 'options', label: t('tools.restClient.tabOptions') },
            ]"
            :key="tab.id"
            type="button"
            @click="reqTab = tab.id as any"
            class="px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap"
            :class="reqTab === tab.id
              ? 'bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab 内容区 -->
        <div class="xl:flex-1 overflow-y-auto p-3.5 space-y-3 text-xs min-h-[260px]">
          <!-- 1. Query Params -->
          <div v-if="reqTab === 'params'" class="space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="font-semibold text-zinc-700 dark:text-zinc-300">URL Query Parameters</span>
              <button
                type="button"
                @click="addQueryRow"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Plus class="w-3 h-3" />
                <span>{{ t('tools.restClient.addRow') }}</span>
              </button>
            </div>

            <div
              v-for="(row, idx) in state.queryParams"
              :key="row.id"
              class="flex items-center gap-2"
            >
              <input v-model="row.enabled" type="checkbox" class="rounded text-blue-600 shrink-0" />
              <input
                v-model="row.key"
                type="text"
                placeholder="key"
                class="w-2/5 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
              <input
                v-model="row.value"
                type="text"
                placeholder="value"
                class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
              <button
                type="button"
                @click="state.queryParams.splice(idx, 1)"
                class="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer shrink-0"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>

            <div v-if="state.queryParams.length === 0" class="py-8 text-center text-zinc-400">
              {{ t('tools.restClient.emptyParams') }}
            </div>
          </div>

          <!-- 2. Auth -->
          <div v-else-if="reqTab === 'auth'" class="space-y-3">
            <div class="max-w-xs">
              <label class="block text-[11px] font-medium text-zinc-500 mb-1">
                {{ t('tools.restClient.authTypeLabel') }}
              </label>
              <CustomSelect v-model="state.auth.type" :options="authTypeOptions" size="sm" fullWidth />
            </div>

            <div v-if="state.auth.type === 'bearer'" class="space-y-1.5">
              <label class="block text-[11px] font-medium text-zinc-500">Bearer Token</label>
              <input
                v-model="state.auth.bearerToken"
                type="text"
                placeholder="eyJhbGciOi..."
                class="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
            </div>

            <div v-else-if="state.auth.type === 'basic'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-medium text-zinc-500 mb-1">Username</label>
                <input
                  v-model="state.auth.basicUsername"
                  type="text"
                  class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500 mb-1">Password</label>
                <input
                  v-model="state.auth.basicPassword"
                  type="password"
                  class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
              </div>
            </div>

            <div v-else-if="state.auth.type === 'apikey'" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-medium text-zinc-500 mb-1">Key Name</label>
                <input
                  v-model="state.auth.apiKeyName"
                  type="text"
                  placeholder="X-API-Key"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500 mb-1">Value</label>
                <input
                  v-model="state.auth.apiKeyValue"
                  type="text"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
              </div>
              <div>
                <label class="block text-[11px] font-medium text-zinc-500 mb-1">Add To</label>
                <select
                  v-model="state.auth.apiKeyIn"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  <option value="header">Header</option>
                  <option value="query">Query Param</option>
                </select>
              </div>
            </div>
          </div>

          <!-- 3. Headers -->
          <div v-else-if="reqTab === 'headers'" class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1">
                <button
                  v-for="[hk, hv] in COMMON_HEADER_SUGGESTIONS"
                  :key="hk"
                  type="button"
                  @click="addHeaderRow(hk, hv)"
                  class="px-2 py-0.5 rounded bg-zinc-100 hover:bg-blue-50 dark:bg-zinc-800 dark:hover:bg-blue-950/40 text-[11px] font-mono text-zinc-600 hover:text-blue-600 dark:text-zinc-300 cursor-pointer whitespace-nowrap"
                >
                  + {{ hk }}
                </button>
              </div>
              <button
                type="button"
                @click="addHeaderRow()"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <Plus class="w-3 h-3" />
                <span>{{ t('tools.restClient.addRow') }}</span>
              </button>
            </div>

            <div
              v-for="(row, idx) in state.headers"
              :key="row.id"
              class="flex items-center gap-2"
            >
              <input v-model="row.enabled" type="checkbox" class="rounded text-blue-600 shrink-0" />
              <input
                v-model="row.key"
                type="text"
                placeholder="Header Name"
                class="w-2/5 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
              <input
                v-model="row.value"
                type="text"
                placeholder="Value"
                class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
              <button
                type="button"
                @click="state.headers.splice(idx, 1)"
                class="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer shrink-0"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <!-- 4. Body -->
          <div v-else-if="reqTab === 'body'" class="space-y-3 flex flex-col h-full">
            <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="bm in [
                    { id: 'none', label: 'none' },
                    { id: 'json', label: 'JSON' },
                    { id: 'form-urlencoded', label: 'x-www-form-urlencoded' },
                    { id: 'text', label: 'Raw Text' },
                  ]"
                  :key="bm.id"
                  type="button"
                  @click="state.bodyMode = bm.id as BodyMode"
                  class="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  :class="state.bodyMode === bm.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'"
                >
                  {{ bm.label }}
                </button>
              </div>

              <button
                v-if="state.bodyMode === 'json'"
                type="button"
                @click="formatJsonBody"
                class="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer whitespace-nowrap"
              >
                <Wand2 class="w-3.5 h-3.5" />
                <span>{{ t('tools.restClient.formatJsonBtn') }}</span>
              </button>
            </div>

            <div
              v-if="state.method === 'GET' || state.method === 'HEAD'"
              class="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[11px]"
            >
              {{ t('tools.restClient.getMethodBodyNote', { method: state.method }) }}
            </div>

            <div v-if="state.bodyMode === 'none'" class="py-10 text-center text-zinc-400">
              {{ t('tools.restClient.noBodyNotice') }}
            </div>

            <div v-else-if="state.bodyMode === 'form-urlencoded'" class="space-y-2">
              <div class="flex justify-end">
                <button
                  type="button"
                  @click="addFormRow"
                  class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 cursor-pointer"
                >
                  <Plus class="w-3 h-3" />
                  <span>{{ t('tools.restClient.addRow') }}</span>
                </button>
              </div>
              <div
                v-for="(row, idx) in state.formParams"
                :key="row.id"
                class="flex items-center gap-2"
              >
                <input v-model="row.enabled" type="checkbox" class="rounded text-blue-600 shrink-0" />
                <input
                  v-model="row.key"
                  type="text"
                  placeholder="field"
                  class="w-2/5 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
                <input
                  v-model="row.value"
                  type="text"
                  placeholder="value"
                  class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                />
                <button
                  type="button"
                  @click="state.formParams.splice(idx, 1)"
                  class="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer shrink-0"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <textarea
              v-else
              v-model="state.bodyText"
              rows="10"
              class="w-full flex-1 min-h-[200px] p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y"
              :placeholder="state.bodyMode === 'json' ? '{&quot;key&quot;: &quot;value&quot;}' : 'Raw body...'"
            />
          </div>

          <!-- 5. Options -->
          <div v-else class="space-y-3">
            <div class="max-w-xs">
              <label class="block text-[11px] font-medium text-zinc-500 mb-1">
                {{ t('tools.restClient.timeoutLabel') }} (ms)
              </label>
              <input
                v-model.number="state.timeoutMs"
                type="number"
                min="500"
                max="120000"
                step="500"
                class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
              />
            </div>

            <label class="flex items-center gap-2 cursor-pointer text-zinc-700 dark:text-zinc-300">
              <input v-model="state.followRedirects" type="checkbox" class="rounded text-blue-600" />
              <span>{{ t('tools.restClient.followRedirects') }}</span>
            </label>

            <label class="flex items-center gap-2 cursor-pointer text-zinc-700 dark:text-zinc-300">
              <input v-model="state.insecureTls" type="checkbox" class="rounded text-amber-600" />
              <span class="inline-flex items-center gap-1">
                <ShieldAlert class="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{{ t('tools.restClient.insecureTls') }}</span>
              </span>
            </label>
          </div>
        </div>
      </div>

      <!-- 右侧：响应结果与多语言代码导出 -->
      <div class="xl:col-span-6 flex flex-col xl:min-h-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
        <!-- 响应头部与 Tabs -->
        <div class="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 select-none">
          <div class="flex flex-wrap items-center gap-1">
            <button
              v-for="tab in [
                { id: 'body', label: t('tools.restClient.respBodyTab') },
                { id: 'headers', label: `${t('tools.restClient.respHeadersTab')}${response ? ` (${response.headers.length})` : ''}` },
                { id: 'code', label: t('tools.restClient.codeTab') },
              ]"
              :key="tab.id"
              type="button"
              @click="respTab = tab.id as any"
              class="px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap"
              :class="respTab === tab.id
                ? 'bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- 状态码 / 耗时 / 体积指标 -->
          <div v-if="response" class="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span
              class="px-2 py-0.5 rounded-md font-bold border whitespace-nowrap"
              :class="getStatusBadgeClass(response.status)"
            >
              {{ response.status }} {{ response.statusText }}
            </span>
            <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
              <Clock class="w-3 h-3 shrink-0" />
              {{ response.elapsedMs }} ms
            </span>
            <span class="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
              {{ formatByteSize(response.sizeBytes) }}
            </span>
          </div>
        </div>

        <!-- 请求报错 -->
        <div
          v-if="requestError"
          class="m-3.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <div class="space-y-1 min-w-0">
            <div class="font-semibold">{{ t('tools.restClient.requestFailedTitle') }}</div>
            <div class="font-mono break-all">{{ requestError }}</div>
          </div>
        </div>

        <!-- 响应 Body -->
        <div v-if="respTab === 'body'" class="flex-1 flex flex-col min-h-[260px] p-3">
          <div
            v-if="!response"
            class="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-400 dark:text-zinc-500 text-xs gap-3"
          >
            <Globe class="w-9 h-9 opacity-30" />
            <p class="max-w-sm leading-relaxed">{{ t('tools.restClient.emptyResponseHint') }}</p>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                @click="openCurlModal"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium cursor-pointer transition-colors"
              >
                <Upload class="w-3.5 h-3.5" />
                <span>{{ t('tools.restClient.importCurlBtn') }}</span>
              </button>
              <button
                type="button"
                @click="respTab = 'code'"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-100/70 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-medium cursor-pointer transition-colors"
              >
                <Code2 class="w-3.5 h-3.5" />
                <span>{{ t('tools.restClient.viewCodeBtn') }}</span>
              </button>
            </div>
          </div>

          <TextEditorBox
            v-else
            :modelValue="formattedResponse.text"
            :label="`${response.version} · ${response.transport.toUpperCase()}`"
            :readonly="true"
            :showPaste="false"
            :showClear="false"
            :showLineNumbers="true"
            :showWrapToggle="true"
            :defaultWrap="true"
          >
            <template #actions>
              <button
                v-if="formattedResponse.isJson"
                type="button"
                @click="bodyPretty = !bodyPretty"
                class="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap"
                :class="bodyPretty
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                  : 'text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'"
              >
                {{ bodyPretty ? 'Pretty' : 'Raw' }}
              </button>
            </template>
          </TextEditorBox>
        </div>

        <!-- 响应 Headers -->
        <div v-else-if="respTab === 'headers'" class="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs min-h-[260px]">
          <div v-if="!response" class="py-10 text-center text-zinc-400">
            {{ t('tools.restClient.emptyResponseHint') }}
          </div>
          <template v-else>
            <input
              v-model="headerSearch"
              type="text"
              :placeholder="t('tools.restClient.filterHeadersPlaceholder')"
              class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
            />
            <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800 font-mono">
              <div
                v-for="(h, i) in filteredResponseHeaders"
                :key="i"
                class="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
              >
                <span class="font-semibold text-blue-600 dark:text-blue-400 shrink-0">{{ h.key }}</span>
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-zinc-700 dark:text-zinc-300 break-all">{{ h.value }}</span>
                  <CopyButton :text="h.value" variant="ghost" />
                </div>
              </div>
            </div>
          </template>
        </div>

        <!-- 多语言请求代码导出 -->
        <div v-else class="flex-1 flex flex-col min-h-[260px] p-3 gap-2.5">
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              v-for="cl in codeLangTabs"
              :key="cl.id"
              type="button"
              @click="codeLang = cl.id"
              class="px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
              :class="codeLang === cl.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'"
            >
              {{ cl.label }}
            </button>
          </div>

          <TextEditorBox
            :modelValue="generatedCode"
            :label="`${codeLang.toUpperCase()} Snippet`"
            :readonly="true"
            :showPaste="false"
            :showClear="false"
            :showLineNumbers="true"
            :showWrapToggle="true"
            :defaultWrap="false"
          />
        </div>
      </div>
    </div>

    <!-- 导入 cURL 弹窗 -->
    <div
      v-if="showCurlModal"
      class="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="showCurlModal = false"
    >
      <div class="w-full max-w-xl rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden flex flex-col">
        <div class="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {{ t('tools.restClient.curlModalTitle') }}
          </span>
          <button
            type="button"
            @click="showCurlModal = false"
            class="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-4 space-y-3 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-zinc-500 dark:text-zinc-400">{{ t('tools.restClient.curlModalHint') }}</span>
            <button
              type="button"
              @click="curlInputText = SAMPLE_CURL_SNIPPET"
              class="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer shrink-0"
            >
              {{ t('common.loadSample') }}
            </button>
          </div>

          <textarea
            v-model="curlInputText"
            rows="9"
            placeholder="curl -X POST https://api.example.com/v1/users -H 'Authorization: Bearer ...' -d '{...}'"
            class="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />

          <p v-if="curlParseError" class="text-rose-500">{{ curlParseError }}</p>
        </div>

        <div class="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2 bg-zinc-50/60 dark:bg-zinc-900/60 text-xs">
          <button
            type="button"
            @click="showCurlModal = false"
            class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {{ t('tools.restClient.cancel') }}
          </button>
          <button
            type="button"
            @click="confirmCurlImport"
            class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium cursor-pointer"
          >
            <Check class="w-3.5 h-3.5" />
            <span>{{ t('tools.restClient.confirmCurlImport') }}</span>
          </button>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>
