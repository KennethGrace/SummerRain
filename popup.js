/**
 * SummerRain - Popup UI
 * Renders a color-coded tree view of switch port configurations.
 */

'use strict';

// ─── Port usage → color mapping (carried forward from arctiq-mist) ───

const USAGE_COLORS = [
  { pattern: /mist|mgmt|manage/i,           color: '#D5F5F9', label: 'Management' },
  { pattern: /uplink|downlink|trunk/i,       color: '#CDD3F2', label: 'Uplink / Trunk' },
  { pattern: /(^ap$|access.*point|wifi)/i,   color: '#EDB7DB', label: 'Access Points' },
  { pattern: /system|server/i,               color: '#F2BEC2', label: 'Systems / Servers' },
  { pattern: /camera|security/i,             color: '#F7E0CD', label: 'Security / Cameras' },
  { pattern: /printer|scanner|fax/i,         color: '#F0E8C4', label: 'Printers' },
  { pattern: /pos|sale|payment|terminal/i,   color: '#F4DAF6', label: 'POS / Payment' },
  { pattern: /guest|visitor|free/i,          color: '#F4B1C6', label: 'Guest / Visitor' },
  { pattern: /iot|internet|sensor/i,         color: '#A0B7F7', label: 'IoT Devices' },
  { pattern: /user|pc|client|workstation/i,  color: '#DBFCDD', label: 'User / Client' },
  { pattern: /phone|voip|voice/i,            color: '#BBF99C', label: 'VoIP / Phone' },
];

const DEFAULT_COLOR = '#555566';

function colorForUsage(usage) {
  if (!usage) return DEFAULT_COLOR;
  for (const entry of USAGE_COLORS) {
    if (entry.pattern.test(usage)) return entry.color;
  }
  return DEFAULT_COLOR;
}

function labelForUsage(usage) {
  if (!usage) return 'Uncategorized';
  for (const entry of USAGE_COLORS) {
    if (entry.pattern.test(usage)) return entry.label;
  }
  return usage;
}

// ─── Port range expansion (e.g. "ge-0/0/0-3" → 4 ports) ───

function expandPortRange(portSpec) {
  const ports = [];
  for (let part of portSpec.split(',')) {
    part = part.trim();
    const rangeMatch = part.match(/^(.+\/)(\d+)-(\d+)$/);
    if (rangeMatch) {
      const [, prefix, startStr, endStr] = rangeMatch;
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      for (let i = start; i <= end; i++) {
        ports.push(`${prefix}${i}`);
      }
    } else {
      ports.push(part);
    }
  }
  return ports;
}

// ─── Communication with content script ───

function sendToContent(message) {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]?.id) {
        resolve({ error: 'No active tab' });
        return;
      }
      chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ error: chrome.runtime.lastError.message });
          return;
        }
        resolve(response || { error: 'No response' });
      });
    });
  });
}

async function getContext() {
  return sendToContent({ action: 'getContext' });
}

async function apiCall(endpoint) {
  const result = await sendToContent({ action: 'apiCall', endpoint });
  if (result.error) throw new Error(result.error);
  return result.data;
}

// ─── Shell history ───

const HISTORY_MAX_DISPLAY = 100;

async function loadShellHistory(ctx) {
  const key = `shellHistory_${ctx.deviceName}`;

  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      const history = result[key] || [];
      renderShellHistory(ctx, history, key);
      const typeLabel = ctx.deviceType === 'junos' ? 'JunOS' : (ctx.deviceType || 'Shell');
      setStatus(`${ctx.deviceName} · ${typeLabel}`, 'ok');
      resolve();
    });
  });
}

function renderShellHistory(ctx, history, storageKey) {
  $('#tree-container').classList.add('hidden');
  $('#empty-state').classList.add('hidden');

  const container = $('#shell-history');
  const commandsEl = $('#shell-commands');
  container.classList.remove('hidden');

  const clearBtn = $('#btn-clear-history');
  clearBtn.classList.remove('hidden');
  clearBtn.onclick = () => {
    chrome.storage.local.remove(storageKey, () => {
      renderShellHistory(ctx, [], storageKey);
      setStatus(`${ctx.deviceName} · cleared`, 'ok');
    });
  };

  if (history.length === 0) {
    commandsEl.innerHTML = '<p class="shell-empty">No commands recorded yet for this device.<br>Type something in the shell!</p>';
    return;
  }

  commandsEl.innerHTML = '';
  for (const entry of history) {
    const row = document.createElement('div');
    row.className = 'shell-cmd-row';

    const cmdEl = document.createElement('span');
    cmdEl.className = 'shell-cmd-text';
    cmdEl.textContent = entry.command;
    cmdEl.title = entry.command;

    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn-copy';
    copyBtn.textContent = 'copy';
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(entry.command).then(() => {
        copyBtn.textContent = 'ok!';
        setTimeout(() => { copyBtn.textContent = 'copy'; }, 1200);
      });
    });

    row.appendChild(cmdEl);
    row.appendChild(copyBtn);
    commandsEl.appendChild(row);
  }
}

