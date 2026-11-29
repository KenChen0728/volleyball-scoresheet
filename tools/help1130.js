// 11/30 使用教學：挑球員加「一般球員｜自由球員」、比賽時間數字鍵（24 小時制、凌晨提醒）。深色、400×760、2 倍，紅框標重點（跟 help1120.js 一樣）
// 用法：node tools/help1130.js [網址] → /tmp/help1130/rl1.png、rl2.png、itime.png；python3 tools/patch_v155.py 合成並包進說明
const {chromium}=require('playwright');const fs=require('fs');const flow=require('./flow.js');
const URL=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html',K='nanshe-scoresheet-beta',O='/tmp/help1130/';fs.mkdirSync(O,{recursive:true});
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const errs=[];
const page=async()=>{const ctx=await b.newContext({viewport:{width:400,height:760},colorScheme:'dark',deviceScaleFactor:2,serviceWorkers:'block',hasTouch:true,isMobile:true});const p=await ctx.newPage();p.on('pageerror',x=>errs.push(x.message));return p};
const mk=p=>{const mark=async sels=>{await p.evaluate(s=>{document.querySelectorAll('[data-mk]').forEach(x=>{x.style.outline='';x.style.outlineOffset='';x.removeAttribute('data-mk')});
    s.forEach(q=>document.querySelectorAll(q).forEach(el=>{el.setAttribute('data-mk',1);el.style.outline='4px solid #FF3B30';el.style.outlineOffset='2px'}))},sels)};
  const cap=async(name,sel,marks=[],pad=8,opt={})=>{await W(150);await mark(marks);await W(80);
    const r=await p.evaluate(s=>{const R=s.map(q=>[...document.querySelectorAll(q)]).flat().map(x=>x.getBoundingClientRect()).filter(x=>x.width&&x.height);if(!R.length)return null;
      return [Math.min(...R.map(x=>x.left)),Math.min(...R.map(x=>x.top)),Math.max(...R.map(x=>x.right)),Math.max(...R.map(x=>x.bottom))]},Array.isArray(sel)?sel:[sel]);
    if(!r)throw new Error('找不到 '+sel);const vw=p.viewportSize(),x=Math.max(0,r[0]-pad),y=Math.max(0,r[1]-pad),y2=Math.min(vw.height,(opt.y1!=null?opt.y1:r[3])+pad);
    await p.screenshot({path:O+name+'.png',clip:{x,y,width:Math.min(vw.width,r[2]+pad)-x,height:y2-y}});await mark([])};return {mark,cap}};
const ab=async p=>{const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}};
let p,cap;
// 名單載入
p=await page();({cap}=mk(p));const d=JSON.parse(fs.readFileSync('/tmp/help-rt.json'));
await p.goto(URL);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify({matches:d.matches,cups:d.cups}))},[K,d]);await p.reload();await W(800);await ab(p);
await p.click('[data-act=new]');await W(400);await p.locator('[data-act=scgo]').nth(1).click();await W(700);
await cap('rl1',['.rh','.rldc'],['#rld-t1 button']);
await p.click('#rld-t1 [data-act=ldgo]');await W(500);
for(const n of [1,3,5,7,9,10])await p.click(`.ipk[data-no="${n}"]`);
await p.click('[data-act=ipkmode][data-v=lib]');await W(150);for(const n of [12,14])await p.click(`.ipk[data-no="${n}"]`);await W(300);
await cap('rl2',['.sheet h2','.sheet .ipkmode','.sheet .ipkg','[data-act=ipkok]'],['.sheet .ipkmode','[data-act=ipkok]'],12);
await p.click('[data-act=ipkok]');await W(500);
// 比賽時間：數字鍵、凌晨提醒
await p.locator('[data-act=page][data-v=info]').first().click();await W(400);await p.click('#i-time');await W(300);
for(const d of '0400')await p.click(`[data-act=itk][data-v="${d}"]`);await p.click('[data-act=itok]');await W(300);
await cap('itime',['.sheet h2','.sheet [data-act=itk]','.sheet .earlyw','.sheet [data-act=itpm]'],['.sheet [data-act=itpm]'],12);
console.log('done errs',errs);await b.close()})().catch(e=>{console.log('ERR',e.message.slice(0,300));process.exit(1)});
