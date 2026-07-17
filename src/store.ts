import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { POPULAR_CONVERTERS } from "./utils/formats";

type Tool = (typeof POPULAR_CONVERTERS)[number];
type JobStatus = "queued" | "converting" | "done" | "error";

export interface ToolJob {
  id: string;
  file: File;
  status: JobStatus;
  progress: number;
  error?: string;
  outputBlob?: Blob;
  outputUrl?: string;
  outputSize?: number;
  outputText?: string;
  outputDataUrl?: string;
}

export interface HistoryRecord {
  id: string;
  toolTitle: string;
  fileName: string;
  outputName: string;
  from: string;
  to: string;
  size: number;
  outputSize: number;
  createdAt: number;
}

interface AppState {
  queue: ToolJob[];
  history: HistoryRecord[];
  selectedTool: Tool | null;
  presetFrom: string;
  presetTo: string;
  searchQuery: string;
  activeCategory: string;
  isDragging: boolean;
}

const HISTORY_KEY = "format_files_history_v1";

function loadHistory(): HistoryRecord[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

const initialState: AppState = {
  queue: [],
  history: loadHistory(),
  selectedTool: null,
  presetFrom: "",
  presetTo: "",
  searchQuery: "",
  activeCategory: "all",
  isDragging: false,
};

const appSlice = createSlice({
  name: "app",
  initialState,
  reducers: {
    setPreset(state, action: PayloadAction<{ from: string; to: string }>) {
      state.presetFrom = action.payload.from.toLowerCase();
      state.presetTo = action.payload.to.toLowerCase();
    },
    clearPreset(state) {
      state.presetFrom = "";
      state.presetTo = "";
    },
    setSelectedTool(state, action: PayloadAction<Tool | null>) {
      state.selectedTool = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setActiveCategory(state, action: PayloadAction<string>) {
      state.activeCategory = action.payload;
    },
    setIsDragging(state, action: PayloadAction<boolean>) {
      state.isDragging = action.payload;
    },
    addJobs(state, action: PayloadAction<ToolJob[]>) {
      state.queue = [...action.payload, ...state.queue];
    },
    updateJobProgress(state, action: PayloadAction<{ id: string; progress: number }>) {
      const job = state.queue.find((j) => j.id === action.payload.id);
      if (job) job.progress = action.payload.progress;
    },
    updateJobStatus(state, action: PayloadAction<{ id: string; status: JobStatus; error?: string }>) {
      const job = state.queue.find((j) => j.id === action.payload.id);
      if (job) {
        job.status = action.payload.status;
        if (action.payload.error) job.error = action.payload.error;
      }
    },
    completeJob(state, action: PayloadAction<{
      id: string;
      outputBlob: Blob;
      outputUrl: string;
      outputSize: number;
      outputText?: string;
      outputDataUrl?: string;
    }>) {
      const job = state.queue.find((j) => j.id === action.payload.id);
      if (job) {
        job.status = "done";
        job.progress = 100;
        job.outputBlob = action.payload.outputBlob;
        job.outputUrl = action.payload.outputUrl;
        job.outputSize = action.payload.outputSize;
        job.outputText = action.payload.outputText;
        job.outputDataUrl = action.payload.outputDataUrl;
      }
    },
    removeJob(state, action: PayloadAction<string>) {
      state.queue = state.queue.filter((j) => j.id !== action.payload);
    },
    clearQueue(state) {
      state.queue = [];
    },
    addHistory(state, action: PayloadAction<HistoryRecord>) {
      state.history = [action.payload, ...state.history].slice(0, 30);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
    },
    clearHistory(state) {
      state.history = [];
      localStorage.removeItem(HISTORY_KEY);
    },
  },
});

export const {
  setPreset,
  clearPreset,
  setSelectedTool,
  setSearchQuery,
  setActiveCategory,
  setIsDragging,
  addJobs,
  updateJobProgress,
  updateJobStatus,
  completeJob,
  removeJob,
  clearQueue,
  addHistory,
  clearHistory,
} = appSlice.actions;

export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
