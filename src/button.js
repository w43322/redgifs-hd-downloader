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
