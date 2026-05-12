import { describe, it, expect } from 'vitest';
import { hasCycle, analyzeGraph } from '../validator';
import { autoLayout } from '../layout';
import { dagify } from '../dagLayout';
import { serialize, deserialize } from '../../io/serializer';
import type { DirectedGraph, GraphNode, GraphEdge } from '@shared/types';

function makeNode(id: string, x = 0, y = 0): GraphNode {
  return { id, label: id, x, y, width: 120, height: 40 };
}

function makeEdge(id: string, source: string, target: string): GraphEdge {
  return { id, sourceId: source, targetId: target, label: '' };
}

describe('validator', () => {
  it('detects no cycle in DAG', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b'), makeNode('c')],
      edges: [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')],
    };
    expect(hasCycle(graph)).toBe(false);
  });

  it('detects cycle', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b'), makeNode('c')],
      edges: [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c'), makeEdge('e3', 'c', 'a')],
    };
    expect(hasCycle(graph)).toBe(true);
  });

  it('returns topological order for DAG', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b'), makeNode('c')],
      edges: [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')],
    };
    const result = analyzeGraph(graph);
    expect(result.hasCycle).toBe(false);
    expect(result.sortedNodes).toEqual(['a', 'b', 'c']);
  });
});

describe('serializer', () => {
  it('round-trips a graph', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('n1', 100, 200)],
      edges: [],
    };
    const json = serialize(graph);
    const parsed = deserialize(json);
    expect(parsed.nodes).toHaveLength(1);
    expect(parsed.nodes[0].id).toBe('n1');
    expect(parsed.nodes[0].x).toBe(100);
  });

  it('throws on invalid JSON', () => {
    expect(() => deserialize('not json')).toThrow();
  });

  it('throws on missing nodes', () => {
    expect(() => deserialize('{"version":1,"edges":[]}')).toThrow();
  });
});

describe('autoLayout', () => {
  it('positions nodes in levels', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b'), makeNode('c')],
      edges: [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')],
    };
    const result = autoLayout(graph);
    expect(result.nodes[0].x).toBeDefined();
    expect(result.nodes[1].x).toBeGreaterThan(result.nodes[0].x);
  });
});

describe('dagify', () => {
  it('rejects cyclic graphs', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b')],
      edges: [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'a')],
    };
    const result = dagify(graph);
    expect(result.success).toBe(false);
    expect(result.message).toContain('环');
  });

  it('accepts DAG', () => {
    const graph: DirectedGraph = {
      nodes: [makeNode('a'), makeNode('b')],
      edges: [makeEdge('e1', 'a', 'b')],
    };
    const result = dagify(graph);
    expect(result.success).toBe(true);
  });
});
