<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Clock,
  CornerDownLeft,
  Search,
  SearchX,
  Sparkles,
  Star,
  X,
} from 'lucide-vue-next';
import { categories, getToolById, tools } from '../../tools/registry';
import type { CategoryId, ToolItem } from '../../tools/types';
import {
  closeSearch,
  favorites,
  isFavorite,
  isSearchOpen,
  recentTools,
  selectTool,
  toggleFavorite,
  toggleSearch,
} from '../../stores/app';

const { t } = useI18n();

const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLDivElement | null>(null);
const query = ref('');
const selectedCategory = ref<CategoryId>('all');
const activeIndex = ref(0);
const isComposing = ref(false);
const usingKeyboardNav = ref(false);
const itemElements = new Map<number, HTMLElement>();

interface RankedTool {
  tool: ToolItem;
  score: number;
}

interface SearchSection {
  id: string;
  label: string;
  icon: 'recent' | 'favorites' | 'all' | 'results';
  items: { tool: ToolItem; flatIndex: number }[];
}

interface HighlightSegment {
  text: string;
  match: boolean;
}

const categoryMap = computed(() => {
  const map = new Map<string, string>();
  for (const c of categories) {
    map.set(c.id, t(c.nameKey));
  }
  return map;
});

const queryTokens = computed(() =>
  query.value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean),
);

function scoreTool(tool: ToolItem, tokens: string[]): number {
  if (tokens.length === 0) return 1;
  const name = t(tool.nameKey).toLowerCase();
  const desc = t(tool.descKey).toLowerCase();
  const catName = (categoryMap.value.get(tool.categoryId) ?? '').toLowerCase();
  const idLower = tool.id.toLowerCase();
  const keywords = tool.keywords.map((k) => k.toLowerCase());

  let total = 0;
  for (const token of tokens) {
    let tokenScore = 0;
    if (name === token) tokenScore = Math.max(tokenScore, 140);
    else if (name.startsWith(token)) tokenScore = Math.max(tokenScore, 110);
    else if (name.includes(token)) tokenScore = Math.max(tokenScore, 85);

    if (idLower === token) tokenScore = Math.max(tokenScore, 120);
    else if (idLower.includes(token)) tokenScore = Math.max(tokenScore, 70);

    for (const kw of keywords) {
      if (kw === token) tokenScore = Math.max(tokenScore, 95);
      else if (kw.startsWith(token)) tokenScore = Math.max(tokenScore, 75);
      else if (kw.includes(token)) tokenScore = Math.max(tokenScore, 55);
    }

    if (catName.includes(token)) tokenScore = Math.max(tokenScore, 40);
    if (desc.includes(token)) tokenScore = Math.max(tokenScore, 30);

    if (tokenScore === 0) return 0;
    total += tokenScore;
  }

  if (isFavorite(tool.id)) total += 6;
  const recentIdx = recentTools.value.indexOf(tool.id);
  if (recentIdx !== -1) total += Math.max(1, 5 - recentIdx);

  return total;
}

const categoryCounts = computed(() => {
  const tokens = queryTokens.value;
  const counts = new Map<CategoryId, number>();
  let allCount = 0;
  let favCount = 0;

  for (const tool of tools) {
    const matched = tokens.length === 0 || scoreTool(tool, tokens) > 0;
    if (!matched) continue;
    allCount++;
    if (favorites.value.includes(tool.id)) favCount++;
    counts.set(tool.categoryId, (counts.get(tool.categoryId) ?? 0) + 1);
  }
  counts.set('all', allCount);
  counts.set('favorites', favCount);
  return counts;
});

