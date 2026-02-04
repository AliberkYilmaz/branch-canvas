import { useCallback, useRef, useState } from 'react';
import type { ChatState, MessageNode } from '../types';
import { generateId, buildConversationContext } from '../utils/tree';
import { sendMessage } from '../services/api';
import { saveState, loadState, clearState } from '../utils/storage';

const INITIAL_STATE: ChatState = {
  nodes: {},
  rootId: null,
  selectedNodeId: null,
};

export function useChatStore() {
  const [state, setState] = useState<ChatState>(() => loadState() ?? INITIAL_STATE);
  const [isLoading, setIsLoading] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const persist = useCallback((next: ChatState) => {
    setState(next);
    saveState(next);
  }, []);

  const selectNode = useCallback((nodeId: string | null) => {
    persist({ ...stateRef.current, selectedNodeId: nodeId });
  }, [persist]);

  const send = useCallback(async (text: string, branchFromId?: string) => {
    const s = stateRef.current;
    const parentId = branchFromId ?? s.selectedNodeId;

    // Create user node
    const userNode: MessageNode = {
      id: generateId(),
      role: 'user',
      content: text,
      parentId: parentId,
      childrenIds: [],
      createdAt: Date.now(),
    };

    const nextNodes = { ...s.nodes, [userNode.id]: userNode };

    // Link parent -> child
    if (parentId && nextNodes[parentId]) {
      nextNodes[parentId] = {
        ...nextNodes[parentId],
        childrenIds: [...nextNodes[parentId].childrenIds, userNode.id],
      };
    }

    const nextState: ChatState = {
      nodes: nextNodes,
      rootId: s.rootId ?? userNode.id,
      selectedNodeId: userNode.id,
    };

    persist(nextState);
    setIsLoading(true);

    try {
      const context = buildConversationContext(nextNodes, userNode.id);
      const reply = await sendMessage(context);

      const assistantNode: MessageNode = {
        id: generateId(),
        role: 'assistant',
        content: reply,
        parentId: userNode.id,
        childrenIds: [],
        createdAt: Date.now(),
      };

      const finalNodes = {
        ...stateRef.current.nodes,
        [assistantNode.id]: assistantNode,
        [userNode.id]: {
          ...stateRef.current.nodes[userNode.id],
          childrenIds: [...stateRef.current.nodes[userNode.id].childrenIds, assistantNode.id],
        },
      };

      persist({
        nodes: finalNodes,
        rootId: stateRef.current.rootId,
        selectedNodeId: assistantNode.id,
      });
    } catch (err) {
      console.error('API error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [persist]);

  const clearAll = useCallback(() => {
    clearState();
    setState(INITIAL_STATE);
  }, []);

  return { state, isLoading, send, selectNode, clearAll };
}
