import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

const MAX_LOG_LINES = 100;

/** mxcubecore.model.data_publisher.SourceDescription */
export interface SourceDescription {
  id: string;
  name: string;
  receiver: string;
  collection: string;
  channel: string;
  axis_labels: string[];
  data_type: string;
  data_dim: 1 | 2;
  plot_type: 'scatter' | 'line';
  content_type: string;
  sample_rate: number;
  range: [number | null, number | null];
  meta: Record<string, unknown>;
  running: boolean;
}

export interface DataPoints {
  x: number[];
  y: number[];
  z?: number[] | null;
}

export interface LogLine {
  key: string;
  level: string;
  message: string;
}

interface DataPublisherState {
  sources: Record<string, SourceDescription>;
  data: Record<string, DataPoints>;
  logs: Record<string, LogLine[]>;
  runs: Record<string, number>; // incremented when a new run starts
}

type SourceWithValues = SourceDescription & { values?: DataPoints };

interface SetInitialStateAction {
  type: 'SET_INITIAL_STATE';
  data?: {
    beamlineSetup?: {
      hardwareObjects?: Record<
        string,
        {
          type: string;
          attributes?: { sources?: Record<string, SourceWithValues> };
        }
      >;
    };
  };
}

const EMPTY_DATA: DataPoints = { x: [], y: [] };

function fromSources(
  sources: Record<string, SourceWithValues> = {},
): DataPublisherState {
  const state: DataPublisherState = {
    sources: {},
    data: {},
    logs: {},
    runs: {},
  };
  for (const { values, ...desc } of Object.values(sources)) {
    state.sources[desc.id] = desc;
    state.data[desc.id] = values ?? EMPTY_DATA;
    state.logs[desc.id] = [];
    state.runs[desc.id] = 0;
  }
  return state;
}

/** Data publisher sources, their data and log lines, keyed by source id. */
const dataPublisherSlice = createSlice({
  name: 'dataPublisher',
  initialState: fromSources(),
  reducers: {
    sourceChanged(state, { payload: desc }: PayloadAction<SourceDescription>) {
      const { id } = desc;
      // A new run starts: drop the data and log of the previous one
      const reset =
        !(id in state.sources) || (desc.running && !state.sources[id].running);

      return {
        sources: { ...state.sources, [id]: desc },
        data: reset ? { ...state.data, [id]: EMPTY_DATA } : state.data,
        logs: reset ? { ...state.logs, [id]: [] } : state.logs,
        runs: reset
          ? { ...state.runs, [id]: (state.runs[id] ?? 0) + 1 }
          : state.runs,
      };
    },
    dataReceived(
      state,
      { payload: { id, x, y, z } }: PayloadAction<DataPoints & { id: string }>,
    ) {
      const data = state.data[id] ?? EMPTY_DATA;
      const newData: DataPoints = {
        x: [...data.x, ...x],
        y: [...data.y, ...y],
        ...(z && { z: [...(data.z ?? []), ...z] }),
      };
      return { ...state, data: { ...state.data, [id]: newData } };
    },
    logReceived: {
      reducer(
        state,
        { payload: { id, ...log } }: PayloadAction<LogLine & { id: string }>,
      ) {
        const logs = state.logs[id] ?? [];
        const newLogs = [...logs.slice(-MAX_LOG_LINES + 1), log];
        return { ...state, logs: { ...state.logs, [id]: newLogs } };
      },
      prepare(record: Omit<LogLine, 'key'> & { id: string }) {
        return { payload: { ...record, key: nanoid() } };
      },
    },
  },
  extraReducers: (builder) => {
    builder.addCase(
      'SET_INITIAL_STATE',
      (_state, action: SetInitialStateAction) => {
        const hwos = action.data?.beamlineSetup?.hardwareObjects ?? {};
        const publisher = Object.values(hwos).find(
          (ho) => ho.type === 'DATAPUBLISHER',
        );
        return fromSources(publisher?.attributes?.sources);
      },
    );
  },
});

export const { sourceChanged, dataReceived, logReceived } =
  dataPublisherSlice.actions;

export default dataPublisherSlice.reducer;