const sections = computed<SearchSection[]>(() => {
  const tokens = queryTokens.value;
  const cat = selectedCategory.value;

  // 有搜索词或指定了分类过滤时，显示相关性排序的单列表
  if (tokens.length > 0 || cat !== 'all') {
    const baseList =
      cat === 'favorites'
        ? tools.filter((item) => favorites.value.includes(item.id))
        : cat === 'all'
          ? tools
          : tools.filter((item) => item.categoryId === cat);

    const ranked: RankedTool[] = [];
    for (const tool of baseList) {
      const score = scoreTool(tool, tokens);
      if (score > 0) ranked.push({ tool, score });
    }
    if (tokens.length > 0) {
      ranked.sort((a, b) => b.score - a.score);
    }

    if (ranked.length === 0) return [];
    const label =
      tokens.length > 0
        ? t('searchModal.results')
        : (categoryMap.value.get(cat) ?? t('searchModal.allTools'));

    return [
      {
        id: 'results',
        label,
        icon: cat === 'favorites' && tokens.length === 0 ? 'favorites' : 'results',
        items: ranked.map((r, idx) => ({ tool: r.tool, flatIndex: idx })),
      },
    ];
  }

  // 默认空搜索状态：最近使用 -> 我的收藏 -> 更多/全部工具
  const result: SearchSection[] = [];
  const seen = new Set<string>();
  let cursor = 0;

  const recentList = recentTools.value
    .slice(0, 4)
    .map((id) => getToolById(id))
    .filter((item): item is ToolItem => Boolean(item));
  if (recentList.length > 0) {
    result.push({
      id: 'recent',
      label: t('searchModal.recent'),
      icon: 'recent',
      items: recentList.map((tool) => {
        seen.add(tool.id);
        return { tool, flatIndex: cursor++ };
      }),
    });
  }

  const favList = favorites.value
    .map((id) => getToolById(id))
    .filter((item): item is ToolItem => item !== undefined && !seen.has(item.id));
  if (favList.length > 0) {
    result.push({
      id: 'favorites',
      label: t('searchModal.favorites'),
      icon: 'favorites',
      items: favList.map((tool) => {
        seen.add(tool.id);
        return { tool, flatIndex: cursor++ };
      }),
    });
  }

  const restList = tools.filter((tool) => !seen.has(tool.id));
  if (restList.length > 0) {
    result.push({
      id: 'all',
      label: result.length > 0 ? t('searchModal.moreTools') : t('searchModal.allTools'),
      icon: 'all',
      items: restList.map((tool) => ({ tool, flatIndex: cursor++ })),
    });
  }

  return result;
});

const flatItems = computed<ToolItem[]>(() =>
  sections.value.flatMap((sec) => sec.items.map((item) => item.tool)),
);

function setItemRef(index: number, el: unknown) {
  if (el instanceof HTMLElement) {
    itemElements.set(index, el);
  } else {
    itemElements.delete(index);
  }
}

function scrollActiveIntoView() {
  nextTick(() => {
    const el = itemElements.get(activeIndex.value);
    el?.scrollIntoView({ block: 'nearest' });
  });
}

function splitHighlight(text: string): HighlightSegment[] {
  const tokens = queryTokens.value;
  if (tokens.length === 0 || !text) {
    return [{ text, match: false }];
  }

  const escaped = [...tokens]
    .sort((a, b) => b.length - a.length)
    .map((tk) => tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex).filter((p) => p.length > 0);
  const lowerTokens = new Set(tokens);

  return parts.map((part) => ({
    text: part,
    match: lowerTokens.has(part.toLowerCase()),
  }));
}

function openSelectedTool(tool: ToolItem) {
  selectTool(tool.id);
  closeSearch();
}

function handleToggleFavorite(e: MouseEvent, toolId: string) {
  e.stopPropagation();
  toggleFavorite(toolId);
}

function handleHoverItem(index: number) {
  if (usingKeyboardNav.value) return;
  activeIndex.value = index;
}

function handlePointerMove() {
  if (usingKeyboardNav.value) {
    usingKeyboardNav.value = false;
  }
}

function handleInputKeydown(e: KeyboardEvent) {
  if (isComposing.value || e.isComposing) return;
  const total = flatItems.value.length;

  if (e.key === 'ArrowDown' || (e.ctrlKey && e.key.toLowerCase() === 'n')) {
    e.preventDefault();
    if (total === 0) return;
    usingKeyboardNav.value = true;
    activeIndex.value = (activeIndex.value + 1) % total;
    scrollActiveIntoView();
  } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
    e.preventDefault();
    if (total === 0) return;
    usingKeyboardNav.value = true;
    activeIndex.value = (activeIndex.value - 1 + total) % total;
    scrollActiveIntoView();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const target = flatItems.value[activeIndex.value];
    if (target) openSelectedTool(target);
  }
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleSearch();
    return;
  }
  if (e.key === 'Escape' && isSearchOpen.value) {
    e.preventDefault();
    closeSearch();
  }
}

watch(isSearchOpen, (open) => {
  if (open) {
    query.value = '';
    selectedCategory.value = 'all';
    activeIndex.value = 0;
    usingKeyboardNav.value = false;
    itemElements.clear();
    nextTick(() => {
      inputRef.value?.focus();
      if (listRef.value) listRef.value.scrollTop = 0;
    });
  }
});

watch([query, selectedCategory], () => {
  activeIndex.value = 0;
  if (listRef.value) listRef.value.scrollTop = 0;
});

