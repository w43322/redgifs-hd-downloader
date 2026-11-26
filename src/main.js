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
