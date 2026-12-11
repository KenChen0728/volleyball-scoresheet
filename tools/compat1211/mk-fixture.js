// 12/11 舊資料相容基準：做一份「舊備份」fixture（全部虛構隊名）
// 內容：積分測試盃（1 個資料夾、16 個場次、12 場比賽，含沒收）＋ sim.json 單場（替補、自由球員、暫停）
//       ＋ 3 個變化版：UNDO、AMEND 刪除再補記、判罰＋AMEND 改內容
// 用法：node tools/compat1211/mk-fixture.js /tmp/compat/backup.json
const {execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const out=process.argv[2]||'/tmp/compat/backup.json';fs.mkdirSync(path.dirname(out),{recursive:true});
const tmp=path.join(os.tmpdir(),'compat-rank.json');
execFileSync('node',[path.join(__dirname,'..','mk-ranktest.js'),tmp]);
const d=JSON.parse(fs.readFileSync(tmp,'utf8'));
const sim=JSON.parse(fs.readFileSync(path.join(__dirname,'..','sim.json'),'utf8')).match;
const clone=(m,id)=>{const c=JSON.parse(JSON.stringify(m));c.id=id;c.events.forEach(e=>{e.matchId=id;e.id=id+'-'+e.id});return c};
const reseq=m=>m.events.forEach((e,i)=>e.seq=i+1);
const ev=(m,id,type,data,at)=>({id,matchId:m.id,seq:0,at,device:'scorer-table',type,data});
const idx=(m,id)=>m.events.findIndex(e=>e.id===id);
// 1 UNDO：第 1 局暫停後多按一分又復原（結果應和原本完全一樣）
const u=clone(sim,'compatundo');{const i=idx(u,'compatundo-sim76'),at=u.events[i].at;
  u.events.splice(i+1,0,ev(u,'compatundo-x1','POINT',{set:1,team:'t1'},at),ev(u,'compatundo-x2','UNDO',{target:'compatundo-x1'},at));reseq(u)}
// 2 AMEND：把第 1 局一次暫停刪掉，再用補記放回原位置（分數欄應和原本一樣，記事多兩筆更正）
const a=clone(sim,'compatamend');{const i=idx(a,'compatamend-sim76'),prev=a.events[i-1].id,to=a.events[i],at=a.events.at(-1).at;
  a.events.push(ev(a,'compatamend-d1','AMEND',{target:to.id,del:true,note:'測試：刪除暫停'},at));
  a.events.push(ev(a,'compatamend-i1','AMEND',{ins:{after:prev,type:'TIMEOUT',at:to.at,data:to.data},note:'測試：補記暫停'},at));reseq(a)}
// 3 判罰：第 1 局警告，再用 AMEND 改成別的背號
const s=clone(sim,'compatsan');{const i=idx(s,'compatsan-sim76'),at=s.events[i].at;
  s.events.splice(i+1,0,ev(s,'compatsan-w1','SANCTION',{set:1,team:'t1',kind:'W',who:1},at));
  s.events.push(ev(s,'compatsan-p1','AMEND',{target:'compatsan-w1',patch:{who:2},note:'測試：判罰背號更正'},s.events.at(-1).at));reseq(s)}
const backup={matches:[...d.matches,sim,u,a,s],cups:d.cups};
fs.writeFileSync(out,JSON.stringify(backup));
console.log('wrote',out,backup.matches.length,'matches',backup.cups.length,'cup',(fs.statSync(out).size/1024|0)+' KB');
