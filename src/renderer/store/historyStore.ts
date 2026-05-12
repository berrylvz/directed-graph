import { create } from 'zustand';
import type { DirectedGraph } from '@shared/types';
import { HISTORY_MAX_SIZE } from '@shared/constants';

interface HistoryState {
  undoStack: DirectedGraph[];
  maxStackSize: number;

  pushSnapshot: (snapshot: DirectedGraph) => void;
  undo: () => DirectedGraph | null;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  undoStack: [],
  maxStackSize: HISTORY_MAX_SIZE,

  pushSnapshot: (snapshot) =>
    set((state) => {
      const stack = [...state.undoStack, snapshot];
      if (stack.length > state.maxStackSize) {
        stack.shift();
      }
      return { undoStack: stack };
    }),

  undo: () => {
    const { undoStack } = get();
    if (undoStack.length === 0) return null;
    const snapshot = undoStack[undoStack.length - 1];
    set({ undoStack: undoStack.slice(0, -1) });
    return snapshot;
  },

  clear: () => set({ undoStack: [] }),
}));
