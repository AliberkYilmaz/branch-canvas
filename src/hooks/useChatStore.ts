import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatState, MessageNode, OpenInput } from '../types';
import { generateId, buildConversationContext } from '../utils/tree';
import { sendMessage, fetchModels } from '../services/api';
import { saveState, loadState, clearState } from '../utils/storage';

const INITIAL_STATE: ChatState = {
  nodes: {},
  rootId: null,
  selectedNodeId: null,
};

const MODEL_STORAGE_KEY = 'branch-chat-selected-model';

export function useChatStore() {
  const [state, setState] = useState<ChatState>(() => loadState() ?? INITIAL_STATE);
  const [loadingNodeIds, setLoadingNodeIds] = useState<Set<string>>(new Set());
  const [openInputs, setOpenInputs] = useState<OpenInput[]>([]);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModelState] = useState<string>(
    () => localStorage.getItem(MODEL_STORAGE_KEY) ?? ''
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  // Fetch models on mount
  useEffect(() => {
    fetchModels().then((models) => {
      setAvailableModels(models);
      // If no saved model or saved model not in list, default to first
      setSelectedModelState((prev) => {
        if (prev && models.includes(prev)) return prev;
        const fallback = models[0] ?? '';
        localStorage.setItem(MODEL_STORAGE_KEY, fallback);
        return fallback;
      });
    });
  }, []);

  const setSelectedModel = useCallback((model: string) => {
    setSelectedModelState(model);
    localStorage.setItem(MODEL_STORAGE_KEY, model);
  }, []);

  const persist = useCallback((next: ChatState) => {
    setState(next);
    saveState(next);
  }, []);

  const selectNode = useCallback((nodeId: string | null) => {
    persist({ ...stateRef.current, selectedNodeId: nodeId });
  }, [persist]);

  const activateInput = useCallback((parentId: string) => {
    setOpenInputs((prev) => [...prev, { id: generateId(), parentId }]);
    persist({ ...stateRef.current, selectedNodeId: parentId });
  }, [persist]);

  const closeInput = useCallback((inputId: string) => {
    setOpenInputs((prev) => prev.filter((i) => i.id !== inputId));
  }, []);

  const send = useCallback(async (text: string, parentOverride?: string, model?: string) => {
    const s = stateRef.current;
    const parentId = parentOverride ?? s.selectedNodeId;

    const userNode: MessageNode = {
      id: generateId(),
      role: 'user',
      content: text,
      parentId: parentId,
      childrenIds: [],
      createdAt: Date.now(),
    };

    const nextNodes = { ...s.nodes, [userNode.id]: userNode };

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
    setLoadingNodeIds((prev) => {
      const next = new Set(prev);
      next.add(userNode.id);
      return next;
    });

    const useModel = model || selectedModel;

    try {
      const context = buildConversationContext(nextNodes, userNode.id);
      const response = await sendMessage(context, useModel);

      const assistantNode: MessageNode = {
        id: generateId(),
        role: 'assistant',
        content: response.content,
        parentId: userNode.id,
        childrenIds: [],
        createdAt: Date.now(),
        model: response.model,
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
      setLoadingNodeIds((prev) => {
        const next = new Set(prev);
        next.delete(userNode.id);
        return next;
      });
    }
  }, [persist, selectedModel]);

  const deletePair = useCallback((userNodeId: string) => {
    const s = stateRef.current;
    const userNode = s.nodes[userNodeId];
    if (!userNode) return;

    const assistantId = userNode.childrenIds.find(
      (id) => s.nodes[id]?.role === 'assistant'
    );
    const assistantNode = assistantId ? s.nodes[assistantId] : null;

    if (assistantNode && assistantNode.childrenIds.length > 0) return;

    const nextNodes = { ...s.nodes };
    delete nextNodes[userNodeId];
    if (assistantId) delete nextNodes[assistantId];

    const parentId = userNode.parentId;
    if (parentId && nextNodes[parentId]) {
      nextNodes[parentId] = {
        ...nextNodes[parentId],
        childrenIds: nextNodes[parentId].childrenIds.filter(
          (id) => id !== userNodeId
        ),
      };
    }

    // Close any inputs that were targeting the deleted nodes
    setOpenInputs((prev) =>
      prev.filter((inp) => inp.parentId !== userNodeId && inp.parentId !== assistantId)
    );

    const nextRootId = s.rootId === userNodeId ? null : s.rootId;
    const nextSelectedId = parentId && nextNodes[parentId] ? parentId : null;

    persist({
      nodes: nextNodes,
      rootId: nextRootId,
      selectedNodeId: nextSelectedId,
    });
  }, [persist]);

  const clearAll = useCallback(() => {
    clearState();
    setState(INITIAL_STATE);
    setOpenInputs([]);
    setLoadingNodeIds(new Set());
  }, []);

  return {
    state,
    loadingNodeIds,
    send,
    selectNode,
    clearAll,
    openInputs,
    activateInput,
    closeInput,
    deletePair,
    availableModels,
    selectedModel,
    setSelectedModel,
  };
}
