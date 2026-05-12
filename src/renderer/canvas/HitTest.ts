import type { GraphNode, GraphEdge, DirectedGraph } from '@shared/types';
import { EDGE_HIT_THRESHOLD } from '@shared/constants';

export function hitTestNode(point: { x: number; y: number }, node: GraphNode): boolean {
  return (
    point.x >= node.x &&
    point.x <= node.x + node.width &&
    point.y >= node.y &&
    point.y <= node.y + node.height
  );
}

export function hitTestEdge(
  point: { x: number; y: number },
  edge: GraphEdge,
  nodes: Map<string, GraphNode>
): boolean {
  const source = nodes.get(edge.sourceId);
  const target = nodes.get(edge.targetId);
  if (!source || !target) return false;

  const scx = source.x + source.width / 2;
  const scy = source.y + source.height / 2;
  const tcx = target.x + target.width / 2;
  const tcy = target.y + target.height / 2;

  const dx = tcx - scx;
  const dy = tcy - scy;
  const cp1x = scx + dx * 0.4;
  const cp1y = scy;
  const cp2x = tcx - dx * 0.4;
  const cp2y = tcy;

  // Sample points along the Bezier curve
  const steps = 20;
  let minDist = Infinity;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const px = u * u * u * scx + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * tcx;
    const py = u * u * u * scy + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * tcy;
    const dist = Math.sqrt((point.x - px) ** 2 + (point.y - py) ** 2);
    minDist = Math.min(minDist, dist);
  }

  return minDist <= EDGE_HIT_THRESHOLD;
}

export function hitTest(
  point: { x: number; y: number },
  graph: DirectedGraph
): { type: 'node'; id: string } | { type: 'edge'; id: string } | null {
  const nodesMap = new Map(graph.nodes.map((n) => [n.id, n]));

  // Test nodes first (they're on top)
  for (const node of graph.nodes) {
    if (hitTestNode(point, node)) {
      return { type: 'node', id: node.id };
    }
  }

  // Then edges
  for (const edge of graph.edges) {
    if (hitTestEdge(point, edge, nodesMap)) {
      return { type: 'edge', id: edge.id };
    }
  }

  return null;
}