// ─── UI helpers ───

const $ = (sel) => document.querySelector(sel);

function setStatus(text, level) {
  const el = $('#status');
  el.textContent = text;
  el.className = `status ${level || ''}`;
}

function showContextBar(ctx) {
  const bar = $('#context-bar');
  bar.classList.remove('hidden');

  $('#ctx-org').textContent = ctx.orgId ? `org: ${ctx.orgId.slice(0, 8)}…` : '';
  $('#ctx-site').textContent = ctx.siteId ? `site: ${ctx.siteId.slice(0, 8)}…` : '';
  $('#ctx-device').textContent = ctx.deviceId ? `device: ${ctx.deviceId.slice(0, 8)}…` : '';
}

// ─── Tree rendering ───

function buildPortTree(portConfig) {
  // Group ports by usage category
  const groups = new Map();

  for (const [portSpec, config] of Object.entries(portConfig)) {
    const usage = config.usage || '';
    const label = labelForUsage(usage);
    const color = colorForUsage(usage);
    const expandedPorts = expandPortRange(portSpec);

    if (!groups.has(label)) {
      groups.set(label, { color, ports: [] });
    }

    const group = groups.get(label);
    for (const portName of expandedPorts) {
      group.ports.push({
        name: portName,
        usage,
        networks: config.port_network || config.networks || '',
        speed: config.speed || '',
        duplex: config.duplex || '',
        poeDisabled: config.poe_disabled || false,
        description: config.description || '',
      });
    }
  }

  // Sort groups by port count descending, then alphabetically
  return [...groups.entries()].sort((a, b) => {
    return b[1].ports.length - a[1].ports.length || a[0].localeCompare(b[0]);
  });
}

function renderTree(portConfig) {
  const container = $('#tree-container');
  container.innerHTML = '';
  container.classList.remove('hidden');
  $('#empty-state').classList.add('hidden');

  const tree = buildPortTree(portConfig);

  if (tree.length === 0) {
    container.innerHTML = '<p class="empty-state">No port configuration found.</p>';
    return;
  }

  for (const [label, { color, ports }] of tree) {
    const group = document.createElement('div');
    group.className = 'tree-group';

    // Header
    const header = document.createElement('div');
    header.className = 'tree-group-header';
    header.style.background = color + '22';
    header.style.borderLeft = `3px solid ${color}`;
    header.innerHTML = `
      <span class="arrow">▼</span>
      <span>${label}</span>
      <span class="count">${ports.length} port${ports.length !== 1 ? 's' : ''}</span>
    `;

    // Children
    const children = document.createElement('div');
    children.className = 'tree-children';

    // Sort ports naturally
    ports.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    for (const port of ports) {
      const row = document.createElement('div');
      row.className = 'tree-port';

      const detail = [
        port.networks,
        port.speed,
        port.description,
      ].filter(Boolean).join(' · ');

      row.innerHTML = `
        <span class="port-swatch" style="background:${color}"></span>
        <span class="port-name">${port.name}</span>
        <span class="port-detail">${detail}</span>
      `;
      children.appendChild(row);
    }

    // Toggle collapse
    header.addEventListener('click', () => {
      const arrow = header.querySelector('.arrow');
      arrow.classList.toggle('collapsed');
      children.classList.toggle('collapsed');
    });

    group.appendChild(header);
    group.appendChild(children);
    container.appendChild(group);
  }
}

// ─── Main ───

async function load() {
  setStatus('connecting…');

  const ctx = await getContext();

  if (ctx.error) {
    setStatus('not on Mist', 'error');
    return;
  }

  showContextBar(ctx);

  if (ctx.view === 'shell') {
    await loadShellHistory(ctx);
    return;
  }

  if (!ctx.deviceId || !ctx.siteId) {
    setStatus('ready — navigate to a device', 'ok');
    return;
  }

  setStatus('loading…');

  try {
    const device = await apiCall(`/api/v1/sites/${ctx.siteId}/devices/${ctx.deviceId}`);
    const portConfig = device.port_config || {};
    const deviceName = device.name || device.hostname || 'device';

    if (Object.keys(portConfig).length > 0) {
      renderTree(portConfig);
      setStatus(`${deviceName} · ${Object.keys(portConfig).length} rules`, 'ok');
    } else {
      setStatus(`${deviceName} · no port config`, 'ok');
    }
  } catch (err) {
    setStatus(`error: ${err.message}`, 'error');
    console.error('SummerRain:', err);
  }
}

// Wire up
document.addEventListener('DOMContentLoaded', () => {
  const refreshBtn = $('#btn-refresh');
  refreshBtn.disabled = false;
  refreshBtn.addEventListener('click', load);
  load();
});
