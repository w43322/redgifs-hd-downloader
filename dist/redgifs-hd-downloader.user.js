// ==UserScript==
// @name         RedGIFs HD Downloader
// @namespace    https://github.com/w43322/redgifs-hd-downloader
// @version      2.1.0
// @description  Injects a native-style HD MP4 download button with file size into RedGIFs player sidebars
// @author       w43322
// @homepageURL  https://github.com/w43322/redgifs-hd-downloader
// @supportURL   https://github.com/w43322/redgifs-hd-downloader/issues
// @downloadURL  https://raw.githubusercontent.com/w43322/redgifs-hd-downloader/main/dist/redgifs-hd-downloader.user.js
// @updateURL    https://raw.githubusercontent.com/w43322/redgifs-hd-downloader/main/dist/redgifs-hd-downloader.user.js
// @match        https://www.redgifs.com/*
// @match        https://redgifs.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @connect      api.redgifs.com
// @connect      *.redgifs.com
// @connect      *
// ==/UserScript==

// --- src/api.js ---
(() => {
    'use strict';

    const RG = (globalThis.__RG_DL__ = globalThis.__RG_DL__ || {});
    const cache = new Map();
    let token = null;

    const request = (method, url, headers = {}) =>
        new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method,
                url,
                headers,
                onload: (res) => (res.status >= 200 && res.status < 300 ? resolve(res) : reject(new Error(`HTTP ${res.status}`))),
                onerror: () => reject(new Error('Network error'))
            });
        });

    const fetchJson = async (url, headers) => JSON.parse((await request('GET', url, headers)).responseText);

    const getToken = async (refresh = false) => {
        if (!token || refresh) {
            token = (await fetchJson('https://api.redgifs.com/v2/auth/temporary')).token;
            if (!token) throw new Error('Failed to get auth token');
        }
        return token;
    };

    const getFileSize = async (url) => {
        try {
            const { responseHeaders } = await request('HEAD', url, { Referer: 'https://www.redgifs.com/' });
            const m = responseHeaders?.match(/^content-length:\s*(\d+)/im);
            return m ? Number(m[1]) : null;
        } catch {
            return null;
        }
    };

    RG.formatBytes = (bytes) => {
        if (!bytes) return 'HD';
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        const mb = bytes / (1024 * 1024);
        return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1)} MB`;
    };

    RG.getMediaInfo = (gifId) => {
        if (!cache.has(gifId)) {
            const p = (async () => {
                const fetchGif = async (refresh) =>
                    fetchJson(`https://api.redgifs.com/v2/gifs/${gifId}`, { Authorization: `Bearer ${await getToken(refresh)}` });

                const data = await fetchGif(false).catch(() => fetchGif(true));
                const url = data?.gif?.urls?.hd || data?.gif?.urls?.sd;
                if (!url) throw new Error('No MP4 URL in API response');

                return { url, sizeBytes: await getFileSize(url) };
            })().catch((err) => {
                cache.delete(gifId);
                throw err;
            });
            cache.set(gifId, p);
        }
        return cache.get(gifId);
    };
})();

// --- src/dom.js ---
(() => {
    'use strict';

    const RG = (globalThis.__RG_DL__ = globalThis.__RG_DL__ || {});

    RG.ITEM_ATTR = 'data-rg-dl-id';

    RG.findSidebars = () =>
        Array.from(document.querySelectorAll('ul.sideBar')).filter((el) => el.offsetParent !== null);

    RG.findPlayerRoot = (sidebar) =>
        sidebar.closest('[data-feed-item-id], .GifPreview, .Player') || document;

    RG.findViewsItem = (sidebar) =>
        sidebar.querySelector('.ViewButton')?.closest('li.sideBarItem') ||
        Array.from(sidebar.children).find((el) => !el.hasAttribute(RG.ITEM_ATTR));

    RG.extractGifId = (root) => {
        if (root?.dataset?.feedItemId) return root.dataset.feedItemId.toLowerCase();

        const poster = root?.querySelector?.('video')?.poster;
        const fromPoster = poster?.match(/\/([a-zA-Z0-9]+)(?:-poster|-mobile|-large)?\.(?:jpg|jpeg|webp|png)/i);
        if (fromPoster) return fromPoster[1].toLowerCase();

        const href = root?.querySelector?.('a[href*="/watch/"]')?.getAttribute('href') || location.pathname;
        const fromPath = href.match(/\/(?:watch|ifr)\/([a-zA-Z0-9]+)/i);
        return fromPath ? fromPath[1].toLowerCase() : null;
    };
})();

