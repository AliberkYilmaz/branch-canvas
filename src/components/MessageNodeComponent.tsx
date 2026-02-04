import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';

interface MessageNodeData {
  role: 'user' | 'assistant';
  content: string;
  isSelected: boolean;
  nodeId: string;
  onBranch?: (nodeId: string) => void;
  onSelect?: (nodeId: string) => void;
}

function MessageNodeComponent({ data }: NodeProps) {
  const { role, content, isSelected, nodeId, onBranch, onSelect } = data as unknown as MessageNodeData;
  const isAssistant = role === 'assistant';

  return (
    <div
      className={`
        rounded-xl px-4 py-3 shadow-lg cursor-pointer
        transition-all duration-200 text-sm leading-relaxed
        ${isAssistant ? 'bg-white text-gray-900' : 'bg-blue-600 text-white'}
        ${isSelected ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-[#0f0f0f]' : ''}
      `}
      onClick={() => onSelect?.(nodeId)}
    >
      <Handle type="target" position={Position.Left} className="!bg-gray-500 !w-2 !h-2" />

      <div className="flex items-start gap-2">
        <span className={`text-[10px] uppercase font-bold tracking-wider shrink-0 mt-0.5 ${isAssistant ? 'text-gray-400' : 'text-blue-200'}`}>
          {role}
        </span>
      </div>

      <div className="mt-1.5 whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto text-[13px]">
        {content}
      </div>

      {isAssistant && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onBranch?.(nodeId);
          }}
          className="mt-2 text-[11px] px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-colors font-medium"
        >
          Branch
        </button>
      )}

      <Handle type="source" position={Position.Right} className="!bg-gray-500 !w-2 !h-2" />
    </div>
  );
}

export default memo(MessageNodeComponent);
