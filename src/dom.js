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
