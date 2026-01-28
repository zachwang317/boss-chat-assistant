import React from 'react';
import ReactDOM from 'react-dom/client';
import { createStore } from 'zustand/vanilla';
import '../styles/index.css';
import { ResumeManager } from './components/ResumeManager';
import { AIConfig as AIConfigComponent } from './components/AIConfig';
import { JDImageComponent } from './components/JDImageComponent';
import { TemplateSelector } from './components/TemplateSelector';
import { GreetingEditor } from './components/GreetingEditor';
import { StorageManager } from '../background/storage-manager';
import type { ResumeData, AIConfig, JDInfo, GreetingTemplate, JDImageData, GreetingResult } from '../shared/types';

interface AppState {
  resume: ResumeData | null;
  aiConfig: AIConfig | null;
  jdInfo: JDInfo | null;
  jdImage: JDImageData | null;
  greetingResult: GreetingResult | null;
  greetingText: string | null;
  selectedTemplate: GreetingTemplate;
  isJDLoading: boolean;
  isGreetingLoading: boolean;
  error: string | null;
  generationError: string | null;
  setResume: (resume: ResumeData | null) => void;
  setAIConfig: (config: AIConfig | null) => void;
  setJDInfo: (jd: JDInfo | null) => void;
  setJDImage: (jdImage: JDImageData | null) => void;
  setGreetingResult: (result: GreetingResult | null) => void;
  setGreetingText: (text: string) => void;
  setSelectedTemplate: (template: GreetingTemplate) => void;
  setJDLoading: (loading: boolean) => void;
  setGreetingLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setGenerationError: (error: string | null) => void;
}

const store = createStore<AppState>((set) => ({
  resume: null,
  aiConfig: null,
  jdInfo: null,
  jdImage: null,
  greetingResult: null,
  greetingText: null,
  selectedTemplate: 'matched_first',
  isJDLoading: false,
  isGreetingLoading: false,
  error: null,
  generationError: null,
  setResume: (resume) => set((prev) => ({ ...prev, resume })),
  setAIConfig: (config) => set((prev) => ({ ...prev, aiConfig: config })),
  setJDInfo: (jd) => set((prev) => ({ ...prev, jdInfo: jd })),
  setJDImage: (jdImage) => set((prev) => ({ ...prev, jdImage })),
  setGreetingResult: (result) => set((prev) => ({ ...prev, greetingResult: result })),
  setGreetingText: (text) => set((prev) => ({ ...prev, greetingText: text })),
  setSelectedTemplate: (template) => set((prev) => ({ ...prev, selectedTemplate: template })),
  setJDLoading: (loading) => set((prev) => ({ ...prev, isJDLoading: loading })),
  setGreetingLoading: (loading) => set((prev) => ({ ...prev, isGreetingLoading: loading })),
  setError: (error) => set((prev) => ({ ...prev, error })),
  setGenerationError: (error) => set((prev) => ({ ...prev, generationError: error })),
}));

