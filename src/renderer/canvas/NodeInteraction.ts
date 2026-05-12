import type { GraphNode, DirectedGraph } from '@shared/types';
import { snapPosition } from './SnapSystem';

export function prepareDragNode(
  nodeId: string,
  graph: DirectedGraph
): { node: GraphNode; snapshot: DirectedGraph } | null {
  const node = graph.nodes.find(n => n.id === nodeId);
  if (!node) return null;
  return { node, snapshot: JSON.parse(JSON.stringify(graph)) };
}

export function calculateMovePosition(
  worldX: number,
  worldY: number,
  node: GraphNode,
  otherNodes: GraphNode[]
): { x: number; y: number } {
  const proposedX = worldX - node.width / 2;
  const proposedY = worldY - node.height / 2;
  const snapped = snapPosition(
    { ...node, x: proposedX, y: proposedY },
    otherNodes
  );
  return snapped;
}
