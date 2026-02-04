import type { MessageNode, ApiMessage } from '../types';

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
 * Generate a unique ID.
 */
export function generateId(): string {
  return crypto.randomUUID();
}
