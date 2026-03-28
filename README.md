# SummerRain 🌧️

> Because **June**iper **Mist** → Summer Rain. Obviously.

A Chrome extension that provides an overlay UI for [Juniper Mist](https://www.juniper.net/us/en/products/mist-ai.html) cloud network management. Instead of fighting the Mist web app's DOM, SummerRain runs as a popup application powered by the Mist API, using the existing browser session for authentication.

## Features

- **Smart Tab Titles** — Replaces Mist's generic org-name tab titles with `"DeviceName · Switch"`, `"DeviceName · WAN Edge"`, or `"DeviceName · JunOS Shell"` so you can actually tell your tabs apart
- **Port Configuration Tree** — Color-coded, collapsible popup view of switch port assignments grouped by usage category (AP, VoIP, IoT, management, etc.)
- **Shell Command History** — Captures commands typed in Mist Remote Shell sessions and persists them per-device across page reloads and session drops. Open the popup on any shell tab to browse and copy previous commands.
- **Switch, WAN Edge & Remote Shell support** — Works on device detail pages and `shell.html` sessions

## Installation

1. Clone or download this repository
2. Open Chrome → `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked** → select this folder
5. Navigate to any device detail page in Mist — tab title updates automatically, click the extension icon for the popup

## How to Use

**Tab Titles** work automatically — navigate to any device detail page or Remote Shell session and the tab title updates on its own.

**Port Tree** — Click the SummerRain extension icon while on a switch detail page. The popup shows port assignments grouped and color-coded by usage category. Click a group header to collapse/expand.

**Shell Command History** — Open a Remote Shell session in Mist and type commands as usual. SummerRain captures every command you enter. Click the extension icon to see your history for that device, with copy buttons to recover commands after Mist inevitably kills your session. History is stored per-device (keyed by device name) and survives page reloads, session drops, and browser restarts. Up to 100 commands are retained per device. Consecutive duplicate commands are automatically deduplicated.

> **Note:** Only freshly typed commands are captured. Commands recalled via arrow-up history or tab-completed fragments may not be recorded accurately.

## Architecture

```
popup (the app) ←→ content script (session cookie + API proxy) ←→ Mist API
                    content script (keydown capture)           ←→ chrome.storage.local
```

No build system. No dependencies. Just files.

## Supported Mist Regions

Global 01, Global 02 (ac2), Global 05 (ac5), GovCloud 1 (gc1), GovCloud 2 (gc2)

## License

TBD
