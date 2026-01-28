import { AIService } from './ai-service';
import { ResumeParser } from './resume-parser';
import { StorageManager } from './storage-manager';

import {
  DEFAULT_PROMPTS,
  DEFAULT_EXTRACT_JD_FROM_IMAGE_PROMPT,
  replacePromptVariables,
} from '../shared/constants/prompts';

import type {
  ResumeData,
  JDInfo,
  JDImageData,
  GreetingTemplate,
  GreetingResult,
  TemporaryData,
  ExtensionMessage,
} from '../shared/types';

/**
 * Background script for BOSS直聘聘AI招呼助手
 * Handles all extension background tasks
 */

// Message handler
type MessageHandler = (message: ExtensionMessage) => Promise<any> | void;

/**
 * Register message handlers
 */
const messageHandlers: Record<string, MessageHandler> = {
  PARSE_RESUME: async (message) => {
    console.log('PARSE_RESUME message received');
    const msg = message as Extract<ExtensionMessage, { type: 'PARSE_RESUME' }>;
    if (!msg.resume) {
      console.error('No resume data in message');
      return;
    }

    try {
      const parsedResume = await ResumeParser.parse(msg.resume.fileData, msg.resume.fileType);
      console.log('Resume parsed successfully');

      const updatedResume: ResumeData = {
        ...msg.resume,
        parsedText: parsedResume.text,
        parsedAt: new Date().toISOString(),
      };
      await StorageManager.setResume(updatedResume);
      console.log('Resume stored successfully');
    } catch (error) {
      console.error('Error parsing resume:', error);
      throw error;
    }
  },

  EXTRACT_JD_FROM_IMAGE: async (message) => {
    console.log('EXTRACT_JD_FROM_IMAGE message received');
    const msg = message as Extract<ExtensionMessage, { type: 'EXTRACT_JD_FROM_IMAGE' }>;

    try {
      // Get AI configuration
      const aiConfig = await StorageManager.getAIConfig();
      if (!aiConfig) {
        throw new Error('AI configuration not found');
      }

      // Call AI service to extract JD from image
      const aiService = new AIService(aiConfig);
      const result = await aiService.extractJDFromImage(
        msg.imageData,
        DEFAULT_EXTRACT_JD_FROM_IMAGE_PROMPT
      );

      // Create JDImageData object
      const jdImage: JDImageData = {
        id: `jd-image-${Date.now()}`,
        imageData: msg.imageData,
        createdAt: new Date().toISOString(),
      };

      // Store result
      await StorageManager.updateTemporaryData({ jdInfo: result, jdImage });

      console.log('JD extraction completed:', result);
      return result;
    } catch (error) {
      console.error('JD extraction error:', error);
      throw error;
    }
  },

  JD_INFO: async (message) => {
    console.log('JD_INFO message received');
    const msg = message as Extract<ExtensionMessage, { type: 'JD_INFO' }>;
    await StorageManager.updateTemporaryData({ jdInfo: msg.data });
  },

  GENERATE_GREETING: async (message) => {
    console.log('GENERATE_GREETING message received');
    const msg = message as Extract<ExtensionMessage, { type: 'GENERATE_GREETING' }>;

    try {
      // Get data from storage
      const resume = msg.resume || await StorageManager.getResume();
      const temporaryData = await StorageManager.getTemporaryData();
      const jd = temporaryData?.jdInfo || msg.jd;
      console.log('Data loaded - resume:', !!resume, 'jd:', !!jd);

      // Get AI configuration
      const aiConfig = await StorageManager.getAIConfig();
      if (!aiConfig) {
        throw new Error('AI configuration not found');
      }

      // Check if job info exists
      if (!jd) {
        throw new Error('岗位信息不存在，请先上传或解析岗位图片');
      }

      // Check job info completeness
      if (!jd.jobTitle || !jd.jobInfo) {
        throw new Error('岗位信息不完整，请重新解析岗位图片');
      }

      // Check resume exists
      if (!resume) {
        throw new Error('简历信息不存在，请先上传简历');
      }

      // Get or parse resume text
      let resumeText = resume.parsedText;
      if (!resumeText) {
        console.log('Resume not parsed yet, parsing now...');
        const parsedResume = await ResumeParser.parse(resume.fileData, resume.fileType);
        resumeText = parsedResume.text;

        // Cache parsed text in storage
        const updatedResume: ResumeData = {
          ...resume,
          parsedText: resumeText,
          parsedAt: new Date().toISOString(),
        };
        await StorageManager.setResume(updatedResume);
      }

      // Build prompt based on template
      let prompt: string;
      const variables: Record<string, string> = {
        jobTitle: jd.jobTitle,
        jobInfo: jd.jobInfo,
        resumeText: resumeText,
      };

      switch (msg.template) {
        case 'matched_first':
          prompt = DEFAULT_PROMPTS.matchedFirstGreeting;
          break;
        case 'unmatched_first':
          prompt = DEFAULT_PROMPTS.unmatchedFirstGreeting;
          break;
        default:
          throw new Error(`Unknown template: ${msg.template}`);
      }

      const finalPrompt = replacePromptVariables(prompt, variables);

      // Call AI
      const aiService = new AIService(aiConfig);
      const greetingText = await aiService.chatCompletion(
        [{ role: 'user', content: finalPrompt }],
        0.7
      );

      const result: GreetingResult = {
        text: greetingText,
        template: msg.template,
        generatedAt: new Date().toISOString(),
      };

      // Store result
      await StorageManager.updateTemporaryData({ greeting: result });
      console.log('Greeting generated successfully:', result);
      return result;
    } catch (error) {
      console.error('Greeting generation error:', error);
      throw error;
    }
  },
};

