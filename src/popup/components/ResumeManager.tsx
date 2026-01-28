import React from 'react';
import { Upload, FileText, Trash2, Check, Loader2, AlertCircle, CheckCircle, ChevronDown } from 'lucide-react';
import { ResumeData, AIConfig } from '../../shared/types';
import { StorageManager } from '../../background/storage-manager';

interface ResumeManagerProps {
  resume: ResumeData | null;
  aiConfig: AIConfig | null;
  onResumeChange: (resume: ResumeData | null) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function dataURLToUint8Array(dataURL: string): Uint8Array {
  const base64 = dataURL.split(',')[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim();
}

async function parsePDFInBrowser(base64Data: string): Promise<string> {
  console.log('Starting PDF parse in browser...');
  const bytes = dataURLToUint8Array(base64Data);
  console.log('Converted to Uint8Array, size:', bytes.length);

  const pdfjs = await import('pdfjs-dist');
  console.log('PDF.js loaded');

  pdfjs.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdf.worker.min.mjs');

  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useWorkerFetch: false,
    isEvalSupported: false,
  });
  const pdf = await loadingTask.promise;
  console.log('PDF loaded, pages:', pdf.numPages);

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent({
      includeMarkedContent: false,
    });
    const pageText = textContent.items
      .map((item: any) => item.str || '')
      .filter((s: string) => s.length > 0)
      .join(' ');
    fullText += pageText + '\n';
  }

  console.log('Text extracted, length:', fullText.length);
  return cleanText(fullText);
}

export const ResumeManager: React.FC<ResumeManagerProps> = ({ resume, aiConfig, onResumeChange }) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [isParsing, setIsParsing] = React.useState(false);
  const [parseStatus, setParseStatus] = React.useState<'pending' | 'success' | 'error'>('pending');
  const [isExpanded, setIsExpanded] = React.useState(!resume);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setIsExpanded(!resume);
  }, [resume]);

  const handleFileSelect = async (file: File) => {
    if (!aiConfig) {
      alert('请先配置AI后再上传简历');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('文件大小不能超过5MB');
      return;
    }

    const fileType = file.name.endsWith('.pdf') ? 'pdf' :
                     file.name.endsWith('.docx') ? 'docx' :
                     file.name.endsWith('.doc') ? 'doc' : null;

    if (!fileType) {
      alert('仅支持PDF、DOCX和DOC格式文件');
      return;
    }

    try {
      setParseStatus('pending');
      setIsParsing(true);

      const fileData = await readFileAsBase64(file);
      const newResume: ResumeData = {
        id: crypto.randomUUID(),
        fileName: file.name,
        fileData,
        fileType: fileType as 'pdf' | 'docx' | 'doc',
        uploadedAt: new Date().toISOString(),
        size: file.size,
      };

      let parsedText = '';
      try {
        parsedText = await parsePDFInBrowser(fileData);
        console.log('Resume parsed successfully in browser');
      } catch (parseError) {
        console.error('Failed to parse resume in browser:', parseError);
        setParseStatus('error');
        alert('简历解析失败: ' + (parseError as Error).message);
        setIsParsing(false);
        return;
      }

      const resumeWithParsedText: ResumeData = {
        ...newResume,
        parsedText,
        parsedAt: new Date().toISOString(),
      };

      await StorageManager.setResume(resumeWithParsedText);
      onResumeChange(resumeWithParsedText);
      setParseStatus('success');
      setIsParsing(false);
      setIsExpanded(false);

    } catch (error) {
      console.error('Failed to upload resume:', error);
      setIsParsing(false);
      setParseStatus('error');
      alert('上传失败，请重试');
    }
  };

  const handleDelete = async () => {
    if (confirm('确定要删除简历吗？')) {
      await StorageManager.deleteResume();
      onResumeChange(null);
      setIsExpanded(true);
      setParseStatus('pending');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (isoString: string): string => {
    const date = new Date(isoString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText size={20} className={resume ? "text-green-500" : "text-[var(--color-primary)]"} />
          简历
          {resume && <Check size={16} className="text-green-500" />}
        </h3>
        {resume && (
          <button className="text-gray-400 hover:text-gray-600">
            {isExpanded ? <ChevronDown size={18} style={{ transform: 'rotate(180deg)' }} /> : <ChevronDown size={18} />}
          </button>
        )}
      </div>

      {isExpanded && resume ? (
        <div className="card">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-medium truncate">{resume.fileName}</span>
              </div>
              <div className="text-sm text-gray-500 space-y-1">
                <p>大小: {formatFileSize(resume.size)}</p>
                <p>上传时间: {formatDate(resume.uploadedAt)}</p>
              </div>
            </div>
            <button
              onClick={handleDelete}
              className="btn btn-secondary p-2 hover:bg-red-50 hover:text-red-600"
              title="删除简历"
            >
              <Trash2 size={18} />
            </button>
          </div>

          {isParsing && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2 text-sm text-blue-600">
                <Loader2 size={16} className="animate-spin" />
                <span>正在解析简历内容...</span>
              </div>
            </div>
          )}

          {parseStatus === 'success' && !isParsing && resume.parsedText && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-2 rounded">
                <CheckCircle size={16} />
                <span>简历解析完成，已提取 {resume.parsedText.length} 字符内容</span>
              </div>
            </div>
          )}

          {parseStatus === 'error' && !isParsing && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                <AlertCircle size={16} />
                <span>简历解析失败，请检查文件格式后重试</span>
              </div>
            </div>
          )}
        </div>
      ) : isExpanded && !resume ? (
        <div
          className={`card border-2 border-dashed text-center cursor-pointer transition-all
            ${isDragging ? 'border-[var(--color-primary)] bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${!aiConfig ? 'bg-gray-50 cursor-not-allowed' : ''}`}
          onClick={() => aiConfig && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={(e) => {
            if (aiConfig) handleDrop(e);
          }}
        >
          {aiConfig ? (
            <>
              <Upload
                size={40}
                className="mx-auto mb-3 text-gray-400"
              />
              <p className="text-gray-600 mb-1">点击或拖拽上传简历</p>
              <p className="text-sm text-gray-400">支持 PDF、DOCX 格式，最大5MB</p>
            </>
          ) : (
            <>
              <AlertCircle
                size={40}
                className="mx-auto mb-3 text-orange-400"
              />
              <p className="text-orange-600 mb-1 font-medium">请先配置 AI</p>
              <p className="text-sm text-gray-400">完成 AI 配置后才能上传简历</p>
            </>
          )}
        </div>
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelect(file);
        }}
      />
    </div>
  );
};
