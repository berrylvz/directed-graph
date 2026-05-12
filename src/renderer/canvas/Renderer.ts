import type { DirectedGraph, Camera } from '@shared/types';
import { COLORS } from '@shared/constants';
import { applyCamera, restoreCamera } from './Camera';
import { drawGrid } from './GridRenderer';
import { drawNode } from './NodeRenderer';
import { drawEdge, getEdgeEndpoints } from './EdgeRenderer';
import type { GraphNode } from '@shared/types';

export function render(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  graph: DirectedGraph,
  camera: Camera,
  selectedNodeId: string | null,
  selectedEdgeId: string | null,
  tempEdge: { sourceNode: GraphNode; currentPoint: { x: number; y: number } } | null
) {
  // Clear
  ctx.fillStyle = COLORS.canvasBackground;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Grid (in screen space)
  drawGrid(ctx, camera.zoom, canvasWidth, canvasHeight);

  // World space drawing
  applyCamera(ctx, camera, canvasWidth, canvasHeight);

  const nodesMap = new Map(graph.nodes.map((n) => [n.id, n]));

  // Edges
  for (const edge of graph.edges) {
    const endpoints = getEdgeEndpoints(edge, nodesMap);
    if (endpoints) {
      drawEdge(ctx, edge, endpoints, edge.id === selectedEdgeId, nodesMap);
    }
  }

  // Temporary edge being dragged
  if (tempEdge) {
    drawTempEdge(ctx, tempEdge.sourceNode, tempEdge.currentPoint);
  }

  // Nodes
  for (const node of graph.nodes) {
    drawNode(ctx, node, node.id === selectedNodeId);
  }

  restoreCamera(ctx);
}

function drawTempEdge(
  ctx: CanvasRenderingContext2D,
  sourceNode: GraphNode,
  currentPoint: { x: number; y: number }
) {
  ctx.save();
  ctx.strokeStyle = COLORS.tempEdge;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);

  // Start from left or right edge center depending on drag direction
  const nodeCenterX = sourceNode.x + sourceNode.width / 2;
  const sx = currentPoint.x >= nodeCenterX
    ? sourceNode.x + sourceNode.width   // right edge
    : sourceNode.x;                      // left edge
  const sy = sourceNode.y + sourceNode.height / 2;
  const dx = currentPoint.x - sx;
  const dy = currentPoint.y - sy;

  const cp1x = sx + dx * 0.4;
  const cp1y = sy;

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.bezierCurveTo(cp1x, cp1y, currentPoint.x, currentPoint.y, currentPoint.x, currentPoint.y);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.tempEdge;
  ctx.beginPath();
  ctx.arc(currentPoint.x, currentPoint.y, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
