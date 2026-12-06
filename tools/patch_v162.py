#!/usr/bin/env python3
"""12/7 南社盃回饋：複賽（A組第1 對 B組第2）兩隊不同組，名單頁的「載入」找不到另一隊（打背號卻帶得出姓名）。
原因：從賽程開賽時，比賽的組別取第一隊的分組（A組），載入名單只列同組的隊伍，B 組那隊被藏起來。
1. 從賽程開賽：兩隊不同組時不帶組別；只知道一隊時，只有「國中甲組」這種級別才帶，「A組」這種分組不帶。
2. 載入名單：「A組」「B組」這種分組（不是級別）對不上時不藏，排在後面（已經開好的複賽也找得到）。
3. 隊名對不上時，載入鈕不再是灰的：按了打開隊伍清單，可以挑（還沒上線清單的「小問題」）。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/7 分組不是級別 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("var g=A&&groupName(A.group)||B&&groupName(B.group)||'';if(g)inf.group=g;else if(prev&&prev.info.division===it.division&&prev.info.group)inf.group=prev.info.group;",
    "/* 12/7 兩隊不同組（複賽）不帶組別；「A組」這種分組只有兩隊同組才帶 */\n  var ga=A&&groupName(A.group)||'',gb=B&&groupName(B.group)||'',g=ga&&gb?(ga===gb?ga:''):(parseGroup(ga||gb).lv?ga||gb:'');\n  if(g)inf.group=g;else if(!(ga&&gb&&ga!==gb)&&prev&&prev.info.division===it.division&&prev.info.group&&parseGroup(prev.info.group).lv)inf.group=prev.info.group;")
one("  all.forEach(function(p){p.tier=(dv&&p.division&&p.division!==dv)?0:groupTier(p.group,mg)});",
    "  all.forEach(function(p){p.tier=(dv&&p.division&&p.division!==dv)?0:groupTier(p.group,mg)});\n  /* 12/7 分組不是級別：「A組」「B組」對不上不藏，排在後面（複賽兩組的隊伍會碰在一起） */\n  if(!parseGroup(mg).lv)all.forEach(function(p){if(p.tier===0&&!(dv&&p.division&&p.division!==dv)&&!parseGroup(p.group).lv)p.tier=2});")
one("""  return '<button class="rld" disabled>'+(L.pick?esc(L.nm)+'還沒有名單':'找不到「'+esc(L.nm)+'」的名單')+'</button>'}""",
    """  if(!L.pick&&L.ic.total)return '<button class="rld" data-act="sheet" data-v="import" data-team="'+k+'">找不到「'+esc(L.nm)+'」，從清單選</button>'; // 12/7 隊名對不上：打開清單挑
  return '<button class="rld" disabled>'+(L.pick?esc(L.nm)+'還沒有名單':'找不到「'+esc(L.nm)+'」的名單')+'</button>'}""")
open(SRC,'w',encoding='utf8').write(s);print('v162 ok')
