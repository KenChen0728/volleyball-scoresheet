# 舊資料相容基準（12/11）

介面重整、接上 V7 紀錄表之前，先用現在的測試版（2026.12.09.4，commit 323addd）留一份「標準答案」。之後每次整合都用同一份 fixture 重跑，結果要和基準一樣；不一樣要說明原因。

## 跑法（repo 根目錄）
```
node tools/compat1211/mk-fixture.js /tmp/compat/backup.json
python3 tools/mkhook.py beta/index.html /tmp/compat/hook.html
node tools/compat1211/baseline.js /tmp/compat/hook.html /tmp/compat/backup.json /tmp/compat/out
```

## fixture（全部虛構隊名，每次產生的檔案相同，SHA256 5e32f1e6…7ab）
- 積分測試盃：1 個資料夾、16 個場次、12 場比賽（含 2:1、沒收）
- tools/sim.json：進行中的一場（替補、自由球員、暫停）
- 變化版：UNDO（多按一分再復原）、AMEND（刪除暫停再補記回原位）、判罰警告＋AMEND 改背號

## 檢查 12 項
三條讀取路徑結果一致：A 資料本來在這台、B 從「賽事與紀錄」匯入整份備份、C 匯入單場檔案。
每場都算得出來、重播兩次一樣、局分與勝負、更正筆數、判罰、資料夾與場次對應、賽程編號、紙本 SVG（去掉列印時間）SHA256。

基準：`golden-beta-2026.12.09.4.json`。

## 12/12 追加（v0.8a 審查用）
先照上面產生 `/tmp/compat/backup.json` 和 `/tmp/compat/hook.html`，再跑：
- `node tools/compat1211/import-scenarios.js`：舊版匯入 12 種情境（較新、較舊、分歧、重複 ID、失效關聯、部分失敗、沒有外層、垃圾桶、空間滿）。結果見 `import-scenarios-results-1212.json`。
- `node tools/compat1211/captain-carry.js`：上一場指定的場上隊長，經「從先前比賽載入名冊」會被帶到下一場。

