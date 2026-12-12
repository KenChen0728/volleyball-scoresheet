const {chromium}=require('playwright'),fs=require('fs');
const fix=JSON.parse(fs.readFileSync('/tmp/compat/backup.json','utf8'));const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file:///tmp/compat/hook.html');await p.waitForTimeout(600);
const r=await p.evaluate(([sim])=>__T(`(function(sim){
 var s0=reduce(sim.events),t=s0.teams.t1,cap=t.captain,lu=s0.sets[1].lineups.t1;
 var x=t.players.map(function(p){return p.no}).filter(function(n){return n!==cap&&lu.indexOf(n)>=0})[0];
 var ev=sim.events.concat([{id:'gc1',matchId:sim.id,seq:9999,at:sim.events[sim.events.length-1].at,device:'d',type:'GAME_CAPTAIN_SET',data:{set:1,team:'t1',no:x}}]);
 var sA=reduce(ev),tA=sA.teams.t1;
 var snap=bookSnap(Object.assign({},tA,{players:tA.entry||tA.players}));
 // 下一場：同隊載入上一場名冊後，隊長照名冊設回原隊長，但隊長不在先發
 var teamB=JSON.parse(JSON.stringify(snap));teamB.captain=cap;
 var lineB=lu.filter(function(n){return n!==cap}).concat([t.players.map(function(p){return p.no}).filter(function(n){return lu.indexOf(n)<0})[0]]);
 var setB={cur:{t1:lineB},lineups:{t1:lineB},gameCaptain:{t1:null}};
 return {captain:cap,actingInA:x,capOrderInA:tA.capOrder,snapshotCarries:snap.capOrder||null,nextMatchActing:actingCap(setB,teamB,'t1'),lineB:lineB};
})(${JSON.stringify(sim)})`),[sim]);
console.log(JSON.stringify(r));await b.close()})();
