use serde::Deserialize;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex,
};
use tauri::{
    image::Image,
    menu::{Menu, MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    App, AppHandle, Emitter, Manager, Runtime, State,
};

pub const TRAY_ID: &str = "main-tray";

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct TrayToolItem {
    pub id: String,
    pub name: String,
}

pub struct TrayState {
    pub close_to_tray: AtomicBool,
    pub locale: Mutex<String>,
    pub favorites: Mutex<Vec<TrayToolItem>>,
}

impl Default for TrayState {
    fn default() -> Self {
        Self {
            close_to_tray: AtomicBool::new(true),
            locale: Mutex::new("zh-CN".to_string()),
            favorites: Mutex::new(Vec::new()),
        }
    }
}

struct TrayLabels {
    show: &'static str,
    hide: &'static str,
    favorites: &'static str,
    favorites_empty: &'static str,
    settings: &'static str,
    quit: &'static str,
}

fn labels_for_locale(locale: &str) -> TrayLabels {
    if locale.starts_with("zh") {
        TrayLabels {
            show: "显示主窗口",
            hide: "隐藏到托盘",
            favorites: "我的收藏",
            favorites_empty: "暂无收藏工具（点击工具星标即可收藏）",
            settings: "偏好设置",
            quit: "退出 DevCrate",
        }
    } else {
        TrayLabels {
            show: "Show Window",
            hide: "Hide to Tray",
            favorites: "My Favorites",
            favorites_empty: "No favorite tools yet (star a tool to pin)",
            settings: "Settings",
            quit: "Quit DevCrate",
        }
    }
}

/// Apply an anti-aliased rounded-rectangle alpha mask to an RGBA image so square app logos render cleanly in system trays.
pub fn round_rgba_corners(rgba: &[u8], width: u32, height: u32, radius_ratio: f32) -> Vec<u8> {
    let mut out = rgba.to_vec();
    if width == 0 || height == 0 || out.len() < (width as usize) * (height as usize) * 4 {
        return out;
    }

    let w = width as f32;
    let h = height as f32;
    let half_w = w * 0.5;
    let half_h = h * 0.5;
    let radius = (w.min(h) * radius_ratio).clamp(1.0, w.min(h) * 0.5);
    let inner_w = (half_w - radius).max(0.0);
    let inner_h = (half_h - radius).max(0.0);
    let aa_width = (w.min(h) / 64.0).clamp(1.0, 2.5);

    for y in 0..height {
        let py = y as f32 + 0.5 - half_h;
        let qy = py.abs() - inner_h;
        for x in 0..width {
            let px = x as f32 + 0.5 - half_w;
            let qx = px.abs() - inner_w;

            let dist = qx.max(0.0).hypot(qy.max(0.0)) + qx.max(qy).min(0.0) - radius;
            let coverage = (0.5 - dist / aa_width).clamp(0.0, 1.0);

            if coverage < 1.0 {
                let idx = ((y * width + x) * 4 + 3) as usize;
                out[idx] = ((out[idx] as f32) * coverage).round() as u8;
            }
        }
    }

    out
}

fn build_rounded_tray_icon(icon: &Image<'_>) -> Image<'static> {
    let rounded = round_rgba_corners(icon.rgba(), icon.width(), icon.height(), 0.22);
    Image::new_owned(rounded, icon.width(), icon.height())
}

pub fn build_tray_menu<R: Runtime>(
    app: &AppHandle<R>,
    locale: &str,
    favorites: &[TrayToolItem],
) -> tauri::Result<Menu<R>> {
    let labels = labels_for_locale(locale);

    let show_item = MenuItemBuilder::with_id("show", labels.show).build(app)?;
    let hide_item = MenuItemBuilder::with_id("hide", labels.hide).build(app)?;

    let mut fav_builder = SubmenuBuilder::with_id(app, "favorites", labels.favorites);
    if favorites.is_empty() {
        let empty_item = MenuItemBuilder::with_id("favorites-empty", labels.favorites_empty)
            .enabled(false)
            .build(app)?;
        fav_builder = fav_builder.item(&empty_item);
    } else {
        for tool in favorites {
            let item = MenuItemBuilder::with_id(format!("tool:{}", tool.id), &tool.name).build(app)?;
            fav_builder = fav_builder.item(&item);
        }
    }
    let favorites_submenu = fav_builder.build()?;

    let settings_item = MenuItemBuilder::with_id("open_settings", labels.settings).build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", labels.quit).build(app)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    MenuBuilder::new(app)
        .item(&show_item)
        .item(&hide_item)
        .item(&sep1)
        .item(&favorites_submenu)
        .item(&settings_item)
        .item(&sep2)
        .item(&quit_item)
        .build()
}

pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn hide_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
}

pub fn toggle_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let is_visible = window.is_visible().unwrap_or(false);
        let is_minimized = window.is_minimized().unwrap_or(false);
        if is_visible && !is_minimized {
            let _ = window.hide();
        } else {
            show_main_window(app);
        }
    }
}

