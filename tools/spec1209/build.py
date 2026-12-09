#!/usr/bin/env python3
# 排球電子記錄表 架構書：組 HTML，之後用 Chrome 印成 PDF
import html
E=html.escape
VER='測試版 2026.12.09.4'
DATE='2026-12-09'

# ───────── 畫面：每一個畫面一節（圖、說明、按鈕 → 到哪裡）─────────
SCREENS=[
('A','主畫面與賽事資料夾',[
 ('A1','主畫面',['p01-home'],'打開 App 的第一頁。上半部是主要入口，下半部列出「今天的賽程」（今天沒有就列下一個比賽日，過了日期的不列）。有進行中的比賽時，最上面多一張「進行中」卡片。',
  [('開始新比賽','先問要放進哪個盃賽資料夾（A9）'),('賽事與紀錄','資料夾、打完的比賽、備份和匯入（A2）'),('使用教學','說明卡片和「用範例比賽試試」（F5）'),('分享比賽','開分享代碼和 QR code（F3）'),('觀看比賽','輸入代碼或掃描，看別台記錄（F4）'),('賽程／積分／隊伍','直接打開資料夾那一頁（A3～A5）'),('賽程卡片的「開始」','照賽程開一場（A7）'),('設定','提示字、外觀（F6）'),('關於這個程式','授權、試用碼、分享網址（F7）')]),
 ('A2','賽事與紀錄',['p02-history'],'所有資料夾和打完的比賽。每場前面標它放在哪個資料夾，沒放的標「未分類」。',
  [('‹ 主畫面','回 A1'),('新增資料夾','填賽事名稱，建一個盃賽'),('資料夾卡片／賽程、積分、隊伍','打開資料夾（A3）'),('選擇','進入勾選模式（F2）：備份、移到資料夾、印紙本、刪除'),('比賽卡片','打開那場的結果頁（E3）'),('備份／匯入','存備份檔；匯入前先列出會改什麼')]),
 ('A3','資料夾：賽程',['p03-cup-sched'],'一個盃賽的全部場次。上面四個分頁：賽程、積分、隊伍、裁判。打完的場次右邊列各局比分，贏的那邊是綠色。',
  [('‹ 賽事與紀錄','回 A2'),('分頁','切換賽程／積分／隊伍／裁判'),('場地篩選','只看某一個場地'),('印登錄單','勾場次，存成 A4 橫式 PDF'),('新增比賽','排一場新的（A8）'),('打完的場次','打開那場結果（E3）'),('還沒打的場次','看這一場（A7）'),('存成檔案／更多','傳給別台、改名、刪除資料夾')]),
 ('A4','資料夾：積分',['p04-cup-rank','p04b-rank-detail'],'照預賽打完的比賽算名次，一次看一組。右圖是「明細」：每場比分和積分怎麼加。同分分不出來會標「需抽籤」。',
  [('男子組／女子組','切換組別'),('明細 ›','這一隊每場的積分明細'),('名次規則','選積分算法、比較先後'),('分組','把隊伍分到 A 組、B 組，設晉級名額')]),
 ('A5','資料夾：隊伍名冊',['p05-cup-teams','p05b-team-book'],'每隊的完整名冊（不限人數）。報名名單可以整份貼上，會照標題分男女組、照隊名分隊。右圖是打開一隊。',
  [('加入隊伍名單','貼上或輸入名單'),('隊伍卡片','打開名冊：改隊名、組別、背號、姓名、備註'),('下載範本','CSV 範本'),('刪除這一隊','刪除前再確認')]),
 ('A6','資料夾：裁判',['p06-cup-refs'],'各場地的裁判名單。記錄時點名字就好；比賽結束後，那一場的裁判會自動加進這個場地。',
  [('加入裁判名單','填場地和名字，一行一位')]),
 ('A7','賽程的一場',['p07-sched-one'],'點賽程裡還沒打的一場會跳出這個面板。',
  [('開始記錄','開新比賽，日期、場次、場地、兩隊、搶分上限都帶好，直接到名單頁（B1）'),('修改這一場','回 A8 的編輯畫面'),('刪除這一場','再確認一次才刪'),('關閉','收起面板')]),
 ('A8','新增比賽（排賽程）',['p08-sched-new'],'選日期、時間、場地、組別、賽別、Deuce 上限，再點下面的隊伍填進兩個格子（綠框是正在填的那格）。隊伍還沒確定時可以選「A 組第 1 名」「第 7 場勝隊」這類。',
  [('日期／時間','月曆和數字鍵（24 小時制）'),('預賽／複賽／冠亞賽／季殿賽','賽別'),('無上限／有上限','搶分上限，例如 30・30・20'),('隊伍','填進綠框那格'),('隊伍還沒確定','名次或勝隊，確定後自動帶入'),('儲存／儲存，再新增下一場','存好；時間重疊或兩隊排過會提醒')]),
 ('A9','開始新比賽：選資料夾',['p09-new-pick'],'按「開始新比賽」先問這場放進哪個資料夾（預設上一場的）。資料夾有賽程時，下面列出場次，點了直接照賽程開始。',
  [('資料夾','選這場的資料夾'),('不屬於任何盃賽','不放資料夾'),('場次','照賽程開始（B1）'),('不照賽程，開新的一場','到比賽資料（B3）')]),
]),
('B','開賽前六個步驟',[
 ('B1','名單（空白）',['p10-roster-empty','p11-roster-load'],'兩隊各一欄：12 格球員、2 格自由球員。從賽程開的比賽，隊名下面有「載入○○名單」。右圖是載入：照球隊交的紙本點出賽背號，切到「自由球員（L）」再點自由球員。',
  [('載入○○名單','跳出挑球員面板'),('全選／點背號','選出賽球員'),('自由球員（L）','切換後點的人標 L'),('確定，放進名單','放進名單，姓名、備註自動帶出'),('只帶隊名和名冊','背號自己輸入'),('職員','教練、助理教練等'),('印紙本記錄表（A3）','賽前先印紙本')]),
 ('B2','名單（填好）與數字鍵',['p12-roster','p12b-roster-keypad'],'點「號碼」格用數字鍵輸入，名冊有的姓名自動帶出。點已輸入的背號可以設隊長、自由或移除（右圖）。',
  [('號碼格','打開數字鍵'),('隊長 C／自由 L／移除','設定這個背號'),('確定／完成','存好這格、收起鍵盤'),('下一步：挑邊','到 B5；每隊一定要有隊長，沒設會跳出來讓你點')]),
 ('B3','比賽資料',['p13-info'],'比賽名稱、組別、場次、日期、時間、場地。開賽後就不能改（資料夾除外）。',
  [('資料夾','改放哪個資料夾（比賽中、比賽後都能改）'),('男子組／女子組','組別'),('時間','數字鍵 24 小時制，0～6 點會問是不是凌晨'),('每局分數設定','打 15 分、搶分上限'),('下一步：裁判','到 B4')]),
 ('B4','裁判',['p14-refs'],'先點角色、再點名字；名單沒有的直接打字按「填入」。',
  [('角色格','框起來的角色會填入名字；填好自動跳下一個'),('清空','點已填的角色時出現'),('填入','把打的名字填進角色'),('下一步：填名單','到 B1／B2')]),
 ('B5','挑邊',['p15-toss-before','p15b-toss'],'點先發球那隊的排球（右圖）。左邊是 A 隊，要換邊按中間按鈕。',
  [('排球','選先發球'),('⇄','左右對調'),('換球衣顏色','兩隊和自由球員的顏色'),('隊伍沒到或人數不足','賽前沒收：選原因和獲勝隊，比賽直接結束'),('下一步：填陣容','到 B6')]),
 ('B6','陣容',['p16-lineup-empty','p16b-lineup-done'],'點位置再點背號。填好按「確認這張陣容單」，兩隊都確認後出現「開始第 1 局」（右圖）。',
  [('A 隊／B 隊','切換填哪一隊'),('位置格 I～VI','選要填的位置'),('背號','填進位置，自動跳下一格'),('修改','解開已確認的陣容'),('全隊移一格','六格填好後出現，直接寫「改成幾號發球」'),('開始第 1 局','開局確認（B7）')]),
 ('B7','開局確認',['p17-start-confirm'],'確認兩隊先發和先發球，填記錄表上的開始時間；晚於表定時間要選原因（寫進記事）。',
  [('前場比賽延誤／賽事延誤','晚開賽的原因'),('返回修改','回陣容'),('確認無誤','開始這局（C1）')]),
]),
('C','比賽中',[
 ('C1','比賽頁（發球前）',['p18-play-ready'],'上方是局數、開始和經過時間、復原。中間是兩隊比分、發球隊（排球和箭頭）、球場六格。下面每隊有暫停、替補，以及 L1、L2、隊長格，最下面是判罰、記錄表、其他和大「發球」鍵。',
  [('發球','裁判鳴哨發球時按，進入 C2'),('↶ 復原','退回上一步，可連按'),('暫停','死球時可按，先確認（C3）；0:0、球在進行中不能按，點了說原因'),('替補','打開替補面板（C4）'),('場上球員','點了跳選單：替補、設為舉球員等'),('L1／L2','自由球員上下場'),('隊長格','場上隊長；缺的時候紅框閃，點它指定'),('判罰','C5'),('記錄表','D1'),('其他','C6')]),
 ('C2','比賽頁（球在進行中）',['p19-play-live','p20-play-mid'],'按了發球，大按鈕換成兩隊的「得分」和中間的「公正」。得分後回到 C1 的樣子，輪轉自動換。0:0 剛發球時多一行「發球隊記錯了？改先發球」。',
  [('○○隊 得分','這隊得 1 分；換發球權時自動輪轉'),('公正','重打這球'),('改先發球','只有第一球出現')]),
 ('C3','暫停',['p21-timeout-ask','p21b-timeout-run'],'按暫停先確認（左），確定後開始 30 秒倒數（右），第 2 次暫停會提醒告知二裁。',
  [('確定／取消','記下暫停或放棄'),('結束','提早結束倒數'),('修正比分','暫停記下的比分不對時，從「其他」→「修正比分」改')]),
 ('C4','替補面板',['p22-sub-panel','p22b-sub-pick'],'先點場上要換下的人，或先點下面要上場的人；只有能換的人會亮。配好的一組列出來，按「完成」。同一次死球要再換一組，會先問是不是一起到替補區的。第 5、6 次替補會提醒告知二裁。',
  [('場上球員／板凳背號','配成一組'),('刪除','刪掉配錯的一組'),('取消','放棄這次'),('完成','記下替補；下方提示列寫「已記錄 3:2」，旁邊可「修正比分」')]),
 ('C5','判罰',['p23-penalty','p23b-penalty-kind'],'先選隊伍，再照裁判的判決點選。確定才生效。',
  [('不當請求／延誤警告／延誤懲罰','球隊判罰；延誤懲罰對方得 1 分'),('黃牌警告／紅牌懲罰／出局／出場','個人判罰；紅牌對方得 1 分，出局、出場的人在場上會強制換人'),('判罰紀錄','這場已記的判罰'),('關閉','不記')]),
 ('C6','其他',['p24-more'],'少用的功能，分成換人、比賽狀況、修正、分享、設定五區，最下面「離開這場比賽」。',
  [('例外替補','受傷、被判離場又沒有合法替補時'),('重新指定自由球員','自由球員不能上場時'),('傷停','3 分鐘倒數'),('陣容不完整／棄權','比賽直接結束（紅色）'),('輪轉錯誤／非法替補','填這隊追回到幾分，記事自動寫'),('修正比分','改暫停、替補當時的比分（C7）'),('陣容','改先發背號（比分和輪轉不變）'),('挑邊・先發球','左右寫反或先發球記錯'),('球衣顏色','含自由球員'),('查看名單','回名單頁看'),('分享比賽','給二裁或其他裝置看（F3）'),('提示字、手機轉橫','顯示／隱藏；轉橫時顯示記錄表或照常記錄'),('離開這場比賽','回主畫面，比賽留在「進行中」')]),
 ('C7','修正比分',['p25-fix-list','p25b-fix-edit'],'左：這局的暫停和替補，點要改的那一筆。右：打當時的比分按「修正比分」，只能改成這局打過的比分。',
  [('那一筆','到右邊的比分格子'),('‹ 返回','回清單（12/9 修好；Esc、Android 返回鍵也可以）'),('修正比分','存好，寫出改了什麼'),('取消','不改')]),
 ('C8','手機橫放',['l01-land-sheet','l02-land-play','l03-land-live','l04-land-sub','l05-land-more','l06-land-notice'],'觸控手機轉橫（高度 500 以下）預設整個畫面變成這局的記錄表（第 1 張），按「橫的也要記錄」就能橫著記錄（第 2、3 張）。替補面板、其他、提醒視窗在橫放時的樣子是第 4～6 張；第 6 張「知道了」是 12/9 修好的黃底。',
  [('橫的也要記錄','關掉轉橫看記錄表；「其他」→「手機轉橫」可再打開'),('其他按鈕','和直放相同')]),
]),
('D','記錄表',[
 ('D1','記錄表：各局',['p26-sheet','p29-whole'],'照協會三局制記錄表的格式畫出來。手機直放時上面是整局縮小、框起來的那塊在下面放大；點上面哪裡就放大哪裡。下面放大的那塊，暫停、替補、先發背號格點一下可以修改或補記。右圖是「看整張」。',
  [('‹ 比賽／返回比賽','回 C1'),('分頁','各局、結果、判罰、自由、記事、裁判、更正'),('橫向全螢幕','手機鎖直向時用'),('看整張','整張記錄表，可放大縮小'),('存檔／分享','D4')]),
 ('D2','結果、判罰、自由、記事、裁判',['p27-sheet-res','p27b-sheet-pen','p27c-sheet-lib','p27d-sheet-note','p27e-sheet-ref'],'各分頁對應紙本記錄表的各區。記事欄有「AC 代 C」快捷鍵（每按一次加一行，再按變「C 代 AC」），以及申訴、其他記事。',
  [('AC 代 C','助理教練代理教練，記事自動寫'),('申訴、其他','自己打記事'),('裁判分頁','和 B4 相同，比賽中也能補')]),
 ('D3','更正',['p28-sheet-fix'],'按錯的暫停、替補、判罰到這裡點那一筆修改；漏按的按「補記」，選當時的比分。各局時間也在這裡改。按了「確定比賽結束」就只能看。',
  [('第 1／2／3 局','選局'),('＋ 補記漏按的暫停或替補','選隊、種類、當時比分（替補再點換下、換上的人）'),('那一筆','改人、改隊或刪除；有給分的判罰改了會重算'),('時間','改開始、結束時間')]),
 ('D4','存檔／分享',['p30-export'],'選要存的內容：整張記錄表（PDF 或圖片）、單局、比賽結果、R6 自由球員、試算表 CSV、備份。',
  [('整張記錄表','協會三局制格式'),('第 N 局／比賽結果／R6','分開存'),('存成試算表','CSV，Excel 可開'),('存備份','換手機時還原用')]),
]),
('E','局結束與比賽結束',[
 ('E1','局結束',['p31-set-end'],'打完最後一分先跳出比分和時間。時間跟紙本不同就點時間改（改開始時結束跟著移）。',
  [('確定','進入核對（E2）'),('↶ 復原上一步','退回最後一分')]),
 ('E2','核對這局',['p32-set-review'],'上面是這局的記錄表，下面是結果，跟紙本核對。暫停、替補、先發背號、發球格點一下就能修改或補記。',
  [('下一局','到下一局陣容（可「複製第 1 局陣容」）；第 3 局前重新挑邊；最後一局是「確定比賽結束」'),('↶ 復原上一步','按「下一局」前都能退回最後一分'),('發球格','照紙本改，比分過程重算（最後比分不能改）')]),
 ('E3','打完的比賽',['p34-match-result'],'從賽事與紀錄打開打完的比賽，只能看、不能改。',
  [('分頁','同 D1'),('存備份／存檔／分享','D4'),('刪除這場比賽','先放到「最近刪除」，30 天內可救回')]),
]),
('F','紀錄、分享、觀看、說明、設定',[
 ('F2','選擇比賽',['p33b-history-select'],'在賽事與紀錄按「選擇」，點比賽打勾，下面一排按鈕對勾選的比賽動作。',
  [('全選／取消','全部勾或離開'),('備份','可勾要不要帶整個盃賽的名單和裁判'),('移到資料夾','把「未分類」的比賽歸進資料夾'),('印紙本','賽前紙本記錄表，多場合成一份 PDF'),('刪除','紅框，刪除前列出是哪幾場、有沒有備份')]),
 ('F3','分享比賽',['p35-share'],'開這台固定的 6 碼代碼和 QR code（每天換），之後這台記哪一場就分享哪一場。球員姓名和名冊不上傳。',
  [('開始分享','開代碼'),('觀看裝置','看哪幾台在看、改名稱、移除、換代碼（開始分享後出現）')]),
 ('F4','觀看比賽',['p36-watch'],'輸入代碼或掃描 QR code 加進清單，按「觀看」才進去。記錄台離線時，觀看的裝置會出現「接手記錄」。',
  [('掃描 QR code','App 內掃描（iPhone 用自己寫的解碼）'),('加入','把代碼加進清單'),('觀看','進入觀看畫面'),('接手記錄／收回記錄','記錄台斷線時接手；原記錄台回來後收回、合併')]),
 ('F5','使用教學',['p37-help'],'最上面「用範例比賽試試」（名單已填好、標「練習」、不混進正式紀錄），下面 20 組說明卡片。',
  [('用範例比賽試試','開練習比賽'),('各組','左右滑看卡片'),('✕','關閉')]),
 ('F6','設定',['p38-settings'],'提示字顯示或隱藏、外觀（跟著裝置／淺色／深色）。',
  [('提示字','顯示／隱藏'),('外觀','跟著裝置／淺色／深色')]),
 ('F7','關於這個程式',['p39-about'],'版權（© 2026 Ken Chen）、授權（PolyForm Noncommercial 1.0.0）、試用碼、分享網址。',
  [('確定','輸入授權碼'),('分享…／複製網址','傳 App 網址')]),
]),
]

