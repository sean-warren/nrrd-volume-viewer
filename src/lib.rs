use wasm_bindgen::prelude::*;
use std::str;
use std::io::Read;
use flate2::read::GzDecoder;

#[wasm_bindgen]
pub struct Volume {
    data: Vec<f32>,
    dim_x: u32,
    dim_y: u32,
    dim_z: u32,
    spacing_x: f32,
    spacing_y: f32,
    spacing_z: f32,
    min_value: f32,
    max_value: f32,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_find_header_end() {
        let data = b"NRRD0004\ntype: float\n\nDATA";
        assert_eq!(find_header_end(data), Some(20));
    }
}
