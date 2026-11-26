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
