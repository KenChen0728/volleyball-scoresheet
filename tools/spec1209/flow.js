// 共用：從賽程開一場到名單、挑邊
module.exports=async(p,L,c,until)=>{
await c('[data-act=hscopen]');await c('[data-act=scgo]');if(until==='roster0')return;
for(let i=0;i<2;i++){await c('[data-act=ldgo]');if(i===0&&until==='ipk')return;await c('[data-act=ipkmode][data-v=lib]');await c('[data-act=ipktog]',7);await c('[data-act=ipkmode][data-v=reg]');await c('[data-act=ipkall]');await c('[data-act=ipkok]');}
for(const k of ['t1','t2']){const no=await L.T(p,`reduce(current().events).teams.${k}.players[0].no`);await L.T(p,`dispatch('CAPTAIN_SET',{team:'${k}',no:${no}});render()`)}
await p.waitForTimeout(300);if(until==='roster')return;
await c('[data-act=page][data-v=toss]');await c('[data-act=ball]');if(until==='toss')return;
};
module.exports.lineup=async(p,L,c,stop)=>{
for(const tab of [0,1]){await c('[data-act=lutab]',tab);await c('[data-act=cell][data-v="0"]');for(let i=0;i<6;i++){await c('[data-act=fill]',0)}if(stop==='lufull'&&tab===0)return;await c('[data-act=lu-lock]');}
};
module.exports.start=async(p,L,c)=>{await c('[data-act=start]');const b=p.locator('.sheet button.go, .sheet button.primary');await b.last().click();await p.waitForTimeout(600)};