# ───────── 功能清單和 FIVB 條文 ─────────
RULES=[
('挑邊、先發球','7.1、12.1.1、12.1.2','開賽前點先發球那隊的排球，左右可對調。第 2 局由第 1 局沒先發球的隊發球；決勝局重新挑邊。'),
('先發陣容、輪轉','7.3、7.4、7.6','陣容單填 I～VI 位置，確認後開局。接發球隊得分換發球權時自動順時針輪轉。'),
('得分、一局、一場','6.1、6.2、6.3','每球按得分。預設三局兩勝 25・25・15、贏 2 分；可設搶分上限（例如 30・30・20）。FIVB 是五局三勝，三局兩勝和搶分上限是本地賽會規程，不是 FIVB 條文。'),
('公正（重打）','6.1.2.2、17.2','按「公正」重打這球，比分不變。'),
('暫停','15.1、15.4','每隊每局 2 次、30 秒倒數，死球才能按。0:0 不能暫停是使用者決定的做法（條文沒有明文禁止），列在「待確認」。'),
('替補','15.1、15.2、15.6、15.10','每隊每局 6 次；先發只能下場、回場各一次，回原位置；同一次死球同一隊只能請求一次，一次可換多組（先問是不是一起到替補區）。'),
('例外替補','15.7、15.8','受傷、生病或被判出局／出場，合法替補做不到才能用；換下的人本場不能再上。'),
('非法替補、輪轉錯誤','7.7、15.9','對方得 1 分照平常按；再到「其他」填犯錯隊追回到幾分，取消的分數在記錄表上留斜線，記事自動寫；輪轉不倒回。'),
('不當請求','15.11','判罰裡記「不當請求」，記錄表打 X。'),
('延誤警告、延誤懲罰','16.2','球隊判罰。延誤懲罰對方得 1 分。'),
('黃牌、紅牌、出局、出場','21.1、21.3、21.6','紅牌對方得 1 分；出局本局不能再上、出場本場不能再上，在場上的人強制換下。'),
('傷停','17.1.2','3 分鐘倒數，同一位球員本場一次。'),
('陣容不完整、棄權、賽前沒收','6.4','比賽直接結束，給分照條文；紅色按鈕、再確認一次。'),
('換場（決勝局 8 分）','18.2.2','一隊先到 8 分跳提醒，按「確定換場」，分數和輪轉不變。'),
('局間休息','18.1','上一局結束起算 3 分鐘倒數（觀看端也有）。'),
('場上隊長','5.1.2','隊長不在場上時，隊長格紅框閃，點它指定場上隊長。'),
('助理教練代理教練','5.3.2','記事欄「AC 代 C」「C 代 AC」快捷鍵，記事寫「第 1 局 2:1 B 隊請求 AC 代 C」。'),
('自由球員','19.1、19.3','每隊最多 2 位。只能替換後排；到前排或輪到發球時格子閃，點了換回（換回前不能發球）。兩次自由球員替換之間要隔一球。'),
('重新指定自由球員','19.4','「其他」→「重新指定自由球員」；在場上時新自由球員可直接上場。'),
('球員背號、人數','4.1.1、4.3.3','名單 12 位球員＋2 位自由球員。FIVB 背號是 1～20；App 沒有擋 20 以上（範例比賽用了 77），是配合國內賽事，列在「待確認」。'),
('記錄員工作（記錄表）','27.2、28.2','照協會三局制記錄表畫出得分欄、發球格、替補、暫停、判罰、R6 自由球員、記事、比賽成績；可存 PDF、圖片、CSV。'),
('第 2 次暫停、第 5、6 次替補提醒','24.2.7','跳出「請用手勢告知第二裁判」。'),
]

