import { memo, useState, useCallback, useRef, useEffect } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { InputNodeData } from '../types';
import { formatModelName } from '../services/api';

function InputNodeComponent({ data }: NodeProps) {
  const { onSend, onClose, availableModels, selectedModel, onModelChange } =
    data as unknown as InputNodeData;
  const [text, setText] = useState('');
  const [localModel, setLocalModel] = useState(selectedModel ?? '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync from parent when selectedModel changes
  useEffect(() => {
    if (selectedModel) setLocalModel(selectedModel);
  }, [selectedModel]);

  useEffect(() => {
    const timer = setTimeout(() => textareaRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, []);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed, localModel);
    setText('');
  }, [text, onSend, localModel]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onClose?.();
    },
    [onClose]
  );

  const handleModelSelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const model = e.target.value;
      setLocalModel(model);
      onModelChange?.(model);
    },
    [onModelChange]
  );

  return (
    <div className="relative rounded-xl shadow-lg overflow-hidden bg-blue-600">
      <Handle type="target" position={Position.Left} className="!bg-gray-500 !w-2 !h-2" />

      {/* X button — only when closeable */}
      {onClose && (
        <button
          onClick={handleClose}
          className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full
            bg-black/30 hover:bg-red-500 text-white/60 hover:text-white
            flex items-center justify-center text-[11px] leading-none
            transition-colors"
        >
          ×
        </button>
      )}

      <div className="px-4 py-3">
        {/* Model selector */}
        {availableModels && availableModels.length > 0 && (
          <select
            value={localModel}
            onChange={handleModelSelect}
            className="nodrag nowheel mb-2 w-full bg-blue-700/50 text-blue-100 text-[11px]
              rounded-md px-2 py-1 border border-blue-400/30 focus:border-blue-300
              focus:outline-none cursor-pointer appearance-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8' viewBox='0 0 8 8'%3E%3Cpath fill='%2393c5fd' d='M0 2l4 4 4-4z'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 8px center',
              paddingRight: '24px',
            }}
          >
            {availableModels.map((m) => (
              <option key={m} value={m}>
                {formatModelName(m)}
              </option>
            ))}
          </select>
        )}

        <span className="text-[10px] uppercase font-bold tracking-wider text-blue-200">
          You
        </span>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={3}
          className="nodrag nowheel mt-1.5 w-full bg-blue-700/50 text-white rounded-lg px-3 py-2 resize-none
            border border-blue-400/30 focus:border-blue-300 focus:outline-none
            placeholder-blue-300/50 text-[13px] leading-relaxed"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim()}
          className="nodrag mt-2 w-full px-3 py-1.5 bg-white/20 hover:bg-white/30 disabled:bg-white/5
            disabled:text-blue-300/30 text-white rounded-lg text-[12px] font-medium transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default memo(InputNodeComponent);
