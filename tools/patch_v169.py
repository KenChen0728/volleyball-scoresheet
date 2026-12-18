#!/usr/bin/env python3
"""12/18 Ken（語音）：觀看端送自由球員之後——
- 觀看端上方一直顯示「已送出：…，等記錄台確認［取消］」；記錄台按之前可以取消（記錄台那條提醒就消失）。
- 記錄台按「記入」或「不記」會回覆（雲端 m/代碼/pr，一筆），觀看端跳「記錄台已記入」或「記錄台沒記入」。
- Firebase 規則加 pr（tools/firebase-rules.json）。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 回覆提案 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""function propMark(id){""","""/* 12/18 回覆提案 */
function propReply(id,r){if(fb&&share&&share.made&&!share.lost)fb.update('m/'+share.code,{pr:JSON.stringify({id:String(id).slice(0,20),r:r==='ok'?'ok':'no'})}).catch(function(){})}
function wtPrCheck(v){if(!wt||!wt.pend)return;if(Date.now()-wt.pend.at>180000){wt.pend=null;return}var pr=null;try{pr=v&&v.pr?JSON.parse(v.pr):null}catch(e){}
  if(pr&&pr.id===wt.pend.id){wt.note=(pr.r==='ok'?'記錄台已記入：':'記錄台沒記入：')+wt.pend.txt;wt.noteUntil=Date.now()+6000;wt.pend=null}}
function propMark(id){""")
one("""case 'propok': var pq=propNow(s);if(pq&&pq.id===b.getAttribute('data-v')){propMark(pq.id);""","""case 'propok': var pq=propNow(s);if(pq&&pq.id===b.getAttribute('data-v')){propMark(pq.id);propReply(pq.id,'ok');""")
one("""    case 'propno': propMark(b.getAttribute('data-v')); break;""","""    case 'propno': propMark(b.getAttribute('data-v'));propReply(b.getAttribute('data-v'),'no'); break;""")
one("""function watchData(code,v){""","""function watchData(code,v){try{wtPrCheck(v)}catch(e){}""")
one("""fb.update('m/'+wt.code+'/w/'+fb.uid,{p:JSON.stringify(p)}).then(function(){wt.note='已送到記錄台：'+(p.k==='in'?'自由球員 '+p.lib+' 號換上 '+p.no+' 號':'換回 '+p.no+' 號')+'，等記錄台按「記入」';wt.noteUntil=Date.now()+6000;render()},""",
"""var ptx=p.k==='in'?'自由球員 '+p.lib+' 號換上 '+p.no+' 號':'換回 '+p.no+' 號';
  fb.update('m/'+wt.code+'/w/'+fb.uid,{p:JSON.stringify(p)}).then(function(){wt.pend={id:p.id,txt:tName(s,p.team)+' '+ptx,at:Date.now()};wt.note='';render()},""")
one("""  var note=wt&&wt.note&&Date.now()<wt.noteUntil?'<p class="wnote" role="status">'+esc(wt.note)+'</p>':'';""",
"""  var note=wt&&wt.note&&Date.now()<wt.noteUntil?'<p class="wnote" role="status">'+esc(wt.note)+'</p>':'';
  if(wt&&wt.pend)note+='<div class="wpend" role="status"><span>已送出：'+esc(wt.pend.txt)+'，等記錄台確認</span><button data-act="wpcancel">取消</button></div>';""")
one("""    case 'wmenux':""","""    case 'wpcancel': if(wt&&wt.pend){wt.pend=null;if(fb&&wt.code)fb.update('m/'+wt.code+'/w/'+fb.uid,{p:null}).catch(function(){});wt.note='已取消，記錄台不會收到';wt.noteUntil=Date.now()+4000} return true;
    case 'wmenux':""")
one(""".watch .sheet.wmenu button{min-height:52px;font-size:17px}""",""".watch .sheet.wmenu button{min-height:52px;font-size:17px}
.watch .wpend{display:flex;align-items:center;gap:8px;margin:4px 8px;padding:4px 6px 4px 12px;border-radius:10px;background:#E8F0F7;color:#12324F;font-weight:700;font-size:15px}
.watch .wpend span{flex:1;min-width:0}.watch .wpend button{flex:none;min-height:44px;min-width:64px;padding:0 12px}""")
open(SRC,'w',encoding='utf8').write(s);print('v169 ok')
