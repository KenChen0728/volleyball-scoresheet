#!/usr/bin/env python3
"""12/1 資料夾可以設「地點」「承辦城市」（使用者：匯入檔直接帶好，每台平板第一場不用打）。先跑 patch_v155。
存在 cup.where={place,city,at}；舊資料沒有就照舊（帶同資料夾上一場的）。匯入時 at 比較新的為主。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'cupWhere(' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("function schedStart(c,it,fromCup){",
 "/* 12/1 資料夾的地點、承辦城市 */\nfunction cupWhere(c){var w=c&&c.where;return w&&typeof w==='object'?{place:String(w.place||'').slice(0,60),city:String(w.city||'').slice(0,30),at:w.at||0}:{place:'',city:'',at:0}}\nfunction schedStart(c,it,fromCup){")
one("  if(prev)['place','city'].forEach(function(f){if(prev.info[f])inf[f]=prev.info[f]});",
    "  if(prev)['place','city'].forEach(function(f){if(prev.info[f])inf[f]=prev.info[f]});\n  var cw=cupWhere(c);if(cw.place)inf.place=cw.place;if(cw.city)inf.city=cw.city;")
# 資料夾改名／新增：多兩格
one("""value="'+esc(x.edit&&c?c.name:'')+'" placeholder="例如：校際盃"></label>'+err+'<button class="primary" data-act="cupnamesave">儲存</button>""",
    """value="'+esc(x.edit&&c?c.name:'')+'" placeholder="例如：校際盃"></label>'+(function(){var w=cupWhere(x.edit?c:null);return '<label for="cup-place">地點（選填）<input id="cup-place" type="text" maxlength="60" value="'+esc(w.place)+'" placeholder="例如：○○大學體育館"></label><label for="cup-city">承辦城市（選填）<input id="cup-city" type="text" maxlength="30" value="'+esc(w.city)+'" placeholder="例如：○○縣"></label><p class="muted">填了以後，從賽程開始的比賽會自動帶入。</p>'})()+err+'<button class="primary" data-act="cupnamesave">儲存</button>""")
one("""      if(ui.cupSheet.edit){theCup().name=cnm;theCup().at=Date.now()}
      else{var nc={id:uid(),name:cnm,createdAt:new Date().toISOString(),teams:[]};db.cups.unshift(nc);cupView={id:nc.id,div:CUP_DIVS[0],grp:''};view='cup'}""",
"""      var cpl=(document.getElementById('cup-place')||{value:''}).value.trim().slice(0,60),cct=(document.getElementById('cup-city')||{value:''}).value.trim().slice(0,30);
      if(ui.cupSheet.edit){var tc=theCup();if(tc.name!==cnm){tc.name=cnm;tc.at=Date.now()}var ow=cupWhere(tc);if(ow.place!==cpl||ow.city!==cct)tc.where={place:cpl,city:cct,at:Date.now()}}
      else{var nc={id:uid(),name:cnm,createdAt:new Date().toISOString(),teams:[]};if(cpl||cct)nc.where={place:cpl,city:cct,at:Date.now()};db.cups.unshift(nc);cupView={id:nc.id,div:CUP_DIVS[0],grp:''};view='cup'}""")
one("<button data-act=\"cuprename\">改名</button>","<button data-act=\"cuprename\">改名、地點</button>")
# 匯入合併
one("    p.ren=(c.at||0)>(h.at||0)&&c.name!==h.name;",
    "    p.ren=(c.at||0)>(h.at||0)&&c.name!==h.name;\n    p.where=c.where&&typeof c.where==='object'?c.where:null;p.whereNew=!!(p.where&&(p.where.at||0)>cupWhere(h).at&&JSON.stringify(cupWhere({where:p.where}))!==JSON.stringify(cupWhere(h)));")
one("    var p={merged:!!al,id:c.id,","    var p={where:c.where&&typeof c.where==='object'?c.where:null,whereNew:false,merged:!!al,id:c.id,")
one("if(!h){var nc={id:p.id,name:p.name,createdAt:p.createdAt,at:p.at,teams:p.teams,refs:p.refs,sched:p.sched};if(p.rank)nc.rank=p.rank;",
    "if(!h){var nc={id:p.id,name:p.name,createdAt:p.createdAt,at:p.at,teams:p.teams,refs:p.refs,sched:p.sched};if(p.rank)nc.rank=p.rank;if(p.where)nc.where=p.where;")
one("    if(p.ren){h.name=p.name;h.at=p.at}\n","    if(p.ren){h.name=p.name;h.at=p.at}\n    if(p.whereNew)h.where=p.where;\n")
one("function cupChanged(c){return c.merged||c.isNew||c.ren||","function cupChanged(c){return c.merged||c.isNew||c.ren||c.whereNew||")
one("if(c.ren)a.push('改名為「'+c.name+'」');","if(c.ren)a.push('改名為「'+c.name+'」');if(c.whereNew)a.push('地點改成「'+[c.where.place,c.where.city].filter(Boolean).join('・')+'」');")
one("(x.edit?'資料夾改名':'新增賽事資料夾')","(x.edit?'資料夾名稱和地點':'新增賽事資料夾')")
open(SRC,'w',encoding='utf8').write(s);print('v156 ok')