## 12/12 整合版（integrate/backup-import）
- `import-scenarios-v2.js <hook> <輸出>`：同 12 種情境，改成新規則的期望（分岔預設保留、重複 ID 不匯入、垃圾桶預設不救回、空間滿不說成功）。
- `import-flow.js <hook> <backup.json> <輸出>`：實際點畫面 16 項（分岔改用備份、先存原紀錄、接手版補齊姓名、只補這台、iPhone 取消分享、連線中跳過、另一分頁、場上隊長不沿用）。
- 結果和截圖在 `integ1212/`。
- `import-counter.js <hook> <backup.json> <輸出>`：ChatGPT 審查（12/12）後補的反例 47 項：0 項不寫入、空間滿、寫入後讀回不同或讀取例外、別的分頁寫入、備份勾好後才取得主控、同筆數內容改變、兩次存備份競態、非空差異、套用時檢查失敗、最近刪除計數、30 筆以上展開、Esc／Tab／背景不能操作／焦點回到匯入，以及 E2／E3／E4／E6、真分歧兩方向補齊。
- `import-shots.js <hook> <backup.json> <輸出>`：9 種畫面（手機直／橫含深色、小手機直／橫含深色、平板 768×1024、電腦 1366×768）各 4 張。
- 網路一律攔截（`route(/^https?:/)`），測試不會連到任何 Firebase。
- `firebase-test-env-plan.md`：私人預覽用的獨立測試 Firebase 專案建置方案（尚未實作）。
- `env-check.js <hook> <輸出>`：同一份測試版放在正式網址、預覽網址、不認得的網址、設定缺欄位、本機，用假的 Firebase SDK 確認連到哪個專案（13 項）。
- `import-p0.js <hook> <backup.json> <輸出>`：ChatGPT P0-A／P0-B 反例 17 項（存檔狀態不明時全頁停止：記分、操作、存檔、雲端寫入都是 0；可下載、重新載入後解除；建立中／失敗的分享那場跳過；預覽後分享狀態變了就作廢；KEY 被刪掉不寫入）。
- `label-shots.js <私人產物 hook> <公開版 hook> <backup.json> <輸出>`：「私人測試版」標籤 65 項（6 種尺寸×深淺色；公開版沒有標籤；比賽畫面大比分、球場、時間位置和公開版一樣；窄螢幕比賽上方不放）。
- 私人產物：`python3 tools/build-private.py beta/index.html <輸出>`（VB_PRIVATE=true、拿掉正式設定、改標題；產物裡有正式字串就失敗）。
- `import-p0b.js <hook> <backup.json> <輸出>`：ChatGPT #7651935627 的 P0-A2／B2／C 反例 16 項。假 Firebase 可以把請求卡住再放行：授權同步、接手、收回、開始分享、監聽，在停止後回來都不改資料；停止畫面（含觀看）、Esc／Tab／返回；下載的是匯入前那份；分享切換中新舊兩場都鎖；兩個真的分頁（本機 http）另一頁刪除存檔（removeItem、clear）不會復活；第一次存檔照常。
- 舊的連線測試（t1114-sync、t1115-take、t1116-code、t1116-list）在 a36357d 和新版各跑一次，結果逐行相同（原本就有的失敗不是這次造成）。
- `import-p0c.js <hook> <原始 beta/index.html> <backup.json> <輸出>`：ChatGPT #7652696826 的 A2-3／A2-4／B2-3／B2-4 反例 15 項（授權同步回應、驗簽在停止後才回來；Firebase 載入、登入途中停止；打字中停止；首頁收回、接手進行中關掉視窗仍鎖；切換場次中停止分享、ABA、被接手）＋一般檔案不理會測試替身。
- 測試替身：`beta/index.html` 裡 `VB_TESTHOOK=false`；`tools/mkhook.py` 做的測試副本才改成 true。`python3 tools/check-hooks.py <檔案>` 檢查要部署的檔案（build-private.py 也會檢查）。
- `integ1212/legacy/`：舊連線測試在公開 main 323addd（整合前）和新版的結果，失敗項目相同，是 11/28 觀看畫面改版後測試沒更新（選擇器、狀態文字），不是這次的回歸。
- `import-p0d.js <hook> <backup.json> <輸出>`：ChatGPT #7653267115 的 A2-5（舊的授權總開關不能蓋掉新的，含交錯）、onConn 4 秒判斷、B2-5（開始分享中途停止／新代碼／ABA／被接手／載入中停止／失敗不重試）、syncFail 重試、接手與收回不重複送，14 項。用 0b425f5 跑會有 10 項不過（證明測得到）。
- `hooks-selftest.py <beta> <私人產物> <mkhook 副本>`：測試替身檢查器的自我測試 11 項（含偷開的各種寫法）。
- `legacy-v2/`：舊連線測試只更新觀看畫面選擇器的版本；分類見 `integ1212/legacy-v2/README.md`。
- `python3 tools/check-comments.py <基底 commit>`：找出新增的行裡「//」註解後面還接著程式的地方。12/12 的 A2-5 就是在行中間插入 `//` 註解，吃掉了後面的程式；之後一律用 `/* */` 或放在行尾。

## 12/13 固定驗證基準
- `bash tools/compat1211/verify-all.sh [輸出資料夾] [基底 commit]`：一次跑完上面全部檢查，最後印出每套的結果和預期數字（OK／DIFF），約 5 分鐘。`LEGACY=1` 另跑 legacy-v2，約 15 分鐘。
- `python3 tools/check-rules.py`：Firebase 規則靜態檢查 21 項（測試規則和正式規則只差 lic/cfg、lic/iss 的寫入）。應該允許／拒絕的情境列在 `rules-cases.md`，等有模擬器或測試專案時實測。
- `.github/workflows/checks.yml`：GitHub 上自動跑靜態檢查（測試替身、私人產物、自我測試、行中註解、規則檔案）。只讀程式碼，不部署、不連 Firebase、不需要金鑰。
- `risk-1213.md`：剩下的安全項目分成「擋整合／擋發布／後續」三級。
- legacy-v2 依新版語意改寫 7 條，結果見 `integ1212/legacy-v2/README.md`。
- `interval-1213.js <hook> <backup.json> <輸出>`：局間計時（使用者 12/13 決定）26 項。確定才起算、換一台不再跳、復原決勝分清掉、下一局與開始第 2 局不重設、時間到停住、發球後消失、決勝局不顯示、觀看端只關這台、舊資料照舊。截圖在 `integ1212/interval/`。
- `takeover-finish-1213.js <網址> <輸出>`（要開 http server）：使用者 12/13 提問的情境，被接手後沒收回，比賽在別台打完，14 項。
  - A 連回來按「收回記錄」：這台變成 2:0 打完，本機姓名保留。
  - B 一直沒連回來，匯入別台的備份檔：這是**分岔**（這台有姓名、別台有後面的紀錄），不是直接更新。選「改用備份檔＋補齊姓名（建議）」之後，要先存下這台原紀錄並勾選才能確認，最後按「確認匯入」，這場就變成打完，姓名也補回來。
  - 截圖在 `integ1212/takeover-finish/`。
