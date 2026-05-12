import type { GraphNode, GraphEdge } from '@shared/types';
import { COLORS, BEZIER_OFFSET, NODE_FONT_SIZE } from '@shared/constants';

interface EdgeEndpoints {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  cp1x: number;
  cp1y: number;
  cp2x: number;
  cp2y: number;
}

export function getEdgeEndpoints(
  edge: GraphEdge,
  nodesMap: Map<string, GraphNode>
): EdgeEndpoints | null {
  const source = nodesMap.get(edge.sourceId);
  const target = nodesMap.get(edge.targetId);
  if (!source || !target) return null;

  const scx = source.x + source.width / 2;
  const scy = source.y + source.height / 2;
  const tcx = target.x + target.width / 2;
  const tcy = target.y + target.height / 2;

  const dx = tcx - scx;
  const dy = tcy - scy;
  const offset = Math.max(Math.abs(dx), Math.abs(dy)) * BEZIER_OFFSET;

  return {
    sx: scx, sy: scy,
    tx: tcx, ty: tcy,
    cp1x: scx + dx * BEZIER_OFFSET,
    cp1y: scy,
    cp2x: tcx - dx * BEZIER_OFFSET,
    cp2y: tcy,
  };
}

export function drawEdge(
  ctx: CanvasRenderingContext2D,
  edge: GraphEdge,
  endpoints: EdgeEndpoints,
  selected: boolean,
  nodesMap: Map<string, GraphNode>
) {
  ctx.save();

  const { sx, sy, tx, ty, cp1x, cp1y, cp2x, cp2y } = endpoints;

  const source = nodesMap.get(edge.sourceId);
  const target = nodesMap.get(edge.targetId);
  if (!source || !target) { ctx.restore(); return; }

  // Calculate intersection with each node's border using its own dimensions
  const sourceStart = getBorderPoint(sx, sy, cp1x, cp1y, source.width / 2 + 4, source.height / 2 + 4);
  const targetEnd = getBorderPoint(tx, ty, cp2x, cp2y, target.width / 2 + 4, target.height / 2 + 4);

  ctx.strokeStyle = selected ? COLORS.edgeSelected : COLORS.edgeLine;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(sourceStart.x, sourceStart.y);
  ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, targetEnd.x, targetEnd.y);
  ctx.stroke();

  // Arrow
  drawArrow(ctx, targetEnd.x, targetEnd.y, cp2x, cp2y, selected);

  // Label
  if (edge.label) {
    const midT = 0.5;
    const labelX = bezierPoint(cp1x, cp2x, sx, tx, midT);
    const labelY = bezierPoint(cp1y, cp2y, sy, ty, midT);

    ctx.fillStyle = COLORS.edgeLabel;
    ctx.font = `${NODE_FONT_SIZE - 2}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    // Background for label
    const metrics = ctx.measureText(edge.label);
    const pad = 4;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(labelX - metrics.width / 2 - pad, labelY - NODE_FONT_SIZE - pad, metrics.width + pad * 2, NODE_FONT_SIZE + pad * 2);

    ctx.fillStyle = COLORS.edgeLabel;
    ctx.fillText(edge.label, labelX, labelY);
  }

  ctx.restore();
}

function getBorderPoint(
  cx: number,
  cy: number,
  tx: number,
  ty: number,
  halfW: number,
  halfH: number
): { x: number; y: number } {
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };

  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  let scale: number;
  if (absDx * halfH > absDy * halfW) {
    scale = halfW / absDx;
  } else {
    scale = halfH / absDy;
  }

  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
  };
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  fromX: number,
  fromY: number,
  selected: boolean
) {
  const angle = Math.atan2(tipY - fromY, tipX - fromX);
  const arrowSize = 10;

  ctx.fillStyle = selected ? COLORS.edgeSelected : COLORS.edgeArrow;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(
    tipX - arrowSize * Math.cos(angle - Math.PI / 6),
    tipY - arrowSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    tipX - arrowSize * Math.cos(angle + Math.PI / 6),
    tipY - arrowSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

function bezierPoint(p1: number, p2: number, p0: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}
