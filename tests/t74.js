// 総点検で見つけた不具合の再発防止: 壊れたバックアップの復元、小さい画面・大きい文字の表と支払いのキー、押す場所の大きさ
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html');
const pad=n=>String(n).padStart(2,'0');
async function page(o){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},hasTouch:true,isMobile:true});await fr(ctx);await ctx.route(/nominatim|gsi|tile|open-meteo|cyberjapan/,r=>r.abort());
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.clock.install({time:new Date(2026,10,20,10,30)});
  await p.addInitScript(([d,fs])=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('taxi-nippo-v1',JSON.stringify(d));localStorage.setItem('taxi-nippo-ui-v1',JSON.stringify({fs}))},[o.days||{},o.fs||1]);
  await p.goto(APP);await p.waitForTimeout(900);return p}
console.log('1. 壊れたバックアップを復元しても止まらない');
let p=await page({});
const bk='{"app":"taxi-nippo","days":{"2026-11-01":{"trips":[{"id":"a","fare":1000,"t":"10:00","tin":"aa","pay":"???","seg":"???","km":"x","pax":"2"},{"id":"b","fare":2000,"t":"99:99","tout":"25:70"}],"breaks":[{"s":"x"},{"id":"k","s":"12:00","e":"zz"}],"startTime":5,"endTime":"30:00","odoStart":"x"}},"settings":{"closeDay":99}}';
await p.evaluate(t=>offerRestore(t),bk);await p.waitForTimeout(200);
await p.evaluate(()=>[...document.querySelectorAll('#bk-confirm button')].find(b=>/復元する/.test(b.textContent)).click());await p.waitForTimeout(500);
const d=await p.evaluate(()=>days['2026-11-01']);
ok(d&&d.startTime===''&&d.endTime===''&&d.odoStart==null,'出庫・帰庫の時刻やメーターがおかしければ空にする');
ok(d.trips[0].tin===undefined&&d.trips[0].pay===undefined&&d.trips[0].seg===undefined&&d.trips[0].km===undefined&&d.trips[0].pax===2,'乗車のおかしな項目は外し、数字は数に直す');
ok(d.trips[1].t==='00:00'&&d.trips[1].tout===undefined,'ありえない時刻（99:99・25:70）は使わない');
ok(d.breaks.length===1&&d.breaks[0].e==null,'休憩の開始がおかしいものは外し、終わりがおかしければ休憩中のまま');
await p.evaluate(()=>{cur='2026-11-01';location.hash='#day';route();renderDay();openReport('2026-11-01',false)});await p.waitForTimeout(400);
ok(!p.E.length&&!/NaN|undefined/.test(await p.evaluate(()=>document.body.innerText)),'その日の日報も1枚の日報も出る '+p.E.join('/'));
ok(await p.evaluate(()=>mins(5)===300&&mins('aa')===0&&mins(null)===0),'時刻の計算は、数字や文字が来ても止まらない');
await p.context().close();
console.log('2. 小さい画面・特大の文字: 表の数字が重ならない');
const D={};for(let d=1;d<=19;d+=2){const k='2026-11-'+pad(d);D[k]={type:'day',date:k,startTime:'07:00',endTime:'02:00',odoStart:1000,odoEnd:1300,breaks:[],trips:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21].map(i=>({id:k+i,t:pad(7+Math.floor(i*0.8))+':10',fare:3000+i*123,pay:i%3?'emoney':'qr',ts:i,km:7.3}))}}
D['2026-11-20']={type:'day',date:'2026-11-20',startTime:'07:00',odoStart:52310,breaks:[],trips:[{id:'x1',t:'08:00',fare:1200,pay:'emoney',ts:Date.UTC(2026,10,19,23)}]};
for(const [W,fs] of [[320,1.3],[390,1.3]]){p=await page({vp:{width:W,height:W===320?568:844},fs,days:D});
  await p.evaluate(()=>{location.hash='#month';route()});await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{const t=document.querySelector('#mcard .mtable');const cells=[...t.querySelectorAll('th,td,td>button')];
    return {wrapped:t.parentElement.classList.contains('tw'),over:cells.filter(c=>c.clientWidth>0&&c.scrollWidth>c.clientWidth+1).length,page:document.documentElement.scrollWidth<=innerWidth+1}});
  ok(r.wrapped&&r.over===0&&r.page,W+'px・特大: 月集計の日ごとの表は横に動かせる表になり、数字が重ならない（はみ出し '+r.over+'）');
  await p.evaluate(()=>{location.hash='#day';route()});await p.waitForTimeout(300);
  for(let i=0;i<2;i++){await p.locator('#ride-b').tap();await p.clock.runFor(2500);await p.waitForTimeout(400)}
  const k=await p.evaluate(()=>[...document.querySelectorAll('#np-kf .pk')].map(e=>({t:e.textContent,o:e.scrollWidth-e.clientWidth})));
  ok(k.length===3&&k.every(x=>x.o<=1),W+'px・特大: 支払いのキーの文字がはみ出さない '+k.map(x=>x.t+(x.o>1?'(はみ出し'+x.o+')':'')).join(' / '));
  const small=await p.evaluate(()=>[...document.querySelectorAll('#p-km,#p-t1,#p-t2,#p-toll,.pf.tm .now')].filter(e=>e.getClientRects().length).filter(e=>{const q=e.getBoundingClientRect();return q.height<43.5||q.width<43.5}).map(e=>e.id||e.className));
  ok(!small.length,W+'px・特大: 料金のまわりの入力欄と「今」は44px以上 '+small.join(','));
  ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close()}
console.log('3. 文字がふつうのときは、表は今までどおり（横に動かさない）');
p=await page({days:D});await p.evaluate(()=>{location.hash='#month';route()});await p.waitForTimeout(600);
ok(await p.evaluate(()=>!document.querySelector('#mcard .mtable').parentElement.classList.contains('tw')),'390px・ふつう: 日ごとの表は画面に入る');
await p.evaluate(()=>{ui.fs=1.3;saveUi();applyFs&&applyFs();render()}).catch(()=>{});await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await p.waitForTimeout(600);
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
console.log('4. 小さい画面: 上の6つのボタンと休憩の時刻');
p=await page({vp:{width:320,height:568},fs:1.3,days:{'2026-11-20':{type:'day',date:'2026-11-20',startTime:'07:00',breaks:[{id:'b1',s:'09:30',e:'09:50',ts:5}],trips:[]}}});
const tabs=await p.evaluate(()=>[...document.querySelectorAll('.seg a')].map(a=>Math.round(a.getBoundingClientRect().width)));ok(tabs.every(w=>w>=44),'上の6つのボタンは幅44px以上: '+tabs.join(','));
await p.evaluate(()=>{document.getElementById('meta').open=true});await p.waitForTimeout(200);
const bt=await p.evaluate(()=>[...document.querySelectorAll('#brk-list input[type=time]')].map(e=>Math.round(e.getBoundingClientRect().width)));ok(bt.length===2&&bt.every(w=>w>=60),'休憩の時刻の欄が細くならない: '+bt.join(','));
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