# ───────── 重做步驟 ─────────
REBUILD=[
('先定原則','手機、平板直放和橫放都要能用；可以離線；資料只存在裝置；介面繁體中文、白話；規則照 FIVB 2025–2028，有疑問先查條文再問人。'),
('資料模型：事件記錄','每個動作是一筆事件 {id, matchId, seq, at, device, type, data}，只往後加；復原也是加一筆 UNDO，更正是 AMEND。比賽狀態用 reduce(events) 從頭算出來，畫面只看算出來的狀態。好處：可以復原、更正、補記、同步給觀看端都用同一套。'),
('單檔網頁','HTML、CSS、JavaScript 放在同一個 index.html，不用外部套件（QR code 產生和解碼都自己寫）。存在瀏覽器的 localStorage。'),
('開賽流程','資料 → 裁判 → 名單 → 挑邊 → 陣容 → 開局確認，下方步驟列打勾；還不能按的步驟點了說原因。'),
('比賽頁','發球 → 得分／公正 → 自動輪轉；暫停、替補、自由球員、判罰、復原；按鈕大、球在進行中時不能按的按鈕點了說原因。'),
('記錄表','照協會記錄表的格子畫成 SVG，可放大、點格子修改，可存 PDF、圖片、CSV。'),
('局結束和更正','局結束先核對時間、記錄表，再下一局；更正、補記、改發球格都改成加事件，不改舊事件。'),
('賽事資料夾','名冊、賽程、積分（名次規則、分組、抽籤）、裁判名單；照賽程開賽自動帶資料。'),
('離線和更新','service worker 快取網頁；version.json 不快取，用來判斷有沒有新版，跳提示讓使用者按「更新」。'),
('連線觀看','Firebase Realtime Database（匿名登入）：記錄台把事件寫到 m/代碼/ev，觀看端用同一個 reduce() 算畫面；規則限定只有建立者能寫；接手、收回、合併。'),
('測試版和正式版','新功能先放 beta/（資料 key 分開），使用者實測說「上線」才換正式版；每版都有可以傳 LINE 的版本說明。'),
('自動測試','Playwright 真的點畫面：每個流程、各種螢幕尺寸、深淺色、橫放，量有沒有超出畫面、被蓋住、字看不清楚。'),
]

