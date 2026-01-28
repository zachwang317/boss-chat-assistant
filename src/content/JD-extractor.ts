/**
 * JD Extractor
 * Extracts job description information from BOSS直聘 pages
 */

import { JDInfo } from '../shared/types';
import {
  extractJobTitle,
  extractCompanyName,
  extractJobDescription,
  extractJobRequirements,
  extractSalary,
  extractLocation,
  isJobDetailPage,
} from './boss-selectors';

/**
 * Extract complete JD information from current page
 */
export function extractJDInfo(): JDInfo | null {
  if (!isJobDetailPage()) {
    console.log('Not a job detail page');
    return null;
  }

  const jdInfo: JDInfo = {
    jobTitle: extractJobTitle() || "未知岗位",
    companyName: extractCompanyName() || "未知公司",
    jobInfo: extractJobTitle() + "\n" + extractJobDescription() + "\n" + extractJobRequirements() || "",
    salary: extractSalary() || "薪资面议",
    location: extractLocation() || "未知地点",
    url: window.location.href,
  };

  // Validate required fields
  if (!jdInfo.jobTitle || jdInfo.jobInfo === "") {
    console.warn('Failed to extract job info');
    return null;
  }

  return jdInfo;
}

/**
 * Debounce function
 */
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Watch for page changes and extract JD info
 */
export class JDWatcher {
  private lastUrl: string = '';
  private lastJD: JDInfo | null = null;
  private observer: MutationObserver | null = null;
  private onJDChange: (jd: JDInfo) => void;

  constructor(onJDChange: (jd: JDInfo) => void) {
    this.onJDChange = onJDChange;
  }

  /**
   * Start watching
   */
  start(): void {
    // Initial extraction
    this.extractAndNotify();

    // Watch for URL changes (SPA navigation)
    this.watchUrlChanges();

    // Watch for DOM changes (content loading)
    this.watchDOMChanges();
  }

  /**
   * Stop watching
   */
  stop(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  /**
   * Extract JD info and notify if changed
   */
  private extractAndNotify(): void {
    const jdInfo = extractJDInfo();
    if (jdInfo && this.hasChanged(jdInfo)) {
      this.lastJD = jdInfo;
      this.onJDChange(jdInfo);
    }
  }

  /**
   * Check if JD info has changed
   */
  private hasChanged(newJD: JDInfo): boolean {
    if (!this.lastJD) return true;

    return (
      this.lastJD.jobTitle !== newJD.jobTitle ||
      this.lastJD.companyName !== newJD.companyName ||
      this.lastJD.url !== newJD.url
    );
  }

  /**
   * Watch for URL changes
   */
  private watchUrlChanges(): void {
    const checkUrl = debounce(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== this.lastUrl) {
        this.lastUrl = currentUrl;
        this.extractAndNotify();
      }
    }, 500);

    // Check URL periodically
    setInterval(checkUrl, 1000);

    // Also check on hashchange
    window.addEventListener('hashchange', checkUrl);
  }

  /**
   * Watch for DOM changes
   */
  private watchDOMChanges(): void {
    const debouncedExtract = debounce(() => {
      this.extractAndNotify();
    }, 1000);

    // Observe document body for changes
    this.observer = new MutationObserver(debouncedExtract);
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false,
    });
  }
}
