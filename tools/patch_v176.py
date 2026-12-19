#!/usr/bin/env python3
"""12/19 11:23 Ken：簡易模式點排球只能換左右，不能指定幾號發球 → 點排球跳出「誰發球？」，
兩隊場上背號（照 I～VI 排，自由球員不列）；點哪一號，那隊就轉到他在 I 號位發球，另一隊不動。
點對方 I 號位那一格＝只換發球隊（輪轉不動），跟原本點排球一樣。事件照用 SERVER_SET。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/19 誰發球 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""case 'srvswap': if(simpleMode(s)&&!setWinner(s)){var zk=other(c.serving);dispatch('SERVER_SET',{set:n,team:zk});ui.toast={t:'改成 '+tName(s,zk)+' 發球',until:Date.now()+2500}} break;""",
"""case 'srvswap': if(simpleMode(s)&&!setWinner(s))ui.sheet={type:'srvpick'}; break; /* 12/19 誰發球 */
    case 'srvpk': if(simpleMode(s)&&!setWinner(s)){var zx2=Number(b.getAttribute('data-v'));dispatch('SERVER_SET',{set:n,team:k,rot:zx2});ui.toast={t:tName(s,k)+' '+c.cur[k][zx2]+' 號發球',until:Date.now()+2500}} ui.sheet=null; break;""")
one("""}else if(x.type==='minus'){ /* 12/19 簡易模式 −1 確認 */""",
"""}else if(x.type==='srvpick'){ /* 12/19 誰發球 */
    var yc=s.sets[s.setNo],yL=yc.left;
    var yrow=function(q){var t2=s.teams[q],cells='';for(var p=0;p<6;p++){var yi=courtIdx(yc,q,p),yno=yc.cur[q][yi];if(yno==null||t2.liberos.indexOf(yno)>=0)continue;var now=yc.serving===q&&p===0;cells+='<button class="chip '+q+'" data-act="srvpk" data-team="'+q+'" data-v="'+yi+'" aria-pressed="'+now+'" aria-label="'+esc(tName(s,q))+' '+yno+' 號發球"><b>'+yno+'</b><small>'+ROMAN[p]+(now?' 發球中':'')+'</small></button>'}
      return '<p class="subhint"><span class="tpill '+q+'">'+esc(tName(s,q))+'</span></p><div class="bench"><div class="benchrow">'+cells+'</div></div>'};
    h='<h2>誰發球？</h2><p class="muted">點背號，那隊就轉到他在 I 號位發球，另一隊不動。點對方 I 號位的人＝只換發球隊。</p>'+yrow(yL)+yrow(other(yL))+'<button data-act="close">關閉</button>';
  }else if(x.type==='minus'){ /* 12/19 簡易模式 −1 確認 */""")
one("<small class=\"sswaph\">點球換發球隊</small>","<small class=\"sswaph\">點球指定誰發球</small>")
one("輪轉和發球不會跟著改，要改請點中間排球或點球員。","輪轉和發球不會跟著改，要改請點中間排球。")
one("可以減 1 分、點排球換發球隊、點球員設為發球員。開始後不能改。","可以減 1 分、點中間排球指定誰發球。開始後不能改。")
one(".szline{font-size:22px;text-align:center;margin:6px 0}.szline b{font-size:30px}",".szline{font-size:22px;text-align:center;margin:6px 0}.szline b{font-size:30px}\n.chip[data-act=srvpk] small{color:inherit;font-weight:700;font-size:11px}")
open(SRC,'w',encoding='utf8').write(s)
print('v176 ok')
