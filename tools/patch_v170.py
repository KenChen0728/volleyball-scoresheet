#!/usr/bin/env python3
"""12/18 Ken（語音）：觀看端標舉球員時，記錄台也跳提示，記錄台決定要不要也標（記入／不記）。
- 觀看端照舊馬上在自己這支手機標出；有連線時同時送給記錄台（跟自由球員同一個通道 w/uid/p，k:'set'），上方顯示「等記錄台確認［取消］」。
- 記錄台：「裝置名：範例藍隊 標 5 號為舉球員［記入］［不記］」，記入＝原本的 SETTER_SET；記錄台已經一樣就不跳。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 舉球員也送記錄台 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 記錄台：認得舉球員提案
one("""    var k=p.team,t=s.teams[k];if(t.liberos.indexOf(p.lib)<0)return;
    if(p.k==='in')""","""    var k=p.team,t=s.teams[k];
    if(p.k==='set'){var cs=(s.setters&&s.setters[k])||[],hv=cs.indexOf(p.no)>=0;if(typeof p.no!=='number'||t.liberos.indexOf(p.no)>=0||hv===!!p.on||(p.on&&cs.length>=2))return;p.who=String(w.n||w.d||'觀看裝置').slice(0,20);if(!best||p.id<best.id)best=p;return} /* 12/18 舉球員也送記錄台 */
    if(t.liberos.indexOf(p.lib)<0)return;
    if(p.k==='in')""")
one("""(pp.k==='in'?'自由球員 '+pp.lib+' 號換上 '+pp.no+' 號':'自由球員 '+pp.lib+' 號換回 '+pp.no+' 號')+'</span><button class="go" data-act="propok\"""",
"""(pp.k==='set'?(pp.on?'標 '+pp.no+' 號為舉球員':'取消 '+pp.no+' 號舉球員'):pp.k==='in'?'自由球員 '+pp.lib+' 號換上 '+pp.no+' 號':'自由球員 '+pp.lib+' 號換回 '+pp.no+' 號')+'</span><button class="go" data-act="propok\"""")
one("""propReply(pq.id,'ok');if(pq.k==='in')""","""propReply(pq.id,'ok');if(pq.k==='set'){dispatch('SETTER_SET',{set:n,team:pq.team,no:pq.no,on:!!pq.on});ui.toast={t:'已記入：'+tName(s,pq.team)+' '+pq.no+' 號舉球員'+(pq.on?'':'取消'),until:Date.now()+3000};break}if(pq.k==='in')""")
# 觀看端：標的同時送出
one("""  note((on?'本機標出 ':'本機取消 ')+nm+' '+no+' 號舉球員（記錄台不變）')}""",
"""  note((on?'本機標出 ':'本機取消 ')+nm+' '+no+' 號舉球員');
  if(fb&&sy.conn&&wt.code){var c=s.sets[s.setNo]||{},p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),k:'set',team:k,set:s.setNo,rally:c.rally||0,no:no,on:on},tx=nm+' '+(on?'標 '+no+' 號為舉球員':'取消 '+no+' 號舉球員');
    fb.update('m/'+wt.code+'/w/'+fb.uid,{p:JSON.stringify(p)}).then(function(){wt.pend={id:p.id,txt:tx,at:Date.now()};render()},function(){})}}""")
open(SRC,'w',encoding='utf8').write(s);print('v170 ok')
