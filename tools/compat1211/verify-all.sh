#!/usr/bin/env bash
# 12/13 固定驗證基準：一次跑完所有檢查（12/13 加局間計時），最後印出摘要和預期數字。
# 用法（repo 根目錄）：bash tools/compat1211/verify-all.sh [輸出資料夾] [比對基底 commit]
#   LEGACY=1 bash ... 另外跑 legacy-v2 舊連線測試（慢，約 10 分鐘）
# 網路一律攔截，不連任何 Firebase；不需要 node_modules 以外的東西（playwright、python3）。
set -u
cd "$(git rev-parse --show-toplevel)"
OUT=${1:-/tmp/verify}; BASE=${2:-323addd}
mkdir -p "$OUT"; rm -f "$OUT/summary.txt"
C=tools/compat1211
echo "commit $(git rev-parse --short HEAD)  BUILD $(grep -o "BUILD='[^']*'" beta/index.html | head -1)" | tee "$OUT/summary.txt"

# 準備：固定 fixture、測試副本、私人產物（含測試副本）
node $C/mk-fixture.js "$OUT/backup.json" >/dev/null
python3 tools/mkhook.py beta/index.html "$OUT/hook.html" >/dev/null
python3 tools/build-private.py beta/index.html "$OUT/private.html" >/dev/null || echo "build-private 失敗" | tee -a "$OUT/summary.txt"
python3 tools/mkhook.py "$OUT/private.html" "$OUT/private-hook.html" >/dev/null
sha256sum "$OUT/backup.json" "$OUT/private.html" | sed 's/  / /' | tee -a "$OUT/summary.txt"

run(){ # 名稱 預期 指令...
  local name=$1 want=$2; shift 2
  local log="$OUT/$name.log"
  timeout 900 "$@" >"$log" 2>&1
  local last; last=$(grep -E "^(compat1211|import-|env-check|label-shots|hooks-selftest|check-|interval-|home-kit-|mg-history-|mg-folder-|pf-|bo5-|uvl-|ui-)" "$log" | tail -1)
  [ -z "$last" ] && last=$(tail -1 "$log")
  local mark=OK; echo "$last" | grep -qF "$want" || mark=DIFF
  printf '%-5s %-22s %-34s 預期：%s\n' "$mark" "$name" "$last" "$want" | tee -a "$OUT/summary.txt"
}

run check-hooks-beta    "通過"            python3 tools/check-hooks.py beta/index.html
run check-hooks-private "通過"            python3 tools/check-hooks.py "$OUT/private.html"
run hooks-selftest      "11 ok 0 fail"           python3 $C/hooks-selftest.py beta/index.html "$OUT/private.html" "$OUT/hook.html"
run check-comments      "通過"            python3 tools/check-comments.py "$BASE"
run compat1211          "12 ok 0 fail"    node $C/baseline.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/compat"
run import-scenarios-v2 "12 / 12"         node $C/import-scenarios-v2.js "$OUT/hook.html" "$OUT/scen2"
run import-flow         "16 ok 0 fail"    node $C/import-flow.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/flow"
run import-counter      "49 ok 0 fail"    node $C/import-counter.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/counter"
run import-p0           "17 ok 0 fail"    node $C/import-p0.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/p0"
run import-p0b          "16 ok 0 fail"    node $C/import-p0b.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/p0b"
run import-p0c          "15 ok 0 fail"    node $C/import-p0c.js "$OUT/hook.html" "$PWD/beta/index.html" "$OUT/backup.json" "$OUT/p0c"
run import-p0d          "14 ok 0 fail"    node $C/import-p0d.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/p0d"
run env-check           "21 ok 0 fail"    node $C/env-check.js "$OUT/hook.html" "$OUT/env" "$OUT/private-hook.html"
run label-shots         "69 ok 0 fail"    node $C/label-shots.js "$OUT/private-hook.html" "$OUT/hook.html" "$OUT/backup.json" "$OUT/label"
run interval-1213       "26 ok 0 fail"    node $C/interval-1213.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/interval"
run home-kit-1213       "35 ok 0 fail"    node $C/home-kit-1213.js "$OUT/private-hook.html" "$OUT/hook.html" "$OUT/backup.json" "$OUT/homekit"
run mg-history-1213     "28 ok 0 fail"    node $C/mg-history-1213.js "$OUT/private-hook.html" "$OUT/hook.html" "$OUT/backup.json" "$OUT/mghist"
run mg-folder-1213      "43 ok 0 fail"    node $C/mg-folder-1213.js "$OUT/private-hook.html" "$OUT/hook.html" "$OUT/backup.json" "$OUT/mgfold"
run pf-1213             "25 ok 0 fail"    node $C/pf-1213.js "$OUT/private-hook.html" "$OUT/hook.html" "$OUT/backup.json" "$OUT/pf"
run bo5-1213            "42 ok 0 fail"    node $C/bo5-1213.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/bo5"
run bo5-regress-1213    "15 ok 0 fail"    node $C/bo5-regress-1213.js "$OUT/hook.html" "$OUT/backup.json" "$OUT/bo5reg"
run uvl-new-1213        "10 ok 0 fail"     node $C/uvl-new-1213.js "$OUT/private-hook.html" "$OUT/backup.json" "$OUT/uvlnew"
run ui-bo5-1213         "25 ok 0 fail"    node $C/ui-bo5-1213.js "$OUT/private-hook.html" "$OUT/uibo5"

if [ "${LEGACY:-0}" = 1 ]; then
  # 舊連線測試：用本機 http 伺服器提供測試副本；預期是 12/12 分類後的數字（兩版相同），不是「全過」
  mkdir -p "$OUT/www/beta"; cp "$OUT/hook.html" "$OUT/www/beta/index.html"
  (cd "$OUT/www" && python3 -m http.server 8781 >/dev/null 2>&1) & SRV=$!; sleep 1
  for t in t1114-sync:"108 ok 4 fail" t1115-take:"74 ok 0 fail" t1116-code:"28 ok 0 fail" t1116-list:"52 ok 0 fail"; do
    n=${t%%:*}; w=${t#*:}
    timeout 900 node $C/legacy-v2/$n.js http://localhost:8781/beta/index.html >"$OUT/$n.log" 2>&1
    l=$(grep -E "^$n " "$OUT/$n.log" | tail -1); m=OK; echo "$l" | grep -qF "$w" || m=DIFF
    printf '%-5s %-22s %-34s 預期：%s（舊版同樣失敗，不代表通過）\n' "$m" "$n" "$l" "$w" | tee -a "$OUT/summary.txt"
  done
  kill $SRV 2>/dev/null
fi
echo "摘要：$OUT/summary.txt（DIFF 要看同名 .log）"
