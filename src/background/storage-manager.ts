/**
 * Chrome Storage Manager
 * Handles all storage operations using chrome.storage.local
 */

import { ResumeData, AIConfig, CustomPrompts, TemporaryData, STORAGE_KEYS } from '../shared/types';

/**
 * Storage Manager class
 */
export class StorageManager {
  /**
   * Get resume data
   */
  static async getResume(): Promise<ResumeData | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.RESUME) as any;
    return result[STORAGE_KEYS.RESUME] || null;
  }

  /**
   * Set resume data - 先清除旧数据再设置新数据
   */
  static async setResume(resume: ResumeData): Promise<void> {
    // 先清除旧简历数据
    await chrome.storage.local.remove(STORAGE_KEYS.RESUME);
    // 设置新简历数据
    await chrome.storage.local.set({ [STORAGE_KEYS.RESUME]: resume });
    console.log('[StorageManager] 简历已更新，旧数据已清除');
  }

  /**
   * Delete resume data
   */
  static async deleteResume(): Promise<void> {
    await chrome.storage.local.remove(STORAGE_KEYS.RESUME);
  }

  /**
   * Get AI configuration
   */
  static async getAIConfig(): Promise<AIConfig | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.AI_CONFIG) as any;
    return result[STORAGE_KEYS.AI_CONFIG] || null;
  }

  /**
   * Set AI configuration - 先清除旧数据再设置新数据
   */
  static async setAIConfig(config: AIConfig): Promise<void> {
    // 先清除旧AI配置
    await chrome.storage.local.remove(STORAGE_KEYS.AI_CONFIG);
    // 设置新AI配置
    await chrome.storage.local.set({ [STORAGE_KEYS.AI_CONFIG]: config });
    console.log('[StorageManager] AI配置已更新，旧数据已清除');
  }

  /**
   * Get custom prompts
   */
  static async getPrompts(): Promise<CustomPrompts> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.PROMPTS) as any;
    return result[STORAGE_KEYS.PROMPTS] || null;
  }

  /**
   * Set custom prompts
   */
  static async setPrompts(prompts: CustomPrompts): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEYS.PROMPTS]: prompts });
  }

  /**
   * Get temporary data
   */
  static async getTemporaryData(): Promise<TemporaryData> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.TEMPORARY) as any;
    return result[STORAGE_KEYS.TEMPORARY] || {};
  }

  /**
   * Set temporary data
   */
  static async setTemporaryData(data: TemporaryData): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEYS.TEMPORARY]: data });
  }

  /**
   * Update partial temporary data
   */
  static async updateTemporaryData(updates: Partial<TemporaryData>): Promise<void> {
    const current = await this.getTemporaryData();
    await this.setTemporaryData({ ...current, ...updates });
  }

  /**
   * 清除岗位相关数据（图片和解析结果）
   */
  static async clearJDData(): Promise<void> {
    const current = await this.getTemporaryData();
    await this.setTemporaryData({
      ...current,
      jdInfo: undefined,
      jdImage: undefined,
    });
    console.log('[StorageManager] 岗位数据已清除');
  }

  /**
   * 设置新岗位数据 - 先清除旧数据再设置新数据
   */
  static async setJDData(jdInfo: TemporaryData['jdInfo'], jdImage: TemporaryData['jdImage']): Promise<void> {
    const current = await this.getTemporaryData();
    // 清除旧岗位数据并设置新数据
    await this.setTemporaryData({
      ...current,
      jdInfo,
      jdImage,
    });
    console.log('[StorageManager] 岗位数据已更新，旧数据已清除');
  }

  /**
   * Clear all storage data
   */
  static async clearAll(): Promise<void> {
    await chrome.storage.local.clear();
  }

  /**
   * 获取存储使用情况
   */
  static async getStorageUsage(): Promise<{ used: number; total: number; percentage: number }> {
    const bytesInUse = await chrome.storage.local.getBytesInUse();
    // chrome.storage.local 的默认配额是 5MB (5242880 bytes)
    const total = 5242880;
    return {
      used: bytesInUse,
      total,
      percentage: Math.round((bytesInUse / total) * 100),
    };
  }
}