- `home-kit-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>`：第一批新首頁整合（ChatGPT UI kit 70ea90b，逐字嵌入）35 項。
  - **一台一次一場**：一場進行中是續記卡、隱藏「開始新比賽」；另一場草稿要開第 1 局會被擋下；舊資料多場全部列出、不能開新比賽。
  - **出錯時退回原首頁**：新元件出錯、舊瀏覽器語法不支援，都會退回原本的首頁。
  - **場地偏好**：和原本的 -hcourt 共用。
  - **其他**：查看全部賽程；存檔不明時是停止畫面；公開版維持原首頁；4 種尺寸沒有溢出。
  - 截圖在 `integ1212/home-kit/`。
- `mg-real-1213.js`：交叉驗證 ChatGPT 管理元件（design/ui-kit-1212 70ea90b）。用正式程式的真 helper 跑 fixture，11 項：不改原資料、筆數一致、守門 false 時不能操作、3 種尺寸沒有溢出。截圖在 `integ1212/mg/`。
- `mg-history-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>`：第二批「賽事與紀錄」新外框（ChatGPT 管理元件 72a9d7d，legacyRecords），28 項。
  - 有 4 場未完成時，資料夾仍打得開。
  - 原本的功能都測過：未完成清單、已完成清單、選擇頁、匯入、刪除移到最近刪除再救回、資料夾、新增資料夾、返回。
  - 停止畫面正常出現。
  - 元件出錯或少了插槽，會退回原頁；公開版維持原頁。
  - 4 種尺寸都不會溢出。
  - 截圖在 `integ1212/mg-history/`。
- `mg-real-1213.js` 加上篩選下拉的尺寸檢查（寬 ≥100、高 ≥44）：72a9d7d 版 14/14；70ea90b 版下拉只有 14px 寬，會被這項抓到。
- `mg-folder-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>`：第三批資料夾頁新外框（ChatGPT 258d05f renderLegacyFolder），43 項。
  - 賽程、積分、隊伍、裁判四個分頁，裡面所有按鈕和欄位都跟原頁逐一比對，完全相同。
  - 分頁切換、存成檔案、從首頁或「賽事與紀錄」返回都正常；XP_ON 關掉時沒有裁判分頁。
  - 少了插槽或出錯時退回原頁；公開版維持原頁。
  - 4 種尺寸都沒有溢出，背景撐滿整頁。
  - 截圖在 `integ1212/mg-folder/`。
- `pf-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>`：第四批賽前 v0.9（ChatGPT dc45265），25 項。
  - 資料、裁判、名單、挑邊、陣容五頁的按鈕、欄位、ID、停用狀態，和原頁逐一比對完全相同。
  - 建議步驟顯示 1～6 步；XP_ON 關閉時只有 5 步。
  - 開局確認多了兩隊 I–VI 核對，背號和陣容相符；原本的時間、原因、返回、確認都不變。
  - 開賽後不再出現新標示；出錯會退回原頁；公開版不會出現。
  - 5 種尺寸（含 844×390 橫放）都捲得到「確認無誤」。
  - 截圖在 `integ1212/pf/`。
- `bo5-1213.js <hook> <backup.json> <輸出>`：五局制（大專盃）引擎，25 項。
  - 賽制選擇存成 INFO_SET bestOf；開賽後鎖定。
  - 每局分數 25、25、25、25、15。
  - 第 2～4 局自動換邊、換發球；決勝局要挑邊，8 分換場；第 3、4 局不換場。
  - 打到 3:2 才結束。
  - 積分：3:2 為 2:1，3:1／3:0 為 3:0；棄權算 3:0、75 分。
  - 觀看端顯示 5 局；紙本第 1～5 局、R6 有 11 格。
  - 協會三局制整張表格式在五局制時停用。
  - 三局制照舊（compat golden 不變）。
