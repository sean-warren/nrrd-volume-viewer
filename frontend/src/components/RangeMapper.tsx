import { useRef, useEffect, useState, useCallback } from 'react';

interface RangeMapperProps {
  data: Uint8Array | Int8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
  min: number;
  max: number;
  onChange: (min: number, max: number) => void;
}

export function RangeMapper({ data, min, max, onChange }: RangeMapperProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<'min' | 'max' | null>(null);
  const [histogram, setHistogram] = useState<number[]>([]);

  // Compute histogram from data
  useEffect(() => {
    const bins = 256;
    const hist = new Array(bins).fill(0);

    // Find data range
    let dataMin = Infinity;
    let dataMax = -Infinity;
    for (let i = 0; i < data.length; i++) {
      if (data[i] < dataMin) dataMin = data[i];
      if (data[i] > dataMax) dataMax = data[i];
    }

    const range = dataMax - dataMin || 1;

    // Build histogram
    for (let i = 0; i < data.length; i++) {
      const normalized = (data[i] - dataMin) / range;
      const bin = Math.min(bins - 1, Math.floor(normalized * bins));
      hist[bin]++;
    }

    // Log scale for better visualization
    const logHist = hist.map(v => v > 0 ? Math.log(v + 1) : 0);
    setHistogram(logHist);
  }, [data]);

  // Draw histogram and range overlay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || histogram.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);

    // Find max for normalization
    const maxVal = Math.max(...histogram);

    // Draw histogram bars
    const barWidth = width / histogram.length;
    ctx.fillStyle = '#444';
    for (let i = 0; i < histogram.length; i++) {
      const barHeight = (histogram[i] / maxVal) * height;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth, barHeight);
    }

    // Draw selected range overlay
    const minX = min * width;
    const maxX = max * width;

    // Darken outside range
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, minX, height);
    ctx.fillRect(maxX, 0, width - maxX, height);

    // Highlight selected range histogram
    ctx.fillStyle = '#6a9fe8';
    for (let i = 0; i < histogram.length; i++) {
      const x = i * barWidth;
      if (x >= minX && x <= maxX) {
        const barHeight = (histogram[i] / maxVal) * height;
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);
      }
    }

    // Draw handles
    ctx.fillStyle = '#fff';
    ctx.fillRect(minX - 2, 0, 4, height);
    ctx.fillRect(maxX - 2, 0, 4, height);

    // Handle triangles
    ctx.beginPath();
    ctx.moveTo(minX - 6, 0);
    ctx.lineTo(minX + 6, 0);
    ctx.lineTo(minX, 10);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(maxX - 6, 0);
    ctx.lineTo(maxX + 6, 0);
    ctx.lineTo(maxX, 10);
    ctx.closePath();
    ctx.fill();

  }, [histogram, min, max]);

  const getValueFromEvent = useCallback((e: MouseEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    return Math.max(0, Math.min(1, x / rect.width));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const value = getValueFromEvent(e);
    const distToMin = Math.abs(value - min);
    const distToMax = Math.abs(value - max);

    if (distToMin < distToMax && distToMin < 0.05) {
      setDragging('min');
    } else if (distToMax < 0.05) {
      setDragging('max');
    } else if (value < (min + max) / 2) {
      setDragging('min');
      onChange(value, max);
    } else {
      setDragging('max');
      onChange(min, value);
    }
  }, [min, max, onChange, getValueFromEvent]);

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const value = getValueFromEvent(e);
      if (dragging === 'min') {
        onChange(Math.min(value, max - 0.01), max);
      } else {
        onChange(min, Math.max(value, min + 0.01));
      }
    };

    const handleMouseUp = () => {
      setDragging(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, min, max, onChange, getValueFromEvent]);

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      <div style={{ color: '#ccc', fontSize: '12px', marginBottom: '4px' }}>
        Window: {(min * 100).toFixed(0)}% - {(max * 100).toFixed(0)}%
      </div>
      <canvas
        ref={canvasRef}
        width={168}
        height={60}
        style={{
          width: '100%',
          height: '60px',
          cursor: dragging ? 'grabbing' : 'grab',
          borderRadius: '4px',
          border: '1px solid #555',
        }}
        onMouseDown={handleMouseDown}
      />
    </div>
  );
}
