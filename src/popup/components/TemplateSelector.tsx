import React from 'react';
import { MessageSquare, Sparkles } from 'lucide-react';
import { GreetingTemplate } from '../../shared/types';

interface TemplateSelectorProps {
  selectedTemplate: GreetingTemplate;
  onTemplateChange: (template: GreetingTemplate) => void;
  disabled?: boolean;
}

const TEMPLATES: Array<{
  value: GreetingTemplate;
  label: string;
  icon: React.ElementType;
}> = [
  {
    value: 'matched_first',
    label: '匹配岗位',
    icon: Sparkles,
  },
  {
    value: 'unmatched_first',
    label: '不匹配岗位',
    icon: MessageSquare,
  },
];

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  selectedTemplate,
  onTemplateChange,
  disabled = false,
}) => {
  return (
    <div className="mb-4">
      <div className="grid grid-cols-2 gap-2">
        {TEMPLATES.map((template) => {
          const Icon = template.icon;
          const isSelected = selectedTemplate === template.value;

          const buttonClass = disabled
            ? 'border-gray-200 bg-gray-100 cursor-not-allowed opacity-50'
            : isSelected
              ? 'border-[var(--color-primary)] bg-blue-50'
              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50';

          const iconClass = isSelected ? 'text-[var(--color-primary)]' : 'text-gray-500';
          const textClass = isSelected ? 'text-[var(--color-primary)]' : 'text-gray-700';

          return (
            <button
              key={template.value}
              onClick={() => onTemplateChange(template.value)}
              disabled={disabled}
              className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-lg border-2 transition-all ${buttonClass}`}
              title={template.label}
            >
              <Icon size={18} className={iconClass} />
              <span className={`text-xs font-medium ${textClass}`}>
                {template.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