/**
 * Extract JD information from current page
 */
export function extractJDInfo(): JDInfo | null {
  console.log('extractJDInfo called');
  return null;
}

/**
 * Generate greeting message directly based on template
 */
export async function generateGreeting(
  resume: ResumeData,
  jd: JDInfo | undefined,
  template: GreetingTemplate
): Promise<GreetingResult> {
  try {
    // Check if job info exists
    if (!jd) {
      throw new Error('岗位信息不存在，请先上传或解析岗位图片');
    }

    // Check job info completeness
    if (!jd.jobTitle || !jd.jobInfo) {
      throw new Error('岗位信息不完整，请重新解析岗位图片');
    }

    // Get AI configuration
    const aiConfig = await StorageManager.getAIConfig();
    if (!aiConfig) {
      throw new Error('AI configuration not found');
    }

    // Get or parse resume text
    let resumeText = resume.parsedText;
    if (!resumeText) {
      console.log('Resume not parsed yet in generateGreeting, parsing now...');
      const parsedResume = await ResumeParser.parse(resume.fileData, resume.fileType);
      resumeText = parsedResume.text;

      // Cache parsed text in storage
      const updatedResume: ResumeData = {
        ...resume,
        parsedText: resumeText,
        parsedAt: new Date().toISOString(),
      };
      await StorageManager.setResume(updatedResume);
    }

    // Build prompt based on template
    let prompt: string;
    const variables: Record<string, string> = {
      jobTitle: jd.jobTitle,
      jobInfo: jd.jobInfo,
      resumeText: resumeText,
    };

    switch (template) {
      case 'matched_first':
        prompt = DEFAULT_PROMPTS.matchedFirstGreeting;
        break;
      case 'unmatched_first':
        prompt = DEFAULT_PROMPTS.unmatchedFirstGreeting;
        break;
      default:
        throw new Error(`Unknown template: ${template}`);
    }

    const finalPrompt = replacePromptVariables(prompt, variables);

    // Call AI
    const aiService = new AIService(aiConfig);
    const greetingText = await aiService.chatCompletion(
      [{ role: 'user', content: finalPrompt }],
      0.7
    );

    const result: GreetingResult = {
      text: greetingText,
      template,
      generatedAt: new Date().toISOString(),
    };

    // Store result
    await StorageManager.updateTemporaryData({ greeting: result });

    return result;
  } catch (error) {
    console.error('Greeting generation error:', error);
    throw error;
  }
}

/**
 * Extension message listener
 */
chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  console.log('Message received:', message.type);

  const handler = messageHandlers[message.type];
  if (handler) {
    console.log('Calling handler for:', message.type);
    Promise.resolve(handler(message))
      .then((result) => {
        console.log('Handler result:', result);
        sendResponse({ success: true, data: result });
      })
      .catch((error) => {
        console.error('Handler error:', error);
        sendResponse({ success: false, error: String(error) });
      });
  } else {
    console.error('Unknown message type:', message.type);
    sendResponse({ success: false, error: 'Unknown message type' });
  }
  // Return true to keep message channel open for async response
  return true;
});

/**
 * Extension startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('BOSS直聘聘AI招呼助手 started');
});
