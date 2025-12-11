import { getColormapColor, type ColormapName } from "lib/textures/colormaps";
import { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { theme } from "styles/theme";

const Container = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: ${theme.spacing.xs};
`;

const Label = styled.label`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;

const Values = styled.span`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
`;

const CanvasContainer = styled.div`
  position: relative;
  height: 160px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid ${theme.colors.border};
`;

const Canvas = styled.canvas`
  width: 100%;
  height: 100%;
  display: block;
`;

const HandleArea = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const ScaleToggle = styled.button`
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 18px;
  padding: 0;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${theme.colors.border};
  border-radius: 3px;
  color: ${theme.colors.textMuted};
  font-size: 10px;
  font-weight: 500;
  cursor: pointer;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: rgba(0, 0, 0, 0.8);
    color: ${theme.colors.text};
    border-color: ${theme.colors.accent};
  }
`;

const Handle = styled.div.attrs<{ $position: number }>((props) => ({
  style: {
    left: `${props.$position * 100}%`,
  },
}))`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  background: ${theme.colors.text};
  cursor: ew-resize;
  transform: translateX(-50%);
  z-index: 2;

  &::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 12px;
    height: 24px;
    background: ${theme.colors.text};
    border: 2px solid ${theme.colors.accent};
    border-radius: 3px;
  }

  &:hover::before {
    background: ${theme.colors.accent};
  }
`;

interface HistogramRangeSliderProps {
  label: string;
  minValue: number;
  maxValue: number;
  min: number;
  max: number;
  minGap: number;
  histogram?: Float32Array;
  colormap: ColormapName;
  onChange: (minValue: number, maxValue: number) => void;
}

export function HistogramRangeSlider({
  label,
  minValue,
  maxValue,
  min,
  max,
  minGap,
  histogram,
  colormap,
  onChange,
}: HistogramRangeSliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"min" | "max" | null>(null);
  const [useLogScale, setUseLogScale] = useState(true);

  // Draw colormap and histogram on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set actual pixel dimensions (for sharp rendering)
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear canvas with dark background
    ctx.fillStyle = "rgb(30, 30, 30)";
    ctx.fillRect(0, 0, width, height);

    // Draw colormap as bottom strip - only within the selected range
    const colormapHeight = 20;
    const colormapY = height - colormapHeight;

    for (let x = 0; x < width; x++) {
      const t = x / width; // Position in [0, 1]

      if (t >= minValue && t <= maxValue) {
        // Map t from [minValue, maxValue] to [0, 1] for colormap lookup
        const colormapT = (t - minValue) / (maxValue - minValue);
        const [r, g, b] = getColormapColor(colormap, colormapT);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      } else {
        // Outside range - draw dark gray
        ctx.fillStyle = "rgb(50, 50, 50)";
      }
      ctx.fillRect(x, colormapY, 1, colormapHeight);
    }

    // Draw histogram above the colormap strip
    const histogramHeight = height - colormapHeight - 8; // Leave gap above colormap

    if (histogram && histogram.length > 0) {
      const binWidth = width / histogram.length;

      // For log scale, apply log transform then renormalize
      // Since histogram values are in [0,1], we use log(1 + value * scale) to get positive values
      const logScale = 1000; // Amplify differences before log
      let maxLogValue = 0;
      if (useLogScale) {
        for (let i = 0; i < histogram.length; i++) {
          if (histogram[i] > 0) {
            const logVal = Math.log10(1 + histogram[i] * logScale);
            if (logVal > maxLogValue) maxLogValue = logVal;
          }
        }
      }

      for (let i = 0; i < histogram.length; i++) {
        const t = i / histogram.length;
        const inRange = t >= minValue && t <= maxValue;

        // Use colormap color for bars in range, gray for out of range
        if (inRange) {
          const colormapT = (t - minValue) / (maxValue - minValue);
          const [r, g, b] = getColormapColor(colormap, colormapT);
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        } else {
          ctx.fillStyle = "rgba(100, 100, 100, 0.6)";
        }

        // Calculate bar height based on scale mode
        let normalizedValue: number;
        if (useLogScale) {
          if (histogram[i] > 0) {
            // Log scale: log10(1 + value * scale) normalized by max
            const logVal = Math.log10(1 + histogram[i] * logScale);
            normalizedValue = maxLogValue > 0 ? logVal / maxLogValue : 0;
          } else {
            normalizedValue = 0;
          }
        } else {
          // Linear scale: value is already normalized [0, 1]
          normalizedValue = histogram[i];
        }

        const binHeight = Math.max(0, normalizedValue) * histogramHeight;
        const x = i * binWidth;
        const y = histogramHeight - binHeight;
        ctx.fillRect(x, y, Math.max(1, binWidth - 0.5), binHeight);
      }
    }
  }, [histogram, colormap, minValue, maxValue, useLogScale]);

  const getValueFromPosition = useCallback(
    (clientX: number): number => {
      if (!containerRef.current) return 0;
      const rect = containerRef.current.getBoundingClientRect();
      const percent = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / rect.width)
      );
      return min + percent * (max - min);
    },
    [min, max]
  );

  const handleMouseDown = useCallback(
    (handle: "min" | "max") => (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = handle;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const newValue = getValueFromPosition(moveEvent.clientX);

        if (draggingRef.current === "min") {
          const clampedMin = Math.min(newValue, maxValue - minGap);
          onChange(Math.max(min, clampedMin), maxValue);
        } else if (draggingRef.current === "max") {
          const clampedMax = Math.max(newValue, minValue + minGap);
          onChange(minValue, Math.min(max, clampedMax));
        }
      };

      const handleMouseUp = () => {
        draggingRef.current = null;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [getValueFromPosition, minValue, maxValue, min, max, minGap, onChange]
  );

  const minPos = (minValue - min) / (max - min);
  const maxPos = (maxValue - min) / (max - min);

  return (
    <Container>
      <Header>
        <Label>{label}</Label>
        <Values>
          {minValue.toFixed(2)} - {maxValue.toFixed(2)}
        </Values>
      </Header>
      <CanvasContainer ref={containerRef}>
        <Canvas ref={canvasRef} />
        <ScaleToggle
          onClick={() => setUseLogScale((prev) => !prev)}
          title={useLogScale ? "Switch to linear scale" : "Switch to log scale"}
        >
          {useLogScale ? "log" : "lin"}
        </ScaleToggle>
        <HandleArea>
          <Handle $position={minPos} onMouseDown={handleMouseDown("min")} />
          <Handle $position={maxPos} onMouseDown={handleMouseDown("max")} />
        </HandleArea>
      </CanvasContainer>
    </Container>
  );
}
