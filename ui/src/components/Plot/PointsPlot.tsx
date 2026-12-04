import { useMemo, useRef } from 'react';
import { type default as UPlot } from 'uplot';

import {
  type DataPoints,
  type SourceDescription,
} from '../../reducers/dataPublisher';
import ColorBar from './ColorBar';
import { colorPointsPaths, extent } from './colorScale';
import UPlotChart, { type ChartOptions } from './UPlotChart';

const COLOR = '#0d6efd';

type GetZ = () => number[] | null | undefined;

function chartOptions(
  desc: SourceDescription,
  getZ: GetZ | null,
): ChartOptions {
  const [xLabel = 'x', yLabel = 'y'] = desc.axis_labels;
  const [min, max] = desc.range;
  const scatter = desc.plot_type === 'scatter';

  let points: UPlot.Series.Points = { show: scatter, size: 4, fill: COLOR };
  let paths: UPlot.Series.PathBuilder | undefined = scatter
    ? () => null
    : undefined;
  if (getZ) {
    points = { show: false };
    paths = colorPointsPaths(getZ);
  }

  return {
    legend: { show: false },
    scales: {
      x: { time: false },
      ...(Number.isFinite(min) &&
        Number.isFinite(max) && { y: { range: [min, max] } }),
    },
    axes: [{ label: xLabel }, { label: yLabel }],
    series: [
      { label: xLabel },
      { label: yLabel, stroke: COLOR, points, paths },
    ],
  };
}

interface PointsPlotProps {
  desc: SourceDescription;
  data: DataPoints;
  height: number;
}

/** Points of a 1D source, coloured by z if published. */
export default function PointsPlot({ desc, data, height }: PointsPlotProps) {
  // The paths function reads z through a ref, so new points don't rebuild the chart
  const zRef = useRef(data.z);
  zRef.current = data.z;
  const colorByZ = (data.z?.length ?? 0) > 0;

  const options = useMemo(
    () => chartOptions(desc, colorByZ ? () => zRef.current : null),
    [desc, colorByZ],
  );
  const chartData = useMemo<UPlot.AlignedData>(() => [data.x, data.y], [data]);
  const [zMin, zMax] = useMemo(
    () => (colorByZ && data.z ? extent(data.z) : [Number.NaN, Number.NaN]),
    [colorByZ, data],
  );

  return (
    <>
      <UPlotChart options={options} data={chartData} height={height} />
      {colorByZ && (
        <ColorBar label={desc.axis_labels[2]} min={zMin} max={zMax} />
      )}
    </>
  );
}
