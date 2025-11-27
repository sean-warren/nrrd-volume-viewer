import type { ColormapName } from "../../../types/volume";

export const COLORMAP_OPTIONS: { value: ColormapName; label: string }[] = [
  { value: "grayscale", label: "Grayscale" },
  { value: "turbo", label: "Turbo" },
  { value: "viridis", label: "Viridis" },
  { value: "plasma", label: "Plasma" },
];
