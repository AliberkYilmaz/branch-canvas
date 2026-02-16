import type { Node, Edge } from '@xyflow/react';
import type { MessageNode, OpenInput } from '../types';
import { buildPairTree } from './tree';
import type { PairInfo } from './tree';

const NODE_WIDTH = 360;
const CHARS_PER_LINE = 42;
const LINE_HEIGHT = 20;
const SECTION_PADDING = 48;
const PAIR_PADDING = 16;
const MIN_PAIR_HEIGHT = 80;
const PLUS_BUTTON_HEIGHT = 44;
const H_GAP = 80;
const V_GAP = 40;
const INPUT_NODE_HEIGHT = 120;

interface LayoutResult {
  flowNodes: Node[];
  flowEdges: Edge[];
}

function estimateTextHeight(text: string): number {
  const lines = Math.max(1, Math.ceil(text.length / CHARS_PER_LINE));
  return lines * LINE_HEIGHT;
}

function estimatePairHeight(
  nodes: Record<string, MessageNode>,
  pair: PairInfo,
  isLoading: boolean
): number {
  const userContent = nodes[pair.userNodeId]?.content ?? '';
  const userH = estimateTextHeight(userContent) + SECTION_PADDING;

  if (!pair.assistantNodeId && !isLoading) {
    return Math.max(MIN_PAIR_HEIGHT, userH + PAIR_PADDING + PLUS_BUTTON_HEIGHT);
  }

  if (!pair.assistantNodeId && isLoading) {
    const loadingH = SECTION_PADDING;
    return Math.max(MIN_PAIR_HEIGHT, userH + loadingH + PAIR_PADDING + PLUS_BUTTON_HEIGHT);
  }

  const assistantContent = nodes[pair.assistantNodeId!]?.content ?? '';
  const assistantH = estimateTextHeight(assistantContent) + SECTION_PADDING;

  return Math.max(MIN_PAIR_HEIGHT, userH + assistantH + PAIR_PADDING + PLUS_BUTTON_HEIGHT);
}

function findContainingPair(
  pair: PairInfo,
  nodeId: string
): PairInfo | null {
  if (pair.userNodeId === nodeId || pair.assistantNodeId === nodeId) {
    return pair;
  }
  for (const child of pair.childPairs) {
    const found = findContainingPair(child, nodeId);
    if (found) return found;
  }
  return null;
}

/**
 * Layout the pair tree. Input nodes appear when explicitly opened via "+".
 */
