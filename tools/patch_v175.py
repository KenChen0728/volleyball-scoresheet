#!/usr/bin/env python3
"""12/19 Ken：正式版今天要用簡易模式（搭配紙本）。
第 1 局開始前確認選「完整／簡易」（存 info.mode，開局後不能換，跟私人版一樣）。
簡易：不按發球，直接按兩隊 +1；兩隊各有 −1（要確認）；中間是復原；
點比分中間的排球＝換發球隊；點場上球員 →「設為發球員」＝這隊轉到他在 I 號位（另一隊不動）。
新事件 SCORE_MINUS、SERVER_SET：舊版讀到不認得的事件會略過（reducer 沒有 default），資料結構和存檔 key 不變。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/19 簡易模式 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 1 reducer：簡易模式開局就起算本局時間；新事件
one("st.cur={t1:st.lineups.t1.slice(),t2:st.lineups.t2.slice()};",
"st.cur={t1:st.lineups.t1.slice(),t2:st.lineups.t2.slice()}; if(s.info.mode==='simple'&&!st.firstServeAt)st.firstServeAt=ev.at; /* 12/19 簡易模式 */")
one("xc.score[d.team]=d.to; xc.cxRally=xc.rally; break;",
"""xc.score[d.team]=d.to; xc.cxRally=xc.rally; break;
      case 'SCORE_MINUS': /* 12/19 簡易模式：這隊減 1 分（按錯得分時用），輪轉不動 */
        var mz=s.sets[d.set]; if(mz&&mz.score[d.team]>0){mz.score[d.team]--;var mzp=mz.path||[],mzi=mzp.lastIndexOf(d.team);if(mzi>=0)mzp.splice(mzi,1)} break;
      case 'SERVER_SET': /* 12/19 簡易模式：換發球隊；有 rot 時這隊轉到指定的人在 I 號位，另一隊不動 */
        var zv=s.sets[d.set]; if(zv&&(d.team==='t1'||d.team==='t2')){zv.serving=d.team; if(typeof d.rot==='number'&&d.rot>=0&&d.rot<6)zv.rot[d.team]=d.rot} break;""")
one("'INJURY','SCORE_CANCEL'].indexOf(e.type)","'INJURY','SCORE_CANCEL','SCORE_MINUS','SERVER_SET'].indexOf(e.type)")
one("case 'SCORE_CANCEL':return n+'取消分數';","case 'SCORE_CANCEL':return n+'取消分數';\n    case 'SCORE_MINUS':return n+'減 1 分';\n    case 'SERVER_SET':return n+(typeof d.rot==='number'?'指定發球員':'改發球');")
one("if(cs1!==cs0&&(ev.type==='POINT'||ev.type==='SANCTION'||ev.type==='SCORE_CANCEL'))","if(cs1!==cs0&&(ev.type==='POINT'||ev.type==='SANCTION'||ev.type==='SCORE_CANCEL'||ev.type==='SCORE_MINUS'))")
# 2 判斷
one("function sameReq(c,k){if(!REQ_ONCE||!c||c.subRally[k]!==c.rally)",
"function simpleMode(s){return !!(s&&s.info&&s.info.mode==='simple')}\nfunction sameReq(c,k,s){if(!REQ_ONCE||!c||simpleMode(s)||c.subRally[k]!==c.rally)")
one("sameReq(s.sets[s.setNo],k)","sameReq(s.sets[s.setNo],k,s)")
one("!ui.sheet.same&&sameReq(c,k)","!ui.sheet.same&&sameReq(c,k,s)")
one("if(!sxo&&sameReq(c,k))","if(!sxo&&sameReq(c,k,s))")
one("if(c.subRally&&c.subRally[k]===c.rally&&c.reqSubs&&(c.reqSubs[k]||[]).some(function(q){return q.idx===idx}))",
"if(!simpleMode(s)&&c.subRally&&c.subRally[k]===c.rally&&c.reqSubs&&(c.reqSubs[k]||[]).some(function(q){return q.idx===idx}))")
# 3 比賽頁：簡易的得分區、上方復原移到中間、排球可點
one("""if(!c.live)main='<button class="sv" data-act="serve">發球'""",
"""var simp=simpleMode(s);
  if(simp)main='<div class="sbs simp"><button class="sb '+L+'" data-act="point" data-team="'+L+'"><span class="sbn">'+esc(tName(s,L))+'</span><span>＋1 得分</span></button><button class="rp sundo" data-act="undo"'+(lastUndoable(current())?'':' disabled')+'>↶<small>復原</small></button><button class="sb '+R+'" data-act="point" data-team="'+R+'"><span class="sbn">'+esc(tName(s,R))+'</span><span>＋1 得分</span></button>'+
    '<button class="sminus" data-act="minus" data-team="'+L+'"'+(c.score[L]>0?'':' disabled')+'>－1</button><button class="sminus" data-act="minus" data-team="'+R+'"'+(c.score[R]>0?'':' disabled')+'>－1</button></div>';
  else if(!c.live)main='<button class="sv" data-act="serve">發球'""")
one("var undo=live&&!ui.liveSheet?","var undo=live&&!ui.liveSheet&&!simpleMode(s)?")
one("""var midh='<div class="mid">第 '+n+' 局<small>'+target(s,n)+' 分'+(capOf(s,n)?'，搶 '+capOf(s,n):'')+'</small>'+srvm+'</div>';""",
"""if(simp)srvm=srvm.replace('<div class="srvmark','<button data-act="srvswap" class="srvmark sswap').replace(/<\\/div>$/,'</button><small class="sswaph">點球換發球隊</small>');
  var midh='<div class="mid">第 '+n+' 局<small>'+target(s,n)+' 分'+(capOf(s,n)?'，搶 '+capOf(s,n):'')+(simp?'・簡易':'')+'</small>'+srvm+'</div>';""")
# 4 點球員：設為發球員（只有簡易模式）
one("(function(){var sts=s.setters[k]||[],isS=sts.indexOf(pno)>=0",
"(simpleMode(s)?'<button class=\"pmset pmsrv\" data-act=\"pmserver\" data-team=\"'+k+'\" data-v=\"'+x.idx+'\"'+(x.pos===0&&pc.serving===k?' disabled':'')+'><span class=\"pmball\">'+BALL+'</span>'+(x.pos===0&&pc.serving===k?'現在就是發球員':'設為發球員')+'</button>':'')+\n        (function(){var sts=s.setters[k]||[],isS=sts.indexOf(pno)>=0")
# 5 −1 確認
one("}else if(x.type==='pmenu'){",
"""}else if(x.type==='minus'){ /* 12/19 簡易模式 −1 確認 */
    var zc=s.sets[s.setNo],zs=zc.score[k];
    h='<h2><span class="tpill '+k+'">'+esc(tName(s,k))+'</span> 減 1 分？</h2><p class="szline"><b>'+zs+'</b> → <b>'+Math.max(0,zs-1)+'</b></p><p class="muted">剛剛那一分按錯，按中間「復原」就好；更早按錯的分數用這裡減掉。輪轉和發球不會跟著改，要改請點中間排球或點球員。</p><div class="row"><button data-act="close">取消</button><button class="go" data-act="minusok" data-team="'+k+'"'+(zs>0?'':' disabled')+'>確定減 1 分</button></div>';
  }else if(x.type==='pmenu'){""")
# 6 按鈕動作
one("case 'point': if(Date.now()<(ui.noPoint||0))return; dispatch('POINT',{set:n,team:k}); ui.noServe=Date.now()+350; armGuard(); break;",
"""case 'point': if(Date.now()<(ui.noPoint||0))return; dispatch('POINT',{set:n,team:k}); ui.noServe=Date.now()+350; if(simpleMode(s))ui.noPoint=Date.now()+400; armGuard(); break;
    case 'minus': if(simpleMode(s)&&c.score[k]>0)ui.sheet={type:'minus',team:k}; break;
    case 'minusok': if(simpleMode(s)&&c.score[k]>0){dispatch('SCORE_MINUS',{set:n,team:k});ui.toast={t:tName(s,k)+' 減 1 分',until:Date.now()+2500}} ui.sheet=null; break;
    case 'srvswap': if(simpleMode(s)&&!setWinner(s)){var zk=other(c.serving);dispatch('SERVER_SET',{set:n,team:zk});ui.toast={t:'改成 '+tName(s,zk)+' 發球',until:Date.now()+2500}} break;
    case 'pmserver': if(simpleMode(s)){var zx=Number(b.getAttribute('data-v'));dispatch('SERVER_SET',{set:n,team:k,rot:zx});ui.toast={t:tName(s,k)+' '+c.cur[k][zx]+' 號發球',until:Date.now()+2500}} ui.sheet=null; break;""")
# 7 第 1 局開始前確認：選記錄方式
one("""+'<div class="row"><button data-act="cs-no">返回修改</button>""",
"""+(n===1?(function(){var rv=ui.csRec||(s.info.mode==='simple'?'simple':'full');return '<p class="subhint">記錄方式</p><div class="seg csrec" style="flex:none">'+[['full','完整記錄'],['simple','簡易（搭配紙本）']].map(function(r){return '<button data-act="csrec" data-v="'+r[0]+'" aria-pressed="'+(rv===r[0])+'">'+r[1]+'</button>'}).join('')+'</div><p class="muted">'+(rv==='simple'?'簡易：不按發球，直接按得分；可以減 1 分、點排球換發球隊、點球員設為發球員。開始後不能改。':'完整：按發球、按得分，產生電子記錄表。')+'</p>'})():'')+'<div class="row"><button data-act="cs-no">返回修改</button>""")
one("ui.cs=false; ui.csErr=false; ui.csTime=null; ui.csWhy=null; dispatch('SET_STARTED',{set:n});",
"if(n===1&&ui.csRec&&ui.csRec!==(s.info.mode==='simple'?'simple':'full'))dispatch('INFO_SET',{field:'mode',value:ui.csRec==='simple'?'simple':'full'}); ui.csRec=null;\n      ui.cs=false; ui.csErr=false; ui.csTime=null; ui.csWhy=null; dispatch('SET_STARTED',{set:n});")
one("case 'cs-no':","case 'csrec': var tr=document.getElementById('cs-time'); if(tr)ui.csTime=tr.value; ui.csRec=b.getAttribute('data-v')==='simple'?'simple':'full'; break;\n    case 'cs-no': ui.csRec=null;")
one("'裁判鳴哨發球時按「發球」，打完按得分的隊伍'","(simpleMode(s)?'簡易記錄：打完按得分的隊伍；按錯了按中間「復原」':'裁判鳴哨發球時按「發球」，打完按得分的隊伍')")
# 8 樣式
one(".sb{min-height:68px;font-size:19px;font-weight:800;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(128,140,150,.45);border:0}",
""".sb{min-height:68px;font-size:19px;font-weight:800;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(128,140,150,.45);border:0}
/* 12/19 簡易模式 */
.sbs.simp{grid-template-rows:auto auto;row-gap:6px}
.sbs.simp .sundo{grid-row:1/span 2;grid-column:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:24px;line-height:1}
.sbs.simp .sundo small{font-size:13px}
.sbs.simp .sminus{min-height:38px;padding:0 6px;font-size:18px;font-weight:800;border-radius:10px;background:var(--panel);color:var(--ink);border:1.5px solid var(--line)}
.sbs.simp .sminus:nth-of-type(4){grid-column:1}.sbs.simp .sminus:nth-of-type(5){grid-column:3}
.sbs.simp .sminus[disabled]{opacity:.4}
.srvmark.sswap{min-height:0;padding:2px 8px;margin:2px auto 0;background:transparent;border:1.5px dashed var(--line);border-radius:12px;cursor:pointer;font:inherit;color:inherit}
.sswaph{display:block;font-size:11px;line-height:1.2;color:var(--muted);margin-top:1px}
.pmsrv .pmball{width:22px;height:22px;display:inline-block;flex:none}.pmsrv .pmball svg,.pmsrv .pmball img{width:100%;height:100%;display:block}
.szline{font-size:22px;text-align:center;margin:6px 0}.szline b{font-size:30px}
.wmid .sbs.simp{row-gap:4px}.wmid .sbs.simp .sminus{min-height:34px;font-size:16px}
@media (orientation:landscape) and (max-height:620px){.wmid .sbs.simp .sb{min-height:46px}.wmid .sbs.simp .sb .sbn{display:none}.wmid .sbs.simp .sminus{min-height:30px;font-size:15px}.wmid .sswaph{display:none}.wmid .srvmark.sswap{margin:0}}""")
open(SRC,'w',encoding='utf8').write(s)
print('v175 ok')
