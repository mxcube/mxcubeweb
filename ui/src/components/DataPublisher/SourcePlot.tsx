import classNames from 'classnames';
import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

import { useAppSelector } from '../../ts-store';
import { dataGridSize, gridSize } from '../Plot/gridRaster';
import PointsPlot from '../Plot/PointsPlot';
import RasterPlot from '../Plot/RasterPlot';
import styles from './SourcePlot.module.css';

interface SourcePlotProps {
  id: string;
  height: number;
  showLog: boolean;
  className?: string;
}

/**
 * Chart and log lines of one source: points (1D, coloured by z if published)
 * or a heat map (2D).
 */
export default function SourcePlot({
  id,
  height,
  showLog,
  className,
}: SourcePlotProps) {
  const desc = useAppSelector((state) => state.dataPublisher.sources[id]);
  const data = useAppSelector((state) => state.dataPublisher.data[id]);
  const run = useAppSelector((state) => state.dataPublisher.runs[id] ?? 0);
  const logs = useAppSelector((state) => state.dataPublisher.logs[id]);
  // 2D: the grid size given by the source, else the extent of the data
  const size = useMemo(
    () => (desc.data_dim === 2 ? gridSize(desc) ?? dataGridSize(data) : null),
    [desc, data],
  );

  return (
    <div className={classNames(styles.source, className)}>
      <div className={styles.header}>
        <span className={styles.title}>{desc.name || desc.id}</span>
        {desc.running && <Badge bg="success">Running</Badge>}
      </div>
      {size ? (
        <RasterPlot id={id} desc={desc} data={data} run={run} size={size} />
      ) : (
        <PointsPlot desc={desc} data={data} height={height} />
      )}
      {showLog && logs.length > 0 && (
        <div className={styles.log}>
          {logs.map((log) => (
            <div key={log.key} className={styles[log.level.toLowerCase()]}>
              {log.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
