import type { DirectedGraph } from '@shared/types';
import { hasCycle } from './validator';
import { autoLayout } from './layout';

export function dagify(graph: DirectedGraph): {
  success: boolean;
  graph?: DirectedGraph;
  message?: string;
} {
  if (hasCycle(graph)) {
    return { success: false, message: '图中存在环，无法DAG化' };
  }

  if (graph.nodes.length === 0) {
    return { success: false, message: '图为空' };
  }

  // Find max width among all nodes
  let maxWidth = 0;
  for (const node of graph.nodes) {
    if (node.width > maxWidth) maxWidth = node.width;
  }
  if (maxWidth < 120) maxWidth = 120;

  // Auto layout with uniform width
  const layouted = autoLayout(graph, {
    nodeWidth: maxWidth,
  });

  return { success: true, graph: layouted };
}
