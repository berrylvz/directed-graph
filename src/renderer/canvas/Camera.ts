import type { Camera } from '@shared/types';

export function applyCamera(ctx: CanvasRenderingContext2D, camera: Camera, canvasWidth: number, canvasHeight: number) {
  ctx.save();
  ctx.translate(canvasWidth / 2, canvasHeight / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(camera.x, camera.y);
}

export function restoreCamera(ctx: CanvasRenderingContext2D) {
  ctx.restore();
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: Camera,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  return {
    x: (screenX - canvasWidth / 2) / camera.zoom - camera.x,
    y: (screenY - canvasHeight / 2) / camera.zoom - camera.y,
  };
}
