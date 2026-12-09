# 架構書（12/9）產生方式
1. `python3 tools/mkhook.py beta/index.html /tmp/w/hook.html`；`node tools/mk-ranktest.js /tmp/w/d.json`（虛構隊名）
2. 在 tools/ 下跑 `node shots.js`、`shots2.js`、`shots3.js`（截圖和按鈕清單存到 /tmp/w/s）
3. 截圖轉 JPG 到 /tmp/w/doc/img（寬 520，橫放 1100），`python3 build.py` 組 HTML，`node pdf.js` 用 Chromium 印成 PDF