def screen_html(sec):
    out=[]
    for sid,title,imgs,desc,btns in sec:
        land=imgs[0].startswith('l')
        wide=len(imgs)>=4 and not land
        im=''.join(f'<figure><img src="img/{i}.jpg"></figure>' for i in imgs)
        rows=''.join(f'<tr><td>{E(a)}</td><td>{E(b)}</td></tr>' for a,b in btns)
        tab=f'<table class="bt"><tr><th>按鈕</th><th>按了會怎樣／到哪裡</th></tr>{rows}</table>'
        if wide:
            out.append(f'<section class="scr"><h3><span class="id">{sid}</span>{E(title)}</h3><p>{E(desc)}</p><div class="wgrid">{im}</div>{tab}</section>')
        elif land:
            out.append(f'<section class="scr land"><h3><span class="id">{sid}</span>{E(title)}</h3><p>{E(desc)}</p><div class="lgrid">{im}</div>{tab}</section>')
        else:
            out.append(f'<section class="scr"><h3><span class="id">{sid}</span>{E(title)}</h3><div class="row"><div class="imgs n{len(imgs)}">{im}</div><div class="txt"><p>{E(desc)}</p>{tab}</div></div></section>')
    return '\n'.join(out)

def flow(title,steps,note=''):
    # steps: list of (label, sub) ; 自動換行，每列 4 格
    cells=[]
    for i,(a,b) in enumerate(steps):
        cells.append(f'<div class="fb"><b>{E(a)}</b>{"<small>"+E(b)+"</small>" if b else ""}</div>')
        if i<len(steps)-1: cells.append('<div class="fa">→</div>')
    return f'<div class="flow"><h4>{E(title)}</h4><div class="fl">{"".join(cells)}</div>{"<p class=fn>"+E(note)+"</p>" if note else ""}</div>'

