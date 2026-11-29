#!/usr/bin/env python3
"""11/29 使用者語音：「載入」移到名單頁最上面（各隊隊名下面），隊名對得上有名單的隊伍才亮。先跑 patch_v146。測試版。
- 隊名空著：「選隊伍、載入名單」→ 打開原本的載入清單（從清單挑隊伍順便帶隊名）
- 打了隊名、跟資料夾或以前比賽的隊伍對得上（隊名＋組別），而且有名單：「載入山貓隊名單（8 人）」，按下去直接到挑球員
- 對得上但還沒有名單／對不上：灰色不能按，寫原因
- 已經有球員了：小字「重新載入名單」（原本的取代確認）
- 下面工具列只留「職員」"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function loadBtnHtml' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("function rosterHtml(s,m){","""/* 11/29 名單頁最上面的載入鈕：隊名對得上、有名單才亮 */
function loadMatch(m,s,k){var nm=String(s.teams[k].name||'').trim(),keep=ui.impAll;ui.impAll=false;var ic=importChoices(m,s,k);ui.impAll=keep;
  var i=-1;ic.list.forEach(function(p,j){if(i<0&&p.name===nm)i=j});return {nm:nm,ic:ic,i:i,pick:i>=0?ic.list[i]:null}}
function loadBtnHtml(m,s,k){var t=s.teams[k];if(t.locked)return '';var L=loadMatch(m,s,k);
  if(t.players.length)return L.ic.total?'<button class="rld sm" data-act="sheet" data-v="import" data-team="'+k+'">重新載入名單</button>':'';
  if(!L.nm)return L.ic.total?'<button class="rld" data-act="sheet" data-v="import" data-team="'+k+'">選隊伍、載入名單</button>':'';
  var n=L.pick?ipkPool(L.pick.team).length:0;
  if(n)return '<button class="rld on" data-act="ldgo" data-team="'+k+'" data-i="'+L.i+'">載入'+esc(L.nm)+'名單（'+n+' 人）</button>';
  return '<button class="rld" disabled>'+(L.pick?esc(L.nm)+'還沒有名單':'找不到「'+esc(L.nm)+'」的名單')+'</button>'}
function rosterHtml(s,m){""")
one("""    h+='<div class="rh '+k+'">'+(A?'<span class="ab">'+(A===k?'A':'B')+'</span>':'')+'<input id="n-'+k+'" aria-label="隊名" placeholder="輸入隊名" value="'+esc(t.name)+'" data-kind="teamname" data-team="'+k+'"'+(t.locked?' disabled':'')+'></div>';
  });""","""    h+='<div class="rh '+k+'">'+(A?'<span class="ab">'+(A===k?'A':'B')+'</span>':'')+'<input id="n-'+k+'" aria-label="隊名" placeholder="輸入隊名" value="'+esc(t.name)+'" data-kind="teamname" data-team="'+k+'"'+(t.locked?' disabled':'')+'></div>';
  });
  if(!a.locked||!b.locked)h+=['t1','t2'].map(function(k){return '<div class="rldc '+k+'" id="rld-'+k+'">'+loadBtnHtml(m,s,k)+'</div>'}).join('');""")
one("""+(past&&!t.locked?'<button data-act="sheet" data-v="import" data-team="'+k+'">載入</button>':'')+""","""+""")
one("""    if(c)c.innerHTML=footHtml(k,s.teams[k],s);
  });
}""","""    if(c)c.innerHTML=footHtml(k,s.teams[k],s);
    var ld=document.getElementById('rld-'+k);if(ld){var lh=loadBtnHtml(m,s,k);if(ld.innerHTML!==lh)ld.innerHTML=lh}
  });
}""")
one("    case 'ipktog':","""    case 'ldgo': var L=loadMatch(m,s,k),gp=L.pick;if(!gp||t.players.length){ui.sheet={type:'import',team:k};break}
      ui.pending=null;ui.impAll=false;ui.sheet={type:'imppick',team:k,pick:JSON.parse(JSON.stringify(gp)),sel:{},extra:[]};break;
    case 'ipktog':""")
one("</style>","""/* 11/29 名單頁上方載入鈕 */
.rldc{padding:4px;border-bottom:1px solid var(--ink);display:flex;align-items:center}
.rldc.t1{border-right:2px solid var(--ink)}
.rld{width:100%;min-height:40px;font-size:14px;padding:4px 6px;line-height:1.25}
.rld.on{background:var(--accent);color:var(--accent-ink,#1a1a1a);font-weight:700}
.rld.sm{min-height:34px;font-size:13px}
</style>""")
one('"d": "從資料夾載入隊伍或照賽程開始時，出賽名單先空著。照球隊寫的紙本輸入背號，名冊有的姓名會自動帶出；','"d": "隊名下面的「載入○○名單」：照球隊交的紙本點這場出賽的背號（可以全選，沒列出的號碼在下面補），確定後姓名自動帶出；隊長、自由球員再自己指定。也可以直接在格子輸入背號，名冊有的姓名一樣會帶出；沒交名冊的隊伍，比完一場背號會自動存進名冊。')
open(SRC,'w',encoding='utf8').write(s);print('ok')
