<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import {
  AlertCircle,
  Cpu,
  ExternalLink,
  FileDown,
  Globe,
  HardDrive,
  Laptop,
  Network,
  Play,
  Radar,
  RefreshCw,
  Router,
  Search,
  Server,
  Square,
  Terminal,
  Wifi,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import { downloadFile } from '../../utils/download';
import { openExternalLink } from '../../utils/openUrl';
import {
  buildServiceUrl,
  classifyDevice,
  createMockInterfaces,
  createMockLanHosts,
  exportLanReport,
  ipv4ToInt,
  isWebPort,
  LAN_PORT_PROFILES,
  parseCustomPorts,
  parseTargetRange,
  type DeviceKind,
  type DiscoveredHost,
  type LanScanProgress,
  type LanScanSummary,
  type LocalNetworkInterface,
} from './lanScannerUtils';

const { t, locale } = useI18n();
const tauriMode = isTauri();

const interfaces = ref<LocalNetworkInterface[]>([]);
const selectedInterfaceName = ref('');
const targetRangeInput = ref('192.168.1.0/24');
const activeProfileId = ref('smart');
const customPortsInput = ref(LAN_PORT_PROFILES[0].ports.join(', '));
const timeoutMs = ref(250);
const grabBanners = ref(true);

const isDetectingInterfaces = ref(false);
const isScanning = ref(false);
const errorMessage = ref('');
const progress = ref<LanScanProgress>({
  scanned: 0,
  total: 0,
  alive_count: 0,
  current_ip: '',
});
const lastElapsedMs = ref<number | null>(null);
const lastCancelled = ref(false);

const hosts = ref<DiscoveredHost[]>([]);
const filterQuery = ref('');
const filterKind = ref<'all' | 'with-ports' | DeviceKind>('all');
const expandedIp = ref<string | null>(null);

let unlistenProgress: UnlistenFn | null = null;
let unlistenHost: UnlistenFn | null = null;
let mockStopFlag = false;

const parsedRange = computed(() => parseTargetRange(targetRangeInput.value));

const effectivePorts = computed(() => {
  if (activeProfileId.value === 'custom') {
    return parseCustomPorts(customPortsInput.value);
  }
  return (
    LAN_PORT_PROFILES.find((p) => p.id === activeProfileId.value)?.ports ??
    LAN_PORT_PROFILES[0].ports
  );
});

const selectedInterface = computed(
  () => interfaces.value.find((i) => i.name === selectedInterfaceName.value) ?? interfaces.value[0] ?? null,
);

const progressPercent = computed(() => {
  if (!progress.value.total) return 0;
  return Math.min(100, Math.round((progress.value.scanned / progress.value.total) * 100));
});

const totalOpenServices = computed(() =>
  hosts.value.reduce((acc, h) => acc + h.open_ports.length, 0),
);

const filteredHosts = computed(() => {
  const q = filterQuery.value.trim().toLowerCase();
  return hosts.value.filter((h) => {
    const kind = classifyDevice(h);
    if (filterKind.value === 'with-ports' && h.open_ports.length === 0) return false;
    if (
      filterKind.value !== 'all' &&
      filterKind.value !== 'with-ports' &&
      kind !== filterKind.value
    ) {
      return false;
    }
    if (!q) return true;
    const portsStr = h.open_ports
      .map((p) => `${p.port} ${p.service} ${p.banner ?? ''}`)
      .join(' ')
      .toLowerCase();
    return (
      h.ip.toLowerCase().includes(q) ||
      (h.hostname ?? '').toLowerCase().includes(q) ||
      (h.mac ?? '').toLowerCase().includes(q) ||
      (h.vendor ?? '').toLowerCase().includes(q) ||
      portsStr.includes(q)
    );
  });
});

function sortHostsInPlace(list: DiscoveredHost[]) {
  list.sort((a, b) => (ipv4ToInt(a.ip) ?? 0) - (ipv4ToInt(b.ip) ?? 0));
}

function upsertDiscoveredHost(host: DiscoveredHost) {
  const idx = hosts.value.findIndex((h) => h.ip === host.ip);
  if (idx >= 0) {
    hosts.value[idx] = host;
  } else {
    hosts.value.push(host);
    sortHostsInPlace(hosts.value);
  }
}

async function detectInterfaces() {
  isDetectingInterfaces.value = true;
  errorMessage.value = '';
  try {
    const list = tauriMode
      ? await invoke<LocalNetworkInterface[]>('get_local_networks')
      : createMockInterfaces();
    interfaces.value = list;
    if (list.length > 0 && !selectedInterfaceName.value) {
      selectInterface(list[0]);
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err);
  } finally {
    isDetectingInterfaces.value = false;
  }
}

function selectInterface(iface: LocalNetworkInterface) {
  selectedInterfaceName.value = iface.name;
  targetRangeInput.value = iface.cidr;
}

function selectProfile(id: string) {
  activeProfileId.value = id;
  const preset = LAN_PORT_PROFILES.find((p) => p.id === id);
  if (preset) {
    customPortsInput.value = preset.ports.join(', ');
  }
}

async function startScan() {
  const range = parsedRange.value;
  if (!range.ok || range.ips.length === 0) {
    errorMessage.value =
      range.errorCode === 'tooLarge'
        ? t('tools.lanScanner.errorTooLarge', { count: range.count })
        : t('tools.lanScanner.errorInvalidRange');
    return;
  }

  const ports = effectivePorts.value;
  if (ports.length === 0) {
    errorMessage.value = t('tools.lanScanner.errorNoPorts');
    return;
  }

  errorMessage.value = '';
  hosts.value = [];
  expandedIp.value = null;
  lastElapsedMs.value = null;
  lastCancelled.value = false;
  isScanning.value = true;
  mockStopFlag = false;
  progress.value = {
    scanned: 0,
    total: range.ips.length,
    alive_count: 0,
    current_ip: range.ips[0],
  };

  if (!tauriMode) {
    // 浏览器预览模式：演示渐进发现流程
    const demoHosts = createMockLanHosts();
    const t0 = performance.now();
    for (let i = 0; i < demoHosts.length; i++) {
      if (mockStopFlag) break;
      await new Promise((r) => setTimeout(r, 140));
      if (mockStopFlag) break;
      upsertDiscoveredHost(demoHosts[i]);
      progress.value = {
        scanned: Math.min(range.ips.length, Math.round(((i + 1) / demoHosts.length) * range.ips.length)),
        total: range.ips.length,
        alive_count: hosts.value.length,
        current_ip: demoHosts[i].ip,
      };
    }
    lastElapsedMs.value = Math.round(performance.now() - t0);
    lastCancelled.value = mockStopFlag;
    isScanning.value = false;
    return;
  }

  try {
    const summary = await invoke<LanScanSummary>('scan_lan', {
      config: {
        ips: range.ips,
        ports,
        timeout_ms: timeoutMs.value,
        grab_banners: grabBanners.value,
        local_ip: selectedInterface.value?.local_ip ?? null,
        gateway_ip: selectedInterface.value?.gateway ?? null,
      },
    });
    hosts.value = summary.hosts;
    lastElapsedMs.value = summary.elapsed_ms;
    lastCancelled.value = summary.cancelled;
    progress.value = {
      scanned: summary.scanned_count,
      total: range.ips.length,
      alive_count: summary.hosts.length,
      current_ip: '',
    };
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err);
  } finally {
    isScanning.value = false;
  }
}

