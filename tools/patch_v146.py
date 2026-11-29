#!/usr/bin/env python3
"""11/29 使用者語音（南電盃：沒有報名名冊，每場重打背號很麻煩）。先跑 patch_v145。測試版。
1 名冊是空的隊伍：比賽打完自動把這場的背號（和有填的姓名）加進資料夾名冊，之後新號碼也加；原本有的不動、不刪。已經有報名名冊的隊伍照 11/20 規則不自動寫回
2 「載入」：資料夾那隊名冊是空的時候，改列上一場比賽的那份（不再被空名冊擋住、顯示 0 人）
3 「載入」選了隊伍後跳「選這場出賽的球員」：列出名冊／上一場的背號，照紙本點選（有全選），下面可以補號碼；確定才放進名單。隊長、自由球員不帶。也可以「只帶隊名」
4 隊伍名單（資料夾）多一個號碼、姓名兩欄的名冊表格"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function addMatchBook' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# 1
one("function addMatchRefs(m,s){","""/* 11/29 名冊是空的隊伍：比完自動把背號加進資料夾名冊（ct.auto 記下來，之後的新號碼也加）。原本有的不動、不刪；沒姓名的補上這場填的姓名 */
function addMatchBook(m,s){
  if(!m||!m.cup||!s||s.info.sample||!matchOver(s))return false;
  var c=db.cups.filter(function(x){return x.id===m.cup})[0];if(!c)return false;
  var lists={t1:s.teams.t1.entry||s.teams.t1.players,t2:s.teams.t2.entry||s.teams.t2.players};
  var sig=m.cup+'#'+['t1','t2'].map(function(k){return s.teams[k].name+'='+lists[k].map(function(p){return p.no+':'+(p.name||'')}).join(',')}).join('|');
  if(m.bookSig===sig)return false;
  var now=Date.now();
  ['t1','t2'].forEach(function(k){var ct=cupTeamFor(m,s,k);if(!ct||!ct.team)return;var bk=Array.isArray(ct.team.players)?ct.team.players:(ct.team.players=[]);
    if(!ct.auto&&bk.length)return; // 有報名名冊：照 11/20 不自動寫回
    var ch=false;lists[k].forEach(function(p){if(typeof p.no!=='number')return;var q=bk.filter(function(x){return x.no===p.no})[0];
      if(!q){bk.push({no:p.no,name:p.name||''});ch=true}else if(!q.name&&p.name){q.name=p.name;ch=true}});
    if(lists[k].length){ct.auto=true}
    if(ch){ct.at=now;bk.sort(function(a,b){return (a.no==null)-(b.no==null)||(a.no||0)-(b.no||0)})}});
  m.bookSig=sig;return true;
}
function addMatchRefs(m,s){""")
one("  if(addMatchRefs(m,s))save();\n","  var chR=addMatchRefs(m,s),chB=addMatchBook(m,s);if(chR||chB)save();\n")
one("updStart();\nrender();","/* 11/29 打開程式時把打完、還沒加過的盃賽比賽背號補進空名冊（照比賽先後） */\ntry{var swB=false;db.matches.filter(function(m){return m.cup&&!m.bookSig&&db.cups.some(function(c){return c.id===m.cup})}).sort(function(a,b){return String(a.createdAt||'')<String(b.createdAt||'')?-1:1}).forEach(function(m){if(addMatchBook(m,reduce(m.events)))swB=true});if(swB)save()}catch(e){}\nupdStart();\nrender();")
# 2
one("""  var all=[];
  cups.forEach(function(c){liveTeams(c).forEach(function(x){var n=x.team.name.trim();if(!n||n===oth)return;all.push({name:n,team:x.team,date:'',division:x.division||'',group:x.group||'',src:c.name})})});
  pastTeams(m.id).forEach(function(p){""","""  var all=[],past=pastTeams(m.id);
  cups.forEach(function(c){liveTeams(c).forEach(function(x){var n=x.team.name.trim();if(!n||n===oth)return;
    if(!(x.team.players||[]).length){var pp=past.filter(function(p){return p.name===n&&(!x.division||!p.division||p.division===x.division)})[0];if(pp){all.push(Object.assign({},pp,{division:x.division||pp.division||'',group:x.group||pp.group||'',src:'先前比賽'}));return}} // 11/29 資料夾名冊是空的：用上一場的
    all.push({name:n,team:x.team,date:'',division:x.division||'',group:x.group||'',src:c.name})})});
  past.forEach(function(p){""")
# 3
one("""      dispatch('TEAM_IMPORTED',{team:k,snapshot:bookSnap(pick.team),fromName:pick.name});
      ui.sheet=null; ui.pending=null; ui.impAll=false; ui.slot[k]=null; ui.entry[k]=''; ui.msg[k]='';
      break;""","""      if(ipkPool(pick.team).length){ui.pending=null;ui.impAll=false;ui.sheet={type:'imppick',team:k,pick:JSON.parse(JSON.stringify(pick)),sel:{},extra:[]};break} // 11/29 先挑這場出賽的人
      dispatch('TEAM_IMPORTED',{team:k,snapshot:bookSnap(pick.team),fromName:pick.name});
      ui.sheet=null; ui.pending=null; ui.impAll=false; ui.slot[k]=null; ui.entry[k]=''; ui.msg[k]='';
      break;
    case 'ipktog': var it=ui.sheet,ino=Number(b.getAttribute('data-no'));if(it&&it.type==='imppick'){if(it.sel[ino])delete it.sel[ino];else if(Object.keys(it.sel).length<MAX_PLAYERS)it.sel[ino]=1;else ui.toast={t:'一般球員最多 '+MAX_PLAYERS+' 位，自由球員請到名單下面的自由格加',until:Date.now()+3500}} break;
    case 'ipkall': var ia=ui.sheet;if(ia&&ia.type==='imppick'){var ap=ipkPool(ia.pick.team).map(function(p){return p.no}).concat(ia.extra);if(Object.keys(ia.sel).length>=Math.min(ap.length,MAX_PLAYERS))ia.sel={};else{ia.sel={};ap.slice(0,MAX_PLAYERS).forEach(function(n){ia.sel[n]=1})}} break;
    case 'ipkadd': var ix=ui.sheet,iv=document.getElementById('ipk-add'),nv=iv?String(iv.value).trim():'';if(ix&&ix.type==='imppick'){
      if(!/^\\d{1,2}$/.test(nv)){ui.toast={t:'請輸入 0～99 的背號',until:Date.now()+2500};break}var nn=Number(nv);
      if(ipkPool(ix.pick.team).some(function(p){return p.no===nn})||ix.extra.indexOf(nn)>=0){if(!ix.sel[nn]&&Object.keys(ix.sel).length<MAX_PLAYERS)ix.sel[nn]=1;break}
      ix.extra.push(nn);if(Object.keys(ix.sel).length<MAX_PLAYERS)ix.sel[nn]=1} break;
    case 'ipkok': case 'ipkname': var io=ui.sheet;if(!io||io.type!=='imppick')break;
      dispatch('TEAM_IMPORTED',{team:k,snapshot:bookSnap(io.pick.team),fromName:io.pick.name});
      if(act==='ipkok'){var bkn={};ipkPool(io.pick.team).forEach(function(p){bkn[p.no]=p.name||''});
        Object.keys(io.sel).map(Number).sort(function(a,b){return a-b}).forEach(function(n){dispatch('PLAYER_ADDED',{team:k,no:n});if(bkn[n])dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bkn[n]})})}
      ui.sheet=null; ui.slot[k]=null; ui.entry[k]=''; ui.msg[k]='';
      break;""")
one("function importChoices(m,s,k){","""/* 11/29 載入時可以挑的背號：名冊（或上一場的出賽名單）裡有背號的人，照號碼排 */
function ipkPool(team){var by={};(team&&team.players||[]).concat(team&&Array.isArray(team.book)?team.book:[]).forEach(function(p){if(p&&typeof p.no==='number'&&!by[p.no])by[p.no]={no:p.no,name:p.name||''};else if(p&&typeof p.no==='number'&&!by[p.no].name&&p.name)by[p.no].name=p.name});
  return Object.keys(by).map(function(n){return by[n]}).sort(function(a,b){return a.no-b.no})}
function importChoices(m,s,k){""")
one("""  }else if(x.type==='import'){""","""  }else if(x.type==='imppick'){
    var ip=x.pick,pool=ipkPool(ip.team).concat(x.extra.filter(function(n){return !ipkPool(ip.team).some(function(p){return p.no===n})}).map(function(n){return {no:n,name:'',add:1}})).sort(function(a,b){return a.no-b.no}),nsel=Object.keys(x.sel).length;
    h='<h2>選這場出賽的球員</h2><p class="muted">'+esc(ip.name)+'・'+(ip.src==='先前比賽'?'上一場'+(ip.date?'（'+esc(ip.date.slice(5))+'）':''):'名冊')+' '+ipkPool(ip.team).length+' 人。照球隊交的名單點背號，點到的會打勾；隊長、自由球員之後再指定。</p>'+
      '<div class="ipkg">'+pool.map(function(p){var on=!!x.sel[p.no];return '<button class="ipk'+(p.add?' add':'')+'" data-act="ipktog" data-team="'+k+'" data-no="'+p.no+'" aria-pressed="'+on+'"><b>'+p.no+'</b>'+(p.name?'<small>'+esc(p.name)+'</small>':'')+'</button>'}).join('')+'</div>'+
      '<button data-act="ipkall" data-team="'+k+'">'+(nsel>=Math.min(pool.length,MAX_PLAYERS)&&nsel?'全部取消':'全選')+'</button>'+
      '<div class="ipkadd"><label for="ipk-add">紙本上有、這裡沒有的背號</label><div class="row"><input id="ipk-add" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="背號"><button data-act="ipkadd" data-team="'+k+'">加入</button></div></div>'+
      '<button class="primary" data-act="ipkok" data-team="'+k+'"'+(nsel?'':' disabled')+'>確定，放進名單（'+nsel+' 人）</button><button data-act="ipkname" data-team="'+k+'">只帶隊名和名冊，背號自己輸入</button><button class="ghost" data-act="close">取消</button>';
  }else if(x.type==='import'){""")
# 4 名冊表格
one("""+'<label for="ct-text">名單<textarea id="ct-text\"""","""+bookTableHtml(x.id)+'<label for="ct-text">'+(x.id?'修改名單':'名單')+'<textarea id="ct-text\"""")
one("function teamText(t){","""/* 11/29 資料夾名冊做成號碼、姓名兩欄表格（看的；要改還是改下面的名單文字） */
function bookTableHtml(id){var ct=id&&cupView?(theCup().teams||[]).filter(function(q){return q.id===id})[0]:null;if(!ct||!ct.team)return '';
  var ps=(ct.team.players||[]).slice().sort(function(a,b){return (a.no==null)-(b.no==null)||(a.no||0)-(b.no||0)});
  return '<div class="bktab"><p><b>名冊</b>　'+ps.length+' 人'+(ct.auto?'<small>（比賽記過的背號會自動加進來）</small>':'')+'</p>'+(ps.length?'<table><thead><tr><th>號碼</th><th>姓名</th></tr></thead><tbody>'+ps.map(function(p){return '<tr><td>'+(p.no==null?'—':p.no)+'</td><td>'+(p.name?esc(p.name):'<span class="muted">（沒填）</span>')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="muted">還沒有名單。比完一場，這一場的背號會自動加進來。</p>')+'</div>'}
function teamText(t){""")
one("</style>","""/* 11/29 載入時挑球員 */
.ipkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;margin:8px 0}
.ipk{min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 2px;position:relative}
.ipk b{font-size:22px;font-family:var(--num)}.ipk small{font-size:11px;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ipk[aria-pressed="true"]{outline:3px solid var(--ink);outline-offset:-3px;font-weight:900}
.ipk:not([aria-pressed="true"]) b{opacity:.75}
.ipk[aria-pressed="true"]::after{content:"✓";position:absolute;top:2px;right:5px;font-size:13px;font-weight:900}
.ipk.add{border-style:dashed}
.ipkadd{margin:10px 0}.ipkadd label{display:block;font-size:14px;margin-bottom:4px}.ipkadd .row{display:flex;gap:8px}.ipkadd input{flex:1;min-width:0;font-size:20px}
.bktab{margin:8px 0}.bktab p{margin:0 0 4px}.bktab small{font-size:12px;color:var(--muted)}
.bktab table{width:100%;border-collapse:collapse;font-size:15px}.bktab th,.bktab td{border:1px solid var(--line);padding:5px 8px;text-align:left}
.bktab th:first-child,.bktab td:first-child{width:4.5em;text-align:center;font-family:var(--num)}
.bktab tbody{display:table-row-group}
</style>""")
open(SRC,'w',encoding='utf8').write(s);print('ok')
