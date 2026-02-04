# Branch Canvas

A canvas-based chat interface where each message is a draggable node. Branch from any assistant message to explore different conversation paths.

## Features

- Dark canvas with draggable message nodes
- Chat with Claude via CLIProxyAPI
- Branch from any assistant response to explore alternatives
- Each branch maintains independent conversation context
- Auto-layout with tree structure (left-to-right flow)
- Minimap for navigation
- localStorage persistence across page refreshes
- Clear canvas with confirmation

## Setup

```bash
npm install
npm run dev
```

Requires CLIProxyAPI running at `http://localhost:8317`.

## Usage

1. Type a message in the input bar at the bottom
2. Messages appear as nodes on the canvas
3. Click any node to select it (highlighted with blue border)
4. Click "Branch" on any assistant node to start a new conversation branch
5. Each branch builds its own context by walking up to the root
6. Drag nodes to rearrange, scroll to zoom, drag canvas to pan
7. Use the minimap (bottom-right) for navigation overview
