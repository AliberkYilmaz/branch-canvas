export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface MessageNode {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  parentId: string | null;
  childrenIds: string[];
  createdAt: number;
  model?: string;
}

export interface ChatState {
  nodes: Record<string, MessageNode>;
  rootId: string | null;
  selectedNodeId: string | null;
}

export interface ApiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface PairNodeData {
  pairId: string;
  userNodeId: string;
  assistantNodeId: string | null;
  userContent: string;
  assistantContent: string | null;
  assistantModel?: string;
  isSelected: boolean;
  isLoading: boolean;
  isLeaf: boolean;
  onActivateInput?: (assistantNodeId: string) => void;
  onSelect?: (nodeId: string) => void;
  onDelete?: (pairId: string) => void;
}

export interface OpenInput {
  id: string;
  parentId: string;
}

export interface InputNodeData {
  onSend: (text: string, model: string) => void;
  onClose?: () => void;
  availableModels?: string[];
  selectedModel?: string;
  onModelChange?: (model: string) => void;
}
