# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Directed Graph is a cross-platform desktop application for drawing directed graphs. It enables users to quickly create nodes connected by directed edges for brainstorming, instructional design, and project planning.

## Build & Development

- **Install**: `npm install`
- **Dev**: `npm run dev` (Vite dev server with Electron)
- **Build**: `npm run build` (production build for current platform)
- **Test**: `npm run test`
- **Single test**: `npm run test -- --grep "test name pattern"`
- **Lint**: `npm run lint`
- **Type check**: `npm run typecheck`

## Tech Stack

- **Desktop shell**: Electron (cross-platform: Windows, macOS, Linux)
- **UI framework**: React + TypeScript
- **Bundler**: Vite
- **Rendering**: HTML5 Canvas (via a library like Fabric.js, Konva.js, or custom) for graph rendering
- **State management**: Zustand or React Context for canvas state (nodes, edges, history)
- **File format**: JSON-based `.dg` files for save/load

## Architecture

```
src/
  main/           # Electron main process
  renderer/       # React app + Canvas rendering
    components/   # UI components (menus, toolbar, canvas)
    graph/        # Graph data structures and algorithms
    store/        # State management (undo stack, graph state)
    io/           # File save/load, serialization
  shared/         # Types shared between main and renderer
```

### Graph Data Model

- **Node**: id, label, x, y, width, height
- **Edge**: id, sourceId, targetId, label, controlPoints (Bezier)
- **Graph**: nodes[], edges[] (enforced as a directed graph)

### Key Systems

1. **Canvas Renderer** — Draws nodes (rounded rectangles with text), edges (Bezier curves with arrows), handles zoom/pan
2. **Interaction Layer** — Handles double-click (create node), Tab (create connected node), drag (move nodes/edges), right-click (delete), scroll wheel (zoom), right-drag (pan)
3. **Undo/Redo** — Command-pattern history stack for all mutating operations
4. **File I/O** — Serializes Graph to `.dg` JSON format; save/load/new with dirty-state tracking
5. **Layout Engine** — Auto-layout with consistent node widths; DAG layering (left-to-right topological sort)
6. **DAG Validator** — Cycle detection to enforce directed acyclic graphs

### Interaction Rules

- Double-click empty canvas area → create node at click position
- Tab on selected node → create connected child node
- Right-drag → pan canvas; scroll wheel → zoom
- Canvas pan bounded: at least one node must remain visible
- Backspace → delete selected node and all its edges
- Nodes must not overlap

## File Format (.dg)

```json
{
  "version": 1,
  "nodes": [{ "id": "n1", "label": "Hello", "x": 100, "y": 200, "width": 120 }],
  "edges": [{ "id": "e1", "source": "n1", "target": "n2", "label": "causes" }]
}
```

## Save Flow

Before saving, the app must verify the graph is a valid directed graph (no missing directionality issues). If invalid, prompt the user. On close, check for unsaved changes and prompt.
