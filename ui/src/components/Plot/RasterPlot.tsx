import { useMemo } from 'react';
import { type default as UPlot } from 'uplot';

import {
  type DataPoints,
  type SourceDescription,
} from '../../reducers/dataPublisher';
import ColorBar from './ColorBar';
import { type GridRaster, gridRaster } from './gridRaster';
import UPlotChart, { type ChartOptions } from './UPlotChart';

const CELL_INCRS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/**
 * Axes of whole cells with integer ticks, row 1 at the top as on the sample
 * video, and the raster drawn over the plot area.
 */
function rasterOptions(
  desc: SourceDescription,
  raster: GridRaster,
): ChartOptions {
  const { columns, rows } = raster;
  function draw(u: UPlot): void {
    const x0 = u.valToPos(0.5, 'x', true);
    const x1 = u.valToPos(columns + 0.5, 'x', true);
    const y0 = u.valToPos(0.5, 'y', true);
    const y1 = u.valToPos(rows + 0.5, 'y', true);
    const { ctx } = u;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      raster.canvas,
      Math.min(x0, x1),
      Math.min(y0, y1),
      Math.abs(x1 - x0),
      Math.abs(y1 - y0),
    );
    ctx.restore();
  }

  const [xLabel = 'x', yLabel = 'y'] = desc.axis_labels;
  return {
    legend: { show: false },
    scales: {
      x: { time: false, range: [0.5, columns + 0.5] },
      y: { range: [0.5, rows + 0.5], dir: -1 },
    },
    axes: [
      { label: xLabel, incrs: CELL_INCRS },
      { label: yLabel, incrs: CELL_INCRS },
    ],
    series: [{ label: xLabel }, { label: yLabel, paths: () => null }],
    hooks: { draw: [draw] },
  };
}

interface RasterPlotProps {
  id: string;
  desc: SourceDescription;
  data: DataPoints;
  run: number;
  size: [number, number];
}

/** Heat map of a 2D source, one pixel per cell. */
export default function RasterPlot({
  id,
  desc,
  data,
  run,
  size: [columns, rows],
}: RasterPlotProps) {
  const raster = gridRaster(id, columns, rows);
  const options = useMemo(() => rasterOptions(desc, raster), [desc, raster]);

  // Paints the new points; a new (empty) data array makes uPlot redraw
  const chartData = useMemo<UPlot.AlignedData>(() => {
    raster.update(data, run);
    return [[], []];
  }, [raster, data, run]);

  return (
    <>
      <UPlotChart
        options={options}
        data={chartData}
        aspectRatio={rows / columns}
      />
      <ColorBar label={desc.axis_labels[2]} min={raster.min} max={raster.max} />
    </>
  );
}
