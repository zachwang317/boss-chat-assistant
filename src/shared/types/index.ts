// Resume data types
export interface ResumeData {
  id: string;
  fileName: string;
  fileData: string; // base64 encoded file content
  fileType: 'pdf' | 'docx' | 'doc';
  uploadedAt: string;
  size: number;
  parsedText?: string; // parsed text content (cached)
  parsedAt?: string; // when resume was last parsed
  summary?: string; // summary of key information (cached)
  summarizedAt?: string; // when resume was last summarized
}

// Resume summary key information
export interface ResumeSummary {
  name?: string;
  phone?: string;
  email?: string;
  education?: string; // educational background summary
  experience?: string; // work experience summary
  skills?: string; // technical skills
  projects?: string; // key projects
}

// Parsed resume (internal use)
export interface ParsedResume {
  text: string;
}

// Job Description (JD) information
export interface JDInfo {
  jobTitle: string;
  companyName: string;
  jobInfo: string; // 合并的岗位信息（岗位描述+职责+要求等）
  salary: string;
  location: string;
  url: string;
}

// JD Image data (from screenshot)
export interface JDImageData {
  id: string;
  imageData: string; // base64 image data (data:image/png;base64,...)
  createdAt: string;
}

// AI configuration
export interface AIConfig {
  provider: 'openai' | 'claude' | 'deepseek' | 'volcengine' | 'volcengine-1.8' | 'volcengine-1.6-flash' | 'custom';
  apiKey: string;
  baseUrl: string; // API base URL
  model: string;
}

// Greeting template types
export type GreetingTemplate = 'matched_first' | 'unmatched_first';

// Greeting result
export interface GreetingResult {
  text: string;
  template: GreetingTemplate;
  generatedAt: string;
}

// Storage keys
export const STORAGE_KEYS = {
  RESUME: 'boss_helper_resume',
  JD_IMAGE: 'boss_helper_jd_image',
  AI_CONFIG: 'boss_helper_ai_config',
  PROMPTS: 'boss_helper_prompts',
  TEMPORARY: 'boss_helper_temporary',
} as const;

// Message types for extension communication
export type ExtensionMessage =
  | { type: 'PARSE_RESUME', resume: ResumeData }
  | { type: 'EXTRACT_JD_FROM_IMAGE', imageData: string }
  | { type: 'JD_INFO', data: JDInfo }
  | { type: 'GENERATE_GREETING', resume: ResumeData, jd?: JDInfo, template: GreetingTemplate };

// Custom prompts
export interface CustomPrompts {
  matchedFirstGreeting: string;
  unmatchedFirstGreeting: string;
}

// Temporary storage data
export interface TemporaryData {
  jdInfo?: JDInfo;
  jdImage?: JDImageData;
  greeting?: GreetingResult;
  selectedTemplate?: GreetingTemplate;
}
