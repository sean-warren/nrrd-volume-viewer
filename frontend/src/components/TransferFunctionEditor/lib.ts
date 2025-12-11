import { getColormapColor, type ColormapName } from "./colormaps";

export interface HistogramRenderOptions {
  /** Histogram data (256 bins, normalized to [0,1]) */
  histogram: Float32Array;
  /** Whether to use logarithmic scale */
  logScale: boolean;
  /** Range of values that are "active" (shown in color) */
  activeRange: [number, number];
  /** Colormap to use for active bars */
  colormap: ColormapName;
  /** Which portion of colormap maps to the active range */
  colormapRange: [number, number];
  /** Opacity for active bars [0, 1] */
  opacity?: number;
}

export interface ColormapGradientOptions {
  /** Which colormap to render */
  colormap: ColormapName;
  /** Range that is highlighted */
  activeRange: [number, number];
}

/**
 * Clear canvas with a dark background.
 */
export function clearCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.fillStyle = "rgb(30, 30, 30)";
  ctx.fillRect(0, 0, width, height);
}

/**
 * Render a histogram with colormap-colored bars.
 * Bars within activeRange are colored using the colormap.
 * Bars outside are rendered in gray.
 */
export function renderHistogram(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: HistogramRenderOptions
): void {
  const {
    histogram,
    logScale,
    activeRange,
    colormap,
    colormapRange,
    opacity = 1,
  } = options;
  const [rangeMin, rangeMax] = activeRange;
  const [colormapMin, colormapMax] = colormapRange;

  if (!histogram || histogram.length === 0) return;

  const binWidth = width / histogram.length;

  // For log scale, compute max log value for normalization
  const logScaleFactor = 1000;
  let maxLogValue = 0;
  if (logScale) {
    for (let i = 0; i < histogram.length; i++) {
      if (histogram[i] > 0) {
        const logVal = Math.log10(1 + histogram[i] * logScaleFactor);
        if (logVal > maxLogValue) maxLogValue = logVal;
      }
    }
  }

  // Helper to calculate bar height
  const getBarHeight = (value: number): number => {
    let normalizedValue: number;
    if (logScale) {
      if (value > 0) {
        const logVal = Math.log10(1 + value * logScaleFactor);
        normalizedValue = maxLogValue > 0 ? logVal / maxLogValue : 0;
      } else {
        normalizedValue = 0;
      }
    } else {
      normalizedValue = value;
    }
    return Math.max(0, normalizedValue) * height;
  };

  // First pass: draw all bars in gray
  for (let i = 0; i < histogram.length; i++) {
    const t = i / histogram.length;
    const inRange = t >= rangeMin && t <= rangeMax;

    ctx.fillStyle = inRange
      ? "rgba(150, 150, 150, 0.6)"
      : "rgba(100, 100, 100, 0.4)";

    const binHeight = getBarHeight(histogram[i]);
    const x = i * binWidth;
    const y = height - binHeight;
    ctx.fillRect(x, y, Math.max(1, binWidth - 0.5), binHeight);
  }

  // Second pass: overlay colormap on in-range bars with opacity
  for (let i = 0; i < histogram.length; i++) {
    const t = i / histogram.length;
    const inRange = t >= rangeMin && t <= rangeMax;

    if (!inRange) continue;

    const normalizedT = (t - rangeMin) / (rangeMax - rangeMin || 1);
    const colormapT = colormapMin + normalizedT * (colormapMax - colormapMin);
    const [r, g, b] = getColormapColor(colormap, colormapT);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;

    const binHeight = getBarHeight(histogram[i]);
    const x = i * binWidth;
    const y = height - binHeight;
    ctx.fillRect(x, y, Math.max(1, binWidth - 0.5), binHeight);
  }
}

/**
 * Render a colormap gradient across the canvas width.
 * The activeRange portion is shown at full opacity.
 * Areas outside are dimmed.
 */
export function renderColormapGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: ColormapGradientOptions
): void {
  const { colormap, activeRange } = options;
  const [rangeMin, rangeMax] = activeRange;

  // Use a gradient for smooth color transitions
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  const numStops = 64;

  for (let i = 0; i <= numStops; i++) {
    const t = i / numStops;
    const [r, g, b] = getColormapColor(colormap, t);
    gradient.addColorStop(t, `rgb(${r}, ${g}, ${b})`);
  }

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Dim areas outside active range
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  if (rangeMin > 0) {
    ctx.fillRect(0, 0, rangeMin * width, height);
  }
  if (rangeMax < 1) {
    ctx.fillRect(rangeMax * width, 0, (1 - rangeMax) * width, height);
  }
}
