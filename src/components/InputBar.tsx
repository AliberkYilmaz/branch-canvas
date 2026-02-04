import { useState, useCallback } from 'react';
import type { KeyboardEvent } from 'react';

interface InputBarProps {
  onSend: (text: string) => void;
  isLoading: boolean;
  branchTarget: string | null;
  onCancelBranch: () => void;
}

export default function InputBar({ onSend, isLoading, branchTarget, onCancelBranch }: InputBarProps) {
  const [text, setText] = useState('');

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setText('');
  }, [text, isLoading, onSend]);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#1a1a1a] border-t border-gray-800 p-4 z-50">
      <div className="max-w-2xl mx-auto">
        {branchTarget && (
          <div className="mb-2 flex items-center gap-2 text-xs text-blue-400">
            <span>Branching from selected node</span>
            <button
              onClick={onCancelBranch}
              className="text-gray-500 hover:text-gray-300"
            >
              Cancel
            </button>
          </div>
        )}
        <div className="flex gap-3 items-end">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
            disabled={isLoading}
            rows={1}
            className="flex-1 bg-[#2a2a2a] text-white rounded-xl px-4 py-3 resize-none
              border border-gray-700 focus:border-blue-500 focus:outline-none
              placeholder-gray-500 text-sm disabled:opacity-50
              min-h-[44px] max-h-[120px]"
            style={{ fieldSizing: 'content' } as React.CSSProperties}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !text.trim()}
            className="px-5 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700
              disabled:text-gray-500 text-white rounded-xl text-sm font-medium
              transition-colors shrink-0"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Send'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
