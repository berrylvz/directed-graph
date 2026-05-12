import type { DirectedGraph, GraphNode } from '@shared/types';
import { hitTestNode } from './HitTest';

export function startEdgeCreation(
  nodeId: string,
  worldX: number,
  worldY: number
): { nodeId: string; x: number; y: number } {
  return { nodeId, x: worldX, y: worldY };
}

export function completeEdgeCreation(
  sourceNodeId: string,
  currentPoint: { x: number; y: number },
  graph: DirectedGraph
): { sourceId: string; targetId: string } | null {
  for (const node of graph.nodes) {
    if (node.id === sourceNodeId) continue;
    if (hitTestNode(currentPoint, node)) {
      return { sourceId: sourceNodeId, targetId: node.id };
    }
  }
  return null;
}
