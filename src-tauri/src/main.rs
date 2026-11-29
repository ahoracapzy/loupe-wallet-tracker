// Prevents an extra console window from opening on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

/// Raw C ABI declared in native/engine/include/loupe_engine.h.
/// Nothing here does math itself — it only calls into the C++ engine.
mod ffi {
    extern "C" {
        pub fn loupe_sum(values: *const f64, count: i32) -> f64;
        pub fn loupe_cumulative_sum(values: *const f64, out: *mut f64, count: i32);
        pub fn loupe_allocation_percentages(values: *const f64, out: *mut f64, count: i32);
        pub fn loupe_cagr(begin_value: f64, end_value: f64, years: f64) -> f64;
        pub fn loupe_percent_change(begin_value: f64, end_value: f64) -> f64;
        pub fn loupe_dot(a: *const f64, b: *const f64, count: i32) -> f64;
        pub fn loupe_max_drawdown(values: *const f64, count: i32) -> f64;
        pub fn loupe_months_to_goal(
            current: f64,
            target: f64,
            monthly: f64,
            annual_rate_pct: f64,
        ) -> f64;
    }
}

/// Safe wrapper: sum of a slice of values.
fn engine_sum(values: &[f64]) -> f64 {
    if values.is_empty() {
        return 0.0;
    }
    unsafe { ffi::loupe_sum(values.as_ptr(), values.len() as i32) }
}

/// Safe wrapper: running cumulative total of `values`.
fn engine_cumulative_sum(values: &[f64]) -> Vec<f64> {
    if values.is_empty() {
        return Vec::new();
    }
    let mut out = vec![0.0_f64; values.len()];
    unsafe {
        ffi::loupe_cumulative_sum(values.as_ptr(), out.as_mut_ptr(), values.len() as i32);
    }
    out
}

/// Safe wrapper: each value as a percentage of the total.
fn engine_allocation_percentages(values: &[f64]) -> Vec<f64> {
    if values.is_empty() {
        return Vec::new();
    }
    let mut out = vec![0.0_f64; values.len()];
    unsafe {
        ffi::loupe_allocation_percentages(values.as_ptr(), out.as_mut_ptr(), values.len() as i32);
    }
    out
}

/* --------------------------- Tauri commands ---------------------------- *
 * These are the only functions the frontend can call (via
 * `invoke("command_name", { ... })`). Each one is a thin pass-through to
 * the C++ engine above.
 * ------------------------------------------------------------------------ */

#[tauri::command]
fn sum_values(values: Vec<f64>) -> f64 {
    engine_sum(&values)
}

#[tauri::command]
fn cumulative_sum(values: Vec<f64>) -> Vec<f64> {
    engine_cumulative_sum(&values)
}

#[tauri::command]
fn allocation_percentages(values: Vec<f64>) -> Vec<f64> {
    engine_allocation_percentages(&values)
}

#[tauri::command]
fn cagr(begin_value: f64, end_value: f64, years: f64) -> f64 {
    unsafe { ffi::loupe_cagr(begin_value, end_value, years) }
}

#[tauri::command]
fn percent_change(begin_value: f64, end_value: f64) -> f64 {
    unsafe { ffi::loupe_percent_change(begin_value, end_value) }
}

#[tauri::command]
fn dot_product(a: Vec<f64>, b: Vec<f64>) -> f64 {
    let n = a.len().min(b.len());
    if n == 0 {
        return 0.0;
    }
    unsafe { ffi::loupe_dot(a.as_ptr(), b.as_ptr(), n as i32) }
}

#[tauri::command]
fn max_drawdown(values: Vec<f64>) -> f64 {
    if values.len() < 2 {
        return 0.0;
    }
    unsafe { ffi::loupe_max_drawdown(values.as_ptr(), values.len() as i32) }
}

#[tauri::command]
fn months_to_goal(current: f64, target: f64, monthly: f64, annual_rate_pct: f64) -> f64 {
    unsafe { ffi::loupe_months_to_goal(current, target, monthly, annual_rate_pct) }
}

fn main() {
    tauri::Builder::default()
        // Must come first: opening the app a second time just brings the running window to the front.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        // "Start with Windows" (switched on or off in Settings). It starts the app hidden in the tray.
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        // Opens links (block explorers, help pages) in the normal web browser.
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        // Self-update: checks our own update server (see tauri.conf.json > plugins > updater).
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            if std::env::args().any(|arg| arg == "--minimized") {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.hide();
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            sum_values,
            cumulative_sum,
            allocation_percentages,
            cagr,
            percent_change,
            dot_product,
            max_drawdown,
            months_to_goal,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Loupe");
}
