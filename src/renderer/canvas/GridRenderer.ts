import { COLORS } from '@shared/constants';

const GRID_SIZE = 40;

export function drawGrid(ctx: CanvasRenderingContext2D, zoom: number, canvasWidth: number, canvasHeight: number) {
  if (zoom < 0.3) return;

  ctx.save();
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 0.5;

  const scaledGrid = GRID_SIZE * zoom;

  ctx.beginPath();
  for (let x = 0; x <= canvasWidth; x += scaledGrid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvasHeight);
  }
  for (let y = 0; y <= canvasHeight; y += scaledGrid) {
    ctx.moveTo(0, y);
    ctx.lineTo(canvasWidth, y);
  }
  ctx.stroke();
  ctx.restore();
}
