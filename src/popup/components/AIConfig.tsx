import React from 'react';
import { Key, Globe, Save, TestTube, CheckCircle, XCircle, Loader2, ChevronDown, Check } from 'lucide-react';
import { AIConfig as AIConfigType } from '../../shared/types';
import { StorageManager } from '../../background/storage-manager';
import { AIService } from '../../background/ai-service';

interface AIConfigProps {
  config: AIConfigType | null;
  onConfigChange: (config: AIConfigType | null) => void;
}

const PRESETS = [
  {
    value: 'volcengine-1.8',
    label: '豆包1.8',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    model: 'doubao-seed-1-8-251228',
  },
  {
    value: 'volcengine-1.6-flash',
    label: '豆包1.6 flash',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    model: 'doubao-seed-1-6-flash-250828',
  },
];

export const AIConfig: React.FC<AIConfigProps> = ({ config, onConfigChange }) => {
  const [formData, setFormData] = React.useState<Partial<AIConfigType>>(
    config || { provider: 'volcengine-1.6-flash', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-seed-1-6-flash-250828' }
  );
  const [isTesting, setIsTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<'success' | 'error' | null>(null);
  const [isConfigured, setIsConfigured] = React.useState(!!config);
  const [isExpanded, setIsExpanded] = React.useState(!config);
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [selectedPreset, setSelectedPreset] = React.useState('volcengine-1.6-flash');
  const isInitializedRef = React.useRef(false);

  React.useEffect(() => {
    setIsConfigured(!!config);

    // 只在首次加载且config存在时设置展开状态，之后不再自动改变展开状态
    if (!isInitializedRef.current && config) {
      isInitializedRef.current = true;
      setIsExpanded(false);
    }

    if (config) {
      setFormData(config);
      // 通过 provider 来查找预设，因为两个豆包模型的 baseUrl 相同
      const preset = PRESETS.find(p => p.value === config.provider);
      if (preset) {
        setSelectedPreset(preset.value);
      }
    }
  }, [config]);

  const handleChange = (field: keyof AIConfigType, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePresetChange = (presetValue: string) => {
    setSelectedPreset(presetValue);
    const preset = PRESETS.find(p => p.value === presetValue);
    if (preset) {
      setFormData(prev => ({
        ...prev,
        provider: preset.value as AIConfigType['provider'],
        baseUrl: preset.baseUrl,
        model: preset.model,
      }));
    }
  };

  const handleSave = async () => {
    if (!formData.apiKey || !formData.baseUrl || !formData.model) {
      alert('请填写完整的配置信息');
      return;
    }

    const newConfig: AIConfigType = {
      provider: formData.provider || 'volcengine-1.6-flash',
      apiKey: formData.apiKey,
      baseUrl: formData.baseUrl,
      model: formData.model,
    };

    await StorageManager.setAIConfig(newConfig);
    onConfigChange(newConfig);
    setIsConfigured(true);
    setIsExpanded(false);
    setTestResult(null);
    alert('配置已保存');
  };

  const handleTest = async () => {
    if (!formData.apiKey || !formData.baseUrl || !formData.model) {
      alert('请填写完整的配置信息');
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      const aiService = new AIService({
        provider: formData.provider || 'volcengine-1.6-flash',
        apiKey: formData.apiKey,
        baseUrl: formData.baseUrl,
        model: formData.model,
      });

      const result = await aiService.testConnection();
      setTestResult(result ? 'success' : 'error');
      alert(result ? '连接测试成功' : '连接测试失败，请检查API密钥和网络连接');
    } catch (error) {
      console.error('连接测试失败:', error);
      setTestResult('error');
      alert('连接测试失败，请检查配置信息');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Key size={20} className={isConfigured ? "text-green-500" : "text-[var(--color-primary)]"} />
          AI模型
          {isConfigured && <Check size={16} className="text-green-500" />}
        </h3>
        <button className="text-gray-400 hover:text-gray-600">
          {isExpanded ? <ChevronDown size={18} style={{ transform: 'rotate(180deg)' }} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {isExpanded && (
        <div className="card space-y-3">
          <div>
            <select
              value={selectedPreset}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="input"
            >
              {PRESETS.map(preset => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="text"
              value={formData.baseUrl || ''}
              onChange={(e) => handleChange('baseUrl', e.target.value)}
              placeholder="https://ark.cn-beijing.volces.com/api/v3"
              className="input"
            />
          </div>

          <div>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                value={formData.apiKey || ''}
                onChange={(e) => handleChange('apiKey', e.target.value)}
                placeholder="a66702cc-..."
                className="input pr-10"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showApiKey ? '👁' : '🔒'}
              </button>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleSave}
              className="btn btn-primary flex-1 flex items-center justify-center gap-2"
            >
              <Save size={18} />
              保存
            </button>
            <button
              onClick={handleTest}
              disabled={isTesting}
              className="btn btn-secondary flex items-center gap-2"
            >
              {isTesting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : testResult === 'success' ? (
                <CheckCircle size={18} className="text-green-500" />
              ) : testResult === 'error' ? (
                <XCircle size={18} className="text-red-500" />
              ) : (
                <TestTube size={18} />
              )}
              {isTesting ? '测试中...' : '测试连接'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
