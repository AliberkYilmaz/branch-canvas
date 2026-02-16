import { memo, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { PairNodeData } from '../types';
import { formatModelName } from '../services/api';

function PairNodeComponent({ data }: NodeProps) {
  const {
    pairId,
    userContent,
    assistantContent,
    assistantModel,
    assistantNodeId,
    isSelected,
    isLoading,
    isLeaf,
    onActivateInput,
    onSelect,
    onDelete,
  } = data as unknown as PairNodeData;

  const handleClick = useCallback(() => {
    onSelect?.(assistantNodeId ?? pairId);
  }, [onSelect, assistantNodeId, pairId]);

  const handlePlus = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (assistantNodeId) onActivateInput?.(assistantNodeId);
    },
    [onActivateInput, assistantNodeId]
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete?.(pairId);
    },
    [onDelete, pairId]
  );

  return (
    <div onClick={handleClick} className="cursor-pointer">
      <Handle type="target" position={Position.Left} className="!bg-gray-500 !w-2 !h-2" />

      {/* The balloon */}
      <div
        className={`
          relative rounded-xl shadow-lg overflow-hidden transition-all duration-200
          ${isSelected ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-[#0f0f0f]' : ''}
        `}
      >
        {/* X button — only on leaf pairs */}
        {isLeaf && !isLoading && (
          <button
            onClick={handleDelete}
            className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full
              bg-black/30 hover:bg-red-500 text-white/60 hover:text-white
              flex items-center justify-center text-[11px] leading-none
              transition-colors"
          >
            ×
          </button>
        )}

        {/* User section */}
        <div className="bg-blue-600 text-white px-4 py-3">
          <span className="text-[10px] uppercase font-bold tracking-wider text-blue-200">
            You
          </span>
          <div className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed">
            {userContent}
          </div>
        </div>

        {/* Assistant section */}
        {(assistantContent || isLoading) && (
          <div className="bg-white text-gray-900 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                Assistant
              </span>
              {assistantModel && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-medium">
                  {formatModelName(assistantModel)}
                </span>
              )}
            </div>
            {isLoading ? (
              <div className="mt-1.5 flex items-center gap-2 text-gray-400 text-[13px]">
                <span className="inline-block w-3 h-3 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                Thinking...
              </div>
            ) : (
              <div className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                {assistantContent}
              </div>
            )}
          </div>
        )}
      </div>

      {/* + button below the balloon */}
      {assistantContent && !isLoading && (
        <div className="flex justify-center mt-2">
          <button
            onClick={handlePlus}
            className="w-7 h-7 rounded-full bg-[#2a2a2a] hover:bg-blue-600
              text-gray-400 hover:text-white flex items-center justify-center
              text-lg font-light transition-colors border border-gray-700
              hover:border-blue-500"
          >
            +
          </button>
        </div>
      )}

      <Handle type="source" position={Position.Right} className="!bg-gray-500 !w-2 !h-2" />
    </div>
  );
}

export default memo(PairNodeComponent);
