# RedGIFs HD Download Button (API)

通过 RedGIFs v2 API 绕过 blob 流，一键下载 HD 原画质 MP4 的油猴脚本。

## 本地开发（Edge + Tampermonkey 刷新即生效）

1. 在 Edge 地址栏打开 `edge://extensions/`，找到 **Tampermonkey（篡改猴）** → **详细信息** → 开启 **允许访问文件 URL**。
2. 在 Tampermonkey 中把你原来的脚本内容替换为下面的开发壳脚本（只需配置一次）：

```javascript
// ==UserScript==
// @name         RedGIFs HD Download Button (Dev)
// @namespace    http://tampermonkey.net/
// @version      2.0-dev
// @description  本地开发壳脚本，实时加载本地 Git 仓库文件
// @match        https://www.redgifs.com/*
// @match        https://redgifs.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @connect      api.redgifs.com
// @connect      *.redgifs.com
// @connect      *
// @require      file:///Users/wyl/.gemini/antigravity/scratch/redgifs-hd-downloader/redgifs-hd-downloader.user.js
// ==/UserScript==
```

3. 以后每次修改 `redgifs-hd-downloader.user.js`，直接在 Edge 里按 `Cmd + R` 刷新页面即可看到最新效果。
