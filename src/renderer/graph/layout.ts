import type { DirectedGraph } from '@shared/types';
import { DEFAULT_NODE_WIDTH, DEFAULT_NODE_HEIGHT, HORIZONTAL_GAP, VERTICAL_GAP } from '@shared/constants';
import { analyzeGraph } from './validator';

export interface LayoutOptions {
  nodeWidth?: number;
  nodeHeight?: number;
  horizontalGap?: number;
  verticalGap?: number;
  uniformWidth?: boolean;
}

export function autoLayout(graph: DirectedGraph, options: LayoutOptions = {}): DirectedGraph {
  const nodeWidth = options.nodeWidth || DEFAULT_NODE_WIDTH;
  const nodeHeight = options.nodeHeight || DEFAULT_NODE_HEIGHT;
  const hGap = options.horizontalGap || HORIZONTAL_GAP;
  const vGap = options.verticalGap || VERTICAL_GAP;

  if (graph.nodes.length === 0) return graph;

  const { levels, hasCycle } = analyzeGraph(graph);

  // Group nodes by level
  const levelGroups = new Map<number, string[]>();
  for (const node of graph.nodes) {
    const level = levels.get(node.id) || 0;
    const group = levelGroups.get(level) || [];
    group.push(node.id);
    levelGroups.set(level, group);
  }

  // Sort levels numerically
  const sortedLevels = Array.from(levelGroups.keys()).sort((a, b) => a - b);

  // Minimize crossings using barycenter heuristic (upward pass)
  if (!hasCycle) {
    for (let i = 1; i < sortedLevels.length; i++) {
      const level = sortedLevels[i];
      const nodeIds = levelGroups.get(level)!;

      const barycenters = nodeIds.map((nodeId) => {
        let sum = 0;
        let count = 0;
        for (const edge of graph.edges) {
          if (edge.targetId === nodeId) {
            const sourceLevel = levels.get(edge.sourceId) || 0;
            const sourceNodes = levelGroups.get(sourceLevel) || [];
            const sourceIndex = sourceNodes.indexOf(edge.sourceId);
            if (sourceIndex >= 0) {
              sum += sourceIndex;
              count++;
            }
          }
        }
        return { nodeId, barycenter: count > 0 ? sum / count : 0 };
      });

      barycenters.sort((a, b) => a.barycenter - b.barycenter);
      levelGroups.set(level, barycenters.map((b) => b.nodeId));
    }
  }

  // Assign positions: left-to-right by level, top-to-bottom within level
  const updatedNodes = graph.nodes.map((node) => {
    const level = levels.get(node.id) || 0;
    const nodesInLevel = levelGroups.get(level) || [];
    const indexInLevel = nodesInLevel.indexOf(node.id);

    // X: based on level (left to right)
    const x = level * (nodeWidth + hGap);

    // Y: centered within the level
    const totalLevelHeight = nodesInLevel.length * nodeHeight + (nodesInLevel.length - 1) * vGap;
    const startY = -totalLevelHeight / 2 + nodeHeight / 2;
    const y = startY + indexInLevel * (nodeHeight + vGap);

    return { ...node, x: Math.round(x), y: Math.round(y) };
  });

  // Recenter: shift all nodes so the graph is centered at origin
  if (updatedNodes.length > 0) {
    const minX = Math.min(...updatedNodes.map((n) => n.x));
    const maxX = Math.max(...updatedNodes.map((n) => n.x + n.width));
    const centerX = (minX + maxX) / 2;
    const minY = Math.min(...updatedNodes.map((n) => n.y));
    const maxY = Math.max(...updatedNodes.map((n) => n.y + n.height));
    const centerY = (minY + maxY) / 2;

    for (const node of updatedNodes) {
      node.x = Math.round(node.x - centerX);
      node.y = Math.round(node.y - centerY);
    }
  }

  return { nodes: updatedNodes, edges: graph.edges };
}
