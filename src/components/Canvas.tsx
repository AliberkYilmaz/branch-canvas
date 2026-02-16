import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Background,
  BackgroundVariant,
  useReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
} from '@xyflow/react';
import type { Node, NodeTypes, NodeChange } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import PairNodeComponent from './PairNodeComponent';
import InputNodeComponent from './InputNodeComponent';
import ClearButton from './ClearButton';
import UpdateBanner from './UpdateBanner';
import { useChatStore } from '../hooks/useChatStore';
import { layoutTree } from '../utils/layout';

const nodeTypes: NodeTypes = {
  pairNode: PairNodeComponent,
  inputNode: InputNodeComponent,
};

function CanvasInner() {
  const {
    state, loadingNodeIds, send, selectNode, clearAll, openInputs, activateInput, closeInput, deletePair,
    availableModels, selectedModel, setSelectedModel,
  } = useChatStore();
  const { fitView } = useReactFlow();

  const handleActivateInput = useCallback(
    (assistantNodeId: string) => {
      activateInput(assistantNodeId);
    },
    [activateInput]
  );

  const handleSelect = useCallback(
    (nodeId: string) => {
      selectNode(nodeId);
    },
    [selectNode]
  );

  const handleDelete = useCallback(
    (pairId: string) => {
      deletePair(pairId);
    },
    [deletePair]
  );

  // Compute layout (positions + edges) — only recalculates when data changes
  const layoutResult = useMemo(
    () => layoutTree(state.nodes, state.rootId, state.selectedNodeId, loadingNodeIds, openInputs),
    [state.nodes, state.rootId, state.selectedNodeId, loadingNodeIds, openInputs]
  );

  // Internal node state that React Flow can mutate during drag
  const [internalNodes, setInternalNodes] = useState<Node[]>([]);

  // Sync layout → internal nodes (resets positions on new messages, etc.)
  useEffect(() => {
    setInternalNodes(layoutResult.flowNodes);
    setTimeout(() => fitView({ duration: 300, padding: 0.2 }), 100);
  }, [layoutResult, fitView]);

  // Let React Flow update positions during drag
  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setInternalNodes((nds) => applyNodeChanges(changes, nds));
  }, []);

  // Inject fresh callbacks on top of position-tracked nodes
  const flowNodes = useMemo(
    () =>
      internalNodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          ...(n.type === 'pairNode'
            ? { onActivateInput: handleActivateInput, onSelect: handleSelect, onDelete: handleDelete }
            : {}),
          ...(n.type === 'inputNode' && n.data.inputId
            ? {
                onSend: (text: string, model: string) => {
                  closeInput(n.data.inputId as string);
                  send(text, n.data.parentId as string, model);
                },
                onClose: () => closeInput(n.data.inputId as string),
                availableModels,
                selectedModel,
                onModelChange: setSelectedModel,
              }
            : {}),
          ...(n.type === 'inputNode' && !n.data.inputId
            ? {
                onSend: (text: string, model: string) => send(text, undefined, model),
                availableModels,
                selectedModel,
                onModelChange: setSelectedModel,
              }
            : {}),
        },
      })),
    [internalNodes, handleActivateInput, handleSelect, handleDelete, closeInput, send, availableModels, selectedModel, setSelectedModel]
  );

  return (
    <div className="w-screen h-screen bg-[#0f0f0f]">
      <ReactFlow
        nodes={flowNodes}
        edges={layoutResult.flowEdges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        nodesConnectable={false}
        panOnDrag
        zoomOnScroll
        className="bg-[#0f0f0f]"
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1a1a1a" />
        <MiniMap
          position="bottom-right"
          nodeColor={(n) => (n.type === 'inputNode' ? '#60a5fa' : '#3b82f6')}
          maskColor="rgba(0,0,0,0.7)"
          className="!bg-[#1a1a1a] !border-gray-800 rounded-lg"
        />
      </ReactFlow>

      <ClearButton onClear={clearAll} />
      <UpdateBanner />
    </div>
  );
}

export default function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
