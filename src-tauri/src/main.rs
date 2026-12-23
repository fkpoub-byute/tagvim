#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager, WindowEvent,
};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.set_focus();
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .setup(|app| {
            let open_main = MenuItem::with_id(app, "open_main", "باز کردن برنامه روز", true, None::<&str>)?;
            let show_widget = MenuItem::with_id(app, "show_widget", "نمایش ویجت", true, None::<&str>)?;
            let hide_widget = MenuItem::with_id(app, "hide_widget", "مخفی کردن ویجت", true, None::<&str>)?;
            let quick_add = MenuItem::with_id(app, "quick_add", "افزودن سریع رویداد", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "خروج کامل", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&open_main, &show_widget, &hide_widget, &quick_add, &quit])?;

            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("روز (ROOZ) — تقویم ایرانی")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open_main" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "show_widget" => {
                        if let Some(w) = app.get_webview_window("widget") {
                            let _ = w.show();
                        }
                    }
                    "hide_widget" => {
                        if let Some(w) = app.get_webview_window("widget") {
                            let _ = w.hide();
                        }
                    }
                    "quick_add" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                            let _ = w.eval("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', ctrlKey: true }))");
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                });
            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            tray_builder.build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            // Keep independent widget alive when user closes the main window
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running ROOZ desktop application");
}

fn main() {
    run();
}
