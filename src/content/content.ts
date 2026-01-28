/**
 * Content Script
 * Runs in context of BOSS直聘 pages
 */

import { JDWatcher, extractJDInfo } from './JD-extractor';
import { STORAGE_KEYS, TemporaryData, JDInfo } from '../shared/types';

/**
 * Initialize content script
 */
function init() {
  console.log('BOSS直聘AI招呼助手 content script loaded');

  // Start JD watcher
  const watcher = new JDWatcher(handleJDChange);
  watcher.start();

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handlePopupMessage(message, sendResponse);
    return true; // Keep message channel open for async response
  });
}

/**
 * Handle JD change events
 */
async function handleJDChange(jd: JDInfo) {
  console.log('JD changed:', jd);

  // Save to temporary storage
  const temporary: TemporaryData = { jdInfo: jd };
  await chrome.storage.local.set({ [STORAGE_KEYS.TEMPORARY]: temporary });

  // Notify popup if open
  chrome.runtime.sendMessage({
    type: 'JD_INFO',
    data: jd,
  }).catch(() => {
    // Popup may not be open, ignore error
  });
}

/**
 * Handle messages from popup
 */
async function handlePopupMessage(message, sendResponse) {
  console.log('Received message:', message.type);

  if (message.type === 'EXTRACT_JD') {
    const jdInfo = extractJDInfo();
    console.log('Extracted JD:', jdInfo);
    if (!jdInfo) {
      sendResponse({ error: '未能提取岗位信息，请确保在BOSS直聘岗位详情页打开' });
    } else {
      sendResponse({ jdInfo });
    }
  } else if (message.type === 'INJECT_BUTTON') {
    injectQuickButton();
    sendResponse({ success: true });
  } else {
    sendResponse({ error: 'Unknown message type' });
  }
}

/**
 * Inject quick action button into BOSS直聘 page
 */
function injectQuickButton() {
  // Check if button already exists
  if (document.querySelector('#boss-helper-quick-btn')) {
    return;
  }

  // Find a suitable location to inject button
  const targetElement = document.querySelector('.job-sec-actions, .job-detail-header');
  if (!targetElement) {
    console.warn('Could not find target element for quick button');
    return;
  }

  // Create button
  const button = document.createElement('button');
  button.id = 'boss-helper-quick-btn';
  button.textContent = '生成招呼语';
  button.style.cssText = `
    background: linear-gradient(135deg, #00d2a0 0%, #00a8ff 100%);
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    margin-left: 10px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  `;

  // Add click handler
  button.addEventListener('click', async () => {
    // Open popup (or navigate to it)
    chrome.runtime.sendMessage({
      type: 'OPEN_POPUP',
    });

    // Alternative: scroll to chat area and focus
    const chatArea = document.querySelector('.chat-input, .greeting-input');
    if (chatArea) {
      chatArea.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (chatArea as HTMLElement).focus();
    }
  });

  // Add hover effect
  button.addEventListener('mouseenter', () => {
    button.style.transform = 'scale(1.05)';
  });

  button.addEventListener('mouseleave', () => {
    button.style.transform = 'scale(1)';
  });

  // Insert button
  targetElement.appendChild(button);
}

/**
 * Auto-inject quick button when page loads
 */
setTimeout(() => {
  injectQuickButton();
}, 2000);

// Initialize script
init();
