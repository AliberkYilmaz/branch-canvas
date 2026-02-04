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
