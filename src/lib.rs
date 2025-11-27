use wasm_bindgen::prelude::*;

/// Placeholder function - add your WASM functions here
#[wasm_bindgen]
pub fn greet(name: &str) -> String {
    format!("Hello, {}!", name)
}