watch(flatItems, (items) => {
  if (activeIndex.value >= items.length) {
    activeIndex.value = Math.max(0, items.length - 1);
  }
});

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="search-modal">
      <div
        v-if="isSearchOpen"
        class="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] pb-6 sm:pt-[12vh]"
        role="dialog"
        aria-modal="true"
        :aria-label="t('searchModal.placeholder')"
        @mousedown.self="closeSearch"
      >
        <!-- 磨砂半透明背景遮罩 -->
        <div
          class="search-backdrop fixed inset-0 bg-zinc-950/35 dark:bg-black/60 backdrop-blur-[5px]"
          @click="closeSearch"
        />

        <!-- 搜索命令面板主体 -->
        <div
          class="search-panel relative z-10 w-full max-w-[600px] max-h-[76vh] flex flex-col overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl shadow-2xl shadow-zinc-900/20 dark:shadow-black/65 ring-1 ring-black/5 dark:ring-white/10"
          @mousemove="handlePointerMove"
        >
          <!-- 顶部渐变细光装饰线 -->
          <div
            class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/45 to-transparent"
          />

          <!-- 搜索输入栏 -->
          <div class="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800/80 shrink-0">
            <Search
              class="w-5 h-5 shrink-0 transition-colors duration-150"
              :class="query ? 'text-blue-500' : 'text-zinc-400 dark:text-zinc-500'"
            />

            <input
              ref="inputRef"
              v-model="query"
              type="text"
              autocomplete="off"
              spellcheck="false"
              :placeholder="t('searchModal.placeholder')"
              class="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none"
              @keydown="handleInputKeydown"
              @compositionstart="isComposing = true"
              @compositionend="isComposing = false"
            />

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                v-if="query"
                type="button"
                @click="query = ''; inputRef?.focus()"
                class="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                :title="t('common.clear')"
              >
                <X class="w-4 h-4" />
              </button>
              <button
                type="button"
                @click="closeSearch"
                class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-medium text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 transition-colors cursor-pointer"
              >
                ESC
              </button>
            </div>
          </div>

          <!-- 分类快捷筛选胶囊条 -->
          <div class="flex items-center gap-1.5 px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800/70 bg-zinc-50/60 dark:bg-zinc-950/30 overflow-x-auto shrink-0">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              @click="selectedCategory = cat.id; inputRef?.focus()"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer"
              :class="
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/25'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80'
              "
            >
              <span>{{ t(cat.nameKey) }}</span>
              <span
                class="text-[10px] font-mono"
                :class="
                  selectedCategory === cat.id
                    ? 'text-blue-100'
                    : 'text-zinc-400 dark:text-zinc-500'
                "
              >
                {{ categoryCounts.get(cat.id) ?? 0 }}
              </span>
            </button>
          </div>

          <!-- 结果列表滚动区 -->
          <div ref="listRef" class="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3 min-h-[220px]">
            <!-- 空结果状态 -->
            <div
              v-if="flatItems.length === 0"
              class="flex flex-col items-center justify-center py-14 px-4 text-center"
            >
              <div class="w-11 h-11 rounded-2xl bg-zinc-100 dark:bg-zinc-800/90 text-zinc-400 flex items-center justify-center mb-3">
                <SearchX class="w-5 h-5" />
              </div>
              <div class="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                {{ t('searchModal.emptyTitle') }}
              </div>
              <p class="text-xs text-zinc-400 dark:text-zinc-500 mt-1 max-w-xs">
                {{ t('searchModal.emptyDesc') }}
              </p>
              <button
                v-if="query || selectedCategory !== 'all'"
                type="button"
                @click="query = ''; selectedCategory = 'all'; inputRef?.focus()"
                class="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                {{ t('common.reset') }}
              </button>
            </div>

            <!-- 分组结果列表 -->
            <template v-else>
              <div v-for="section in sections" :key="section.id" class="space-y-1">
                <div class="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-zinc-400 dark:text-zinc-500">
                  <Clock v-if="section.icon === 'recent'" class="w-3 h-3" />
                  <Star v-else-if="section.icon === 'favorites'" class="w-3 h-3 text-amber-500" />
                  <Sparkles v-else-if="section.icon === 'results'" class="w-3 h-3 text-blue-500" />
                  <span>{{ section.label }}</span>
                </div>

                <div
                  v-for="{ tool, flatIndex } in section.items"
                  :key="`${section.id}-${tool.id}`"
                  :ref="(el) => setItemRef(flatIndex, el)"
                  role="option"
                  :aria-selected="activeIndex === flatIndex"
                  @mouseenter="handleHoverItem(flatIndex)"
                  @click="openSelectedTool(tool)"
                  class="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-100 cursor-pointer"
                  :class="
                    activeIndex === flatIndex
                      ? 'bg-blue-50/95 dark:bg-blue-500/15 ring-1 ring-blue-500/20 dark:ring-blue-400/25'
                      : 'hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60'
                  "
                >
                  <!-- 工具图标 -->
                  <div
                    class="flex items-center justify-center w-9 h-9 rounded-xl shrink-0 border transition-all duration-150"
                    :class="
                      activeIndex === flatIndex
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-500/30'
                        : 'bg-zinc-100/90 dark:bg-zinc-800/90 text-zinc-600 dark:text-zinc-300 border-zinc-200/70 dark:border-zinc-700/70'
                    "
                  >
                    <component :is="tool.icon" class="w-4 h-4" />
                  </div>

                  <!-- 标题与描述（安全高亮） -->
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                      <span
                        class="text-[13px] font-semibold truncate"
                        :class="
                          activeIndex === flatIndex
                            ? 'text-blue-700 dark:text-blue-200'
                            : 'text-zinc-900 dark:text-zinc-100'
                        "
                      >
                        <template v-for="(seg, idx) in splitHighlight(t(tool.nameKey))" :key="idx">
                          <span
                            v-if="seg.match"
                            class="rounded-xs px-0.5 bg-blue-500/15 dark:bg-blue-400/25 text-blue-700 dark:text-blue-200"
                          >{{ seg.text }}</span>
                          <template v-else>{{ seg.text }}</template>
                        </template>
                      </span>

                      <span
                        class="hidden sm:inline-flex shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-medium"
                        :class="
                          activeIndex === flatIndex
                            ? 'bg-blue-100/80 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                        "
                      >
                        {{ categoryMap.get(tool.categoryId) }}
                      </span>
                    </div>

                    <p class="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      <template v-for="(seg, idx) in splitHighlight(t(tool.descKey))" :key="idx">
                        <span
                          v-if="seg.match"
                          class="rounded-xs px-0.5 bg-blue-500/15 dark:bg-blue-400/25 text-blue-600 dark:text-blue-300"
                        >{{ seg.text }}</span>
                        <template v-else>{{ seg.text }}</template>
                      </template>
                    </p>
                  </div>

                  <!-- 右侧操作：收藏星标 + 回车指示 -->
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      @click="handleToggleFavorite($event, tool.id)"
                      class="p-1.5 rounded-lg transition-colors cursor-pointer"
                      :class="
                        isFavorite(tool.id)
                          ? 'text-amber-500 hover:bg-amber-500/10'
                          : 'text-zinc-300 dark:text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-amber-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70'
                      "
                      :title="isFavorite(tool.id) ? t('common.unfavorite') : t('common.favorite')"
                    >
                      <Star class="w-3.5 h-3.5" :class="{ 'fill-amber-500': isFavorite(tool.id) }" />
                    </button>

                    <span
                      v-if="activeIndex === flatIndex"
                      class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-blue-600/10 dark:bg-blue-400/15 text-blue-600 dark:text-blue-300"
                    >
                      <CornerDownLeft class="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- 底部快捷键提示栏 -->
          <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/85 dark:bg-zinc-950/60 text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
            <div class="flex items-center gap-3 flex-wrap">
              <span class="inline-flex items-center gap-1">
                <kbd class="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-mono text-[10px] shadow-2xs">↑</kbd>
                <kbd class="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-mono text-[10px] shadow-2xs">↓</kbd>
                <span>{{ t('searchModal.navigate') }}</span>
              </span>
              <span class="inline-flex items-center gap-1">
                <kbd class="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-mono text-[10px] shadow-2xs">↵</kbd>
                <span>{{ t('searchModal.open') }}</span>
              </span>
              <span class="inline-flex items-center gap-1">
                <kbd class="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-mono text-[10px] shadow-2xs">ESC</kbd>
                <span>{{ t('searchModal.close') }}</span>
              </span>
            </div>

            <span class="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0">
              {{ t('searchModal.matchCount', { count: flatItems.length }) }}
            </span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-modal-enter-active,
.search-modal-leave-active {
  transition: opacity 0.18s ease;
}

.search-modal-enter-active .search-panel,
.search-modal-leave-active .search-panel {
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.18s ease;
}

.search-modal-enter-from,
.search-modal-leave-to {
  opacity: 0;
}

.search-modal-enter-from .search-panel {
  opacity: 0;
  transform: translateY(-10px) scale(0.975);
}

.search-modal-leave-to .search-panel {
  opacity: 0;
  transform: translateY(-6px) scale(0.985);
}
</style>
