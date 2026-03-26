/**
 * SummerRain - Service Worker
 * Routes messages between popup and content script.
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target === 'content') {
    // Forward from popup to the active tab's content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]?.id) {
        sendResponse({ error: 'No active Mist tab found' });
        return;
      }
      chrome.tabs.sendMessage(tabs[0].id, message, sendResponse);
    });
    return true; // keep channel open for async response
  }

  if (message.target === 'popup') {
    // Forward from content script to popup (if needed later)
    sendResponse({ received: true });
  }
});
