import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Background,
  BackgroundVariant,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import type { NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import MessageNodeComponent from './MessageNodeComponent';
import InputBar from './InputBar';
import ClearButton from './ClearButton';
import { useChatStore } from '../hooks/useChatStore';
import { layoutTree } from '../utils/layout';

const nodeTypes: NodeTypes = {
  messageNode: MessageNodeComponent,
};

function CanvasInner() {
  const { state, isLoading, send, selectNode, clearAll } = useChatStore();
  const { fitView } = useReactFlow();
  const [branchTarget, setBranchTarget] = useState<string | null>(null);

  const handleBranch = useCallback((nodeId: string) => {
    selectNode(nodeId);
    setBranchTarget(nodeId);
  }, [selectNode]);

  const handleSelect = useCallback((nodeId: string) => {
    selectNode(nodeId);
    setBranchTarget(null);
  }, [selectNode]);

  const handleSend = useCallback(async (text: string) => {
    await send(text, branchTarget ?? undefined);
    setBranchTarget(null);
    setTimeout(() => fitView({ duration: 300, padding: 0.2 }), 100);
  }, [send, branchTarget, fitView]);

  const handleCancelBranch = useCallback(() => {
    setBranchTarget(null);
  }, []);

  const { flowNodes, flowEdges } = useMemo(() => {
    const result = layoutTree(state.nodes, state.rootId, state.selectedNodeId);
    // Inject callbacks into node data
    return {
      flowNodes: result.flowNodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          onBranch: handleBranch,
          onSelect: handleSelect,
        },
      })),
      flowEdges: result.flowEdges,
    };
  }, [state.nodes, state.rootId, state.selectedNodeId, handleBranch, handleSelect]);

  return (
    <div className="w-screen h-screen bg-[#0f0f0f]">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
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
          style={{ bottom: 80, right: 16 }}
          nodeColor={(n) => (n.data?.role === 'assistant' ? '#ffffff' : '#3b82f6')}
          maskColor="rgba(0,0,0,0.7)"
          className="!bg-[#1a1a1a] !border-gray-800 rounded-lg"
        />
      </ReactFlow>

      <ClearButton onClear={clearAll} />
      <InputBar
        onSend={handleSend}
        isLoading={isLoading}
        branchTarget={branchTarget}
        onCancelBranch={handleCancelBranch}
      />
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
