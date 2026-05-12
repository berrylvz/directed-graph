import type { Camera, DirectedGraph } from '@shared/types';
import { ZOOM_MIN, ZOOM_MAX } from '@shared/constants';

export interface PanBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function calculatePanBounds(graph: DirectedGraph, canvasWidth: number, canvasHeight: number, zoom: number): PanBounds {
  if (graph.nodes.length === 0) {
    return { minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity };
  }

  const xs = graph.nodes.map(n => [n.x, n.x + n.width]).flat();
  const ys = graph.nodes.map(n => [n.y, n.y + n.height]).flat();
  const minNodeX = Math.min(...xs);
  const maxNodeX = Math.max(...xs);
  const minNodeY = Math.min(...ys);
  const maxNodeY = Math.max(...ys);

  const viewW = canvasWidth / zoom;
  const viewH = canvasHeight / zoom;

  return {
    minX: -(maxNodeX + viewW / 2),
    maxX: -(minNodeX - viewW / 2),
    minY: -(maxNodeY + viewH / 2),
    maxY: -(minNodeY - viewH / 2),
  };
}

export function clampCamera(camera: Camera, bounds: PanBounds): Camera {
  if (bounds.minX === -Infinity) return camera;
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, camera.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, camera.y)),
    zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, camera.zoom)),
  };
}
