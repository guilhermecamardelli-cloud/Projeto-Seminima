// SP-04: the same web build in a Tauri window. Throwaway prototype.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("could not start the app");
}
