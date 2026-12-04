import { shallowEqual } from 'react-redux';

import { useAppSelector } from '../../ts-store';
import SourcePlot from './SourcePlot';

interface DataPublisherPlotProps {
  sourceId?: string;
  receiver?: string;
  collection?: string; // see collectionKey
  height?: number;
  showLog?: boolean;
  className?: string;
}

/** Plots the sources matching any given filter; nothing if none match. */
export default function DataPublisherPlot({
  sourceId,
  receiver,
  collection,
  height = 250,
  showLog = true,
  className,
}: DataPublisherPlotProps) {
  const ids = useAppSelector(
    (state) =>
      Object.values(state.dataPublisher.sources)
        .filter(
          (d) =>
            d.id === sourceId ||
            (receiver && d.receiver === receiver) ||
            (collection && d.collection === collection),
        )
        .map((d) => d.id),
    shallowEqual,
  );

  return ids.map((id) => (
    <SourcePlot
      key={id}
      id={id}
      height={height}
      showLog={showLog}
      className={className}
    />
  ));
}
