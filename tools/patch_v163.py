#!/usr/bin/env python3
"""12/7 南社盃回饋：先發球隊記反（左右站位對），第一球就發現，比賽中改不了，只好刪掉整場重來。
原本「其他 → 修正 → 挑邊」可以改先發球，但按了「發球」（球在進行中）就變灰，名稱也看不出能改先發球。
1. 按鈕改名「挑邊・先發球」，變灰時寫原因。
2. 這局還沒打完第一球（0:0）時，就算已經按了「發球」也能改：先取消那次發球，再改先發球隊。
3. 0:0 按了發球之後，「其他」被大按鈕蓋住：得分按鈕下面多一顆「發球隊記錯了？改先發球」，直接打開修正（第 2 局照規則自動、接手記錄時不顯示）。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/7 第一球還能改先發球 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("+mb('tossfix','','挑邊',mc.live||s.setNo===2)+",
    "+(function(){var why=s.setNo===2?'第 2 局照規則自動':mc.live&&mc.rally>0?'球在進行中，得分後才能改':'';return '<button class=\"mbtn\" data-act=\"tossfix\" data-v=\"\"'+(why?' disabled':'')+'><strong>挑邊・先發球</strong>'+(why?'<small>'+why+'</small>':'')+'</button>'})()+") # 12/7
one("      if(!tfEv)break;\n",
    "      if(!tfEv)break;\n      /* 12/7 第一球還能改先發球：0:0 已經按了發球，先取消那次發球 */\n      if(c.live&&c.rally===0){var tfSv=null;m.events.forEach(function(e){if(e.type==='SERVE'&&e.data.set===n&&!tfDead[e.id])tfSv=e});if(tfSv)dispatch('UNDO',{target:tfSv.id})}\n")
one("  var foot='<div class=\"foot\">'+main+'</div>';",
    "  var foot='<div class=\"foot\">'+main+'</div>';\n  var tfq=c.live&&c.rally===0&&n!==2&&!takeOn(current())?'<button class=\"tfq\" data-act=\"tossfix\">發球隊記錯了？改先發球</button>':''; // 12/7 第一球")
one("'<div class=\"wmid wctl\">'+warn+timerBar(s)+foot+lock+tools+'</div>","'<div class=\"wmid wctl\">'+warn+timerBar(s)+foot+tfq+lock+tools+'</div>")
one("(c.live?'</div><div class=\"liveover\">'+main+'</div>':'')","(c.live?'</div><div class=\"liveover\">'+main+'</div>'+tfq:'')")
one(".liveover .sbs{flex:1;",".tfq{position:absolute;left:0;right:0;bottom:4px;margin:0 auto;width:max-content;max-width:calc(100% - 16px);min-height:44px;padding:0 16px;font-size:16px;font-weight:700} /* 12/7 第一球改先發球 */\n.wctl .tfq{position:static;margin:4px auto 0}\n.liveover .sbs{flex:1;")
open(SRC,'w',encoding='utf8').write(s);print('v163 ok')
