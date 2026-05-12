import { create } from 'zustand';
import type { DirectedGraph, GraphNode, GraphEdge } from '@shared/types';

interface GraphState {
  graph: DirectedGraph;
  _cleanSnapshot: string | null;

  addNode: (node: GraphNode) => void;
  updateNode: (id: string, patch: Partial<GraphNode>) => void;
  moveNode: (id: string, x: number, y: number) => void;
  deleteNode: (id: string) => void;

  addEdge: (edge: GraphEdge) => void;
  updateEdge: (id: string, patch: Partial<GraphEdge>) => void;
  deleteEdge: (id: string) => void;

  replaceGraph: (graph: DirectedGraph) => void;
  getGraphSnapshot: () => DirectedGraph;
  isEmpty: () => boolean;
  isDirty: () => boolean;
  markClean: () => void;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export const useGraphStore = create<GraphState>((set, get) => ({
  graph: { nodes: [], edges: [] },
  _cleanSnapshot: null,

  addNode: (node) =>
    set((state) => ({ graph: { ...state.graph, nodes: [...state.graph.nodes, node] } })),

  updateNode: (id, patch) =>
    set((state) => ({
      graph: {
        ...state.graph,
        nodes: state.graph.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      },
    })),

  moveNode: (id, x, y) =>
    set((state) => ({
      graph: {
        ...state.graph,
        nodes: state.graph.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
      },
    })),

  deleteNode: (id) =>
    set((state) => ({
      graph: {
        nodes: state.graph.nodes.filter((n) => n.id !== id),
        edges: state.graph.edges.filter((e) => e.sourceId !== id && e.targetId !== id),
      },
    })),

  addEdge: (edge) =>
    set((state) => ({ graph: { ...state.graph, edges: [...state.graph.edges, edge] } })),

  updateEdge: (id, patch) =>
    set((state) => ({
      graph: {
        ...state.graph,
        edges: state.graph.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      },
    })),

  deleteEdge: (id) =>
    set((state) => ({
      graph: {
        ...state.graph,
        edges: state.graph.edges.filter((e) => e.id !== id),
      },
    })),

  replaceGraph: (graph) => set({ graph }),

  getGraphSnapshot: () => deepClone(get().graph),

  isEmpty: () => get().graph.nodes.length === 0,

  isDirty: () => {
    const { _cleanSnapshot, graph } = get();
    if (_cleanSnapshot === null) return graph.nodes.length > 0 || graph.edges.length > 0;
    return _cleanSnapshot !== JSON.stringify(graph);
  },

  markClean: () => set({ _cleanSnapshot: JSON.stringify(get().graph) }),
}));
