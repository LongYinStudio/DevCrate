<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AlertCircle,
  AlertTriangle,
  AppWindow,
  CalendarClock,
  FileCode2,
  FileDown,
  Info,
  Laptop,
  Monitor,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import { downloadFile } from '../../utils/download';
import {
  DESKTOP_PRESETS,
  generateDesktopCommands,
  generateDesktopEntry,
  generateLaunchdCommands,
  generateLaunchdPlist,
  getDesktopInstallPath,
  getLaunchdInstallPath,
  LAUNCHD_PRESETS,
  LINUX_DESKTOP_ENVS,
  lintDesktopEntryConfig,
  lintLaunchdConfig,
  normalizeDesktopFilename,
  normalizeLaunchdFilename,
  parseDesktopEntry,
  parseLaunchdPlist,
  XDG_CATEGORIES,
  type DesktopEntryConfig,
  type LaunchdConfig,
  type LauncherPlatform,
} from './launchDesktopUtils';

const { t, locale } = useI18n();
const isZh = computed(() => locale.value.startsWith('zh'));

const platform = ref<LauncherPlatform>('linux');
const outputTab = ref<'config' | 'commands'>('config');

// ==================== macOS launchd State ====================
const launchdConfig = ref<LaunchdConfig>(LAUNCHD_PRESETS[0].build());
const launchdSubTab = ref<'basic' | 'schedule' | 'env'>('basic');
const newWatchPath = ref('');
const newQueueDir = ref('');

// ==================== Linux .desktop State ====================
const desktopConfig = ref<DesktopEntryConfig>(DESKTOP_PRESETS[0].build());
const desktopSubTab = ref<'basic' | 'behavior' | 'actions'>('basic');

// ==================== 导入弹窗 ====================
const showImportModal = ref(false);
const importText = ref('');
const importError = ref('');
const importFileRef = ref<HTMLInputElement | null>(null);

const generatedConfigText = computed(() =>
  platform.value === 'macos'
    ? generateLaunchdPlist(launchdConfig.value)
    : generateDesktopEntry(desktopConfig.value),
);

const generatedCommandsText = computed(() =>
  platform.value === 'macos'
    ? generateLaunchdCommands(launchdConfig.value, generatedConfigText.value)
    : generateDesktopCommands(desktopConfig.value, generatedConfigText.value),
);

const targetInstallPath = computed(() =>
  platform.value === 'macos'
    ? getLaunchdInstallPath(launchdConfig.value)
    : getDesktopInstallPath(desktopConfig.value),
);

const targetFilename = computed(() =>
  platform.value === 'macos'
    ? normalizeLaunchdFilename(launchdConfig.value.label)
    : normalizeDesktopFilename(desktopConfig.value.fileId),
);

const lintIssues = computed(() =>
  platform.value === 'macos'
    ? lintLaunchdConfig(launchdConfig.value)
    : lintDesktopEntryConfig(desktopConfig.value),
);

function selectLaunchdPreset(id: string) {
  const found = LAUNCHD_PRESETS.find((p) => p.id === id);
  if (found) launchdConfig.value = found.build();
}

function selectDesktopPreset(id: string) {
  const found = DESKTOP_PRESETS.find((p) => p.id === id);
  if (found) desktopConfig.value = found.build();
}

function addWatchPath() {
  const val = newWatchPath.value.trim();
  if (val && !launchdConfig.value.watchPaths.includes(val)) {
    launchdConfig.value.watchPaths.push(val);
    newWatchPath.value = '';
  }
}

function addQueueDir() {
  const val = newQueueDir.value.trim();
  if (val && !launchdConfig.value.queueDirectories.includes(val)) {
    launchdConfig.value.queueDirectories.push(val);
    newQueueDir.value = '';
  }
}

function addLaunchdCalendarRow() {
  launchdConfig.value.calendarEntries.push({
    month: '',
    day: '',
    weekday: '',
    hour: '9',
    minute: '0',
  });
}

function addLaunchdEnvRow() {
  launchdConfig.value.envVars.push({ key: '', value: '' });
}

function toggleCategory(cat: string) {
  const idx = desktopConfig.value.categories.indexOf(cat);
  if (idx >= 0) desktopConfig.value.categories.splice(idx, 1);
  else desktopConfig.value.categories.push(cat);
}

