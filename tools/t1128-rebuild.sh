#!/bin/sh
# 11/28 重做：從 git 的測試版倒推原始檔，套 patch_v134，再產生測試版
set -e
cd "$(dirname "$0")/.."
git checkout -q 6a26c7d -- beta/index.html; git checkout -q HEAD -- beta/version.json # 從改之前的版本重做；版本號接著現在的
python3 tools/src-from-beta.py >/dev/null
python3 tools/patch_v134.py
python3 tools/patch_v135.py
python3 tools/patch_v136.py
python3 tools/patch_v137.py
python3 tools/patch_v138.py
python3 tools/patch_v139.py
python3 tools/patch_v140.py
python3 tools/patch_v141.py
python3 tools/patch_v142.py
python3 tools/patch_v143.py
python3 tools/patch_v144.py
python3 tools/patch_v145.py
python3 tools/patch_v146.py
python3 tools/patch_v147.py
python3 tools/patch_v148.py
python3 tools/patch_v149.py
python3 tools/patch_v150.py
python3 tools/patch_v151.py
python3 tools/patch_v152.py
python3 tools/patch_v153.py
python3 tools/patch_v154.py
python3 tools/patch_v155.py
python3 tools/patch_v156.py
python3 tools/patch_v157.py
python3 tools/patch_v158.py
python3 tools/patch_v159.py
python3 tools/patch_v160.py
python3 tools/patch_v161.py
python3 tools/patch_v162.py
python3 tools/patch_v163.py
python3 tools/patch_v164.py
python3 tools/patch_v165.py
python3 tools/patch_v166.py
python3 tools/beta-from-src.py
