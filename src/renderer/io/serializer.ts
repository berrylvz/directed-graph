import type { DirectedGraph, GraphNode, GraphEdge } from '@shared/types';
import { CURRENT_FORMAT_VERSION, migrateToLatest } from './dgFormat';
import type { DgFile } from './dgFormat';

export function serialize(graph: DirectedGraph): string {
  const dgFile: DgFile = {
    version: CURRENT_FORMAT_VERSION,
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      x: n.x,
      y: n.y,
      width: n.width,
      height: n.height,
    })),
    edges: graph.edges.map((e) => ({
      id: e.id,
      source: e.sourceId,
      target: e.targetId,
      label: e.label,
    })),
  };

  return JSON.stringify(dgFile, null, 2);
}

export function deserialize(json: string): DirectedGraph {
  let data: any;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('文件格式错误：无法解析 JSON');
  }

  if (!data || typeof data !== 'object') {
    throw new Error('文件格式错误：无效的数据格式');
  }

  // Migrate
  const migrated = migrateToLatest(data as DgFile);

  // Validate
  if (!Array.isArray(migrated.nodes)) {
    throw new Error('文件格式错误：缺少 nodes 数组');
  }

  if (!Array.isArray(migrated.edges)) {
    throw new Error('文件格式错误：缺少 edges 数组');
  }

  const nodes: GraphNode[] = migrated.nodes.map((n: any) => {
    if (!n.id) throw new Error('文件格式错误：节点缺少 id');
    return {
      id: n.id,
      label: n.label || '',
      x: typeof n.x === 'number' ? n.x : 0,
      y: typeof n.y === 'number' ? n.y : 0,
      width: typeof n.width === 'number' ? n.width : 120,
      height: typeof n.height === 'number' ? n.height : 40,
    };
  });

  const edges: GraphEdge[] = migrated.edges.map((e: any) => {
    if (!e.id || !e.source || !e.target) {
      throw new Error('文件格式错误：边缺少必填字段 (id, source, target)');
    }
    return {
      id: e.id,
      sourceId: e.source,
      targetId: e.target,
      label: e.label || '',
    };
  });

  return { nodes, edges };
}
