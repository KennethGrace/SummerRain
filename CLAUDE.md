# CLAUDE.md

## Project Overview

SummerRain is a Chrome extension (Manifest V3) that provides a popup overlay UI for Juniper Mist network management. It uses the Mist web app's session cookie for API authentication rather than injecting into the page DOM.

## Architecture

- **content.js** — Thin content script running in the Mist page context. Extracts page context (org/site/device IDs from URL) and proxies API calls using the session cookie.
- **background.js** — Service worker that routes messages between popup and content script.
- **popup.html / popup.js / styles.css** — The main UI. Currently renders a color-coded tree view of switch port configurations.
- **No build system** — Loads directly as an unpacked extension. Plain JavaScript throughout.

## Development

- Load as unpacked extension from `chrome://extensions/` with Developer mode enabled
- No npm, no bundler, no transpilation
- Test by navigating to a switch detail page in Mist and clicking the extension icon

## Mist API

- RESTful API at `/api/v1/` endpoints
- Auth is handled via session cookies (`credentials: "include"` from the content script)
- Regional API endpoints: api.mist.com, api.ac2.mist.com, api.ac5.mist.com, api.gc1.mist.com, api.gc2.mist.com
- Rate limit: 5,000 API calls per hour per organization

## Conventions

- Plain JavaScript (no TypeScript)
- Keep the extension zero-dependency and build-free for as long as practical
- Popup-first: prefer building features in the popup UI rather than injecting into the Mist page

## Git Commit Messages

All commit messages must include a cheeky one-liner comment related to networking, rain, or the absurdity of enterprise software — placed just before the Co-Authored-By signature. Example:

```
Add port tree view with color-coded usage groups

At least our ports have more personality than Mist's UI.

Co-Authored-By: ...
```
