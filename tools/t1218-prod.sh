#!/bin/sh
# 12/18 Ken：南社盃回饋（v161～v166）＋12/9 小修（v167）＋觀看端送自由球員（v168、v169）整包，不含授權碼 v150～v152（Ken 12/18：授權碼不上）
# 12/20 起 beta/ 改用 tools/beta-from-private.py 從私人版產生；本檔只做正式版。舊用法：sh tools/t1218-prod.sh beta → 只產生測試版 beta/；sh tools/t1218-prod.sh prod → 產生正式版 index.html、sw.js、version.json（Ken 說「上線」才跑）
set -e
cd "$(dirname "$0")/.."
cp beta/index.html /tmp/beta-keep.html; cp beta/version.json /tmp/beta-ver-keep.json
git checkout -q 6a26c7d -- beta/index.html
python3 tools/src-from-beta.py >/dev/null
for v in 134 135 136 137 138 139 140 141 142 143 144 145 146 147 148 149 153 154 155 156 157 158 159 160 161 162 163 164 165 166 167 168 169 170 171 172 173 174 175 176; do python3 tools/patch_v$v.py; done
cp /tmp/beta-keep.html beta/index.html; cp /tmp/beta-ver-keep.json beta/version.json; git reset -q -- beta/index.html beta/version.json
grep -c "licLocked" /home/claude/nanshe/nanshe-scoresheet.html && echo "錯：不該有授權碼" && exit 1 || true
if [ "$1" = "prod" ]; then python3 tools/build.py; echo "正式版 $(grep -o '"ver": "[^"]*"' version.json)"; else echo "12/20 起測試版 beta/ 改由私人版產生：python3 tools/beta-from-private.py（這裡不再寫 beta/）"; exit 1; fi
