<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Search, Sun, Moon, Laptop, Languages, PanelLeft, Github } from 'lucide-vue-next';
import { isSidebarCollapsed, openSearch } from '../../stores/app';
import { themeMode, toggleTheme } from '../../stores/theme';
import { setLocale } from '../../locales';
import { openExternalLink } from '../../utils/openUrl';
import { GITHUB_REPO_SLUG } from '../../utils/appInfo';

const { t, locale } = useI18n();

const isMac = computed(() =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.userAgent),
);

function toggleLanguage() {
  const nextLang = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN';
  setLocale(nextLang);
}
</script>

<template>
  <header class="flex items-center justify-between px-5 h-14 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md select-none shrink-0 z-10">
    <!-- 左侧：侧边栏唤起按钮 + 快捷搜索触发栏 -->
    <div class="flex items-center gap-2.5">
      <button
        v-if="isSidebarCollapsed"
        type="button"
        @click="isSidebarCollapsed = false"
        class="flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60 transition-colors cursor-pointer"
        :title="t('common.expand')"
      >
        <PanelLeft class="w-4 h-4" />
      </button>

      <!-- 快捷搜索弹出层触发按钮 -->
      <button
        type="button"
        @click="openSearch"
        class="group flex items-center justify-between gap-3 w-64 sm:w-72 md:w-80 px-3 py-1.5 rounded-xl bg-zinc-100/85 hover:bg-zinc-100 dark:bg-zinc-800/75 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/70 hover:border-blue-400/60 dark:hover:border-blue-500/50 text-left transition-all duration-150 cursor-pointer shadow-2xs"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <Search class="w-3.5 h-3.5 shrink-0 text-zinc-400 group-hover:text-blue-500 transition-colors" />
          <span class="text-xs text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 truncate transition-colors">
            {{ t('searchModal.triggerPlaceholder') }}
          </span>
        </span>
        <kbd
          class="hidden sm:inline-flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 text-[10px] font-mono font-medium text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 bg-white/80 dark:bg-zinc-900/70 rounded-md border border-zinc-200/80 dark:border-zinc-700/80 shadow-2xs transition-colors"
        >
          {{ isMac ? '⌘K' : 'Ctrl K' }}
        </kbd>
      </button>
    </div>

    <!-- 右侧操作区：GitHub、语言切换 & 主题切换 -->
    <div class="flex items-center gap-2">
      <!-- GitHub 开源仓库 -->
      <button
        type="button"
        @click="openExternalLink()"
        class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60 transition-colors cursor-pointer"
        :title="locale.startsWith('zh') ? `GitHub 仓库: ${GITHUB_REPO_SLUG}` : `GitHub Repository: ${GITHUB_REPO_SLUG}`"
      >
        <Github class="w-4 h-4" />
      </button>

      <!-- 语言切换 -->
      <button
        type="button"
        @click="toggleLanguage"
        class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60 transition-colors cursor-pointer"
        :title="t('settings.language')"
      >
        <Languages class="w-3.5 h-3.5 text-blue-500" />
        <span>{{ locale === 'zh-CN' ? '中文' : 'EN' }}</span>
      </button>

      <!-- 主题切换 -->
      <button
        type="button"
        @click="toggleTheme($event)"
        class="relative inline-flex items-center justify-center w-8 h-8 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/60 dark:border-zinc-700/60 transition-colors cursor-pointer overflow-hidden"
        :title="`${t('settings.theme')}: ${themeMode}`"
      >
        <Transition name="theme-icon" mode="out-in">
          <Sun v-if="themeMode === 'light'" key="light" class="w-4 h-4 text-amber-500" />
          <Moon v-else-if="themeMode === 'dark'" key="dark" class="w-4 h-4 text-indigo-400" />
          <Laptop v-else key="system" class="w-4 h-4 text-zinc-500" />
        </Transition>
      </button>
    </div>
  </header>
</template>

<style scoped>
.theme-icon-enter-active,
.theme-icon-leave-active {
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.18s ease;
}

.theme-icon-enter-from {
  opacity: 0;
  transform: rotate(-60deg) scale(0.5);
}

.theme-icon-leave-to {
  opacity: 0;
  transform: rotate(60deg) scale(0.5);
}
</style>
