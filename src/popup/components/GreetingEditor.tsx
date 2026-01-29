import React from 'react';
import { Copy, RefreshCw, Loader2, Check } from 'lucide-react';
import { GreetingResult } from '../../shared/types';

interface GreetingEditorProps {
  greeting: GreetingResult | null;
  isGenerating?: boolean;
  onGenerate?: () => void;
  onCopy?: () => void;
  onTextChange: (text: string) => void;
  onTextBlur?: (text: string) => void;
}

export const GreetingEditor: React.FC<GreetingEditorProps> = ({
  greeting,
  isGenerating,
  onGenerate,
  onCopy,
  onTextChange,
  onTextBlur,
}) => {
  // Local state for textarea content - SINGLE SOURCE OF TRUTH
  const [editedText, setEditedText] = React.useState('');
  const [isDirty, setIsDirty] = React.useState(false);
  const [copySuccess, setCopySuccess] = React.useState(false);

  // Track last greeting object reference to detect when NEW greeting is generated
  const lastGreetingRef = React.useRef<GreetingResult | null>(null);

  // Sync textarea with greeting.text ONLY when greeting object reference changes
  // This handles initial load and regeneration (new greeting object with new generatedAt)
  React.useEffect(() => {
    if (greeting && greeting !== lastGreetingRef.current) {
      setEditedText(greeting.text || '');
      setIsDirty(false);
      lastGreetingRef.current = greeting;
    } else if (!greeting && lastGreetingRef.current !== null) {
      setEditedText('');
      setIsDirty(false);
      lastGreetingRef.current = null;
    }
    // If greeting is the same object reference, DO NOTHING
    // This prevents user edits from being overwritten when parent re-renders
  }, [greeting?.generatedAt]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setEditedText(value);
    setIsDirty(value !== greeting?.text);
    onTextChange(value);
  };

  const handleBlur = () => {
    if (onTextBlur) {
      onTextBlur(editedText);
    }
  };

  const handleCopy = async () => {
    if (onCopy) {
      await onCopy();
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  return (
    <div className="mb-6">
      <div className="card">
        <textarea
          value={editedText}
          onChange={handleTextChange}
          onBlur={handleBlur}
          className="w-full min-h-[120px] p-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-y"
          placeholder="Generated greeting will appear here..."
        />

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            {isDirty && (
              <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                <Check size={12} />
                <span>已保存</span>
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
            {onCopy && editedText && (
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
