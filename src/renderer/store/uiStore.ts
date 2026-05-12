import { create } from 'zustand';
import type { Camera, Selection } from '@shared/types';
import { InteractionMode } from '@shared/types';
import { ZOOM_MIN, ZOOM_MAX } from '@shared/constants';
import type { DirectedGraph } from '@shared/types';

interface UiState {
  selection: Selection;
  mode: InteractionMode;
  camera: Camera;

  dragOrigin: { nodeId: string; x: number; y: number } | null;
  dragCurrentPoint: { x: number; y: number } | null;

  editingText: string;
  editingElementId: string | null;

  toastMessage: string | null;

  setSelection: (sel: Selection) => void;
  clearSelection: () => void;
  setMode: (mode: InteractionMode) => void;
  updateCamera: (patch: Partial<Camera>) => void;
  setDragOrigin: (origin: { nodeId: string; x: number; y: number } | null) => void;
  setDragCurrentPoint: (point: { x: number; y: number } | null) => void;
  setEditingText: (text: string) => void;
  setEditingElementId: (id: string | null) => void;
  showToast: (msg: string) => void;
  hideToast: () => void;
  fitToContent: (graph: DirectedGraph, canvasWidth: number, canvasHeight: number) => void;
  resetCamera: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  selection: { type: null, id: null },
  mode: InteractionMode.None,
  camera: { x: 0, y: 0, zoom: 1 },

  dragOrigin: null,
  dragCurrentPoint: null,

  editingText: '',
  editingElementId: null,

  toastMessage: null,

  setSelection: (sel) => set({ selection: sel }),
  clearSelection: () => set({ selection: { type: null, id: null } }),
  setMode: (mode) => set({ mode }),
  updateCamera: (patch) =>
    set((state) => ({
      camera: {
        x: patch.x ?? state.camera.x,
        y: patch.y ?? state.camera.y,
        zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, patch.zoom ?? state.camera.zoom)),
      },
    })),
  setDragOrigin: (origin) => set({ dragOrigin: origin }),
  setDragCurrentPoint: (point) => set({ dragCurrentPoint: point }),
  setEditingText: (text) => set({ editingText: text }),
  setEditingElementId: (id) => set({ editingElementId: id }),
  showToast: (msg) => set({ toastMessage: msg }),
  hideToast: () => set({ toastMessage: null }),

  fitToContent: (graph, canvasWidth, canvasHeight) => {
    if (graph.nodes.length === 0) return;

    const xs = graph.nodes.map((n) => [n.x, n.x + n.width]).flat();
    const ys = graph.nodes.map((n) => [n.y, n.y + n.height]).flat();
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;
    const padding = 60;

    const zoomX = (canvasWidth - padding * 2) / contentWidth;
    const zoomY = (canvasHeight - padding * 2) / contentHeight;
    const zoom = Math.min(zoomX, zoomY, 2);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    set({
      camera: {
        x: -centerX,
        y: -centerY,
        zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom)),
      },
    });
  },

  resetCamera: () => set({ camera: { x: 0, y: 0, zoom: 1 } }),
}));
