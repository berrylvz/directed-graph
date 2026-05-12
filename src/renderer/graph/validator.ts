import type { DirectedGraph } from '@shared/types';

export interface TopologicalSortResult {
  hasCycle: boolean;
  levels: Map<string, number>;  // nodeId -> level (0-indexed)
  sortedNodes: string[];        // topological order
}

export function analyzeGraph(graph: DirectedGraph): TopologicalSortResult {
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  // Initialize
  for (const node of graph.nodes) {
    inDegree.set(node.id, 0);
    adjacency.set(node.id, []);
  }

  for (const edge of graph.edges) {
    const list = adjacency.get(edge.sourceId);
    if (list) list.push(edge.targetId);
    inDegree.set(edge.targetId, (inDegree.get(edge.targetId) || 0) + 1);
  }

  const queue: string[] = [];
  for (const [nodeId, degree] of inDegree) {
    if (degree === 0) queue.push(nodeId);
  }

  const levels = new Map<string, number>();
  const sortedNodes: string[] = [];

  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    sortedNodes.push(nodeId);

    const currentLevel = levels.get(nodeId) || 0;

    for (const neighbor of adjacency.get(nodeId) || []) {
      const newLevel = currentLevel + 1;
      const existingLevel = levels.get(neighbor) || 0;
      if (newLevel > existingLevel) {
        levels.set(neighbor, newLevel);
      }

      const degree = inDegree.get(neighbor) || 1;
      inDegree.set(neighbor, degree - 1);
      if (degree - 1 === 0) {
        queue.push(neighbor);
      }
    }
  }

  const hasCycle = sortedNodes.length < graph.nodes.length;

  // Assign level 0 to nodes that weren't leveled
  for (const node of graph.nodes) {
    if (!levels.has(node.id)) {
      levels.set(node.id, 0);
    }
  }

  return { hasCycle, levels, sortedNodes };
}

export function hasCycle(graph: DirectedGraph): boolean {
  return analyzeGraph(graph).hasCycle;
}