async function stopScan() {
  if (!isScanning.value) return;
  if (!tauriMode) {
    mockStopFlag = true;
    return;
  }
  try {
    await invoke('stop_lan_scan');
  } catch (err) {
    console.error('Failed to stop LAN scan:', err);
  }
}

function handleExport(format: 'markdown' | 'csv' | 'json') {
  const list = filteredHosts.value;
  if (list.length === 0) return;
  const content = exportLanReport(list, format);
  const ext = format === 'markdown' ? 'md' : format;
  const mime =
    format === 'json'
      ? 'application/json;charset=utf-8'
      : format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'text/markdown;charset=utf-8';
  downloadFile(content, `lan-devices.${ext}`, mime);
}

function toggleExpand(ip: string) {
  expandedIp.value = expandedIp.value === ip ? null : ip;
}

function deviceBadgeClasses(kind: DeviceKind): string {
  switch (kind) {
    case 'gateway':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    case 'self':
      return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
    case 'nas':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    case 'server':
      return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30';
    case 'iot':
      return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30';
    case 'web':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    default:
      return 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700';
  }
}

onMounted(async () => {
  await detectInterfaces();
  if (tauriMode) {
    unlistenProgress = await listen<LanScanProgress>('lan-scan://progress', (event) => {
      progress.value = event.payload;
    });
    unlistenHost = await listen<DiscoveredHost>('lan-scan://host', (event) => {
      upsertDiscoveredHost(event.payload);
    });
  }
});