function toggleDesktopEnvList(listKey: 'onlyShowIn' | 'notShowIn', envName: string) {
  const arr = desktopConfig.value[listKey];
  const idx = arr.indexOf(envName);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(envName);
}

function appendExecPlaceholder(token: string) {
  const cur = desktopConfig.value.exec.trim();
  desktopConfig.value.exec = cur ? `${cur} ${token}` : token;
}

function addDesktopAction() {
  desktopConfig.value.actions.push({
    id: `Action${desktopConfig.value.actions.length + 1}`,
    name: 'Quick Action',
    exec: desktopConfig.value.exec || '/usr/bin/app',
    icon: '',
  });
}

function handleDownloadConfig() {
  const mime =
    platform.value === 'macos' ? 'application/xml;charset=utf-8' : 'text/plain;charset=utf-8';
  downloadFile(generatedConfigText.value, targetFilename.value, mime);
}

function openImportModal() {
  importText.value = '';
  importError.value = '';
  showImportModal.value = true;
}

function handleImportFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    importText.value = String(reader.result ?? '');
  };
  reader.readAsText(file);
  (e.target as HTMLInputElement).value = '';
}

function confirmImport() {
  importError.value = '';
  const text = importText.value.trim();
  if (!text) return;

  if (text.includes('<plist') || text.includes('<dict')) {
    const parsed = parseLaunchdPlist(text);
    if (!parsed) {
      importError.value = t('tools.launchDesktop.importFailedPlist');
      return;
    }
    platform.value = 'macos';
    launchdConfig.value = parsed;
    showImportModal.value = false;
    return;
  }

  if (text.includes('[Desktop Entry]')) {
    const parsed = parseDesktopEntry(text);
    if (!parsed) {
      importError.value = t('tools.launchDesktop.importFailedDesktop');
      return;
    }
    platform.value = 'linux';
    desktopConfig.value = parsed;
    showImportModal.value = false;
    return;
  }

  importError.value = t('tools.launchDesktop.importUnknown');
}
</script>

