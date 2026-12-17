pub mod port_scanner;
pub mod http_client;
pub mod http_benchmark;
pub mod tray;
pub mod lan_scanner;

use std::sync::atomic::Ordering;
use http_benchmark::{run_http_benchmark, stop_http_benchmark, BenchmarkControlState};
use http_client::send_http_request;
use lan_scanner::{get_local_networks, scan_lan, stop_lan_scan, LanScanControlState};
use port_scanner::{get_listening_ports, kill_process, scan_ports};
use tauri::{Manager, WindowEvent};
use tray::{set_close_to_tray, setup_tray, sync_tray_menu, TrayState};

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(BenchmarkControlState::default())
        .manage(TrayState::default())
        .manage(LanScanControlState::default())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            setup_tray(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "main"
                && let WindowEvent::CloseRequested { api, .. } = event
            {
                let close_to_tray = window
                    .app_handle()
                    .state::<TrayState>()
                    .close_to_tray
                    .load(Ordering::Relaxed);
                if close_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            scan_ports,
            get_listening_ports,
            kill_process,
            send_http_request,
            run_http_benchmark,
            stop_http_benchmark,
            set_close_to_tray,
            sync_tray_menu,
            get_local_networks,
            scan_lan,
            stop_lan_scan
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    #[test]
    fn tauri_context_version_matches_package_json() {
        let context: tauri::Context<tauri::Wry> = tauri::generate_context!();
        let pkg_json: serde_json::Value =
            serde_json::from_str(include_str!("../../package.json")).unwrap();
        assert_eq!(
            context.package_info().version.to_string(),
            pkg_json["version"].as_str().unwrap()
        );
    }
}
