import type { Selection } from '@shared/types';

export function getSelectionOnPointerDown(
  hitResult: { type: 'node' | 'edge' | null; id: string | null } | null
): Selection {
  if (hitResult) {
    return { type: hitResult.type as 'node' | 'edge', id: hitResult.id };
  }
  return { type: null, id: null };
}
