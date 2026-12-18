// 12/18 觀看端送自由球員給記錄台（patch_v168）：SCEN=tools/t1218-scen-libp.js node tools/t1128-harness.js http://localhost:8781/beta/index.html
module.exports=async({R,V,pt,ok,W,shot,KEY})=>{
  const vt=async()=>V.evaluate(()=>(document.querySelector('.wnote')||{}).textContent||'');
  const rLock=async()=>R.evaluate(()=>(document.querySelector('.lockline.wprop')||{}).textContent||'');
  const last=async()=>R.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K)),m=d.matches.find(x=>x.id===d.currentId);return m.events[m.events.length-1].type},KEY);
  // 1. 觀看端點藍隊後排（VI）→ 跳選單
  const cell=V.locator('[data-act=wpcell][data-team=t1][data-pos="5"]');ok('觀看端有後排格',await cell.count()===1);
  const before=await V.evaluate(()=>[...document.querySelectorAll('[data-act=wpcell][data-team=t1][data-pos="5"] b')].map(e=>e.textContent).join(''));
  await cell.click();await W(300);await shot('libp-menu');
  const opts=await V.evaluate(()=>[...document.querySelectorAll('.sheet.wmenu button')].map(b=>b.textContent));
  ok('選單：換自由、設為舉球員、取消',opts.includes('換自由')&&opts.includes('設為舉球員')&&opts.includes('取消'),opts);
  await V.click('.sheet.wmenu [data-act=wmlib]');await W(900);
  const pend=async()=>V.evaluate(()=>(document.querySelector('.wpend')||{}).textContent||'');
  ok('觀看端顯示已送出或已記入',/等記錄台確認|記錄台已記入/.test((await pend())+(await vt())),await vt());
  // 2. 記錄台直接記入（12/18 Ken：不用擋），跳黃色提示有知道了／不記
  await W(1200);let lk=await rLock();
  ok('記錄台直接記成 LIBERO_IN',await last()==='LIBERO_IN',await last());
  ok('記錄台黃色提示：已換＋知道了＋不記',/已換：.*自由球員 \d+ 號換上/.test(lk)&&await R.locator('.lockline.wapp [data-act=wappok]').count()===1&&await R.locator('.lockline.wapp [data-act=wappno]').count()===1,lk);
  await R.screenshot({path:(process.env.OUT||'/tmp/w')+'/libp-R.png'});
  await R.click('.lockline.wapp [data-act=wappok]');await W(500);ok('按知道了提示消失',await rLock()==='');
  await W(800);ok('觀看端跳「記錄台已記入」',/記錄台已記入/.test(await vt())&&!(await pend()),await vt());
  const after=await V.evaluate(()=>[...document.querySelectorAll('[data-act=wpcell][data-team=t1][data-pos="5"] b')].map(e=>e.textContent).join(''));
  ok('觀看端看到自由球員上場',after!==before,[before,after]);
  // 3. 打一球後，觀看端換回 → 記錄台直接記入 → 按不記 → 復原
  await pt('t1');await W(1200);
  const lc=V.locator('.pc.isl[data-act=wpcell][data-team=t1], [data-act=wpcell][data-team=t1].isl');
  if(await lc.count()){await lc.first().click();await W(300);
    const o2=await V.evaluate(()=>[...document.querySelectorAll('.sheet.wmenu button')].map(b=>b.textContent));ok('自由球員選單有換回、沒有標舉球員',o2.some(t=>/換回/.test(t))&&!o2.some(t=>/舉球員/.test(t)),o2);
    await V.click('.sheet.wmenu [data-act=wlibp]');await W(1800);lk=await rLock();
    ok('換回直接記成 LIBERO_OUT＋提示',await last()==='LIBERO_OUT'&&/換回/.test(lk),[await last(),lk]);
    await R.click('.lockline.wapp [data-act=wappno]');await W(600);
    ok('按不記：記成 UNDO、提示消失',await last()==='UNDO'&&await rLock()==='',await last());
    await W(1200);ok('觀看端跳「記錄台按了不記，已換回」',/不記，已換回/.test(await vt()),await vt());
    ok('觀看端自由球員又在場上',await V.locator('[data-act=wpcell][data-team=t1].isl, .pc.isl[data-act=wpcell][data-team=t1]').count()===1);
  }else ok('觀看端找得到場上自由球員格',false);
  // 4. 前排號碼照舊直接標舉球員（沒有選單）
  await V.click('[data-act=wpcell][data-team=t2][data-pos="2"]');await W(300);
  const fr=await V.evaluate(()=>{const b=document.querySelector('.sheet.wmenu [data-act=wmlib]');return b?{dis:b.disabled,t:b.textContent}:null});
  ok('前排：換自由變灰寫原因',fr&&fr.dis&&/前排/.test(fr.t),fr);
  await V.click('.sheet.wmenu [data-act=wmset]');await W(300);
  ok('設為舉球員（本機）',await V.locator('.sheet.wmenu').count()===0&&/舉球員/.test(await vt()),await vt());
  await W(1500);const sl=await rLock();ok('記錄台直接記成 SETTER_SET＋提示',await last()==='SETTER_SET'&&/\d+ 號為舉球員/.test(sl),[await last(),sl]);
  await R.click('.lockline.wapp [data-act=wappok]');await W(300);
  await W(1000);ok('觀看端跳記錄台已記入（舉球員）',/記錄台已記入/.test(await vt()),await vt());
  // 先點橘隊自由球員格 → 後排格子閃、前排不能點 → 點後排 → 記錄台提案
  const lcb=V.locator('.strips [data-act=wlcell][data-team=t2]').first();ok('觀看端自由球員格可以點',await lcb.count()===1);
  await lcb.click();await W(400);await shot('libp-flash');
  const fl=await V.evaluate(()=>({pk:document.querySelectorAll('.pc.t2.pk').length,dis:document.querySelectorAll('.pc.t2[disabled]').length}));
  ok('可以換的後排格子閃（3 格以內）、其他不能點',fl.pk>=1&&fl.pk<=3&&fl.dis>=3,fl);
  await V.locator('.pc.t2.pk').first().click();await W(300);
  ok('觀看端送出後自己畫面先換好',await V.locator('[data-act=wpcell][data-team=t2].isl, .pc.isl[data-act=wpcell][data-team=t2]').count()===1);
  await W(1300);ok('點閃的格子送出，記錄台直接記入（橘隊）',await last()==='LIBERO_IN'&&/自由球員 \d+ 號換上/.test(await rLock()),[await last(),await rLock()]);
};