export function layoutTree(
  nodes: Record<string, MessageNode>,
  rootId: string | null,
  selectedNodeId: string | null,
  loadingNodeIds: Set<string>,
  openInputs: OpenInput[]
): LayoutResult {
  const flowNodes: Node[] = [];
  const flowEdges: Edge[] = [];

  const pairTree = buildPairTree(nodes, rootId);

  // Empty canvas — show standalone input
  if (!pairTree) {
    flowNodes.push({
      id: 'input-node-root',
      type: 'inputNode',
      position: { x: 0, y: 0 },
      data: {},
      style: { width: NODE_WIDTH },
    });
    return { flowNodes, flowEdges };
  }

  const selectedPair = selectedNodeId
    ? findContainingPair(pairTree, selectedNodeId)
    : null;
  const selectedPairId = selectedPair?.userNodeId ?? null;

  // Group open inputs by their containing pair's userNodeId
  const inputsByPair = new Map<string, OpenInput[]>();
  for (const input of openInputs) {
    const containingPair = findContainingPair(pairTree, input.parentId);
    if (containingPair) {
      const key = containingPair.userNodeId;
      if (!inputsByPair.has(key)) inputsByPair.set(key, []);
      inputsByPair.get(key)!.push(input);
    }
  }

  const subtreeHeights = new Map<string, number>();

  function computeHeight(pair: PairInfo): number {
    const pairLoading = loadingNodeIds.has(pair.userNodeId) && !pair.assistantNodeId;
    const selfH = estimatePairHeight(nodes, pair, pairLoading);
    const pairInputs = inputsByPair.get(pair.userNodeId) ?? [];

    if (pair.childPairs.length === 0 && pairInputs.length === 0) {
      subtreeHeights.set(pair.userNodeId, selfH);
      return selfH;
    }

    let childrenTotalH = 0;
    for (const child of pair.childPairs) {
      childrenTotalH += computeHeight(child);
    }
    if (pair.childPairs.length > 1) {
      childrenTotalH += (pair.childPairs.length - 1) * V_GAP;
    }

    // Each input as an additional branch child
    if (pairInputs.length > 0) {
      const inputsH = pairInputs.length * INPUT_NODE_HEIGHT + (pairInputs.length - 1) * V_GAP;
      if (childrenTotalH > 0) {
        childrenTotalH += V_GAP + inputsH;
      } else {
        childrenTotalH += inputsH;
      }
    }

    const totalH = Math.max(selfH, childrenTotalH);
    subtreeHeights.set(pair.userNodeId, totalH);
    return totalH;
  }

  computeHeight(pairTree);

  function assignPositions(pair: PairInfo, x: number, yCenter: number) {
    const userNode = nodes[pair.userNodeId];
    const assistantNode = pair.assistantNodeId ? nodes[pair.assistantNodeId] : null;
    const pairIsLoading = loadingNodeIds.has(pair.userNodeId) && !assistantNode;
    const selfH = estimatePairHeight(nodes, pair, pairIsLoading);
    const isSelected = pair.userNodeId === selectedPairId;

    flowNodes.push({
      id: `pair-${pair.userNodeId}`,
      type: 'pairNode',
      position: { x, y: yCenter - selfH / 2 },
      data: {
        pairId: pair.userNodeId,
        userNodeId: pair.userNodeId,
        assistantNodeId: pair.assistantNodeId,
        userContent: userNode?.content ?? '',
        assistantContent: assistantNode?.content ?? null,
        assistantModel: assistantNode?.model,
        isSelected,
        isLoading: pairIsLoading,
        isLeaf: pair.childPairs.length === 0,
      },
      style: { width: NODE_WIDTH },
    });

    const childX = x + NODE_WIDTH + H_GAP;
    const pairInputs = inputsByPair.get(pair.userNodeId) ?? [];

    interface ChildItem {
      type: 'pair' | 'input';
      pair?: PairInfo;
      input?: OpenInput;
      height: number;
    }

    const childItems: ChildItem[] = [];

    for (const child of pair.childPairs) {
      childItems.push({
        type: 'pair',
        pair: child,
        height: subtreeHeights.get(child.userNodeId) ?? MIN_PAIR_HEIGHT,
      });
    }

    for (const inp of pairInputs) {
      childItems.push({ type: 'input', input: inp, height: INPUT_NODE_HEIGHT });
    }

    if (childItems.length === 0) return;

    const totalChildrenH =
      childItems.reduce((sum, item) => sum + item.height, 0) +
      (childItems.length - 1) * V_GAP;

    let currentY = yCenter - totalChildrenH / 2;

    for (const item of childItems) {
      const itemCenter = currentY + item.height / 2;

      if (item.type === 'pair' && item.pair) {
        assignPositions(item.pair, childX, itemCenter);
        flowEdges.push({
          id: `e-${pair.userNodeId}-${item.pair.userNodeId}`,
          source: `pair-${pair.userNodeId}`,
          target: `pair-${item.pair.userNodeId}`,
          type: 'smoothstep',
          style: { stroke: '#444', strokeWidth: 2 },
        });
      } else if (item.type === 'input' && item.input) {
        const inputNodeId = `input-node-${item.input.id}`;
        flowNodes.push({
          id: inputNodeId,
          type: 'inputNode',
          position: { x: childX, y: itemCenter - INPUT_NODE_HEIGHT / 2 },
          data: { inputId: item.input.id, parentId: item.input.parentId },
          style: { width: NODE_WIDTH },
        });
        flowEdges.push({
          id: `e-${pair.userNodeId}-${item.input.id}`,
          source: `pair-${pair.userNodeId}`,
          target: inputNodeId,
          type: 'smoothstep',
          style: { stroke: '#444', strokeWidth: 2 },
        });
      }

      currentY += item.height + V_GAP;
    }
  }

  assignPositions(pairTree, 0, 0);

  return { flowNodes, flowEdges };
}
