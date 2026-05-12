export interface GraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
}

export interface DirectedGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export enum InteractionMode {
  None = 'none',
  DraggingNode = 'dragging-node',
  CreatingEdge = 'creating-edge',
  EditingText = 'editing-text',
  Panning = 'panning',
}

export interface Selection {
  type: 'node' | 'edge' | null;
  id: string | null;
}

export enum MenuAction {
  New = 'new',
  Open = 'open',
  Save = 'save',
  Format = 'format',
  Dagify = 'dagify',
}
