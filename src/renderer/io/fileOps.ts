import type { DirectedGraph } from '@shared/types';
import { serialize, deserialize } from './serializer';

declare global {
  interface Window {
    electronAPI: {
      showSaveDialog: (options?: any) => Promise<{ filePath: string | null }>;
      showOpenDialog: (options?: any) => Promise<{ filePath: string | null; content: string | null; error?: string }>;
      writeFile: (filePath: string, content: string) => Promise<{ success: boolean; error?: string }>;
      readFile: (filePath: string) => Promise<{ content: string | null; error?: string }>;
      getFileName: (filePath: string) => Promise<string>;
      setDirty: (dirty: boolean) => Promise<void>;
      onMenuAction: (callback: (action: string) => void) => void;
      removeMenuActionListener: () => void;
      onQueryClose: (callback: () => void) => void;
      removeQueryCloseListener: () => void;
      onDoSaveAndClose: (callback: () => void) => void;
      removeDoSaveAndCloseListener: () => void;
      doClose: () => void;
    };
  }
}

export async function saveGraph(graph: DirectedGraph): Promise<{ success: boolean; error?: string }> {
  if (graph.nodes.length === 0) {
    return { success: false, error: '图为空，无法保存' };
  }

  const { filePath } = await window.electronAPI.showSaveDialog();
  if (!filePath) return { success: false, error: '取消保存' };

  const content = serialize(graph);
  const result = await window.electronAPI.writeFile(filePath, content);

  if (result.success) {
    return { success: true };
  } else {
    return { success: false, error: result.error || '保存失败' };
  }
}

export async function openGraph(): Promise<{ success: boolean; graph?: DirectedGraph; error?: string; filePath?: string }> {
  const result = await window.electronAPI.showOpenDialog();

  if (!result.filePath || result.content === null) {
    if (result.error) return { success: false, error: result.error };
    return { success: false, error: '取消打开' };
  }

  try {
    const graph = deserialize(result.content);
    return { success: true, graph, filePath: result.filePath };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}

export function listenMenuActions(callback: (action: string) => void) {
  window.electronAPI.onMenuAction(callback);
}
