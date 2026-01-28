import React from 'react';
import { MessageCircle, Copy, RefreshCw, Loader2, Check, X } from 'lucide-react';
import { GreetingResult } from '../../shared/types';

interface GreetingEditorProps {
  greeting: GreetingResult | null;
  isGenerating?: boolean;
  onGenerate?: () => void;
  onCopy?: () => void;
  onTextChange: (text: string) => void;
}

export const GreetingEditor: React.FC<GreetingEditorProps> = ({
  greeting,
  isGenerating,
  onGenerate,
  onCopy,
  onTextChange,
}) => {
  const [editedText, setEditedText] = React.useState('');
  const [hasChanged, setHasChanged] = React.useState(false);
  const [copySuccess, setCopySuccess] = React.useState(false);

  React.useEffect(() => {
    if (greeting) {
      setEditedText(greeting.text);
      setHasChanged(false);
    }
  }, [greeting]);

  const handleTextChange = (value: string) => {
    setEditedText(value);
    setHasChanged(value !== greeting?.text);
    onTextChange(value);
  };

  const handleCopy = async () => {
    if (onCopy) {
      await onCopy();
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const displayText = editedText || '';

  return (
    <div className="mb-6">
      <div className="card">
        <textarea
          value={displayText}
          onChange={(e) => handleTextChange(e.target.value)}
          className="w-full min-h-[120px] p-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-y"
          placeholder="生成的招呼语将显示在这里..."
        />

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            {hasChanged && (
              <div className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                <Check size={12} />
                <span>已编辑</span>
              </div>
            )}
            {copySuccess && (
              <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                <Check size={12} />
                <span>已复制</span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            {onCopy && displayText && (
              <button
                onClick={handleCopy}
                className="btn btn-secondary flex items-center justify-center gap-1 px-3"
              >
                <Copy size={16} />
                复制
              </button>
            )}
            {onGenerate && (
              <button
                onClick={onGenerate}
                disabled={isGenerating}
                className="btn btn-primary flex items-center gap-1 px-3"
              >
                {isGenerating ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <RefreshCw size={16} />
                )}
                生成
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