CSS='''
@page{size:A4;margin:14mm 13mm 14mm 13mm}
*{box-sizing:border-box}
body{font-family:"Noto Sans CJK TC","Noto Sans CJK HK",sans-serif;font-size:10.5pt;line-height:1.55;color:#1d1d1f;margin:0}
h1{font-size:26pt;margin:0 0 6mm;line-height:1.25}
h2{font-size:16pt;margin:0 0 4mm;padding-bottom:2mm;border-bottom:2.5px solid #e2b33c;break-after:avoid}
h3{font-size:12.5pt;margin:0 0 2mm;break-after:avoid}
h4{font-size:11pt;margin:3mm 0 2mm}
.id{display:inline-block;background:#1f3b5c;color:#fff;border-radius:4px;padding:0 6px;margin-right:6px;font-size:10pt}
p{margin:0 0 2.5mm}
.pb{break-before:page}
.cover{height:265mm;display:flex;flex-direction:column;justify-content:center}
.cover .sub{font-size:13pt;color:#555}
.cover table{margin-top:10mm;font-size:11pt}
.cover td{padding:1.5mm 6mm 1.5mm 0}
.toc li{margin:1mm 0}
table{border-collapse:collapse;width:100%}
table.g td,table.g th{border:1px solid #cfcfcf;padding:1.4mm 2mm;vertical-align:top;font-size:9.5pt}
table.g th{background:#f1ede2;text-align:left}
.bt{font-size:9pt}
.bt td,.bt th{border-bottom:1px solid #e3e3e3;padding:1mm 1.5mm;vertical-align:top}
.bt th{text-align:left;background:#f4f4f4}
.bt td:first-child{white-space:nowrap;font-weight:600;width:33%}
.scr{break-inside:avoid;margin:0 0 6mm;padding-top:1mm}
.row{display:flex;gap:5mm}
.imgs{display:flex;gap:2mm;flex:none}
.imgs figure{margin:0}
.imgs img{width:44mm;border-radius:3mm;border:1px solid #bbb;display:block}
.imgs.n1 img{width:52mm}
.txt{flex:1;min-width:0}
.wgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:2mm;margin-bottom:2mm}.wgrid figure{margin:0}.wgrid img{width:100%;border:1px solid #bbb;border-radius:2mm;display:block}
.lgrid{display:grid;grid-template-columns:1fr 1fr;gap:2mm;margin-bottom:2mm}
.lgrid figure{margin:0}.lgrid img{width:100%;border:1px solid #bbb;border-radius:2mm;display:block}
.flow{break-inside:avoid;margin:0 0 5mm;border:1px solid #ddd;border-radius:3mm;padding:3mm}
.fl{display:flex;flex-wrap:wrap;align-items:center;gap:1.5mm}
.fb{border:1.5px solid #1f3b5c;border-radius:2.5mm;padding:1.5mm 2.5mm;background:#f5f8fc;min-width:22mm;text-align:center}
.fb b{display:block;font-size:10pt}.fb small{display:block;font-size:8pt;color:#555;line-height:1.3}
.fa{font-size:14pt;color:#e2a400;font-weight:700}
.fn{font-size:9pt;color:#555;margin-top:2mm}
.arch{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3mm;margin:3mm 0}
.box{border:1.5px solid #1f3b5c;border-radius:3mm;padding:2.5mm;font-size:9.5pt;background:#f5f8fc}
.box b{display:block;font-size:10.5pt;margin-bottom:1mm}
.box.y{border-color:#c99a1c;background:#fdf8ea}.box.g{border-color:#3d7a4f;background:#eff7f1}
.note{background:#fff7e0;border-left:4px solid #e2b33c;padding:2mm 3mm;margin:2mm 0 3mm;font-size:9.5pt}
.warn{background:#fdecec;border-left:4px solid #c94040;padding:2mm 3mm;margin:2mm 0 3mm;font-size:9.5pt}
code{font-family:"Noto Sans Mono CJK TC",monospace;font-size:8.8pt;background:#f1f1f1;padding:0 2px;border-radius:2px}
ol.rb li{margin-bottom:1.5mm}
'''

