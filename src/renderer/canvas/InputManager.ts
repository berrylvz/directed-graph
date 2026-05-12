// InputManager provides helper types and constants for event handling.
// Actual event dispatch is managed by GraphCanvas.

export enum PointerAction {
  None = 'none',
  Select = 'select',
  DragNode = 'drag-node',
  CreateEdge = 'create-edge',
  Pan = 'pan',
}

export function getPointerAction(
  button: number,
  hitResult: { type: 'node' | 'edge' | null; id: string | null } | null
): PointerAction {
  if (button === 2) return PointerAction.Pan;
  if (button !== 0) return PointerAction.None;
  if (hitResult?.type === 'node') return PointerAction.Select;
  return PointerAction.None;
}
