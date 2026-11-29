#!/usr/bin/env python3
"""11/29 使用者語音：匯入備份或資料夾後，馬上把打完比賽的背號補進空名冊，不用重開 App。先跑 patch_v148。
- 打開程式、匯入完都跑 sweepBooks()
- 補名冊不再看比賽身上的 bookSig（別台補過、帶著 bookSig 匯入的比賽，這台的空名冊也要補）；只看名冊是空的或自動加的隊伍"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function sweepBooks' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("function addMatchBook(m,s){","function addMatchBook(m,s,force){")
one("  if(m.bookSig===sig)return false;\n  var now=Date.now();","  if(!force&&m.bookSig===sig)return false;\n  var now=Date.now();")
one("""/* 11/29 打開程式時把打完、還沒加過的盃賽比賽背號補進空名冊（照比賽先後） */
try{var swB=false;db.matches.filter(function(m){return m.cup&&!m.bookSig&&db.cups.some(function(c){return c.id===m.cup})}).sort(function(a,b){return String(a.createdAt||'')<String(b.createdAt||'')?-1:1}).forEach(function(m){if(addMatchBook(m,reduce(m.events)))swB=true});if(swB)save()}catch(e){}""",
"""/* 11/29 打開程式時把打完的盃賽比賽背號補進空名冊（照比賽先後） */
if(sweepBooks())save();""")
one("function addMatchRefs(m,s){","""/* 11/29 打開程式、匯入完：資料夾裡名冊是空的或自動加的隊伍，把這台打完的比賽背號補進去。有報名名冊的資料夾不跑 */
function sweepBooks(){try{var cs={},ch=false;
  db.cups.forEach(function(c){if(liveTeams(c).some(function(x){return x.auto||!(x.team.players||[]).length}))cs[c.id]=1});
  db.matches.filter(function(m){return m.cup&&cs[m.cup]}).sort(function(a,b){return String(a.createdAt||'')<String(b.createdAt||'')?-1:1})
    .forEach(function(m){if(addMatchBook(m,reduce(m.events),true))ch=true});return ch}catch(e){return false}}
function addMatchRefs(m,s){""")
one("var ic=ip.cups.filter(cupChanged);applyCups(ip.cups);","var ic=ip.cups.filter(cupChanged);applyCups(ip.cups);sweepBooks(); // 11/29 匯入完馬上補空名冊")
open(SRC,'w',encoding='utf8').write(s);print('ok')
