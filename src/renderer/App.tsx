import React, { useEffect, useCallback, useRef } from 'react';
import GraphCanvas from './components/GraphCanvas';
import Toast from './components/Toast';
import TextEditOverlay from './components/TextEditOverlay';
import { useGraphStore } from './store/graphStore';
import { useUiStore } from './store/uiStore';
import { useHistoryStore } from './store/historyStore';
import { saveGraph, openGraph, listenMenuActions } from './io/fileOps';
import { autoLayout } from './graph/layout';
import { dagify } from './graph/dagLayout';

const App: React.FC = () => {
  const replaceGraph = useGraphStore((s) => s.replaceGraph);
  const isEmpty = useGraphStore((s) => s.isEmpty);
  const isDirty = useGraphStore((s) => s.isDirty);
  const getGraphSnapshot = useGraphStore((s) => s.getGraphSnapshot);
  const graph = useGraphStore((s) => s.graph);
  const markClean = useGraphStore((s) => s.markClean);

  const showToast = useUiStore((s) => s.showToast);
  const fitToContent = useUiStore((s) => s.fitToContent);
  const pushSnapshot = useHistoryStore((s) => s.pushSnapshot);
  const undo = useHistoryStore((s) => s.undo);

  // Use refs for async ops to always get latest state
  const graphRef = useRef(graph);
  graphRef.current = graph;

  const doSave = useCallback(async (): Promise<boolean> => {
    const result = await saveGraph(graphRef.current);
    if (result.success) {
      markClean();
      showToast('保存成功');
      return true;
    } else if (result.error) {
      showToast(result.error);
    }
    return false;
  }, [markClean, showToast]);

  const doSaveBeforeAction = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    return window.confirm('当前画布有未保存的修改，是否保存？') && await doSave();
  }, [isDirty, doSave]);

  const handleNew = useCallback(async () => {
    if (isDirty()) {
      const shouldSave = window.confirm('当前画布有未保存的修改，是否保存？');
      if (shouldSave) {
        const saved = await doSave();
        if (!saved) return; // User cancelled save dialog
      }
    }
    replaceGraph({ nodes: [], edges: [] });
    useUiStore.getState().resetCamera();
    showToast('已新建画布');
  }, [isDirty, doSave, replaceGraph, showToast]);

  const handleOpen = useCallback(async () => {
    if (isDirty()) {
      const shouldSave = window.confirm('当前画布有未保存的修改，是否保存？');
      if (shouldSave) {
        const saved = await doSave();
        if (!saved) return;
      }
    }

    const result = await openGraph();
    if (result.success && result.graph) {
      pushSnapshot(getGraphSnapshot());
      replaceGraph(result.graph);
      setTimeout(() => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          fitToContent(result.graph!, rect.width, rect.height);
        }
      }, 0);
      showToast('文件打开成功');
    } else if (result.error && result.error !== '取消打开') {
      showToast(result.error);
    }
  }, [isDirty, doSave, openGraph, pushSnapshot, getGraphSnapshot, replaceGraph, fitToContent, showToast]);

  const handleSave = useCallback(async () => {
    await doSave();
  }, [doSave]);

  const handleFormat = useCallback(() => {
    if (isEmpty()) return;
    pushSnapshot(getGraphSnapshot());
    const layouted = autoLayout(graph);
    replaceGraph(layouted);
    setTimeout(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        fitToContent(layouted, rect.width, rect.height);
      }
    }, 0);
    showToast('格式化完成');
  }, [graph, isEmpty, pushSnapshot, getGraphSnapshot, replaceGraph, fitToContent, showToast]);

  const handleDagify = useCallback(() => {
    if (isEmpty()) return;
    const result = dagify(graph);
    if (result.success && result.graph) {
      pushSnapshot(getGraphSnapshot());
      replaceGraph(result.graph);
      setTimeout(() => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          fitToContent(result.graph!, rect.width, rect.height);
        }
      }, 0);
      showToast('DAG化完成');
    } else {
      showToast(result.message || 'DAG化失败');
    }
  }, [graph, isEmpty, pushSnapshot, getGraphSnapshot, replaceGraph, fitToContent, showToast]);

  const handleUndo = useCallback(() => {
    const snapshot = undo();
    if (snapshot) {
      replaceGraph(snapshot);
    }
  }, [undo, replaceGraph]);

  // Close handler — stable ref to avoid stale closure
  const isNowEmpty = useRef(true);
  const isNowDirty = useRef(false);
  isNowEmpty.current = graph.nodes.length === 0;
  isNowDirty.current = (() => {
    const store = useGraphStore.getState();
    if (store._cleanSnapshot === null) return store.graph.nodes.length > 0 || store.graph.edges.length > 0;
    return store._cleanSnapshot !== JSON.stringify(store.graph);
  })();

  // Listen for menu events — single registration with cleanup
  useEffect(() => {
    try {
      window.electronAPI.removeMenuActionListener(); // Clear any stale listeners
      listenMenuActions((action) => {
        switch (action) {
          case 'new': handleNew(); break;
          case 'open': handleOpen(); break;
          case 'save': handleSave(); break;
          case 'undo': handleUndo(); break;
          case 'format': handleFormat(); break;
          case 'dagify': handleDagify(); break;
        }
      });
      return () => {
        window.electronAPI.removeMenuActionListener();
      };
    } catch {
      // Running outside Electron
    }
  }, [handleNew, handleOpen, handleSave, handleUndo, handleFormat, handleDagify]);

  // Handle close query — single registration with cleanup
  useEffect(() => {
    try {
      window.electronAPI.removeQueryCloseListener(); // Clear any stale listeners
      window.electronAPI.onQueryClose(async () => {
        const currentGraph = useGraphStore.getState().graph;
        const empty = currentGraph.nodes.length === 0;
        const dirty = (() => {
          const store = useGraphStore.getState();
          if (store._cleanSnapshot === null) return currentGraph.nodes.length > 0 || currentGraph.edges.length > 0;
          return store._cleanSnapshot !== JSON.stringify(currentGraph);
        })();

        if (empty) {
          window.electronAPI.doClose();
          return;
        }

        if (!dirty) {
          window.electronAPI.doClose();
          return;
        }

        // Unsaved changes — ask user
        const shouldSave = window.confirm('当前画布有未保存的修改，是否保存？');
        if (shouldSave) {
          const result = await saveGraph(currentGraph);
          if (result.success) {
            useGraphStore.getState().markClean();
          }
          window.electronAPI.doClose();
        } else {
          window.electronAPI.doClose();
        }
      });
      return () => {
        window.electronAPI.removeQueryCloseListener();
      };
    } catch {
      // Running outside Electron
    }
  }, []); // Empty deps — register once, cleanup on unmount

  // Expose state for main-process close query
  useEffect(() => {
    (window as any).__electronGetState = () => {
      const store = useGraphStore.getState();
      const g = store.graph;
      const isEmpty = g.nodes.length === 0;
      const isDirty = (() => {
        if (store._cleanSnapshot === null) return g.nodes.length > 0 || g.edges.length > 0;
        return store._cleanSnapshot !== JSON.stringify(g);
      })();
      return { isEmpty, isDirty };
    };
    return () => {
      delete (window as any).__electronGetState;
    };
  }, []);

  // Handle save-and-close from main process
  useEffect(() => {
    try {
      window.electronAPI.onDoSaveAndClose(async () => {
        const currentGraph = useGraphStore.getState().graph;
        const result = await saveGraph(currentGraph);
        if (result.success) {
          useGraphStore.getState().markClean();
        }
        window.electronAPI.doClose();
      });
      return () => {
        window.electronAPI.removeDoSaveAndCloseListener();
      };
    } catch {
      // Running outside Electron
    }
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, position: 'relative', background: '#f0f0f0' }}>
        <GraphCanvas />
        <TextEditOverlay />
        <Toast />
      </div>
    </div>
  );
};

export default App;
