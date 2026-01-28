import React from 'react';
import { useRef, useCallback, useEffect } from 'react';
import { Image as ImageIcon, Loader2, CheckCircle, XCircle, Upload, ChevronDown } from 'lucide-react';
import type { JDInfo, JDImageData } from '../../shared/types';

interface JDImageProps {
  jdInfo: JDInfo | null;
  jdImage: JDImageData | null;
  onPasteImage: (imageData: string) => void;
  onClearImage: () => void;
  isLoading: boolean;
  error?: string | null;
}

export const JDImageComponent: React.FC<JDImageProps> = ({ jdInfo, jdImage, onPasteImage, onClearImage, isLoading, error }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onPasteImageRef = useRef(onPasteImage);
  const onClearImageRef = useRef(onClearImage);

  // Update refs when props change
  useEffect(() => {
    onPasteImageRef.current = onPasteImage;
  }, [onPasteImage]);

  useEffect(() => {
    onClearImageRef.current = onClearImage;
  }, [onClearImage]);

  // Setup paste handler once
  useEffect(() => {
    const div = containerRef.current;
    if (!div) return;

    // Make container focusable and focus it
    div.setAttribute('tabindex', '0');
    div.focus();

    console.log('Setting up paste handler');

    const handlePaste = async (e: ClipboardEvent) => {
      console.log('==== PASTE EVENT TRIGGERED ===');
      e.preventDefault();

      const items = e.clipboardData?.items;
      console.log('Clipboard items:', items?.length);

      if (items && items.length > 0) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i] as DataTransferItem;
          console.log('Processing item', i, 'kind:', item.kind, 'type:', item.type);

          // Check if item is a file and has an image type
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            console.log('Found image item:', item.type);

            // Use getAsFile() to get the file
            const file = item.getAsFile();
            if (file) {
              console.log('Got file:', file.type, file.size);

              const reader = new FileReader();
              reader.onloadend = () => {
                const base64 = reader.result as string;
                console.log('Got base64, length:', base64.length);
                console.log('Calling onPasteImage');
                onPasteImageRef.current?.(base64);
                console.log('==== PASTE HANDLED ===');
              };
              reader.onerror = (err) => {
                console.error('FileReader error:', err);
              };
              reader.readAsDataURL(file);
            } else {
              console.error('Failed to get file from item');
            }
            break;
          }
        }
      } else {
        console.log('No items found');
      }
    };

    div.addEventListener('paste', handlePaste, true); // Use capture phase
    console.log('Paste event listener added');

    return () => {
      div.removeEventListener('paste', handlePaste, true);
      console.log('Paste event listener removed');
    };
  }, []); // Empty dependency - run once on mount

  const handleFocusContainer = useCallback(() => {
    containerRef.current?.focus();
  }, []);

  const handleClear = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onClearImageRef.current?.();
  }, []);

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <ImageIcon size={20} className="text-[var(--color-primary)]" />
          岗位截图
          {jdInfo && <CheckCircle size={16} className="text-green-500" />}
        </h3>
        <div className="flex items-center gap-2">
          {isLoading && (
            <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
              信息提取中
            </span>
          )}
          {jdInfo && !isLoading && (
            <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
              提取成功
            </span>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        tabIndex={0}
        onClick={handleFocusContainer}
        style={{ minHeight: '120px', position: 'relative', outline: 'none' }}
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-4">
            <Loader2 size={24} className="animate-spin text-[var(--color-primary)]" />
            <p className="text-sm text-gray-500 mt-2">正在提取岗位信息...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-3">
            <XCircle size={24} className="text-red-500" />
            <p className="text-sm text-red-500 mt-2">不是岗位信息的截图，请重新上传</p>
            <button
              onClick={() => {
                onClearImageRef.current?.();
                containerRef.current?.focus();
              }}
              className="btn btn-secondary mt-4"
            >
              重试
            </button>
          </div>
        ) : jdImage ? (
          <div>
            <div className="relative">
              <img
                src={jdImage.imageData}
                alt="岗位截图"
                className="w-full rounded-lg border border-gray-200"
                style={{ maxHeight: '120px', objectFit: 'contain' }}
              />
              <button
                onClick={handleClear}
                className="absolute top-1 right-1 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
                title="清除图片"
              >
                <XCircle size={14} className="text-gray-500" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-4 text-center cursor-pointer">
            <Upload size={32} className="text-gray-300 mb-2" />
            <p className="text-sm text-gray-500 mb-1">粘贴岗位截图</p>
            <p className="text-xs text-gray-400">Ctrl+V / Cmd+V</p>
          </div>
        )}
      </div>
    </div>
  );
};
