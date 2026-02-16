import type { MessageNode, ApiMessage } from '../types';

export interface PairInfo {
  userNodeId: string;
  assistantNodeId: string | null;
  childPairs: PairInfo[];
}

/**
 * Walk from a node up to the root, collecting the conversation context.
 */
export function buildConversationContext(
  nodes: Record<string, MessageNode>,
  nodeId: string
): ApiMessage[] {
  const messages: ApiMessage[] = [];
  let current: MessageNode | undefined = nodes[nodeId];

  while (current) {
    messages.unshift({ role: current.role, content: current.content });
    current = current.parentId ? nodes[current.parentId] : undefined;
  }

  return messages;
}

/**
 * Convert the flat MessageNode tree into a tree of user+assistant pairs.
 * Each pair contains a user node and its assistant reply (if any).
 * Child pairs come from the assistant node's children (branches).
 */
export function buildPairTree(
  nodes: Record<string, MessageNode>,
  rootId: string | null
): PairInfo | null {
  if (!rootId || !nodes[rootId]) return null;

  const userNode = nodes[rootId];
  if (userNode.role !== 'user') return null;

  const assistantId =
    userNode.childrenIds.find((id) => nodes[id]?.role === 'assistant') ?? null;
  const assistantNode = assistantId ? nodes[assistantId] : null;

  const childPairs: PairInfo[] = [];
  if (assistantNode) {
    for (const childId of assistantNode.childrenIds) {
      const childPair = buildPairTree(nodes, childId);
      if (childPair) childPairs.push(childPair);
    }
  }

  return { userNodeId: rootId, assistantNodeId: assistantId, childPairs };
}

/**
 * Generate a unique ID.
 */
export function generateId(): string {
  return crypto.randomUUID();
}