def build():
    H=[]
    H.append(f'''<div class="cover"><div class="sub">技術文件</div><h1>排球電子記錄表<br>架構書</h1>
<p class="sub">整體架構、每個畫面、操作流程、功能與 FIVB 條文對照、重做步驟</p>
<table><tr><td>依據版本</td><td>{VER}（GitHub KenChen0728/volleyball-scoresheet 的 beta/index.html）</td></tr>
<tr><td>正式版</td><td>2026.12.01.9（12/7 以後的修改都還在測試版）</td></tr>
<tr><td>製作日期</td><td>{DATE}</td></tr><tr><td>截圖</td><td>自動截圖，手機 390×844 直放，比賽頁另附 844×390 橫放；深色外觀</td></tr>
<tr><td>名字</td><td>隊名、盃賽名都是虛構的範例（鳥名、動物名、示範盃）</td></tr>
<tr><td>規則</td><td>FIVB Official Volleyball Rules 2025–2028（專案內 PDF，已對照原文）</td></tr></table></div>''')
    H.append('''<div class="pb"><h2>目錄</h2><ol class="toc">
<li>整體架構：檔案、版本、資料怎麼存、離線、更新、連線觀看</li>
<li>每個畫面：A 主畫面與資料夾・B 開賽六步驟・C 比賽中・D 記錄表・E 局和比賽結束・F 紀錄、分享、觀看、說明</li>
<li>完整操作流程（流程圖）</li><li>功能清單與 FIVB 條文</li><li>如果要重做這個軟體</li>
<li>附錄：做這份文件時發現的問題、待確認</li></ol>
<div class="note">這份文件是照程式實際跑出來的畫面寫的：截圖時同時記下每個畫面上看得到的按鈕，表格裡的按鈕都對照過程式。「按了會到哪裡」是依程式和實際點擊整理；少數沒有實際點到的（例如觀看端的接手記錄）是照程式和 README 寫的。</div></div>''')
    # 1 架構
    H.append('''<div class="pb"><h2>1　整體架構</h2>
<h3>1.1 用途與設計原則</h3>
<p>給記錄台用手機、平板記錄排球比賽。按發球、按得分，記錄表自動寫好；可以離線；可以連線讓裁判的手機觀看。原則：大按鈕、白話中文、不能按的按鈕點了說原因、紅色只給救不回來的動作（刪除、沒收、棄權）、資料只存在裝置。</p>
<div class="arch">
<div class="box"><b>網頁本體（單一檔案）</b>index.html：畫面、規則、記錄表、資料夾、說明全部在這一個檔（約 8,000 行），不用外部套件。</div>
<div class="box y"><b>瀏覽器儲存</b>localStorage：比賽事件、資料夾、設定。每台裝置各存各的，靠備份檔搬家。</div>
<div class="box g"><b>雲端（只有分享時用）</b>Firebase Realtime Database（新加坡、匿名登入）：只傳比賽事件和摘要，不傳姓名。</div>
<div class="box"><b>sw.js</b>離線快取；開啟時最多等網站 1.5 秒，沒回應用離線版。</div>
<div class="box"><b>version.json</b>現在網站上的版本號；App 比對後跳「有新版本」。</div>
<div class="box"><b>manifest、icons</b>加到主畫面的名稱和圖示；測試版有寫「測試」的圖示。</div>
</div>
<h3>1.2 檔案與版本</h3>
<table class="g"><tr><th>路徑</th><th>是什麼</th></tr>
<tr><td><code>index.html</code></td><td>正式版（現在 2026.12.01.9），資料 key <code>nanshe-scoresheet-v1</code>，有 service worker、可安裝</td></tr>
<tr><td><code>beta/index.html</code></td><td>測試版（現在 2026.12.09.4），資料 key <code>nanshe-scoresheet-beta</code>，和正式版資料分開。由 <code>tools/beta.py</code> 從正式版產生：換資料 key、拿掉 service worker 和 manifest、換測試版圖示、版本號前加「測試版」</td></tr>
<tr><td><code>school/</code></td><td>美國學校版（英文、只按得分、沒有記錄表），由 <code>tools/school/derive.py</code> 從完整版產生，資料 key <code>vb-school-v2</code></td></tr>
<tr><td><code>sw.js</code>、<code>version.json</code>、<code>manifest.webmanifest</code>、<code>icons/</code></td><td>離線、更新、安裝用</td></tr>
<tr><td><code>lic/</code></td><td>授權碼相關（試用模式會擋資料夾、賽程等動作，<code>LIC_RO</code> 清單）</td></tr>
<tr><td><code>tools/</code></td><td>產生測試版、學校版、說明截圖、自動測試（Playwright）的腳本</td></tr>
<tr><td><code>backup/…</code> 分支</td><td>每次大改前留一份，可以退回</td></tr></table>
<div class="warn">12/7 以後的修改（含今天的 12.09.1～.4）是直接改在 beta/index.html，正式版 index.html 還是 12/1 的版本。上線時不能再跑 tools/beta.py（會用舊的正式版蓋掉測試版），要反過來：把 beta 的程式搬回 index.html，換回資料 key、加回 service worker 和 manifest、改 sw.js 的 CACHE 名稱。</div>
<h3>1.3 資料怎麼存：事件記錄</h3>
<p>每一個動作都是一筆事件，只往後加、不改舊的：</p>
<p><code>{ id, matchId, seq（第幾筆）, at（時間）, device（哪台）, type（種類）, data（內容） }</code></p>
<p>比賽的狀態（比分、輪轉、誰在場上、暫停替補次數、記錄表）每次都用 <code>reduce(events)</code> 從第一筆算到最後一筆。復原是加一筆 UNDO，更正和補記是加一筆 AMEND（補記帶 <code>ins</code>，算到某一筆之前用 <code>reduce(events, stopId)</code>）。所以：復原可以一直按；舊比賽換新版程式也打得開；觀看端拿到同一串事件就算出同樣的畫面。</p>
<table class="g"><tr><th>事件種類（44 種加上 UNDO，舉主要的）</th><th>說明</th></tr>
<tr><td>MATCH_CREATED、INFO_SET</td><td>開新比賽、比賽資料</td></tr>
<tr><td>TEAM_NAME_SET、PLAYER_ADDED／REMOVED、CAPTAIN_SET、LIBERO_SET、STAFF_SET、TEAM_IMPORTED</td><td>名單</td></tr>
<tr><td>TOSS_SET、LINEUP_SET／LOCKED／ROTATED／COPIED、SET_STARTED</td><td>挑邊、陣容、開局</td></tr>
<tr><td>SERVE、POINT、REPLAY</td><td>發球、得分、公正</td></tr>
<tr><td>TIMEOUT、SUB、LIBERO_IN／OUT／SWAP、GAME_CAPTAIN_SET、SETTER_SET</td><td>暫停、替補、自由球員、場上隊長、舉球員</td></tr>
<tr><td>SANCTION、INJURY、INCOMPLETE、FORFEIT、PRE_FORFEIT、SCORE_CANCEL、LIBERO_REDESIGNATED</td><td>判罰、傷停、陣容不完整、棄權、賽前沒收、輪轉錯誤取消分數、重新指定自由</td></tr>
<tr><td>SET_ENDED、SET_ADVANCED、SIDES_SWAPPED</td><td>局結束、下一局、換場</td></tr>
<tr><td>AMEND、UNDO、AC_COACH、LINEUP_CORRECTED</td><td>更正、復原、AC 代 C、改先發背號</td></tr></table>
<h4>localStorage 的 key（不能改，舊資料才打得開）</h4>
<table class="g"><tr><th>key（正式版；測試版把 v1 換成 beta）</th><th>內容</th></tr>
<tr><td><code>nanshe-scoresheet-v1</code></td><td>全部比賽（matches，各自的 events）、資料夾（cups：teams 名冊、sched 賽程、refs 裁判）、最近刪除、目前比賽</td></tr>
<tr><td><code>…-corrupt</code></td><td>讀不進來的資料先另存，不直接丟掉</td></tr>
<tr><td><code>…-hcourt</code></td><td>首頁選的場地</td></tr>
<tr><td><code>…-sync</code>、<code>…-share</code>、<code>…-watched</code>、<code>…-myname</code>、<code>…-vnames</code></td><td>連線分享和觀看（不進備份）</td></tr>
<tr><td><code>…-lic</code></td><td>授權碼</td></tr>
<tr><td>sessionStorage <code>…-updto</code>、<code>…-back</code>、<code>…-watch</code></td><td>更新後回到原畫面、重新整理還在觀看</td></tr></table>
<h3>1.4 離線</h3>
<p>正式版註冊 <code>sw.js</code>：第一次打開時把網頁和圖示存進快取（名稱 <code>scoresheet-…</code>）。之後每次打開先問網站，最多等 1.5 秒，沒回應就用快取；網站後來回應了再更新快取。<code>version.json</code> 不快取。Firebase 等外部連線直接放行。</p>
<h3>1.5 更新</h3>
<p>App 打開、回到前景、重新連上網路時問 <code>version.json</code>，版本號不同就在上方跳「有新版本」。一局正在打、正在打字、面板開著時先不跳。按「更新」：請 service worker 抓新版，再重新載入（最多等 8 秒），用 sessionStorage 記住原本的畫面，回來顯示「已更新」；沒更新成功顯示「還沒更新成功」。</p>
<div class="note">測試版沒有自己的 service worker，但網址在正式版 sw.js 的範圍底下，會被正式版的 service worker 接管。所以測試版按「更新」時：正式版的 sw.js 沒變 → 直接重新載入 → 網站 1.5 秒內沒回應就拿到快取裡的舊測試版。比賽場館網路慢時，看起來就像「按了沒反應」。這是 12/9 回報「更新點了沒反應」最可能的原因（還沒實機確認，見附錄）。</div>
<h3>1.6 連線觀看</h3>
<table class="g"><tr><th>雲端路徑</th><th>內容</th></tr>
<tr><td><code>m/代碼/o</code></td><td>現在記錄的那台（建立者，接手時換成接手的那台）</td></tr>
<tr><td><code>m/代碼/ev/第幾筆</code></td><td>事件（JSON 字串），只往後加</td></tr>
<tr><td><code>m/代碼/n、u、on</code></td><td>事件數、更新時間、記錄台在不在線（斷線自動變 false）</td></tr>
<tr><td><code>m/代碼/s</code></td><td>摘要（場地、隊名、比分、狀態），觀看清單用</td></tr>
<tr><td><code>m/代碼/t</code></td><td>計時器（暫停 30 秒、傷停 3 分鐘）</td></tr>
<tr><td><code>m/代碼/w、b</code></td><td>觀看的裝置、被移除的裝置</td></tr></table>
<p>規則（<code>tools/firebase-rules.json</code>）：寫完之後 o 是自己才能寫，知道代碼才能看，被移除的不能讀寫。代碼每天換；比賽結束超過一天或刪掉時自動刪雲端那份。球員和職員姓名、裁判名字、記事不上傳。</p>
</div>''')
    # 2 畫面
    first=True
    for gid,gtitle,sec in SCREENS:
        H.append(f'<div class="pb"><h2>2{gid}　{E(gtitle)}</h2>' if True else '')
        H.append(screen_html(sec)+'</div>')
    # 3 流程
    H.append('<div class="pb"><h2>3　完整操作流程</h2>')
    H.append(flow('① 賽前準備（賽事資料夾）',[('賽事與紀錄',''),('新增資料夾','填盃賽名稱'),('隊伍','貼上報名名單'),('分組','A 組、B 組（要的話）'),('賽程','新增比賽、排場地時間'),('裁判','各場地名單'),('存成檔案','傳給其他記錄台匯入')],'沒有紙本記錄表時，賽程頁可以「印登錄單」。'))
    H.append(flow('② 開一場比賽',[('主畫面','今天的賽程點「開始」'),('開始記錄','資料、兩隊自動帶好'),('1 資料','可空著'),('2 裁判','點角色、點名字'),('3 名單','載入名單、挑出賽背號、設隊長和自由'),('4 挑邊','先發球、左右'),('5 陣容','兩隊各填 6 格、確認'),('開局確認','開始時間、晚開賽原因')],'不照賽程：開始新比賽 → 選資料夾 → 不照賽程，開新的一場 → 從 1 資料開始。隊伍沒到：挑邊頁「隊伍沒到或人數不足」→ 賽前沒收，比賽直接結束。'))
    H.append(flow('③ 每一球',[('發球','裁判鳴哨'),('得分／公正','按得分的隊'),('自動輪轉','換發球權時'),('死球','可以暫停、替補、自由球員、判罰'),('下一球','回到發球')],'按錯：上方「復原」一步一步退。暫停、替補的比分不對：「其他」→「修正比分」。漏按：記錄表 →「更正」→「補記」。'))
    H.append(flow('④ 一局結束',[('最後一分','跳出比分、時間'),('確定','可改時間或復原'),('核對這局','記錄表、結果，點格子修改'),('下一局','複製陣容、輪轉'),('第 3 局','1:1 時重新挑邊；8 分換場')]))
    H.append(flow('⑤ 比賽結束、存檔',[('最後一局核對',''),('確定比賽結束','之後只能看'),('存備份','提醒裡直接按'),('存檔／分享','PDF、圖片、CSV'),('賽事與紀錄','選擇 → 備份、移到資料夾、印紙本')],'換手機：舊手機「選擇 → 全選 → 備份」，新手機「匯入」。未分類的比賽：「選擇 → 勾選 → 移到資料夾」。'))
    H.append(flow('⑥ 連線觀看',[('記錄台','分享比賽 → 開始分享'),('代碼、QR code','每天換'),('觀看的手機','觀看比賽 → 掃描或輸入 → 加入 → 觀看'),('記錄台斷線','觀看端「接手記錄」'),('記錄台回來','收回記錄、合併')]))
    H.append('</div>')
    # 4 功能和條文
    rows=''.join(f'<tr><td>{E(a)}</td><td>{E(b)}</td><td>{E(c)}</td></tr>' for a,b,c in RULES)
    H.append(f'<div class="pb"><h2>4　功能清單與 FIVB 條文</h2><p>條文號碼都對照過專案內的 FIVB Official Volleyball Rules 2025–2028 原文。「App 做法」是照程式寫的。</p><table class="g"><tr><th style="width:24%">功能</th><th style="width:14%">FIVB 條文</th><th>App 做法</th></tr>{rows}</table></div>')
    # 5 重做
    li=''.join(f'<li><b>{E(a)}</b>：{E(b)}</li>' for a,b in REBUILD)
    H.append(f'<div class="pb"><h2>5　如果要重做這個軟體</h2><p>照下面的順序做，每一步做完先自動測試、再給使用者實機試。</p><ol class="rb">{li}</ol>'
    '<h3>每一步的固定做法</h3><table class="g"><tr><th>項目</th><th>做法</th></tr>'
    '<tr><td>改版</td><td>新功能先放測試版，使用者實測說「上線」才換正式版；比賽當天和前一天只上小修正</td></tr>'
    '<tr><td>版本號</td><td>年.月.日.第幾版（例如 2026.12.09.4），version.json 一起改；正式版另外改 sw.js 的 CACHE</td></tr>'
    '<tr><td>相容</td><td>localStorage 的 key 和事件結構不改，舊比賽一定要打得開</td></tr>'
    '<tr><td>按鈕命名</td><td>每個按鈕有 data-act 名稱，全程式不能重複（12/9 兩個 bug 都是撞名），新增時先搜尋</td></tr>'
    '<tr><td>測試</td><td>Playwright 真的點：流程、規則、36 種螢幕尺寸、深淺色、橫放安全區</td></tr>'
    '<tr><td>說明</td><td>使用教學截圖一律用範例名字；每版附一段可以傳 LINE 的版本說明</td></tr></table></div>')
    # 6 附錄
    H.append('''<div class="pb"><h2>6　附錄：做這份文件時發現的問題、待確認</h2>
<p>只列做架構書時順手看到的；完整的逐頁健檢是下一步。</p>
<table class="g"><tr><th style="width:6%">#</th><th style="width:22%">項目</th><th>內容</th><th style="width:14%">狀態</th></tr>
<tr><td>1</td><td>修正比分「返回」的 Esc／Android 返回鍵</td><td>12/9 把返回按鈕改名後，Esc 和 Android 返回鍵找不到它。已補上。</td><td>測試版 12.09.4 已修</td></tr>
<tr><td>2</td><td>按鈕撞名</td><td>用程式掃過主程式所有按鈕名稱，現在沒有重複。</td><td>已確認</td></tr>
<tr><td>3</td><td>陣容頁說明字</td><td>「比賽」步驟還不能按時寫「兩隊陣容確認後，按『開始比賽』」，但按鈕實際叫「開始第 1 局」。</td><td>建議改字</td></tr>
<tr><td>4</td><td>測試版「更新」沒反應</td><td>可能原因見 1.5：測試版被正式版的 service worker 接管，網路慢時重新載入拿到舊版。可以讓測試版按「更新」時帶參數略過快取，或縮短等待。</td><td>待實機確認</td></tr>
<tr><td>5</td><td>測試版和正式版差很多</td><td>12/7～12/9 的修改都只在測試版。上線時要把測試版搬回正式版（不能跑 tools/beta.py）。</td><td>上線時處理</td></tr>
<tr><td>6</td><td>0:0 不能暫停</td><td>FIVB 15.4.1 只規定死球、鳴哨發球前可以請求，沒有說 0:0 不行。這是之前定的做法。</td><td>要你確認</td></tr>
<tr><td>7</td><td>背號 20 以上</td><td>FIVB 4.3.3 背號 1～20；App 沒有擋（範例比賽有 77 號）。國內賽事常見，維持不擋？</td><td>要你確認</td></tr>
<tr><td>8</td><td>README 過時</td><td>README 寫「上正式版前要做：sw.js 只處理同網域的請求」，sw.js 其實已經做了；原始檔路徑 /home/claude/nanshe 已經不存在。</td><td>建議更新 README</td></tr>
<tr><td>9</td><td>記錄表表頭</td><td>記錄表照協會格式印「中華民國排球協會」。這是正式表格，不算真實名字；但說明截圖、範例若要完全不出現真實組織名，要另外處理。</td><td>要你確認</td></tr>
</table>
<h3>自我檢查做了什麼</h3>
<p>• 截圖：用 Playwright 照實際流程點一遍（從賽程開賽、載入名單、挑邊、陣容、開局、打 9 球、暫停、替補、判罰、其他、修正比分、記錄表各分頁、局結束、打完的比賽、分享、觀看、說明、設定、關於；橫放 6 張），每張同時記下畫面上的按鈕，按鈕表格照這份紀錄寫。<br>
• 條文：功能清單的條文號碼逐條對照專案內 FIVB PDF 原文。<br>
• 架構：檔案、資料 key、事件種類、更新和雲端路徑對照 beta/index.html、sw.js、tools/beta.py 和 README。<br>
• 沒有實際點到、照程式寫的：觀看端接手和收回、印登錄單、匯入、授權碼。</p>
</div>''')
    return f'<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>排球電子記錄表 架構書</title><style>{CSS}</style></head><body>{"".join(H)}</body></html>'

open('/tmp/w/doc/spec.html','w',encoding='utf8').write(build())
print('ok')
