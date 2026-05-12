import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useGraphStore } from '../store/graphStore';
import { useUiStore } from '../store/uiStore';
import { useHistoryStore } from '../store/historyStore';
import { InteractionMode } from '@shared/types';
import type { GraphNode } from '@shared/types';
import { render } from '../canvas/Renderer';
import { screenToWorld } from '../canvas/Camera';
import { hitTest, hitTestNode } from '../canvas/HitTest';
import { snapPosition } from '../canvas/SnapSystem';
import { CONNECTION_DOT_HIT_RADIUS } from '@shared/constants';

const EDGE_CREATION_THRESHOLD = 8;

/** Check if pointer is near the left or right edge of a node (edge creation zone) */
function isOnNodeEdge(worldX: number, worldY: number, node: GraphNode): boolean {
  const { x, y, width, height } = node;
  const t = EDGE_CREATION_THRESHOLD;
  const nearRight = Math.abs(worldX - (x + width)) < t && worldY >= y - t && worldY <= y + height + t;
  const nearLeft  = Math.abs(worldX - x) < t && worldY >= y - t && worldY <= y + height + t;
  return nearLeft || nearRight;
}

function findEdgeHover(
  worldX: number,
  worldY: number,
  nodes: GraphNode[]
): string | null {
  for (const node of nodes) {
    if (isOnNodeEdge(worldX, worldY, node)) return node.id;
  }
  return null;
}

function findDotHover(
  worldX: number,
  worldY: number,
  nodes: GraphNode[]
): { nodeId: string; side: 'left' | 'right' } | null {
  for (const node of nodes) {
    const dotY = node.y + node.height / 2;
    const r = CONNECTION_DOT_HIT_RADIUS;
    // Right dot
    const rightDotX = node.x + node.width;
    if (Math.abs(worldX - rightDotX) < r && Math.abs(worldY - dotY) < r) {
      return { nodeId: node.id, side: 'right' };
    }
    // Left dot
    const leftDotX = node.x;
    if (Math.abs(worldX - leftDotX) < r && Math.abs(worldY - dotY) < r) {
      return { nodeId: node.id, side: 'left' };
    }
  }
  return null;
}

const GraphCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const isPointerDown = useRef(false);
  const pointerDownPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

  const [hoverEdgeNode, setHoverEdgeNode] = useState<string | null>(null);
  const [hoverDotSide, setHoverDotSide] = useState<'left' | 'right' | null>(null);

  const graph = useGraphStore((s) => s.graph);
  const addNode = useGraphStore((s) => s.addNode);
  const moveNode = useGraphStore((s) => s.moveNode);
  const deleteNode = useGraphStore((s) => s.deleteNode);
  const addEdge = useGraphStore((s) => s.addEdge);
  const deleteEdge = useGraphStore((s) => s.deleteEdge);
  const getGraphSnapshot = useGraphStore((s) => s.getGraphSnapshot);

  const selection = useUiStore((s) => s.selection);
  const mode = useUiStore((s) => s.mode);
  const camera = useUiStore((s) => s.camera);
  const setSelection = useUiStore((s) => s.setSelection);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const setMode = useUiStore((s) => s.setMode);
  const updateCamera = useUiStore((s) => s.updateCamera);
  const dragOrigin = useUiStore((s) => s.dragOrigin);
  const setDragOrigin = useUiStore((s) => s.setDragOrigin);
  const dragCurrentPoint = useUiStore((s) => s.dragCurrentPoint);
  const setDragCurrentPoint = useUiStore((s) => s.setDragCurrentPoint);
  const showToast = useUiStore((s) => s.showToast);
  const hideToast = useUiStore((s) => s.hideToast);

  const pushSnapshot = useHistoryStore((s) => s.pushSnapshot);

  const getCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { width: 0, height: 0 };
    const rect = canvas.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }, []);

  // RAF render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const { width, height } = getCanvasSize();
    canvas.width = width * devicePixelRatio;
    canvas.height = height * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);

    const renderLoop = () => {
      const { width: w, height: h } = getCanvasSize();
      const { selection: sel } = useUiStore.getState();
      const selectedNodeId = sel.type === 'node' ? sel.id : null;
      const selectedEdgeId = sel.type === 'edge' ? sel.id : null;
      const currentGraph = useGraphStore.getState().graph;
      const currentCamera = useUiStore.getState().camera;
      const origin = useUiStore.getState().dragOrigin;
      const currentPt = useUiStore.getState().dragCurrentPoint;

      render(
        ctx, w, h,
        currentGraph, currentCamera,
        selectedNodeId, selectedEdgeId,
        origin && currentPt
          ? { sourceNode: currentGraph.nodes.find(n => n.id === origin.nodeId)!, currentPoint: currentPt }
          : null
      );
      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [getCanvasSize]);

  // Handle resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      const { width, height } = getCanvasSize();
      canvas.width = width * devicePixelRatio;
      canvas.height = height * devicePixelRatio;
    });
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, [getCanvasSize]);

  const getWorldPos = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const cam = useUiStore.getState().camera;
    return screenToWorld(clientX - rect.left, clientY - rect.top, cam, rect.width, rect.height);
  }, []);

  // ----- pointer handlers -----

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    isPointerDown.current = true;
    hasMoved.current = false;
    pointerDownPos.current = { x: e.clientX, y: e.clientY };

    if (e.button === 2) {
      setMode(InteractionMode.Panning);
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }

    const worldPos = getWorldPos(e.clientX, e.clientY);
    const hit = hitTest(worldPos, graph);

    if (!hit) {
      clearSelection();
      return;
    }

    if (hit.type === 'node') {
      setSelection({ type: 'node', id: hit.id });
      const node = graph.nodes.find(n => n.id === hit.id);
      // Only start edge creation if on left/right edge
      if (node && isOnNodeEdge(worldPos.x, worldPos.y, node)) {
        setDragOrigin({ nodeId: hit.id, x: worldPos.x, y: worldPos.y });
        setDragCurrentPoint({ x: worldPos.x, y: worldPos.y });
        setMode(InteractionMode.CreatingEdge);
      }
    } else if (hit.type === 'edge') {
      setSelection({ type: 'edge', id: hit.id });
    }
  }, [graph, getWorldPos, clearSelection, setSelection, setMode, setDragOrigin, setDragCurrentPoint]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    // Update cursor hints
    if (!isPointerDown.current) {
      const worldPos = getWorldPos(e.clientX, e.clientY);
      // Check dot hover first (higher priority)
      const dotHit = findDotHover(worldPos, worldPos, graph.nodes);
      if (dotHit) {
        setHoverDotSide(dotHit.side);
        setHoverEdgeNode(dotHit.nodeId);
      } else {
        setHoverDotSide(null);
        const hovered = findEdgeHover(worldPos, worldPos, graph.nodes);
        setHoverEdgeNode(hovered);
      }
    }

    if (!isPointerDown.current) return;
    const currentMode = useUiStore.getState().mode;

    const dx = e.clientX - pointerDownPos.current.x;
    const dy = e.clientY - pointerDownPos.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved.current = true;

    if (currentMode === InteractionMode.Panning) {
      pointerDownPos.current = { x: e.clientX, y: e.clientY };
      updateCamera({
        x: camera.x + dx / camera.zoom,
        y: camera.y + dy / camera.zoom,
      });
      return;
    }

    if (currentMode === InteractionMode.CreatingEdge) {
      const worldPos = getWorldPos(e.clientX, e.clientY);
      setDragCurrentPoint({ x: worldPos.x, y: worldPos.y });
      return;
    }

    if (currentMode === InteractionMode.None && hasMoved.current && selection.type === 'node') {
      setMode(InteractionMode.DraggingNode);
      pushSnapshot(getGraphSnapshot());
      return;
    }

    if (currentMode === InteractionMode.DraggingNode && selection.type === 'node' && selection.id) {
      const worldPos = getWorldPos(e.clientX, e.clientY);
      const node = graph.nodes.find(n => n.id === selection.id);
      if (!node) return;
      const otherNodes = graph.nodes.filter(n => n.id !== selection.id);
      const snapped = snapPosition(
        { ...node, x: worldPos.x - node.width / 2, y: worldPos.y - node.height / 2 },
        otherNodes
      );
      moveNode(selection.id, snapped.x, snapped.y);
    }
  }, [camera, selection, graph, getWorldPos, updateCamera, setMode, moveNode, pushSnapshot, getGraphSnapshot, setDragCurrentPoint]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    const currentMode = useUiStore.getState().mode;

    if (currentMode === InteractionMode.CreatingEdge) {
      const origin = useUiStore.getState().dragOrigin;
      if (origin) {
        const worldPos = getWorldPos(e.clientX, e.clientY);
        for (const node of graph.nodes) {
          if (node.id === origin.nodeId) continue;
          if (hitTestNode(worldPos, node)) {
            const edgeId = crypto.randomUUID();
            pushSnapshot(getGraphSnapshot());
            addEdge({ id: edgeId, sourceId: origin.nodeId, targetId: node.id, label: '' });
            break;
          }
        }
      }
      setDragOrigin(null);
      setDragCurrentPoint(null);
      setMode(InteractionMode.None);
    }

    if (currentMode === InteractionMode.DraggingNode) setMode(InteractionMode.None);
    if (currentMode === InteractionMode.Panning) setMode(InteractionMode.None);

    isPointerDown.current = false;
  }, [graph, getWorldPos, addEdge, pushSnapshot, getGraphSnapshot, setDragOrigin, setDragCurrentPoint, setMode]);

  const handlePointerLeave = useCallback(() => {
    setHoverEdgeNode(null);
    setHoverDotSide(null);
  }, []);

  // ----- wheel / zoom -----

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    const newZoom = Math.max(0.1, Math.min(5, camera.zoom * (1 + delta)));
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const worldX = (mx - rect.width / 2) / camera.zoom - camera.x;
    const worldY = (my - rect.height / 2) / camera.zoom - camera.y;
    const newX = (mx - rect.width / 2) / newZoom - worldX;
    const newY = (my - rect.height / 2) / newZoom - worldY;
    updateCamera({ zoom: newZoom, x: newX, y: newY });
  }, [camera, updateCamera]);

  // ----- double click -----

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    const worldPos = getWorldPos(e.clientX, e.clientY);
    const hit = hitTest(worldPos, graph);

    if (!hit) {
      // Create node at click position
      const id = crypto.randomUUID();
      const node: GraphNode = {
        id, label: '',
        x: worldPos.x - 60, y: worldPos.y - 20,
        width: 120, height: 40,
      };
      addNode(node);
      setSelection({ type: 'node', id });
      setMode(InteractionMode.EditingText);
      showToast('输入文字后按 Enter 确认');
    } else if (hit.type === 'node') {
      // Double-click node → edit its label
      setSelection({ type: 'node', id: hit.id });
      setMode(InteractionMode.EditingText);
      showToast('输入文字后按 Enter 确认');
    } else if (hit.type === 'edge') {
      // Double-click edge → edit its label
      setSelection({ type: 'edge', id: hit.id });
      setMode(InteractionMode.EditingText);
      showToast('输入文字后按 Enter 确认');
    }
  }, [graph, getWorldPos, addNode, setSelection, setMode, showToast]);

  // ----- keyboard -----

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (mode === InteractionMode.EditingText) {
      if (e.key === 'Escape') {
        setMode(InteractionMode.None);
        clearSelection();
        hideToast();
      }
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      if (selection.type === 'node' && selection.id) {
        pushSnapshot(getGraphSnapshot());
        deleteNode(selection.id);
        clearSelection();
      } else if (selection.type === 'edge' && selection.id) {
        pushSnapshot(getGraphSnapshot());
        deleteEdge(selection.id);
        clearSelection();
      }
      return;
    }

    if (e.key === 'Tab' && selection.type === 'node') {
      e.preventDefault();
      const sourceNode = graph.nodes.find(n => n.id === selection.id);
      if (!sourceNode) return;
      const newId = crypto.randomUUID();
      const newNode: GraphNode = {
        id: newId, label: '',
        x: sourceNode.x + sourceNode.width + 80,
        y: sourceNode.y,
        width: 120, height: 40,
      };
      const edgeId = crypto.randomUUID();
      addNode(newNode);
      addEdge({ id: edgeId, sourceId: selection.id!, targetId: newId, label: '' });
      setSelection({ type: 'node', id: newId });
      setMode(InteractionMode.EditingText);
      showToast('输入文字后按 Enter 确认');
    }

    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const snapshot = useHistoryStore.getState().undo();
      if (snapshot) useGraphStore.getState().replaceGraph(snapshot);
    }
  }, [mode, selection, graph, pushSnapshot, getGraphSnapshot, deleteNode, deleteEdge, clearSelection, addNode, addEdge, setSelection, setMode, showToast, hideToast]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ----- right-click menu -----

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const worldPos = getWorldPos(e.clientX, e.clientY);
    const hit = hitTest(worldPos, graph);
    if (hit?.type === 'node') {
      setSelection({ type: 'node', id: hit.id });
      if (window.confirm('删除该节点及其所有关联边？')) {
        pushSnapshot(getGraphSnapshot());
        deleteNode(hit.id);
        clearSelection();
      }
    } else if (hit?.type === 'edge') {
      setSelection({ type: 'edge', id: hit.id });
      if (window.confirm('删除该边？')) {
        pushSnapshot(getGraphSnapshot());
        deleteEdge(hit.id);
        clearSelection();
      }
    }
  }, [graph, getWorldPos, setSelection, pushSnapshot, getGraphSnapshot, deleteNode, deleteEdge, clearSelection]);

  // ----- cursor -----

  const cursor =
    mode === InteractionMode.Panning ? 'grabbing' :
    mode === InteractionMode.CreatingEdge ? 'crosshair' :
    hoverDotSide === 'right' ? 'crosshair' :
    hoverEdgeNode ? 'ew-resize' :
    'default';

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', cursor }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { isPointerDown.current = false; setMode(InteractionMode.None); }}
      onPointerLeave={handlePointerLeave}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      onContextMenu={handleContextMenu}
      tabIndex={0}
    />
  );
};

export default GraphCanvas;
