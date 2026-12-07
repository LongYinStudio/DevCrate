import { ref } from 'vue';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { openSettings, selectTool } from './app';
import { getToolById } from '../tools/registry';

export interface TrayToolItem {
  id: string;
  name: string;
}

const STORAGE_CLOSE_TO_TRAY_KEY = 'devcrate_close_to_tray';

function readBoolStorage(key: string, defaultValue: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    if (val === null) return defaultValue;
    return val === 'true';
  } catch {
    return defaultValue;
  }
}

export const closeToTray = ref<boolean>(readBoolStorage(STORAGE_CLOSE_TO_TRAY_KEY, true));

let initialized = false;
const unlisteners: UnlistenFn[] = [];

export async function setCloseToTray(enabled: boolean): Promise<void> {
  closeToTray.value = enabled;
  try {
    localStorage.setItem(STORAGE_CLOSE_TO_TRAY_KEY, String(enabled));
  } catch {
    // 忽略浏览器/受限环境存储异常
  }

  if (isTauri()) {
    try {
      await invoke('set_close_to_tray', { enabled });
    } catch (err) {
      console.error('[DevCrate] Failed to sync close_to_tray:', err);
    }
  }
}

export async function syncTrayMenu(
  locale: string,
  favorites: TrayToolItem[],
): Promise<void> {
  if (!isTauri()) return;
  try {
    await invoke('sync_tray_menu', { locale, favorites });
  } catch (err) {
    console.error('[DevCrate] Failed to sync tray menu:', err);
  }
}

export async function initTrayBridge(
  initialLocale: string,
  initialFavorites: TrayToolItem[],
): Promise<void> {
  if (!isTauri() || initialized) return;
  initialized = true;

  await Promise.all([
    invoke('set_close_to_tray', { enabled: closeToTray.value }).catch((err) => {
      console.error('[DevCrate] Failed to init close_to_tray:', err);
    }),
    invoke('sync_tray_menu', {
      locale: initialLocale,
      favorites: initialFavorites,
    }).catch((err) => {
      console.error('[DevCrate] Failed to init tray menu:', err);
    }),
  ]);

  try {
    const unlistenTool = await listen<string>('tray://open-tool', (event) => {
      const toolId = event.payload;
      if (toolId && getToolById(toolId)) {
        selectTool(toolId);
      }
    });
    const unlistenNav = await listen<string>('tray://navigate', (event) => {
      if (event.payload === 'settings') {
        openSettings();
      }
    });
    unlisteners.push(unlistenTool, unlistenNav);
  } catch (err) {
    console.error('[DevCrate] Failed to register tray event listeners:', err);
  }
}