pub fn setup_tray(app: &App) -> tauri::Result<()> {
    let app_handle = app.handle();
    let (initial_locale, initial_favorites) = {
        let state = app.state::<TrayState>();
        let loc = state
            .locale
            .lock()
            .map(|l| l.clone())
            .unwrap_or_else(|_| "zh-CN".to_string());
        let favs = state
            .favorites
            .lock()
            .map(|f| f.clone())
            .unwrap_or_default();
        (loc, favs)
    };
    let menu = build_tray_menu(app_handle, &initial_locale, &initial_favorites)?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("DevCrate")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            match id {
                "show" => show_main_window(app),
                "hide" => hide_main_window(app),
                "open_settings" => {
                    show_main_window(app);
                    let _ = app.emit("tray://navigate", "settings");
                }
                "quit" => {
                    app.exit(0);
                }
                _ => {
                    if let Some(tool_id) = id.strip_prefix("tool:") {
                        show_main_window(app);
                        let _ = app.emit("tray://open-tool", tool_id);
                    }
                }
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(build_rounded_tray_icon(icon));
    }

    builder.build(app)?;
    Ok(())
}

#[tauri::command]
pub fn set_close_to_tray(state: State<'_, TrayState>, enabled: bool) {
    state.close_to_tray.store(enabled, Ordering::Relaxed);
}

#[tauri::command]
pub fn sync_tray_menu(
    app: AppHandle,
    state: State<'_, TrayState>,
    locale: String,
    favorites: Vec<TrayToolItem>,
) -> Result<(), String> {
    if let Ok(mut guard) = state.locale.lock() {
        *guard = locale.clone();
    }
    if let Ok(mut guard) = state.favorites.lock() {
        *guard = favorites.clone();
    }
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let menu = build_tray_menu(&app, &locale, &favorites).map_err(|e| e.to_string())?;
        tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{labels_for_locale, round_rgba_corners};

    #[test]
    fn tray_labels_switch_by_locale() {
        let zh = labels_for_locale("zh-CN");
        let en = labels_for_locale("en-US");
        assert_eq!(zh.favorites, "我的收藏");
        assert_eq!(en.favorites, "My Favorites");
        assert_eq!(zh.quit, "退出 DevCrate");
        assert_eq!(en.quit, "Quit DevCrate");
    }

    #[test]
    fn round_rgba_corners_clips_corners_and_keeps_center() {
        let size = 64u32;
        let solid = vec![255u8; (size * size * 4) as usize];
        let rounded = round_rgba_corners(&solid, size, size, 0.22);

        // Top-left corner alpha must be transparent
        assert_eq!(rounded[3], 0);
        // Bottom-right corner alpha must be transparent
        let last_alpha = ((size * size - 1) * 4 + 3) as usize;
        assert_eq!(rounded[last_alpha], 0);
        // Center pixel alpha must remain fully opaque
        let center_alpha = (((size / 2) * size + (size / 2)) * 4 + 3) as usize;
        assert_eq!(rounded[center_alpha], 255);
    }
}