onUnmounted(() => {
  unlistenProgress?.();
  unlistenHost?.();
});
</script>

<template>
  <ToolContainer
    toolId="lan-scanner"
    nameKey="tools.lanScanner.name"
    descKey="tools.lanScanner.desc"
    :icon="Radar"
    :wide="true"
    :fullHeight="false"
  >
    <div class="space-y-4">
      <!-- Web 演示提示条 -->
      <div
        v-if="!tauriMode"
        class="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2"
      >
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ t('tools.lanScanner.webDemoNotice') }}</span>
      </div>

      <!-- 扫描配置控制面板 -->
      <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3.5">
        <!-- 本机网卡与子网快捷胶囊 -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 mr-1">
              <Wifi class="w-3.5 h-3.5 text-blue-500" />
              {{ t('tools.lanScanner.detectedInterfaces') }}
            </span>

            <button
              v-for="iface in interfaces"
              :key="iface.name + iface.local_ip"
              type="button"
              @click="selectInterface(iface)"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer"
              :class="
                selectedInterfaceName === iface.name
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 hover:border-zinc-300'
              "
            >
              <span>{{ iface.name }}</span>
              <span class="opacity-70">· {{ iface.cidr }}</span>
              <span v-if="iface.gateway" class="text-[10px] opacity-60">(GW {{ iface.gateway }})</span>
            </button>
          </div>

          <button
            type="button"
            :disabled="isDetectingInterfaces || isScanning"
            @click="detectInterfaces"
            class="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw class="w-3 h-3" :class="{ 'animate-spin': isDetectingInterfaces }" />
            <span>{{ t('tools.lanScanner.refreshIfaces') }}</span>
          </button>
        </div>

        <!-- 网段输入 + 启动停止 -->
        <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div class="md:col-span-5 space-y-1">
            <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {{ t('tools.lanScanner.targetRange') }}
            </label>
            <div class="relative">
              <input
                v-model="targetRangeInput"
                type="text"
                :disabled="isScanning"
                placeholder="192.168.1.0/24 or 192.168.1.1-50"
                class="w-full px-3 py-2 pr-20 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500 disabled:opacity-60"
              />
              <span
                v-if="parsedRange.ok"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-400"
              >
                {{ parsedRange.count }} IPs
              </span>
            </div>
          </div>

          <div class="md:col-span-3 space-y-1">
            <label class="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {{ t('tools.lanScanner.timeoutLabel') }}
            </label>
            <select
              v-model.number="timeoutMs"
              :disabled="isScanning"
              class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
            >
              <option :value="150">150 ms ({{ t('tools.lanScanner.fastLan') }})</option>
              <option :value="250">250 ms ({{ t('tools.lanScanner.balanced') }})</option>
              <option :value="500">500 ms ({{ t('tools.lanScanner.thorough') }})</option>
            </select>
          </div>

          <div class="md:col-span-4 flex flex-wrap items-center justify-end gap-2">
            <label class="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none mr-1">
              <input v-model="grabBanners" type="checkbox" :disabled="isScanning" class="rounded text-blue-600" />
              <span>{{ t('tools.lanScanner.grabBanners') }}</span>
            </label>

            <button
              v-if="!isScanning"
              type="button"
              @click="startScan"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Play class="w-3.5 h-3.5" />
              <span>{{ t('tools.lanScanner.startScan') }}</span>
            </button>

            <button
              v-else
              type="button"
              @click="stopScan"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Square class="w-3.5 h-3.5" />
              <span>{{ t('tools.lanScanner.stopScan') }}</span>
            </button>
          </div>
        </div>

        <!-- 端口服务预设与自定义端口 -->
        <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-medium text-zinc-500 mr-1">{{ t('tools.lanScanner.portProfile') }}</span>
            <button
              v-for="p in LAN_PORT_PROFILES"
              :key="p.id"
              type="button"
              :disabled="isScanning"
              @click="selectProfile(p.id)"
              class="px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
              :class="
                activeProfileId === p.id
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
              "
            >
              {{ t(`tools.lanScanner.profiles.${p.id}`) }} ({{ p.ports.length }})
            </button>
            <button
              type="button"
              :disabled="isScanning"
              @click="activeProfileId = 'custom'"
              class="px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer"
              :class="
                activeProfileId === 'custom'
                  ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
              "
            >
              {{ t('tools.lanScanner.profiles.custom') }}
            </button>
          </div>

          <input
            v-if="activeProfileId === 'custom'"
            v-model="customPortsInput"
            type="text"
            :disabled="isScanning"
            placeholder="22, 80, 443, 3000, 5432, 8000-8010"
            class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
          />
        </div>

        <!-- 实时扫描进度条 -->
        <div v-if="isScanning || progress.total > 0" class="space-y-1.5 pt-1">
          <div class="flex flex-wrap items-center justify-between text-[11px] text-zinc-500 font-mono">
            <span>
              <template v-if="isScanning">
                {{ t('tools.lanScanner.scanningProgress', { scanned: progress.scanned, total: progress.total, alive: progress.alive_count }) }}
                <span v-if="progress.current_ip" class="text-blue-500"> · {{ progress.current_ip }}</span>
              </template>
              <template v-else>
                {{ lastCancelled ? t('tools.lanScanner.scanCancelled') : t('tools.lanScanner.scanCompleted') }}
                · {{ hosts.length }} {{ t('tools.lanScanner.hostsFound') }}
                <template v-if="lastElapsedMs !== null"> · {{ lastElapsedMs }} ms</template>
              </template>
            </span>
            <span>{{ progressPercent }}%</span>
          </div>
          <div class="h-1.5 w-full rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
            <div
              class="h-full bg-blue-600 transition-all duration-150"
              :style="{ width: `${progressPercent}%` }"
            />
          </div>
        </div>

        <p v-if="errorMessage" class="text-xs text-rose-500 flex items-center gap-1.5">
          <AlertCircle class="w-3.5 h-3.5" />
          <span>{{ errorMessage }}</span>
        </p>
      </div>

      <!-- 统计与筛选导出栏 -->
      <div
        v-if="hosts.length > 0"
        class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            v-for="f in ([
              { id: 'all', label: `${t('tools.lanScanner.filters.all')} (${hosts.length})` },
              { id: 'with-ports', label: `${t('tools.lanScanner.filters.withPorts')} (${hosts.filter((h) => h.open_ports.length > 0).length})` },
              { id: 'server', label: t('tools.lanScanner.kinds.server') },
              { id: 'nas', label: t('tools.lanScanner.kinds.nas') },
              { id: 'iot', label: t('tools.lanScanner.kinds.iot') },
            ] as const)"
            :key="f.id"
            type="button"
            @click="filterKind = f.id"
            class="px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer"
            :class="
              filterKind === f.id
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            "
          >
            {{ f.label }}
          </button>

          <span class="px-2 text-[11px] font-mono text-zinc-400">
            {{ totalOpenServices }} {{ t('tools.lanScanner.openServicesLabel') }}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-52">
            <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              v-model="filterQuery"
              type="text"
              :placeholder="t('tools.lanScanner.filterPlaceholder')"
              class="w-full pl-8 pr-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="button"
            @click="handleExport('markdown')"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <FileDown class="w-3.5 h-3.5" />
            <span>MD</span>
          </button>
          <button
            type="button"
            @click="handleExport('csv')"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <FileDown class="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            @click="handleExport('json')"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <FileDown class="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      <!-- 空状态 -->
      <div
        v-if="hosts.length === 0 && !isScanning"
        class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-10 text-center space-y-2.5"
      >
        <div class="w-12 h-12 rounded-2xl mx-auto bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <Network class="w-6 h-6" />
        </div>
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('tools.lanScanner.emptyTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 max-w-lg mx-auto leading-relaxed">
          {{ t('tools.lanScanner.emptyDesc') }}
        </p>
      </div>

      <!-- 发现的局域网设备列表 -->
      <div v-else-if="filteredHosts.length > 0" class="space-y-2.5">
        <div
          v-for="host in filteredHosts"
          :key="host.ip"
          class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5 transition-colors hover:border-blue-400/50 dark:hover:border-blue-600/50"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <!-- 左侧设备标识 -->
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                :class="deviceBadgeClasses(classifyDevice(host))"
              >
                <Router v-if="classifyDevice(host) === 'gateway'" class="w-5 h-5" />
                <HardDrive v-else-if="classifyDevice(host) === 'nas'" class="w-5 h-5" />
                <Server v-else-if="classifyDevice(host) === 'server'" class="w-5 h-5" />
                <Cpu v-else-if="classifyDevice(host) === 'iot'" class="w-5 h-5" />
                <Globe v-else-if="classifyDevice(host) === 'web'" class="w-5 h-5" />
                <Laptop v-else class="w-5 h-5" />
              </div>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {{ host.ip }}
                  </span>
                  <CopyButton :text="host.ip" variant="icon" />
                  <span
                    class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold"
                    :class="deviceBadgeClasses(classifyDevice(host))"
                  >
                    {{ t(`tools.lanScanner.kinds.${classifyDevice(host)}`) }}
                  </span>
                  <span v-if="host.hostname" class="font-mono text-xs text-blue-600 dark:text-blue-400 truncate max-w-52">
                    {{ host.hostname }}
                  </span>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 mt-0.5 font-mono">
                  <span v-if="host.mac">{{ host.mac }}</span>
                  <span v-if="host.vendor" class="text-zinc-700 dark:text-zinc-300 font-sans font-medium">
                    · {{ host.vendor }}
                  </span>
                  <span>· {{ host.latency_ms }} ms</span>
                </div>
              </div>
            </div>

            <!-- 右侧开放服务端口与操作 -->
            <div class="flex flex-wrap items-center gap-1.5">
              <template v-if="host.open_ports.length > 0">
                <template v-for="p in host.open_ports" :key="p.port">
                  <button
                    v-if="isWebPort(p.port)"
                    type="button"
                    :title="p.banner || buildServiceUrl(host.ip, p.port)"
                    @click="openExternalLink(buildServiceUrl(host.ip, p.port))"
                    class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] cursor-pointer"
                  >
                    <span>{{ p.port }} {{ p.service }}</span>
                    <ExternalLink class="w-3 h-3" />
                  </button>
                  <span
                    v-else
                    :title="p.banner || `${p.service} (${p.latency_ms} ms)`"
                    class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-mono text-[11px]"
                  >
                    {{ p.port }} {{ p.service }}
                  </span>
                </template>
              </template>
              <span v-else class="text-[11px] text-zinc-400 italic">
                {{ t('tools.lanScanner.noPortsOpen') }}
              </span>

              <button
                v-if="host.open_ports.some((p) => p.port === 22) || host.open_ports.some((p) => p.banner)"
                type="button"
                @click="toggleExpand(host.ip)"
                class="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                {{ expandedIp === host.ip ? t('common.collapse') : t('tools.lanScanner.details') }}
              </button>
            </div>
          </div>

          <!-- 展开详情：Banner 指纹 & SSH 快捷连接 -->
          <div
            v-if="expandedIp === host.ip"
            class="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2 text-xs"
          >
            <div
              v-if="host.open_ports.some((p) => p.port === 22)"
              class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800"
            >
              <div class="flex items-center gap-2 font-mono text-zinc-800 dark:text-zinc-200">
                <Terminal class="w-3.5 h-3.5 text-blue-500" />
                <span>ssh {{ locale.startsWith('zh') ? 'root' : 'user' }}@{{ host.ip }}</span>
              </div>
              <CopyButton :text="`ssh ${locale.startsWith('zh') ? 'root' : 'user'}@${host.ip}`" />
            </div>

            <div class="space-y-1">
              <div
                v-for="p in host.open_ports.filter((x) => x.banner)"
                :key="'banner-' + p.port"
                class="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 flex items-center justify-between gap-2"
              >
                <span>
                  <span class="text-blue-600 dark:text-blue-400 font-semibold">{{ p.port }}/{{ p.service }}:</span>
                  {{ p.banner }}
                </span>
                <span class="text-zinc-400 shrink-0">{{ p.latency_ms }} ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="py-8 text-center text-xs text-zinc-500">
        {{ t('tools.lanScanner.noFilterMatch') }}
      </div>
    </div>
  </ToolContainer>
</template>