// --- src/button.js ---
(() => {
    'use strict';

    const RG = (globalThis.__RG_DL__ = globalThis.__RG_DL__ || {});
    const OVERLAY_ATTR = 'data-rg-dl-overlay';
    const DOWNLOAD_PATH = 'M16 6v14M10 14l6 6 6-6M6 25h20';

    function setDownloadIcon(svg, stroke) {
        const paths = svg?.querySelectorAll('path');
        const path = paths?.[0];
        if (!path) return;

        for (let i = 1; i < paths.length; i++) paths[i].remove();
        svg.setAttribute('viewBox', '0 0 32 32');

        path.setAttribute('d', DOWNLOAD_PATH);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', stroke || path.getAttribute('stroke') || path.getAttribute('fill') || 'currentColor');
        path.setAttribute('stroke-width', path.getAttribute('stroke-width') || '2');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
    }

    function showDownloadOverlay(root, btnSvg) {
        const host = root?.querySelector?.('.Player') || root;
        if (!host) return;

        host.querySelectorAll(`[${OVERLAY_ATTR}]`).forEach((el) => el.remove());

        const wrap = document.createElement('div');
        wrap.className = 'isLiked';
        wrap.setAttribute(OVERLAY_ATTR, '1');
        wrap.style.pointerEvents = 'none';

        const overlay = document.createElement('div');
        overlay.className = 'LikeSoundOverlay';

        const svg = btnSvg.cloneNode(true);
        svg.querySelector('path')?.setAttribute('stroke', 'var(--primitives-colors-brand-secondary)');

        const cleanup = () => wrap.remove();
        overlay.addEventListener('animationend', cleanup, { once: true });
        setTimeout(cleanup, 1100);

        overlay.appendChild(svg);
        wrap.appendChild(overlay);
        host.appendChild(wrap);
    }

    RG.createDownloadItem = (gifId, root, sidebar) => {
        const likeLi = sidebar.querySelector('.LikeButton')?.closest('li.sideBarItem');
        if (!likeLi) return null;

        const li = likeLi.cloneNode(true);
        li.setAttribute(RG.ITEM_ATTR, gifId);

        const btn = li.querySelector('button');
        btn.type = 'button';
        btn.title = 'Download HD MP4';
        btn.setAttribute('aria-label', 'Download HD MP4');

        const stroke = sidebar.querySelector('.SoundButton path, .FSButton path, .ViewButton path')?.getAttribute('stroke');
        setDownloadIcon(btn.querySelector('svg'), stroke);

        const label = btn.querySelector('.label');
        if (label) label.textContent = 'HD';

        RG.getMediaInfo(gifId)
            .then(({ sizeBytes }) => {
                if (li.getAttribute(RG.ITEM_ATTR) === gifId && label) label.textContent = RG.formatBytes(sizeBytes);
            })
            .catch((err) => console.warn('[RedGIFs HD Downloader]', err));

        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            showDownloadOverlay(root, btn.querySelector('svg'));

            try {
                const { url } = await RG.getMediaInfo(gifId);
                GM_download({ url, name: `${gifId}_hd.mp4` });
            } catch (err) {
                console.error('[RedGIFs HD Downloader]', err);
                alert(`Failed to get download URL: ${err.message}`);
            }
        });

        return li;
    };
})();

// --- src/main.js ---
(() => {
    'use strict';

    const RG = (globalThis.__RG_DL__ = globalThis.__RG_DL__ || {});

    function sync() {
        for (const sidebar of RG.findSidebars()) {
            const root = RG.findPlayerRoot(sidebar);
            const gifId = RG.extractGifId(root);
            if (!gifId) continue;

            const existing = sidebar.querySelector(`:scope > [${RG.ITEM_ATTR}]`);
            if (existing?.getAttribute(RG.ITEM_ATTR) === gifId) continue;
            existing?.remove();

            const viewsItem = RG.findViewsItem(sidebar);
            const dlItem = viewsItem && RG.createDownloadItem(gifId, root, sidebar);
            if (dlItem) sidebar.insertBefore(dlItem, viewsItem);
        }
    }

    let queued = false;
    const schedule = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            sync();
        });
    };

    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('popstate', schedule);
    sync();
})();

