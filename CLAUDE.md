# Branch Canvas

## Core Value Proposition
Branch Canvas lets users have branching AI conversations using their existing flat-rate CLI subscriptions (Claude Code, Codex, Gemini CLI) instead of expensive per-token API keys. This is the project's primary differentiator — users already pay a fixed monthly fee for these subscriptions, so they can branch and explore conversations freely without worrying about costs. API-key-based chat UIs already exist; what makes Branch Canvas unique is enabling subscription-based CLI tools to power a visual branching interface.

## Project Overview
Canvas-based chat UI where each message is a draggable node on a React Flow canvas. Users can branch from any assistant message to explore different conversation paths. Each branch maintains independent context by walking up the tree to the root.

## Tech Stack
- React + TypeScript + Vite
- React Flow (@xyflow/react) for canvas rendering
- Tailwind CSS v4 via @tailwindcss/vite plugin

## Architecture
- `src/types/` - TypeScript interfaces (MessageNode, ChatState, ApiMessage)
- `src/services/api.ts` - API calls to CLIProxyAPI at localhost:8317
- `src/hooks/useChatStore.ts` - Chat state management with localStorage persistence
- `src/utils/layout.ts` - Tree layout algorithm for React Flow nodes
- `src/utils/tree.ts` - Tree traversal (build conversation context)
- `src/utils/storage.ts` - localStorage save/load/clear
- `src/components/` - React components (Canvas, MessageNode, InputBar, ClearButton)

## Key Patterns
- Message tree stored as `Record<string, MessageNode>` with parent/children links
- Conversation context built by walking from selected node to root
- Layout uses recursive subtree height computation for vertical fan-out
- State persisted to localStorage on every mutation

## Distribution Strategy
- Final packaging: **Tauri** (not Electron) — produces a ~5MB .exe/.dmg instead of ~150MB
- Tauri will be added as the LAST step, after the app is feature-complete and stable
- During development: continue using Vite dev server as-is (Tauri changes nothing about dev workflow)
- Tauri's Rust backend can auto-start CLIProxyAPI so users don't need to run it manually
- Landing page at branchcanvas.com for download + setup instructions

## Commands
- `npm run dev` - Start dev server
- `npm run build` - Production build
- `npm run preview` - Preview production build
