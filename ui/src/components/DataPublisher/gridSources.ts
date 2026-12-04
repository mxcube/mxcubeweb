import { createSelector } from '@reduxjs/toolkit';

import { type RootState } from '../../ts-store';
import { type GridRaster, gridRaster, gridSize } from '../Plot/gridRaster';
import { collectionKey } from './collection';

/**
 * Rasters of the 2D sources published by queued tasks on a grid, by grid
 * (shape) id, updated with the latest data.
 */
export const selectGridRasters = createSelector(
  [
    (state: RootState) => state.dataPublisher,
    (state: RootState) => state.sampleGrid.sampleList,
  ],
  ({ sources, data, runs }, sampleList): Record<string, GridRaster> => {
    const gridByCollection = new Map<string, string>();
    Object.values(sampleList).forEach(({ tasks }) => {
      tasks.forEach(({ parameters: { shape, path, prefix, run_number } }) => {
        if (typeof shape === 'string' && typeof path === 'string') {
          const key = collectionKey(path, prefix, run_number as number);
          gridByCollection.set(key, shape);
        }
      });
    });

    const rasters: Record<string, GridRaster> = {};
    Object.values(sources).forEach((desc) => {
      const grid = gridByCollection.get(desc.collection);
      const size = gridSize(desc);
      if (grid && size) {
        const raster = gridRaster(desc.id, ...size);
        raster.update(data[desc.id], runs[desc.id] ?? 0);
        rasters[grid] = raster;
      }
    });
    return rasters;
  },
);
