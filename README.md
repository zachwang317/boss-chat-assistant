# BOSS直聘AI招呼助手

AI驱动的Chrome浏览器插件，一键生成高回复率招呼语。

## 功能特点

- **简历管理**：上传PDF/DOCX简历，本地解析
- **AI配置**：支持OpenAI、Claude、DeepSeek等兼容API
- **智能分析**：自动分析简历与岗位匹配度
- **话术生成**：根据匹配度自动生成4种场景的话术
- **一键复制**：快速复制话术到BOSS直聘

## 开发环境

### 安装依赖

```bash
npm install
```

### 构建图标

```bash
cd public/icons
npm install canvas
node make-icons.js
cd ../..
```

### 开发模式

```bash
npm run dev
```

### 生产构建

```bash
npm run build
```

### 清理构建

```bash
npm run clean
```

## 安装插件

1. 运行 `npm run build`
2. 打开 Chrome 浏览器
3. 访问 `chrome://extensions/`
4. 开启"开发者模式"
5. 点击"加载已解压的扩展程序"
6. 选择 `dist` 目录

## 使用方法

1. 在BOSS直聘打开岗位详情页
2. 点击插件图标打开 popup
3. 上传简历
4. 配置AI API（OpenAI兼容格式）
5. 提取岗位信息
6. 分析匹配度
7. 选择话术模板
8. 生成话术
9. 复制到BOSS直聘

## 技术栈

- React 18 + TypeScript
- Tailwind CSS
- Chrome Extension Manifest V3
- PDF.js + JSZip (简历解析)
- Zustand (状态管理)

## 项目结构

```
boss-helper/
├── manifest.json
├── package.json
├── tsconfig.json
├── webpack.config.js
├── public/
│   └── icons/
├── src/
│   ├── popup/               # Popup界面
│   │   ├── popup.html
│   │   ├── popup.tsx
│   │   └── components/
│   ├── content/             # Content Script
│   │   ├── content.ts
│   │   ├── JD-extractor.ts
│   │   └── boss-selectors.ts
│   ├── background/           # Background Service Worker
│   │   ├── background.ts
│   │   ├── storage-manager.ts
│   │   ├── ai-service.ts
│   │   └── resume-parser.ts
│   ├── shared/
│   │   ├── types/
│   │   └── constants/
│   └── styles/
└── dist/
```