function App() {
  const [state, setState] = React.useState(store.getState());

  React.useEffect(() => {
    const loadData = async () => {
      try {
        console.log('Loading data from storage...');
        const [resume, aiConfig, temporary] = await Promise.all([
          StorageManager.getResume(),
          StorageManager.getAIConfig(),
          StorageManager.getTemporaryData(),
        ]);
        console.log('Loaded data:', { resume, aiConfig, temporary });
        const greetingText = temporary.greeting?.text || null;
        const newState = {
          resume,
          aiConfig,
          jdInfo: temporary.jdInfo || null,
          jdImage: temporary.jdImage || null,
          greetingResult: temporary.greeting || null,
          greetingText,
          selectedTemplate: temporary.greeting?.template || temporary.selectedTemplate || 'matched_first',
          isJDLoading: false,
          isGreetingLoading: false,
          error: null,
          generationError: null,
        };
        store.setState((prev) => ({ ...prev, ...newState }));
        setState(store.getState());
        console.log('State updated');
      } catch (error) {
        console.error('Failed to load data:', error);
        alert('加载数据失败，请重试');
      }
    };

    loadData();

    // Subscribe to store changes to trigger re-render
    const unsubscribe = store.subscribe(() => {
      // Force new object reference to trigger React re-render
      const state = store.getState();
      setState({ ...state });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleMessage = (message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
    if (message.type === 'JD_INFO' && message.data) {
      store.setState((prev) => ({ ...prev, jdInfo: message.data }));
    }
  };

  chrome.runtime.onMessage.addListener(handleMessage);

  React.useEffect(() => {
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const handlersRef = React.useRef({
    handlePasteImage: null as ((imageData: string) => Promise<void>) | null,
    handleClearImage: null as (() => void) | null,
    handleGenerateGreeting: null as (() => Promise<void>) | null,
    handleCopyGreeting: null as (() => Promise<void>) | null,
    handleTemplateChange: null as ((template: GreetingTemplate) => void) | null,
    handleGreetingTextChange: null as ((text: string) => void) | null,
  });

  React.useEffect(() => {
    handlersRef.current.handlePasteImage = async (imageData: string) => {
      try {
        console.log('handlePasteImage called');

        // 先清除旧的岗位数据
        await StorageManager.clearJDData();

        store.setState((prev) => ({
          ...prev,
          isJDLoading: true,
          error: null,
          jdImage: null,
          jdInfo: null,
          generationError: null,
        }));

        // 记录起始时间，用于识别新解析的结果
        const startTime = Date.now();

        // 发送消息到后台脚本
        chrome.runtime.sendMessage({
          type: 'EXTRACT_JD_FROM_IMAGE',
          imageData: imageData,
        });

        // 由于 AI 处理可能较长时间，使用轮询等待结果
        const pollForResult = async (maxAttempts = 60, interval = 1000): Promise<JDInfo | null> => {
          // 第一次检查先跳过，因为刚设置了 null
          await new Promise(resolve => setTimeout(resolve, interval));

          for (let i = 1; i < maxAttempts; i++) {
            const temporaryData = await StorageManager.getTemporaryData();
            // 检查是否有新数据（通过 createdAt 判断是否是在我们开始之后创建的）
            if (temporaryData?.jdInfo && temporaryData?.jdImage) {
              const jdImageCreatedAt = new Date(temporaryData.jdImage.createdAt).getTime();
              // 只接受在 startTime 之后创建的数据
              if (jdImageCreatedAt >= startTime) {
                console.log(`Found new JD info at attempt ${i}`);
                return temporaryData.jdInfo;
              }
            }
            console.log(`Polling attempt ${i}, no new data yet`);
            // 等待后再次检查
            await new Promise(resolve => setTimeout(resolve, interval));
          }
          return null;
        };

        const jdInfo = await pollForResult();
        if (!jdInfo) {
          throw new Error('解析超时，请稍后重试');
        }

        console.log('JD info retrieved:', jdInfo);
        const jdImage = {
          id: `jd-image-${Date.now()}`,
          imageData,
          createdAt: new Date().toISOString(),
        };

        store.setState((prev) => ({
          ...prev,
          jdInfo,
          jdImage,
          isJDLoading: false,
          error: null,
          generationError: null,
        }));

        // 使用新的 setJDData 方法保存，确保旧数据被清除
        await StorageManager.setJDData(jdInfo, jdImage);
      } catch (error) {
        console.error('Failed to extract JD from image:', error);
        const errorMessage = (error as Error).message;
        const isJDError = errorMessage.includes('岗位') || errorMessage.includes('截图');
        store.setState((prev) => ({
          ...prev,
          error: isJDError ? errorMessage : null,
          generationError: isJDError ? null : errorMessage,
          isJDLoading: false
        }));
      }
    };

    handlersRef.current.handleClearImage = () => {
      console.log('handleClearImage called');
      store.setState((prev) => ({
        ...prev,
        jdImage: null,
        jdInfo: null,
        error: null,
        generationError: null,
      }));

      // 使用新的 clearJDData 方法清除存储
      StorageManager.clearJDData();
    };

    handlersRef.current.handleGenerateGreeting = async () => {
      const currentState = store.getState();

      // Check prerequisites
      if (!currentState.resume) {
        store.setState((prev) => ({ ...prev, generationError: '请先上传简历' }));
        return;
      }
      if (!currentState.aiConfig) {
        store.setState((prev) => ({ ...prev, generationError: '请先配置AI' }));
        return;
      }
      if (!currentState.jdInfo) {
        store.setState((prev) => ({ ...prev, generationError: '请先上传岗位截图' }));
        return;
      }

      try {
        store.setState((prev) => ({ ...prev, isGreetingLoading: true, generationError: null }));

        // 记录起始时间
        const startTime = Date.now();

        // 发送消息到后台脚本
        chrome.runtime.sendMessage({
          type: 'GENERATE_GREETING',
          resume: currentState.resume,
          jd: currentState.jdInfo,
          template: currentState.selectedTemplate,
        });

        // 使用轮询等待结果
        const pollForResult = async (maxAttempts = 30, interval = 1000): Promise<GreetingResult | null> => {
          // 第一次检查先跳过
          await new Promise(resolve => setTimeout(resolve, interval));

          for (let i = 1; i < maxAttempts; i++) {
            const temporaryData = await StorageManager.getTemporaryData();
            // 检查是否有新数据（通过 generatedAt 判断是否是在我们开始之后创建的）
            if (temporaryData?.greeting) {
              const generatedAt = new Date(temporaryData.greeting.generatedAt).getTime();
              // 只接受在 startTime 之后创建的数据，并且模板匹配
              if (generatedAt >= startTime && temporaryData.greeting.template === currentState.selectedTemplate) {
                console.log(`Found new greeting at attempt ${i}`);
                return temporaryData.greeting;
              }
            }
            console.log(`Polling attempt ${i}, no new data yet`);
            await new Promise(resolve => setTimeout(resolve, interval));
          }
          return null;
        };

        const greetingResult = await pollForResult();
        if (!greetingResult) {
          throw new Error('生成超时，请稍后重试');
        }

        console.log('Greeting generated:', greetingResult);
        store.setState((prev) => ({
          ...prev,
          greetingResult,
          greetingText: greetingResult.text,
          isGreetingLoading: false,
          generationError: null,
        }));

        await StorageManager.updateTemporaryData({ greeting: greetingResult });
      } catch (error) {
        console.error('Failed to generate greeting:', error);
        store.setState((prev) => ({
          ...prev,
          generationError: (error as Error).message,
          isGreetingLoading: false
        }));
      }
    };

    handlersRef.current.handleCopyGreeting = async () => {
      const greetingText = store.getState().greetingText;
      if (!greetingText) return;
      try {
        await navigator.clipboard.writeText(greetingText);
        // Success indicator is handled in GreetingEditor component
      } catch (error) {
        console.error('Failed to copy:', error);
        alert('复制失败');
      }
    };

    handlersRef.current.handleTemplateChange = (template: GreetingTemplate) => {
      console.log('handleTemplateChange called:', template);
      store.setState((prev) => ({ ...prev, selectedTemplate: template, generationError: null }));

      // Save selected template to storage
      StorageManager.updateTemporaryData({ selectedTemplate: template });
    };

    handlersRef.current.handleGreetingTextChange = async (text: string) => {
      console.log('handleGreetingTextChange called, text length:', text.length);
      store.setState((prev) => ({ ...prev, greetingText: text }));

      // Save edited text to storage immediately
      const currentState = store.getState();
      if (currentState.greetingResult) {
        const updatedGreeting: GreetingResult = {
          ...currentState.greetingResult,
          text,
        };
        await StorageManager.updateTemporaryData({ greeting: updatedGreeting });
        store.setState((prev) => ({ ...prev, greetingResult: updatedGreeting }));
      }
    };

  }, []);

  const onPasteImage = React.useCallback((imageData: string) => {
    handlersRef.current.handlePasteImage?.(imageData);
  }, []);

  const onClearImage = React.useCallback(() => {
    handlersRef.current.handleClearImage?.();
  }, []);

  const onGenerateGreeting = React.useCallback(() => {
    handlersRef.current.handleGenerateGreeting?.();
  }, []);

  const onCopyGreeting = React.useCallback(() => {
    handlersRef.current.handleCopyGreeting?.();
  }, []);

  const onTemplateChange = React.useCallback((template: GreetingTemplate) => {
    handlersRef.current.handleTemplateChange?.(template);
  }, []);

  const onGreetingTextChange = React.useCallback((text: string) => {
    handlersRef.current.handleGreetingTextChange?.(text);
  }, []);

  return React.createElement('div', { className: 'p-4 min-h-[600px]' },
    React.createElement('div', { className: 'mb-6' },
      React.createElement('h1', { className: 'text-xl font-bold mb-1', style: { color: 'var(--color-primary)' } }, 'BOSS直聘AI招呼助手'),
      React.createElement('p', { className: 'text-sm text-gray-500' }, 'AI驱动，一键生成高回复率招呼语')
    ),
    state.error && React.createElement('div', { className: 'mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm' },
      state.error,
      React.createElement('button', {
        onClick: () => store.setState((prev) => ({ ...prev, error: null })),
        className: 'ml-2 text-red-800 hover:text-red-900'
      }, String.fromCharCode(10005))
    ),

    React.createElement(JDImageComponent, {
      jdInfo: state.jdInfo,
      jdImage: state.jdImage,
      onPasteImage,
      onClearImage,
      isLoading: state.isJDLoading,
      error: state.error
    }),

    React.createElement(TemplateSelector, {
      selectedTemplate: state.selectedTemplate,
      onTemplateChange,
      disabled: false
    }),

    React.createElement('div', { className: 'mb-6' },
      React.createElement('h2', { className: 'text-lg font-bold mb-3 flex items-center gap-2', style: { color: 'var(--color-primary)' } },
        React.createElement('span', null, '✨ 招呼语'),
        state.generationError && React.createElement('span', { className: 'ml-2 text-xs bg-red-500 text-white px-2 py-1 rounded' }, state.generationError),
      ),
      React.createElement(GreetingEditor, {
        greeting: state.greetingResult,
        isGenerating: state.isGreetingLoading,
        onGenerate: onGenerateGreeting,
        onCopy: onCopyGreeting,
        onTextChange: onGreetingTextChange,
      })
    ),

    React.createElement(ResumeManager, {
      resume: state.resume,
      aiConfig: state.aiConfig,
      onResumeChange: (resume) => store.setState((prev) => ({ ...prev, resume }))
    }),

    React.createElement(AIConfigComponent, {
      config: state.aiConfig,
      onConfigChange: (config) => store.setState((prev) => ({ ...prev, aiConfig: config }))
    })
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(React.createElement(App));
