use wasm_bindgen::prelude::*;
use wide::f32x8;

/// Generate 1D Gaussian kernel
fn generate_gaussian_kernel(sigma: f32) -> Vec<f32> {
    let radius = (sigma * 3.0).ceil() as i32;
    let size = (radius * 2 + 1) as usize;
    let mut kernel = vec![0.0f32; size];
    let sigma2 = sigma * sigma;
    let mut sum = 0.0f32;

    for i in 0..size {
        let x = (i as i32 - radius) as f32;
        kernel[i] = (-x * x / (2.0 * sigma2)).exp();
        sum += kernel[i];
    }

    // Normalize
    for k in kernel.iter_mut() {
        *k /= sum;
    }

    kernel
}

/// 3D Gaussian blur using separable filters with SIMD (f32x8)
#[wasm_bindgen]
pub fn gaussian_blur_3d(data: &[u8], width: u32, height: u32, depth: u32, sigma: f32) -> Vec<u8> {
    let w = width as usize;
    let h = height as usize;
    let d = depth as usize;
    let size = w * h * d;

    let kernel = generate_gaussian_kernel(sigma);
    let radius = kernel.len() / 2;

    // Use f32 for intermediate calculations
    let mut temp1 = vec![0.0f32; size];
    let mut temp2 = vec![0.0f32; size];

    // Pass 1: Blur along X
    for z in 0..d {
        let z_offset = z * w * h;
        for y in 0..h {
            let row_offset = y * w + z_offset;
            let mut x = 0;

            // Process 8 values at a time with SIMD
            while x + 8 <= w {
                let mut sum = f32x8::ZERO;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let kv8 = f32x8::splat(kv);

                    let vals = f32x8::new([
                        data[((x as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 1) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 2) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 3) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 4) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 5) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 6) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                        data[(((x + 7) as i32 + k).clamp(0, w as i32 - 1) as usize) + row_offset] as f32,
                    ]);
                    sum += vals * kv8;
                }
                let result = sum.to_array();
                for i in 0..8 {
                    temp1[x + i + row_offset] = result[i];
                }
                x += 8;
            }

            // Handle remaining values
            while x < w {
                let mut sum = 0.0f32;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let sx = (x as i32 + k).clamp(0, w as i32 - 1) as usize;
                    sum += data[sx + row_offset] as f32 * kv;
                }
                temp1[x + row_offset] = sum;
                x += 1;
            }
        }
    }

    // Pass 2: Blur along Y
    for z in 0..d {
        let z_offset = z * w * h;
        for y in 0..h {
            let row_offset = y * w + z_offset;
            let mut x = 0;

            while x + 8 <= w {
                let mut sum = f32x8::ZERO;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let sy = (y as i32 + k).clamp(0, h as i32 - 1) as usize;
                    let kv8 = f32x8::splat(kv);
                    let base = x + sy * w + z_offset;

                    let vals = f32x8::new([
                        temp1[base],
                        temp1[base + 1],
                        temp1[base + 2],
                        temp1[base + 3],
                        temp1[base + 4],
                        temp1[base + 5],
                        temp1[base + 6],
                        temp1[base + 7],
                    ]);
                    sum += vals * kv8;
                }
                let result = sum.to_array();
                for i in 0..8 {
                    temp2[x + i + row_offset] = result[i];
                }
                x += 8;
            }

            while x < w {
                let mut sum = 0.0f32;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let sy = (y as i32 + k).clamp(0, h as i32 - 1) as usize;
                    sum += temp1[x + sy * w + z_offset] * kv;
                }
                temp2[x + row_offset] = sum;
                x += 1;
            }
        }
    }

    // Pass 3: Blur along Z
    let mut output = vec![0u8; size];
    for z in 0..d {
        let z_offset = z * w * h;
        for y in 0..h {
            let row_offset = y * w + z_offset;
            let mut x = 0;

            while x + 8 <= w {
                let mut sum = f32x8::ZERO;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let sz = (z as i32 + k).clamp(0, d as i32 - 1) as usize;
                    let kv8 = f32x8::splat(kv);
                    let base = x + y * w + sz * w * h;

                    let vals = f32x8::new([
                        temp2[base],
                        temp2[base + 1],
                        temp2[base + 2],
                        temp2[base + 3],
                        temp2[base + 4],
                        temp2[base + 5],
                        temp2[base + 6],
                        temp2[base + 7],
                    ]);
                    sum += vals * kv8;
                }
                let result = sum.to_array();
                for i in 0..8 {
                    output[x + i + row_offset] = result[i].clamp(0.0, 255.0).round() as u8;
                }
                x += 8;
            }

            while x < w {
                let mut sum = 0.0f32;
                for (ki, &kv) in kernel.iter().enumerate() {
                    let k = ki as i32 - radius as i32;
                    let sz = (z as i32 + k).clamp(0, d as i32 - 1) as usize;
                    sum += temp2[x + y * w + sz * w * h] * kv;
                }
                output[x + row_offset] = sum.clamp(0.0, 255.0).round() as u8;
                x += 1;
            }
        }
    }

    output
}