<template>
  <ToolContainer
    toolId="launch-desktop-generator"
    nameKey="tools.launchDesktop.name"
    descKey="tools.launchDesktop.desc"
    :icon="AppWindow"
    :wide="true"
    :fullHeight="false"
  >
    <div class="space-y-4">
      <!-- 顶部平台切换 + 导入 + 路径预览 -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1 border border-zinc-200/80 dark:border-zinc-700/70 text-xs">
          <button
            type="button"
            @click="platform = 'linux'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
            :class="
              platform === 'linux'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Monitor class="w-3.5 h-3.5" />
            <span>Linux Desktop / Autostart (.desktop)</span>
          </button>

          <button
            type="button"
            @click="platform = 'macos'"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap"
            :class="
              platform === 'macos'
                ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            "
          >
            <Laptop class="w-3.5 h-3.5" />
            <span>macOS LaunchAgent / Daemon (.plist)</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="openImportModal"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer"
          >
            <Upload class="w-3.5 h-3.5" />
            <span>{{ t('tools.launchDesktop.importBtn') }}</span>
          </button>
          <button
            type="button"
            @click="handleDownloadConfig"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-xs cursor-pointer"
          >
            <FileDown class="w-3.5 h-3.5" />
            <span>{{ targetFilename }}</span>
          </button>
        </div>
      </div>

      <!-- 预设场景条 -->
      <div class="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5 text-xs">
          <span class="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 mr-1">
            <Sparkles class="w-3.5 h-3.5 text-amber-500" />
            {{ t('tools.launchDesktop.presets') }}
          </span>

          <template v-if="platform === 'macos'">
            <button
              v-for="p in LAUNCHD_PRESETS"
              :key="p.id"
              type="button"
              @click="selectLaunchdPreset(p.id)"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              {{ isZh ? p.nameZh : p.nameEn }}
            </button>
          </template>
          <template v-else>
            <button
              v-for="p in DESKTOP_PRESETS"
              :key="p.id"
              type="button"
              @click="selectDesktopPreset(p.id)"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            >
              {{ isZh ? p.nameZh : p.nameEn }}
            </button>
          </template>
        </div>

        <span class="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          {{ targetInstallPath }}
        </span>
      </div>

      <!-- 静态体检提示条 -->
      <div v-if="lintIssues.length > 0" class="space-y-1.5">
        <div
          v-for="issue in lintIssues"
          :key="issue.code + issue.messageEn"
          class="rounded-xl border px-3 py-2 text-xs flex items-start gap-2"
          :class="
            issue.level === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              : issue.level === 'warning'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
          "
        >
          <AlertCircle v-if="issue.level === 'error'" class="w-4 h-4 shrink-0 mt-0.5" />
          <AlertTriangle v-else-if="issue.level === 'warning'" class="w-4 h-4 shrink-0 mt-0.5" />
          <Info v-else class="w-4 h-4 shrink-0 mt-0.5" />
          <span>{{ isZh ? issue.messageZh : issue.messageEn }}</span>
        </div>
      </div>

      <!-- 主双栏工作区 -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- 左侧表单配置 -->
        <div class="lg:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <!-- ==================== macOS launchd 表单 ==================== -->
          <template v-if="platform === 'macos'">
            <div class="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 pt-2 gap-1 text-xs">
              <button
                v-for="sub in ([
                  { id: 'basic', label: t('tools.launchDesktop.macosTabs.basic') },
                  { id: 'schedule', label: t('tools.launchDesktop.macosTabs.schedule') },
                  { id: 'env', label: t('tools.launchDesktop.macosTabs.env') },
                ] as const)"
                :key="sub.id"
                type="button"
                @click="launchdSubTab = sub.id"
                class="px-3 py-2 font-medium rounded-t-lg border-b-2 transition-colors cursor-pointer"
                :class="
                  launchdSubTab === sub.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                "
              >
                {{ sub.label }}
              </button>
            </div>

            <div class="p-4 space-y-3.5 text-xs">
              <template v-if="launchdSubTab === 'basic'">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Label (Reverse DNS)</label>
                    <input
                      v-model="launchdConfig.label"
                      type="text"
                      placeholder="com.example.worker"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">{{ t('tools.launchDesktop.scopeLabel') }}</label>
                    <select
                      v-model="launchdConfig.scope"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                    >
                      <option value="user-agent">User LaunchAgent (~/Library/LaunchAgents)</option>
                      <option value="global-agent">Global LaunchAgent (/Library/LaunchAgents)</option>
                      <option value="global-daemon">System LaunchDaemon (/Library/LaunchDaemons)</option>
                    </select>
                  </div>
                </div>

                <div class="space-y-1">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">ProgramArguments ({{ t('tools.launchDesktop.commandLabel') }})</label>
                  <input
                    v-model="launchdConfig.command"
                    type="text"
                    placeholder="/opt/homebrew/bin/node /Users/dev/app/index.js --port 8080"
                    class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500"
                  />
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">WorkingDirectory</label>
                    <input
                      v-model="launchdConfig.workingDirectory"
                      type="text"
                      placeholder="/Users/dev/app"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">KeepAlive</label>
                    <select
                      v-model="launchdConfig.keepAlive"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                    >
                      <option value="none">{{ t('tools.launchDesktop.keepAlive.none') }}</option>
                      <option value="crash-only">{{ t('tools.launchDesktop.keepAlive.crashOnly') }}</option>
                      <option value="always">{{ t('tools.launchDesktop.keepAlive.always') }}</option>
                      <option value="network-state">{{ t('tools.launchDesktop.keepAlive.network') }}</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">StandardOutPath</label>
                    <input
                      v-model="launchdConfig.standardOutPath"
                      type="text"
                      placeholder="/tmp/service.out.log"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">StandardErrorPath</label>
                    <input
                      v-model="launchdConfig.standardErrorPath"
                      type="text"
                      placeholder="/tmp/service.err.log"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div v-if="launchdConfig.scope === 'global-daemon'" class="grid grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">UserName</label>
                    <input
                      v-model="launchdConfig.userName"
                      type="text"
                      placeholder="_www"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">GroupName</label>
                    <input
                      v-model="launchdConfig.groupName"
                      type="text"
                      placeholder="_www"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>
                </div>

                <label class="inline-flex items-center gap-2 cursor-pointer select-none text-zinc-700 dark:text-zinc-300">
                  <input v-model="launchdConfig.runAtLoad" type="checkbox" class="rounded text-blue-600" />
                  <span>RunAtLoad ({{ t('tools.launchDesktop.runAtLoadHint') }})</span>
                </label>
              </template>

              <template v-else-if="launchdSubTab === 'schedule'">
                <div class="space-y-2">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <CalendarClock class="w-3.5 h-3.5 text-blue-500" />
                    <span>{{ t('tools.launchDesktop.scheduleModeLabel') }}</span>
                  </label>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="m in ([
                        { id: 'none', label: t('tools.launchDesktop.schedules.none') },
                        { id: 'interval', label: 'StartInterval (秒)' },
                        { id: 'calendar', label: 'StartCalendarInterval (日历)' },
                      ] as const)"
                      :key="m.id"
                      type="button"
                      @click="launchdConfig.scheduleMode = m.id"
                      class="px-2.5 py-1 rounded-lg border cursor-pointer"
                      :class="
                        launchdConfig.scheduleMode === m.id
                          ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                      "
                    >
                      {{ m.label }}
                    </button>
                  </div>
                </div>

                <div v-if="launchdConfig.scheduleMode === 'interval'" class="space-y-1">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">StartInterval (Seconds)</label>
                  <input
                    v-model.number="launchdConfig.startIntervalSec"
                    type="number"
                    min="1"
                    class="w-40 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                  />
                </div>

                <div v-else-if="launchdConfig.scheduleMode === 'calendar'" class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-zinc-500">{{ t('tools.launchDesktop.calendarHint') }}</span>
                    <button
                      type="button"
                      @click="addLaunchdCalendarRow"
                      class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Plus class="w-3.5 h-3.5" />
                      <span>{{ t('tools.launchDesktop.addEntry') }}</span>
                    </button>
                  </div>

                  <div
                    v-for="(entry, idx) in launchdConfig.calendarEntries"
                    :key="idx"
                    class="grid grid-cols-6 gap-1.5 items-center bg-zinc-50 dark:bg-zinc-950/60 p-2 rounded-xl border border-zinc-200 dark:border-zinc-800"
                  >
                    <input v-model="entry.month" placeholder="Month" class="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]" />
                    <input v-model="entry.day" placeholder="Day" class="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]" />
                    <input v-model="entry.weekday" placeholder="Wday" class="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]" />
                    <input v-model="entry.hour" placeholder="Hour" class="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]" />
                    <input v-model="entry.minute" placeholder="Min" class="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]" />
                    <button
                      v-if="launchdConfig.calendarEntries.length > 1"
                      type="button"
                      @click="launchdConfig.calendarEntries.splice(idx, 1)"
                      class="p-1 text-zinc-400 hover:text-rose-500 justify-self-center cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <!-- WatchPaths -->
                <div class="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">WatchPaths ({{ t('tools.launchDesktop.watchPathsHint') }})</label>
                  <div class="flex gap-2">
                    <input
                      v-model="newWatchPath"
                      type="text"
                      placeholder="/Users/dev/Downloads/Inbox"
                      @keydown.enter.prevent="addWatchPath"
                      class="flex-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                    <button
                      type="button"
                      @click="addWatchPath"
                      class="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div v-if="launchdConfig.watchPaths.length" class="flex flex-wrap gap-1.5">
                    <span
                      v-for="(p, idx) in launchdConfig.watchPaths"
                      :key="p + idx"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px]"
                    >
                      {{ p }}
                      <button type="button" @click="launchdConfig.watchPaths.splice(idx, 1)" class="text-zinc-400 hover:text-rose-500 cursor-pointer">×</button>
                    </span>
                  </div>
                </div>

                <!-- QueueDirectories -->
                <div class="space-y-1.5">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">QueueDirectories ({{ t('tools.launchDesktop.queueDirsHint') }})</label>
                  <div class="flex gap-2">
                    <input
                      v-model="newQueueDir"
                      type="text"
                      placeholder="/Users/dev/spool/jobs"
                      @keydown.enter.prevent="addQueueDir"
                      class="flex-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                    <button
                      type="button"
                      @click="addQueueDir"
                      class="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div v-if="launchdConfig.queueDirectories.length" class="flex flex-wrap gap-1.5">
                    <span
                      v-for="(p, idx) in launchdConfig.queueDirectories"
                      :key="p + idx"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px]"
                    >
                      {{ p }}
                      <button type="button" @click="launchdConfig.queueDirectories.splice(idx, 1)" class="text-zinc-400 hover:text-rose-500 cursor-pointer">×</button>
                    </span>
                  </div>
                </div>
              </template>

              <template v-else>
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="font-medium text-zinc-700 dark:text-zinc-300">EnvironmentVariables</span>
                    <button
                      type="button"
                      @click="addLaunchdEnvRow"
                      class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Plus class="w-3.5 h-3.5" />
                      <span>{{ t('tools.launchDesktop.addEntry') }}</span>
                    </button>
                  </div>

                  <div
                    v-for="(env, idx) in launchdConfig.envVars"
                    :key="idx"
                    class="grid grid-cols-11 gap-2 items-center"
                  >
                    <input
                      v-model="env.key"
                      placeholder="KEY"
                      class="col-span-4 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                    <input
                      v-model="env.value"
                      placeholder="VALUE"
                      class="col-span-6 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                    <button
                      type="button"
                      @click="launchdConfig.envVars.splice(idx, 1)"
                      class="col-span-1 p-1 text-zinc-400 hover:text-rose-500 justify-self-center cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">ProcessType</label>
                    <select
                      v-model="launchdConfig.processType"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                    >
                      <option value="Standard">Standard</option>
                      <option value="Background">Background</option>
                      <option value="Adaptive">Adaptive</option>
                      <option value="Interactive">Interactive</option>
                    </select>
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">ThrottleInterval (s)</label>
                    <input
                      v-model.number="launchdConfig.throttleIntervalSec"
                      type="number"
                      min="0"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Nice (-20..20)</label>
                    <input
                      v-model.number="launchdConfig.nice"
                      type="number"
                      min="-20"
                      max="20"
                      placeholder="optional"
                      class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>
                </div>
              </template>
            </div>
          </template>

          <!-- ==================== Linux .desktop 表单 ==================== -->
          <template v-else>
            <div class="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 pt-2 gap-1 text-xs">
              <button
                v-for="sub in ([
                  { id: 'basic', label: t('tools.launchDesktop.desktopTabs.basic') },
                  { id: 'behavior', label: t('tools.launchDesktop.desktopTabs.behavior') },
                  { id: 'actions', label: t('tools.launchDesktop.desktopTabs.actions') },
                ] as const)"
                :key="sub.id"
                type="button"
                @click="desktopSubTab = sub.id"
                class="px-3 py-2 font-medium rounded-t-lg border-b-2 transition-colors cursor-pointer"
                :class="
                  desktopSubTab === sub.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                "
              >
                {{ sub.label }}
              </button>
            </div>

            <div class="p-4 space-y-3.5 text-xs">
              <template v-if="desktopSubTab === 'basic'">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">{{ t('tools.launchDesktop.desktopFileId') }}</label>
                    <input
                      v-model="desktopConfig.fileId"
                      type="text"
                      placeholder="devcrate"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">{{ t('tools.launchDesktop.scopeLabel') }}</label>
                    <select
                      v-model="desktopConfig.scope"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                    >
                      <option value="user-app">~/.local/share/applications</option>
                      <option value="autostart">~/.config/autostart</option>
                      <option value="system-app">/usr/share/applications</option>
                    </select>
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Type</label>
                    <select
                      v-model="desktopConfig.entryType"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                    >
                      <option value="Application">Application</option>
                      <option value="Link">Link</option>
                      <option value="Directory">Directory</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Name</label>
                    <input v-model="desktopConfig.name" type="text" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs" />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Name[zh_CN]</label>
                    <input v-model="desktopConfig.nameZhCn" type="text" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs" />
                  </div>
                </div>

                <div v-if="desktopConfig.entryType === 'Link'" class="space-y-1">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">URL</label>
                  <input v-model="desktopConfig.url" type="text" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                </div>

                <template v-else-if="desktopConfig.entryType === 'Application'">
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between">
                      <label class="font-medium text-zinc-700 dark:text-zinc-300">Exec</label>
                      <div class="flex items-center gap-1">
                        <button
                          v-for="ph in ['%f', '%F', '%u', '%U']"
                          :key="ph"
                          type="button"
                          @click="appendExecPlaceholder(ph)"
                          class="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-blue-500/15 hover:text-blue-600 font-mono text-[10px] cursor-pointer"
                        >
                          {{ ph }}
                        </button>
                      </div>
                    </div>
                    <input
                      v-model="desktopConfig.exec"
                      type="text"
                      placeholder="/usr/local/bin/app %U"
                      class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                    />
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="space-y-1">
                      <label class="font-medium text-zinc-700 dark:text-zinc-300">Icon ({{ t('tools.launchDesktop.iconHint') }})</label>
                      <input v-model="desktopConfig.icon" type="text" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                    </div>
                    <div class="space-y-1">
                      <label class="font-medium text-zinc-700 dark:text-zinc-300">StartupWMClass</label>
                      <input v-model="desktopConfig.startupWmClass" type="text" placeholder="Wayland/Dock icon grouping" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                    </div>
                  </div>
                </template>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Comment</label>
                    <input v-model="desktopConfig.comment" type="text" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs" />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Comment[zh_CN]</label>
                    <input v-model="desktopConfig.commentZhCn" type="text" class="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs" />
                  </div>
                </div>
              </template>

              <template v-else-if="desktopSubTab === 'behavior'">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">TryExec</label>
                    <input v-model="desktopConfig.tryExec" type="text" class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Path (Working Dir)</label>
                    <input v-model="desktopConfig.path" type="text" class="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                  </div>
                </div>

                <div class="flex flex-wrap gap-4 pt-1">
                  <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input v-model="desktopConfig.terminal" type="checkbox" class="rounded text-blue-600" />
                    <span>Terminal</span>
                  </label>
                  <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input v-model="desktopConfig.startupNotify" type="checkbox" class="rounded text-blue-600" />
                    <span>StartupNotify</span>
                  </label>
                  <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input v-model="desktopConfig.noDisplay" type="checkbox" class="rounded text-blue-600" />
                    <span>NoDisplay</span>
                  </label>
                  <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input v-model="desktopConfig.prefersNonDefaultGpu" type="checkbox" class="rounded text-blue-600" />
                    <span>PrefersNonDefaultGPU</span>
                  </label>
                </div>

                <div v-if="desktopConfig.scope === 'autostart'" class="space-y-1">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">X-GNOME-Autostart-Delay (s)</label>
                  <input
                    v-model.number="desktopConfig.autostartDelaySec"
                    type="number"
                    min="0"
                    placeholder="3"
                    class="w-32 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs"
                  />
                </div>

                <div class="space-y-1.5">
                  <label class="font-medium text-zinc-700 dark:text-zinc-300">Categories</label>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="cat in XDG_CATEGORIES"
                      :key="cat"
                      type="button"
                      @click="toggleCategory(cat)"
                      class="px-2 py-0.5 rounded-md border text-[11px] font-mono cursor-pointer"
                      :class="
                        desktopConfig.categories.includes(cat)
                          ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                      "
                    >
                      {{ cat }}
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">MimeType</label>
                    <input v-model="desktopConfig.mimeTypes" type="text" placeholder="application/json;text/plain;" class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                  </div>
                  <div class="space-y-1">
                    <label class="font-medium text-zinc-700 dark:text-zinc-300">Keywords</label>
                    <input v-model="desktopConfig.keywords" type="text" placeholder="dev;tool;json;" class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs" />
                  </div>
                </div>
              </template>

              <template v-else>
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="font-medium text-zinc-700 dark:text-zinc-300">Desktop Actions ({{ t('tools.launchDesktop.actionsHint') }})</span>
                    <button
                      type="button"
                      @click="addDesktopAction"
                      class="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Plus class="w-3.5 h-3.5" />
                      <span>{{ t('tools.launchDesktop.addEntry') }}</span>
                    </button>
                  </div>

                  <div
                    v-for="(act, idx) in desktopConfig.actions"
                    :key="idx"
                    class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-2.5 space-y-2"
                  >
                    <div class="flex items-center gap-2">
                      <input v-model="act.id" placeholder="ActionID" class="w-28 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs" />
                      <input v-model="act.name" placeholder="Display Name" class="flex-1 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs" />
                      <button type="button" @click="desktopConfig.actions.splice(idx, 1)" class="text-zinc-400 hover:text-rose-500 cursor-pointer">
                        <Trash2 class="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input v-model="act.exec" placeholder="Exec command" class="w-full px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs" />
                  </div>
                </div>

                <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div class="text-[11px] font-medium text-zinc-500">OnlyShowIn / NotShowIn</div>
                  <div class="space-y-1">
                    <span class="text-[10px] text-zinc-400">OnlyShowIn:</span>
                    <div class="flex flex-wrap gap-1">
                      <button
                        v-for="env in LINUX_DESKTOP_ENVS"
                        :key="'only-' + env"
                        type="button"
                        @click="toggleDesktopEnvList('onlyShowIn', env)"
                        class="px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer"
                        :class="desktopConfig.onlyShowIn.includes(env) ? 'border-blue-500 bg-blue-500/10 text-blue-600' : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'"
                      >
                        {{ env }}
                      </button>
                    </div>
                  </div>
                  <div class="space-y-1">
                    <span class="text-[10px] text-zinc-400">NotShowIn:</span>
                    <div class="flex flex-wrap gap-1">
                      <button
                        v-for="env in LINUX_DESKTOP_ENVS"
                        :key="'not-' + env"
                        type="button"
                        @click="toggleDesktopEnvList('notShowIn', env)"
                        class="px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer"
                        :class="desktopConfig.notShowIn.includes(env) ? 'border-amber-500 bg-amber-500/10 text-amber-600' : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'"
                      >
                        {{ env }}
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </template>
        </div>

        <!-- 右侧输出代码与部署命令 -->
        <div class="lg:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div class="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 pt-2">
            <div class="flex gap-1 text-xs">
              <button
                type="button"
                @click="outputTab = 'config'"
                class="inline-flex items-center gap-1.5 px-3 py-2 font-medium rounded-t-lg border-b-2 cursor-pointer"
                :class="
                  outputTab === 'config'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                    : 'border-transparent text-zinc-500'
                "
              >
                <FileCode2 class="w-3.5 h-3.5" />
                <span>{{ targetFilename }}</span>
              </button>
              <button
                type="button"
                @click="outputTab = 'commands'"
                class="inline-flex items-center gap-1.5 px-3 py-2 font-medium rounded-t-lg border-b-2 cursor-pointer"
                :class="
                  outputTab === 'commands'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                    : 'border-transparent text-zinc-500'
                "
              >
                <Terminal class="w-3.5 h-3.5" />
                <span>{{ t('tools.launchDesktop.deployCli') }}</span>
              </button>
            </div>

            <div class="pb-1.5">
              <CopyButton :text="outputTab === 'config' ? generatedConfigText : generatedCommandsText" />
            </div>
          </div>

          <pre class="p-4 bg-zinc-950 text-zinc-100 font-mono text-xs leading-relaxed max-h-[520px] overflow-auto whitespace-pre-wrap break-all selectable-text">{{ outputTab === 'config' ? generatedConfigText : generatedCommandsText }}</pre>
        </div>
      </div>

      <!-- 导入现有文件弹窗 -->
      <div
        v-if="showImportModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        @mousedown.self="showImportModal = false"
      >
        <div class="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3 shadow-2xl">
          <div class="flex items-center justify-between">
            <span class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {{ t('tools.launchDesktop.importTitle') }}
            </span>
            <button type="button" @click="showImportModal = false" class="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer">
              <X class="w-4 h-4" />
            </button>
          </div>

          <input
            ref="importFileRef"
            type="file"
            accept=".plist,.desktop,.xml,.txt"
            class="hidden"
            @change="handleImportFile"
          />

          <textarea
            v-model="importText"
            rows="10"
            :placeholder="t('tools.launchDesktop.importPlaceholder')"
            class="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-mono text-xs outline-none focus:border-blue-500"
          />

          <p v-if="importError" class="text-xs text-rose-500">{{ importError }}</p>

          <div class="flex items-center justify-between">
            <button
              type="button"
              @click="importFileRef?.click()"
              class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {{ t('tools.launchDesktop.chooseFile') }}
            </button>
            <div class="flex gap-2">
              <button
                type="button"
                @click="showImportModal = false"
                class="px-3 py-1.5 rounded-lg text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {{ t('common.reset') }}
              </button>
              <button
                type="button"
                @click="confirmImport"
                class="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
              >
                {{ t('common.apply') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ToolContainer>
</template>
