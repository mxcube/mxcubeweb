import 'uplot/dist/uPlot.min.css';

import { useEffect, useRef } from 'react';
import UPlot from 'uplot';

// With an aspect ratio: space taken by the axes, height limits (px) and the
// largest share of the container width used
const AXES_SIZE = 50;
const MIN_HEIGHT = 120;
const MAX_HEIGHT = 260;
const MAX_WIDTH_SHARE = 0.8;

export type ChartOptions = Omit<UPlot.Options, 'width' | 'height'>;

interface UPlotChartProps {
  options: ChartOptions;
  data: UPlot.AlignedData;
  height?: number;
  aspectRatio?: number; // plot area height / width, replaces height
}

/**
 * uPlot wrapper: rebuilt when `options` change, updated when `data` changes.
 * Width follows the container; with an aspect ratio the plot is centred and
 * narrowed to keep that ratio within the height limits.
 */
export default function UPlotChart({
  options,
  data,
  height = 250,
  aspectRatio,
}: UPlotChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<UPlot | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }
    function sizeFor(available: number): { width: number; height: number } {
      if (!aspectRatio) {
        return { width: available, height };
      }
      const plotHeight = Math.min(
        Math.max(
          (available * MAX_WIDTH_SHARE - AXES_SIZE) * aspectRatio + AXES_SIZE,
          MIN_HEIGHT,
        ),
        MAX_HEIGHT,
      );
      const width = Math.min(
        available,
        (plotHeight - AXES_SIZE) / aspectRatio + AXES_SIZE,
      );
      return { width, height: plotHeight };
    }

    let available = container.clientWidth;
    const plot = new UPlot(
      { ...options, ...sizeFor(available) },
      dataRef.current,
      container,
    );
    plotRef.current = plot;

    // Resize in the next frame to avoid ResizeObserver loop errors
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = container.clientWidth;
        if (width > 0 && width !== available) {
          available = width;
          plot.setSize(sizeFor(width));
        }
      });
    });
    observer.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      plot.destroy();
      plotRef.current = null;
    };
  }, [options, height, aspectRatio]);

  useEffect(() => {
    plotRef.current?.setData(data);
  }, [data]);

  return (
    <div
      ref={containerRef}
      style={aspectRatio ? { display: 'flex', justifyContent: 'center' } : {}}
    />
  );
}
