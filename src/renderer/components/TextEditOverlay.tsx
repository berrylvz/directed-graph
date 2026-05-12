import React, { useRef, useEffect, useCallback } from 'react';
import { useGraphStore } from '../store/graphStore';
import { useUiStore } from '../store/uiStore';
import { InteractionMode } from '@shared/types';
import { calculateNodeHeight, calculateNodeWidth } from '../canvas/NodeRenderer';

function getNodeSize(label: string, currentWidth: number): { width: number; height: number } {
  const offscreen = document.createElement('canvas');
  const ctx = offscreen.getContext('2d')!;
  const newWidth = calculateNodeWidth(ctx, label);
  // Use the larger of current width and calculated width
  const width = Math.max(currentWidth, newWidth);
  const height = calculateNodeHeight(ctx, label, width);
  return { width, height };
}

const TextEditOverlay: React.FC = () => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mode = useUiStore((s) => s.mode);
  const editingText = useUiStore((s) => s.editingText);
  const setEditingText = useUiStore((s) => s.setEditingText);
  const selection = useUiStore((s) => s.selection);
  const setMode = useUiStore((s) => s.setMode);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const updateNode = useGraphStore((s) => s.updateNode);
  const updateEdge = useGraphStore((s) => s.updateEdge);
  const graph = useGraphStore((s) => s.graph);

  useEffect(() => {
    if (mode === InteractionMode.EditingText) {
      const g = useGraphStore.getState().graph;
      const sel = useUiStore.getState().selection;
      let initialText = '';
      if (sel.type === 'node' && sel.id) {
        initialText = g.nodes.find(n => n.id === sel.id)?.label || '';
      } else if (sel.type === 'edge' && sel.id) {
        initialText = g.edges.find(e => e.id === sel.id)?.label || '';
      }
      setEditingText(initialText);
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [mode, setEditingText]);

  const confirmEdit = useCallback(() => {
    if (selection.type === 'node' && selection.id) {
      const node = graph.nodes.find((n) => n.id === selection.id);
      const label = editingText;
      if (node) {
        const { width, height } = getNodeSize(label, node.width);
        updateNode(selection.id, { label, width, height });
      } else {
        updateNode(selection.id, { label });
      }
    } else if (selection.type === 'edge' && selection.id) {
      updateEdge(selection.id, { label: editingText });
    }
    setMode(InteractionMode.None);
    clearSelection();
  }, [selection, editingText, graph, updateNode, updateEdge, setMode, clearSelection]);

  const cancelEdit = useCallback(() => {
    setMode(InteractionMode.None);
    clearSelection();
  }, [setMode, clearSelection]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }, [confirmEdit, cancelEdit]);

  if (mode !== InteractionMode.EditingText) return null;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      background: 'rgba(0,0,0,0.1)',
    }}>
      <textarea
        ref={textareaRef}
        value={editingText}
        onChange={(e) => setEditingText(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={confirmEdit}
        placeholder="输入文字..."
        rows={2}
        style={{
          width: 300,
          border: '2px solid #4a90d9',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 14,
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          outline: 'none',
          resize: 'none',
          background: '#fff',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}
      />
    </div>
  );
};

export default TextEditOverlay;
