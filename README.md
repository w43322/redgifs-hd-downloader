# RedGIFs HD Downloader

A lightweight Tampermonkey / Violentmonkey userscript that adds a native-style HD MP4 download button (with file size) directly above the views counter in RedGIFs player sidebars.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Click to install: **[redgifs-hd-downloader.user.js](https://raw.githubusercontent.com/w43322/redgifs-hd-downloader/main/dist/redgifs-hd-downloader.user.js)**

> **Tip (Instant native downloads in Tampermonkey):** Open Tampermonkey **Settings** → set **Config mode** to **Advanced** → under **Downloads BETA**, set **Download Mode** to **Browser API** so downloads immediately appear in your browser's download manager.

## Features

- Fetches direct HD MP4 URLs via the RedGIFs v2 API (bypassing `blob:` streams)
- Displays the MP4 file size directly under the download icon via `HEAD` `Content-Length`
- 100% native styling — clones RedGIFs' own sidebar button and center overlay animation with zero injected CSS
- Works across all RedGIFs pages with player sidebars (SPA navigation aware)

## Project Structure

```text
redgifs-hd-downloader/
├── src/
│   ├── api.js         # RedGIFs v2 auth, HD URL, HEAD file size & cache
│   ├── dom.js         # Sidebar, player root & gifId extraction
│   ├── button.js      # Native sidebar button clone & center overlay
│   └── main.js        # Entry point, MutationObserver & SPA sync
├── scripts/
│   └── build.sh       # Bundles src/*.js into dist/redgifs-hd-downloader.user.js
└── dist/
    └── redgifs-hd-downloader.user.js
```

## Local Development

1. Enable **Allow access to file URLs** for Tampermonkey in your browser's extension settings.
2. Add a local dev loader script in Tampermonkey using `@require file:///.../src/*.js` (`api.js`, `dom.js`, `button.js`, `main.js`).
3. Run `./scripts/build.sh` to update `dist/redgifs-hd-downloader.user.js` before committing a release.
