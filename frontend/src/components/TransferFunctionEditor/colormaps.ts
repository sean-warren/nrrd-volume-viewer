function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

// =============================================================================
// Color functions
// =============================================================================

const grayscaleColor = (t: number): [number, number, number] => [t, t, t];

const turboColor = (t: number): [number, number, number] => {
  const r =
    0.13572138 +
    t *
      (4.6153926 +
        t *
          (-42.66032258 +
            t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
  const g =
    0.09140261 +
    t *
      (2.19418839 +
        t *
          (4.84296658 +
            t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
  const b =
    0.1066733 +
    t *
      (12.64194608 +
        t *
          (-60.58204836 +
            t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
  return [r, g, b];
};

const COLOR_FUNCTIONS = {
  grayscale: grayscaleColor,
  turbo: turboColor,
} as const;

export type ColormapName = keyof typeof COLOR_FUNCTIONS;

/**
 * Get RGB color for a colormap at a given position.
 * @param name - The colormap name
 * @param t - Normalized position [0, 1]
 * @returns RGB values in [0, 255] range
 */
export function getColormapColor(
  name: ColormapName,
  t: number
): [number, number, number] {
  const [r, g, b] = COLOR_FUNCTIONS[name](t);
  return [clampByte(r * 255), clampByte(g * 255), clampByte(b * 255)];
}
