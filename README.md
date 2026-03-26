# SummerRain 🌧️

> Because **June**iper **Mist** → Summer Rain. Obviously.

A Chrome extension that provides an overlay UI for [Juniper Mist](https://www.juniper.net/us/en/products/mist-ai.html) cloud network management. Instead of fighting the Mist web app's DOM, SummerRain runs as a popup application powered by the Mist API, using the existing browser session for authentication.

## Features

- **Smart Tab Titles** — Replaces Mist's generic org-name tab titles with `"DeviceName · Switch"` or `"DeviceName · WAN Edge"` so you can actually tell your tabs apart
- **Port Configuration Tree** — Color-coded, collapsible popup view of switch port assignments grouped by usage category (AP, VoIP, IoT, management, etc.)
- **Switch & WAN Edge support** — Works on switch and gateway detail pages

## Installation

1. Clone or download this repository
2. Open Chrome → `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked** → select this folder
5. Navigate to any device detail page in Mist — tab title updates automatically, click the extension icon for the popup

## Architecture

```
popup (the app) ←→ content script (session cookie + API proxy) ←→ Mist API
```

No build system. No dependencies. Just files.

## Supported Mist Regions

Global 01, Global 02 (ac2), Global 05 (ac5), GovCloud 1 (gc1), GovCloud 2 (gc2)

## License

TBD
