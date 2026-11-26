// ==UserScript==
// @name         RedGIFs HD Download Button (API)
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  通过 RedGIFs v2 API 绕过 blob 流，一键下载 HD 原画质 MP4
// @match        https://www.redgifs.com/*
// @match        https://redgifs.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @connect      api.redgifs.com
// @connect      *.redgifs.com
// @connect      *
// ==/UserScript==

(function () {
    'use strict';

    const BTN_CLASS = 'rg-custom-dl-btn';
    let cachedToken = null;

    function gmFetchJson(url, headers = {}) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url,
                headers,
                onload: (res) => {
                    if (res.status >= 200 && res.status < 300) {
                        try {
                            resolve(JSON.parse(res.responseText));
                        } catch (e) {
                            reject(new Error('JSON 解析失败'));
                        }
                    } else {
                        reject(new Error(`HTTP ${res.status}`));
                    }
                },
                onerror: () => reject(new Error('网络请求失败'))
            });
        });
    }

    async function getAuthToken(forceRefresh = false) {
        if (cachedToken && !forceRefresh) return cachedToken;
        const data = await gmFetchJson('https://api.redgifs.com/v2/auth/temporary');
        if (!data.token) throw new Error('未能获取临时 Token');
        cachedToken = data.token;
        return cachedToken;
    }

    // 从视频元素、封面图或页面链接中提取 GIF ID
    function extractGifId(video) {
        // 1. 尝试从 poster 属性提取 (例如 https://thumbs4.redgifs.com/ExampleId-poster.jpg)
        if (video.poster) {
            const m = video.poster.match(/\/([a-zA-Z0-9]+)(?:-poster|-mobile)?\.(?:jpg|webp|png)/i);
            if (m) return m[1].toLowerCase();
        }

        // 2. 向上查找卡片容器里的 /watch/{id} 链接或 data 属性
        let el = video.parentElement;
        for (let i = 0; i < 8 && el; i++) {
            const link = el.querySelector?.('a[href*="/watch/"]');
            if (link) {
                const m = link.getAttribute('href').match(/\/watch\/([a-zA-Z0-9]+)/i);
                if (m) return m[1].toLowerCase();
            }
            const img = el.querySelector?.('img[src*="redgifs.com"]');
            if (img) {
                const m = img.src.match(/\/([a-zA-Z0-9]+)(?:-poster|-mobile)?\.(?:jpg|webp|png)/i);
                if (m) return m[1].toLowerCase();
            }
            el = el.parentElement;
        }

        // 3. 如果当前就在单视频播放页，直接从地址栏取
        const urlMatch = location.pathname.match(/\/watch\/([a-zA-Z0-9]+)/i);
        if (urlMatch) return urlMatch[1].toLowerCase();

        return null;
    }

    async function fetchDirectUrl(gifId) {
        let token = await getAuthToken();
        try {
            const data = await gmFetchJson(`https://api.redgifs.com/v2/gifs/${gifId}`, {
                Authorization: `Bearer ${token}`
            });
            return data?.gif?.urls?.hd || data?.gif?.urls?.sd;
        } catch (e) {
            // Token 过期时自动刷新重试一次
            token = await getAuthToken(true);
            const data = await gmFetchJson(`https://api.redgifs.com/v2/gifs/${gifId}`, {
                Authorization: `Bearer ${token}`
            });
            return data?.gif?.urls?.hd || data?.gif?.urls?.sd;
        }
    }

    function injectButton(video) {
        const container = video.parentElement;
        if (!container || container.querySelector(`.${BTN_CLASS}`)) return;

        if (getComputedStyle(container).position === 'static') {
            container.style.position = 'relative';
        }

        const btn = document.createElement('button');
        btn.className = BTN_CLASS;
        btn.textContent = '⬇ HD';
        Object.assign(btn.style, {
            position: 'absolute',
            top: '12px',
            right: '12px',
            zIndex: '9999',
            padding: '6px 12px',
            background: 'rgba(0, 0, 0, 0.75)',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 'bold'
        });

        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const gifId = extractGifId(video);
            if (!gifId) {
                alert('无法识别当前视频 ID，请点进该视频的独立页面（/watch/...）后再试');
                return;
            }

            btn.textContent = '解析中...';
            try {
                const mp4Url = await fetchDirectUrl(gifId);
                if (!mp4Url) throw new Error('接口未返回 MP4 链接');

                btn.textContent = '下载中...';
                GM_download({
                    url: mp4Url,
                    name: `${gifId}_hd.mp4`,
                    headers: { Referer: 'https://www.redgifs.com/' },
                    onload: () => {
                        btn.textContent = '✓ 完成';
                        setTimeout(() => (btn.textContent = '⬇ HD'), 2000);
                    },
                    onerror: (err) => {
                        console.error('[RedGIFs DL]', err);
                        btn.textContent = '✗ 下载失败';
                        setTimeout(() => (btn.textContent = '⬇ HD'), 2500);
                    }
                });
            } catch (err) {
                console.error('[RedGIFs DL]', err);
                btn.textContent = '✗ 失败';
                alert(`获取直链失败：${err.message}`);
                setTimeout(() => (btn.textContent = '⬇ HD'), 2500);
            }
        });

        container.appendChild(btn);
    }

    function scan() {
        document.querySelectorAll('video').forEach(injectButton);
    }

    const observer = new MutationObserver(scan);
    observer.observe(document.body, { childList: true, subtree: true });
    scan();
})();
