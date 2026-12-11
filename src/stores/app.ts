import { ref } from 'vue';

const FAVORITES_STORAGE_KEY = 'devcrate_favorites';
const RECENT_STORAGE_KEY = 'devcrate_recent_tools';
const MAX_RECENT_TOOLS = 6;

function loadStringArray(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : fallback;
  } catch {
    return fallback;
  }
}

function saveStringArray(key: string, value: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 忽略存储受限异常
  }
}

export const favorites = ref<string[]>(loadStringArray(FAVORITES_STORAGE_KEY, ['json-formatter', 'timestamp']));
export const recentTools = ref<string[]>(loadStringArray(RECENT_STORAGE_KEY, []));

export function toggleFavorite(id: string) {
  const index = favorites.value.indexOf(id);
  if (index > -1) {
    favorites.value.splice(index, 1);
  } else {
    favorites.value.push(id);
  }
  saveStringArray(FAVORITES_STORAGE_KEY, favorites.value);
}

export function isFavorite(id: string): boolean {
  return favorites.value.includes(id);
}

export function recordRecentTool(id: string) {
  const next = [id, ...recentTools.value.filter((item) => item !== id)].slice(0, MAX_RECENT_TOOLS);
  recentTools.value = next;
  saveStringArray(RECENT_STORAGE_KEY, next);
}

// 导航状态
export type ViewType = 'all' | 'favorites' | 'category' | 'tool' | 'settings';

export const currentView = ref<ViewType>('all');
export const activeCategoryId = ref<string>('all');
export const activeToolId = ref<string>('');
export const isSidebarCollapsed = ref<boolean>(false);

// 全局快捷搜索弹出层状态
export const isSearchOpen = ref<boolean>(false);

export function openSearch() {
  isSearchOpen.value = true;
}

export function closeSearch() {
  isSearchOpen.value = false;
}

export function toggleSearch() {
  isSearchOpen.value = !isSearchOpen.value;
}

export function selectTool(toolId: string) {
  activeToolId.value = toolId;
  currentView.value = 'tool';
  recordRecentTool(toolId);
}

export function selectCategory(catId: string) {
  if (catId === 'all') {
    currentView.value = 'all';
    activeCategoryId.value = 'all';
  } else if (catId === 'favorites') {
    currentView.value = 'favorites';
    activeCategoryId.value = 'favorites';
  } else {
    currentView.value = 'category';
    activeCategoryId.value = catId;
  }
  activeToolId.value = '';
}

export function openSettings() {
  currentView.value = 'settings';
  activeToolId.value = '';
}
