import { useState, useCallback } from 'react';

interface ClearButtonProps {
  onClear: () => void;
}

export default function ClearButton({ onClear }: ClearButtonProps) {
  const [confirming, setConfirming] = useState(false);

  const handleClick = useCallback(() => {
    if (confirming) {
      onClear();
      setConfirming(false);
    } else {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
    }
  }, [confirming, onClear]);

  return (
    <button
      onClick={handleClick}
      className={`
        fixed top-4 right-4 z-50 px-3 py-1.5 rounded-lg text-xs font-medium
        transition-colors
        ${confirming
          ? 'bg-red-600 hover:bg-red-500 text-white'
          : 'bg-[#2a2a2a] hover:bg-[#333] text-gray-400 hover:text-gray-200 border border-gray-700'
        }
      `}
    >
      {confirming ? 'Confirm Clear' : 'Clear Canvas'}
    </button>
  );
}
