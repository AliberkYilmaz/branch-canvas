import type { Node, Edge } from '@xyflow/react';
import type { MessageNode } from '../types';

const NODE_WIDTH = 320;
const NODE_HEIGHT = 120;
const H_GAP = 80;
const V_GAP = 40;

interface LayoutResult {
  flowNodes: Node[];
  flowEdges: Edge[];
}

/**
 * Compute positions for all nodes using a tree layout.
 * Nodes flow left-to-right; siblings fan out vertically.
 */
export function layoutTree(
  nodes: Record<string, MessageNode>,
  rootId: string | null,
  selectedNodeId: string | null
): LayoutResult {
  if (!rootId || !nodes[rootId]) {
    return { flowNodes: [], flowEdges: [] };
  }

  const flowNodes: Node[] = [];
  const flowEdges: Edge[] = [];
  const subtreeHeights = new Map<string, number>();

  // First pass: compute subtree heights bottom-up
  function computeHeight(nodeId: string): number {
    const node = nodes[nodeId];
    if (!node) return NODE_HEIGHT;

    if (node.childrenIds.length === 0) {
      const h = NODE_HEIGHT;
      subtreeHeights.set(nodeId, h);
      return h;
    }

    let totalHeight = 0;
    for (const childId of node.childrenIds) {
      totalHeight += computeHeight(childId);
    }
    totalHeight += (node.childrenIds.length - 1) * V_GAP;

    subtreeHeights.set(nodeId, totalHeight);
    return totalHeight;
  }

  computeHeight(rootId);

  // Second pass: assign positions
  function assignPositions(nodeId: string, x: number, yCenter: number, depth: number) {
    const node = nodes[nodeId];
    if (!node) return;

    const isSelected = nodeId === selectedNodeId;

    flowNodes.push({
      id: nodeId,
      type: 'messageNode',
      position: { x, y: yCenter - NODE_HEIGHT / 2 },
      data: {
        role: node.role,
        content: node.content,
        isSelected,
        nodeId: nodeId,
      },
      style: {
        width: NODE_WIDTH,
      },
    });

    if (node.parentId) {
      flowEdges.push({
        id: `e-${node.parentId}-${nodeId}`,
        source: node.parentId,
        target: nodeId,
        type: 'smoothstep',
        style: { stroke: '#444', strokeWidth: 2 },
        animated: false,
      });
    }

    if (node.childrenIds.length === 0) return;

    const childX = x + NODE_WIDTH + H_GAP;
    const totalChildrenHeight = node.childrenIds.reduce(
      (sum, cid) => sum + (subtreeHeights.get(cid) ?? NODE_HEIGHT),
      0
    ) + (node.childrenIds.length - 1) * V_GAP;

    let currentY = yCenter - totalChildrenHeight / 2;

    for (const childId of node.childrenIds) {
      const childH = subtreeHeights.get(childId) ?? NODE_HEIGHT;
      const childCenter = currentY + childH / 2;
      assignPositions(childId, childX, childCenter, depth + 1);
      currentY += childH + V_GAP;
    }
  }

  assignPositions(rootId, 0, 0, 0);

  return { flowNodes, flowEdges };
}
