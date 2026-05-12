import type { GraphNode } from '@shared/types';
import { SNAP_THRESHOLD } from '@shared/constants';

interface SnapResult {
  x: number;
  y: number;
  snappedX: boolean;
  snappedY: boolean;
}

export function snapPosition(
  draggingNode: GraphNode,
  otherNodes: GraphNode[]
): SnapResult {
  let snappedX = false;
  let snappedY = false;
  let { x, y } = draggingNode;

  const cx = x + draggingNode.width / 2;
  const cy = y + draggingNode.height / 2;
  const hw = draggingNode.width / 2;
  const hh = draggingNode.height / 2;

  for (const other of otherNodes) {
    if (other.id === draggingNode.id) continue;

    const ocx = other.x + other.width / 2;
    const ocy = other.y + other.height / 2;
    const ohw = other.width / 2;
    const ohh = other.height / 2;

    // Vertical snap (X alignment)
    // Left edges
    if (Math.abs(x - other.x) < SNAP_THRESHOLD) {
      x = other.x;
      snappedX = true;
    }
    // Right edges
    if (Math.abs(x + draggingNode.width - (other.x + other.width)) < SNAP_THRESHOLD && !snappedX) {
      x = other.x + other.width - draggingNode.width;
      snappedX = true;
    }
    // Center X
    if (Math.abs(cx - ocx) < SNAP_THRESHOLD && !snappedX) {
      x = ocx - hw;
      snappedX = true;
    }

    // Horizontal snap (Y alignment)
    // Top edges
    if (Math.abs(y - other.y) < SNAP_THRESHOLD) {
      y = other.y;
      snappedY = true;
    }
    // Bottom edges
    if (Math.abs(y + draggingNode.height - (other.y + other.height)) < SNAP_THRESHOLD && !snappedY) {
      y = other.y + other.height - draggingNode.height;
      snappedY = true;
    }
    // Center Y
    if (Math.abs(cy - ocy) < SNAP_THRESHOLD && !snappedY) {
      y = ocy - hh;
      snappedY = true;
    }
  }

  return { x, y, snappedX, snappedY };
}
