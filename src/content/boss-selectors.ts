/**
 * BOSS直聘 Page Selectors
 * CSS selectors for extracting job information from BOSS直聘 pages
 */

/**
 * Job page selectors for JD extraction
 */
export const JD_SELECTORS = {
  jobTitle: [
    '.job-name-container .job-name',
    '.job-detail-container .job-name',
    '.job-primary .job-name',
    'h1.job-name',
    '[data-selector="job-title"]',
  ],
  companyName: [
    '.company-name-container .company-name',
    '.job-detail-container .company-name',
    '.job-primary .company-name',
    'h2.company-name',
    '[data-selector="company-name"]',
  ],
  jobDescription: [
    '.job-sec-text',
    '.job-detail-content .text',
    '.job-description',
    '[data-selector="job-description"]',
  ],
  jobRequirements: [
    '.job-requirements',
    '.job-detail-content .requirements',
    '.job-requirement',
    '[data-selector="job-requirements"]',
  ],
  salary: [
    '.salary-container .salary',
    '.job-detail-container .salary',
    '.job-primary .salary',
    '[data-selector="salary"]',
  ],
  location: [
    '.location-container .location',
    '.job-detail-container .location',
    '.job-primary .location',
    '[data-selector="location"]',
  ],
};

/**
 * Try multiple selectors to find an element
 */
export function findElementBySelectors(selectors: any): Element | null {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return element;
    }
  }
  return null;
}

/**
 * Try multiple selectors to find elements
 */
export function findElementsBySelectors(selectors: any): Element[] {
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      return Array.from(elements);
    }
  }
  return [];
}

/**
 * Extract text content from element
 */
export function extractTextFromElement(element: Element | null): string {
  if (!element) return '';
  return element.textContent?.trim() || '';
}

/**
 * Extract job title from the page
 */
export function extractJobTitle(): string {
  const element = findElementBySelectors(JD_SELECTORS.jobTitle);
  return extractTextFromElement(element);
}

/**
 * Extract company name from the page
 */
export function extractCompanyName(): string {
  const element = findElementBySelectors(JD_SELECTORS.companyName);
  return extractTextFromElement(element);
}

/**
 * Extract job description from the page
 */
export function extractJobDescription(): string {
  // Job description in BOSS直聘 is often in multiple elements
  const elements = findElementsBySelectors(JD_SELECTORS.jobDescription);
  const descriptions = elements.map(el => extractTextFromElement(el)).filter(Boolean);

  // Also try to find description from detailed sections
  const detailSections = document.querySelectorAll('.job-sec, .job-detail-section');
  for (const section of detailSections) {
    const title = section.querySelector('.job-sec-title, .section-title');
    const titleText = title?.textContent?.trim() || '';

    // Check if this section contains job description
    if (
      titleText.includes('职位描述') ||
      titleText.includes('岗位描述') ||
      titleText.includes('岗位职责') ||
      titleText.includes('工作内容')
    ) {
      const content = section.querySelector('.job-sec-text, .text');
      if (content) {
        descriptions.push(extractTextFromElement(content));
      }
    }
  }

  return descriptions.join('\n\n').trim();
}

/**
 * Extract job requirements from the page
 */
export function extractJobRequirements(): string {
  // Try to find requirements from dedicated sections
  const detailSections = document.querySelectorAll('.job-sec, .job-detail-section');
  for (const section of detailSections) {
    const title = section.querySelector('.job-sec-title, .section-title');
    const titleText = title?.textContent?.trim() || '';

    // Check if this section contains job requirements
    if (
      titleText.includes('任职要求') ||
      titleText.includes('岗位要求') ||
      titleText.includes('任职资格') ||
      titleText.includes('任职条件')
    ) {
      const content = section.querySelector('.job-sec-text, .text');
      if (content) {
        return extractTextFromElement(content);
      }
    }
  }

  // Fallback to simple selectors
  const element = findElementBySelectors(JD_SELECTORS.jobRequirements);
  return extractTextFromElement(element);
}

/**
 * Extract salary from the page
 */
export function extractSalary(): string {
  const element = findElementBySelectors(JD_SELECTORS.salary);
  return extractTextFromElement(element);
}

/**
 * Extract location from the page
 */
export function extractLocation(): string {
  const element = findElementBySelectors(JD_SELECTORS.location);
  return extractTextFromElement(element);
}

/**
 * Check if current page is a job detail page
 */
export function isJobDetailPage(): boolean {
  const url = window.location.href;
  return (
    url.includes('www.zhipin.com') &&
    (url.includes('/job_detail/') || url.includes('/job/detail/'))
  );
}
