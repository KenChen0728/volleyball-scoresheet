#!/bin/sh
# 11/30 正式版（南社盃用）：v134～v149＋v153～v155，不含授權碼 v150～v152（使用者 11/29：授權碼南社盃比完再考慮）
# 用法：sh tools/t1130-prod.sh → 改 index.html、sw.js、version.json；測試版 beta/ 不動
# 授權碼也要一起上的話，改用：sh tools/t1128-rebuild.sh 的 patch 清單（含 150～152）＋ build.py
set -e
cd "$(dirname "$0")/.."
cp beta/index.html /tmp/beta-keep.html; cp beta/version.json /tmp/beta-ver-keep.json
git checkout -q 6a26c7d -- beta/index.html
python3 tools/src-from-beta.py >/dev/null
for v in 134 135 136 137 138 139 140 141 142 143 144 145 146 147 148 149 153 154 155 156 157 158 159 160 161 162 163 164; do python3 tools/patch_v$v.py; done
cp /tmp/beta-keep.html beta/index.html; cp /tmp/beta-ver-keep.json beta/version.json; git reset -q -- beta/index.html beta/version.json
python3 tools/build.py
grep -c "licLocked" index.html && echo "錯：正式版不該有授權碼" && exit 1 || true
echo "正式版 $(grep -o '"ver": "[^"]*"' version.json)"
