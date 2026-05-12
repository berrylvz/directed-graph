import type { GraphNode } from '@shared/types';
import { COLORS, NODE_BORDER_RADIUS, NODE_FONT_SIZE, NODE_PADDING, CONNECTION_DOT_RADIUS } from '@shared/constants';

export function drawNode(ctx: CanvasRenderingContext2D, node: GraphNode, selected: boolean) {
  ctx.save();

  // Shadow
  ctx.shadowColor = 'rgba(0,0,0,0.1)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  // Fill
  ctx.fillStyle = COLORS.nodeFill;
  roundRect(ctx, node.x, node.y, node.width, node.height, NODE_BORDER_RADIUS);
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // Border
  ctx.strokeStyle = selected ? COLORS.nodeSelectedBorder : COLORS.nodeBorder;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  roundRect(ctx, node.x, node.y, node.width, node.height, NODE_BORDER_RADIUS);
  ctx.stroke();

  // Connection dots at left and right edge centers
  const dotY = node.y + node.height / 2;
  ctx.shadowColor = 'transparent';
  // Left dot
  ctx.beginPath();
  ctx.arc(node.x, dotY, CONNECTION_DOT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = COLORS.nodeBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Right dot
  ctx.beginPath();
  ctx.arc(node.x + node.width, dotY, CONNECTION_DOT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = COLORS.nodeBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Text
  ctx.fillStyle = COLORS.nodeText;
  ctx.font = `${NODE_FONT_SIZE}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const textX = node.x + node.width / 2;
  const textY = node.y + node.height / 2;

  // Word wrap inside node
  const maxTextWidth = node.width - NODE_PADDING * 2;
  const lines = wrapText(ctx, node.label, maxTextWidth);

  const lineHeight = NODE_FONT_SIZE * 1.3;
  const totalHeight = lines.length * lineHeight;
  const startY = textY - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, textX, startY + i * lineHeight);
  });

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [''];
  const lines: string[] = [];
  let current = '';

  for (const char of text) {
    const test = current + char;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = char;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length === 0 ? [''] : lines;
}

export function calculateNodeWidth(ctx: CanvasRenderingContext2D, label: string): number {
  if (!label) return 120;
  ctx.font = `${NODE_FONT_SIZE}px -apple-system, BlinkMacSystemFont, sans-serif`;
  const textWidth = ctx.measureText(label).width;
  return Math.max(60, Math.min(300, textWidth + NODE_PADDING * 2 + 20));
}

export function calculateNodeHeight(ctx: CanvasRenderingContext2D, label: string, width: number): number {
  if (!label) return 40;
  ctx.font = `${NODE_FONT_SIZE}px -apple-system, BlinkMacSystemFont, sans-serif`;
  const maxTextWidth = width - NODE_PADDING * 2;
  const lines = wrapText(ctx, label, maxTextWidth);
  const lineHeight = NODE_FONT_SIZE * 1.3;
  return Math.max(40, lines.length * lineHeight + NODE_PADDING * 2);
}
