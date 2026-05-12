export const CURRENT_FORMAT_VERSION = 1;

export interface DgFile {
  version: number;
  nodes: DgNode[];
  edges: DgEdge[];
}

interface DgNode {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DgEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export function migrateToLatest(data: DgFile): DgFile {
  let version = data.version || 0;

  while (version < CURRENT_FORMAT_VERSION) {
    switch (version) {
      case 0:
        // Future migration from v0 to v1
        version = 1;
        break;
      default:
        version = CURRENT_FORMAT_VERSION;
    }
  }

  return { ...data, version: CURRENT_FORMAT_VERSION };
}
