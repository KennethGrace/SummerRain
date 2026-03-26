/**
 * SummerRain - Content Script
 * Runs in the Mist web app context. Provides:
 *   1. Page context extraction (org, site, device IDs from URL)
 *   2. Authenticated API proxy (uses the Mist session cookie)
 *   3. Tab title rewriting (so you can tell your 15 Mist tabs apart)
 */

'use strict';

// ─── API region mapping ───

/** Map manage.*.mist.com hostnames to their API counterparts */
function getApiBase() {
  const host = window.location.hostname;
  if (host.includes('ac2.mist.com')) return 'https://api.ac2.mist.com';
  if (host.includes('ac5.mist.com')) return 'https://api.ac5.mist.com';
  if (host.includes('gc1.mist.com')) return 'https://api.gc1.mist.com';
  if (host.includes('gc2.mist.com')) return 'https://api.gc2.mist.com';
  return 'https://api.mist.com';
}

// ─── URL context parsing ───

/** Device detail patterns in the Mist hash-based routing (#!) */
const DEVICE_PATTERNS = [
  { pattern: /switch\/detail\/([0-9a-f-]+)\/([0-9a-f-]+)/i,  view: 'switch-detail'  },
  { pattern: /gateway\/detail\/([0-9a-f-]+)\/([0-9a-f-]+)/i, view: 'gateway-detail' },
  { pattern: /ap\/detail\/([0-9a-f-]+)\/([0-9a-f-]+)/i,      view: 'ap-detail'      },
];

/** Extract org / site / device IDs from the current Mist URL */
function getPageContext() {
  const hash = window.location.hash;
  const search = window.location.search;
  const full = hash + search;

  const ctx = { url: window.location.href, hash };

  // org_id appears as a query param: ?org_id=... or &org_id=...
  const orgMatch = full.match(/org_id=([0-9a-f-]+)/i);
  if (orgMatch) ctx.orgId = orgMatch[1];

  const siteMatch = full.match(/\/site\/([0-9a-f-]+)/i);
  if (siteMatch) ctx.siteId = siteMatch[1];

  // Check each device detail pattern
  for (const { pattern, view } of DEVICE_PATTERNS) {
    const match = hash.match(pattern);
    if (match) {
      ctx.deviceId = match[1];
      ctx.siteId = match[2];
      ctx.view = view;
      break;
    }
  }

  return ctx;
}

// ─── Authenticated API proxy ───

/** Proxy an API call using the page's session cookie */
async function apiProxy(endpoint) {
  const base = getApiBase();
  const response = await fetch(`${base}${endpoint}`, {
    credentials: 'include',
    headers: { 'Accept': 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`API ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

// ─── Tab title rewriting ───

let currentTitle = null;
let titleObserver = null;

/** Set the tab title and defend it against Mist overwriting it */
function setTabTitle(title) {
  if (currentTitle === title) return;
  currentTitle = title;
  document.title = title;

  // Watch for Mist resetting the title and fight back
  if (!titleObserver) {
    const titleEl = document.querySelector('title');
    if (titleEl) {
      titleObserver = new MutationObserver(() => {
        if (currentTitle && document.title !== currentTitle) {
          document.title = currentTitle;
        }
      });
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }
}

/** Clear our title override — lets Mist control the title again */
function clearTabTitle() {
  currentTitle = null;
}

const VIEW_LABELS = {
  'switch-detail':  'Switch',
  'gateway-detail': 'WAN Edge',
  'ap-detail':      'AP',
};

/** Fetch device name and update the tab title */
async function updateTabTitle() {
  const ctx = getPageContext();

  if (!ctx.deviceId || !ctx.siteId) {
    clearTabTitle();
    return;
  }

  try {
    const device = await apiProxy(`/api/v1/sites/${ctx.siteId}/devices/${ctx.deviceId}`);
    const deviceName = device.name || device.hostname || ctx.deviceId.slice(0, 8);
    const viewLabel = VIEW_LABELS[ctx.view] || '';
    const suffix = viewLabel ? ` · ${viewLabel}` : '';

    setTabTitle(`${deviceName}${suffix}`);
  } catch (err) {
    console.warn('SummerRain: could not fetch device name for tab title', err.message);
  }
}

// ─── Route change detection ───

let lastHash = window.location.hash;

function onRouteChange() {
  const newHash = window.location.hash;
  if (newHash !== lastHash) {
    lastHash = newHash;
    updateTabTitle();
  }
}

// Mist uses hashbang routing — listen for hash changes
window.addEventListener('hashchange', onRouteChange);

// Also catch pushState/replaceState in case Mist uses both
const originalPushState = history.pushState;
const originalReplaceState = history.replaceState;
history.pushState = function (...args) {
  originalPushState.apply(this, args);
  onRouteChange();
};
history.replaceState = function (...args) {
  originalReplaceState.apply(this, args);
  onRouteChange();
};

// Initial title update on load
updateTabTitle();

// ─── Message handler ───

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getContext') {
    sendResponse(getPageContext());
    return;
  }

  if (message.action === 'apiCall') {
    apiProxy(message.endpoint)
      .then((data) => sendResponse({ data }))
      .catch((err) => sendResponse({ error: err.message }));
    return true; // async
  }
});
