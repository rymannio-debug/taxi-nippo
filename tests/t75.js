// 大和自動車交通の給与を労働条件通知書（2026年12月）に合わせる: 固定給（本採用180,000・試採用174,000）、乗務ごとの足切り（日勤は半分）、
// 公出（公休出勤）は営収の61.5%で足切りなし、15日締め（1月は14日・2月は13日）。古い設定（固定給の手入力・月405,000円）は使わない
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html');
const pad=n=>String(n).padStart(2,'0');
const day=(k,f)=>({type:'day',date:k,startTime:'07:00',endTime:'02:00',breaks:[],trips:[{id:'r'+k,t:'09:00',fare:f,pay:'cash',ts:1}]});
/* 2027年3月分（2/14〜3/15）の平日12乗務、どれも税込66,000円（税抜60,000円） */
const WD=['2027-03-01','2027-03-02','2027-03-03','2027-03-04','2027-03-05','2027-03-08','2027-03-09','2027-03-10','2027-03-11','2027-03-12','2027-03-15','2027-02-16'];
const D={};WD.forEach(k=>D[k]=day(k,66000));
async function page(set){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await fr(ctx);await ctx.route(/nominatim|gsi|tile|open-meteo|cyberjapan|generativelanguage/,r=>r.abort());
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.clock.install({time:new Date(2027,2,16,10,0)});
  await p.addInitScript(([sd])=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();localStorage.setItem('taxi-nippo-v1',JSON.stringify(sd))},[D]);
  await p.goto(APP);await p.waitForTimeout(900);
  await p.evaluate(st=>{settings=cleanSettings(Object.assign({},settings,st));saveSettings();render()},set);await p.waitForTimeout(200);return p}
const gm=async(p,ym)=>{await p.evaluate(()=>{location.hash='#month';route()});await p.waitForTimeout(250);await p.evaluate(ym=>{curMonth=ym;renderMonth()},ym);await p.waitForTimeout(300)};
const wage=(p,ym)=>p.evaluate(ym=>{const ks=payDays(ym);let s=0;ks.forEach(k=>s+=totals(days[k].trips).sum);return wageOf(s,ks.length,ks,ym)},ym);

console.log('1. 固定給と歩合給（平日12乗務・税抜720,000円）');
let p=await page({coPreset:'daiwa',dwGuar:'none',dwFixed:209646,dwCut:'m'});
let W=await wage(p,'2027-03');
ok(W.fix===174000&&W.cut===432000&&W.comm===167040&&W.wage===341040,'試採用: 174,000 ＋（720,000 − 432,000）× 58% ＝ 341,040円 '+JSON.stringify([W.fix,W.cut,W.comm,W.wage]));
ok(await p.evaluate(()=>settings.dwFixed===undefined&&settings.dwCut===undefined),'前の版の「固定給」の手入力・「月405,000円」は使わない');
await p.evaluate(()=>{settings=cleanSettings(Object.assign({},settings,{dwKind:'hon',dwHonFrom:''}));render()});
W=await wage(p,'2027-03');
ok(W.fix===180000&&W.comm===172800&&W.wage===352800,'本採用: 180,000 ＋ 288,000 × 60% ＝ 352,800円 '+W.wage);
await p.evaluate(()=>{settings=cleanSettings(Object.assign({},settings,{dwKind:'hon',dwHonFrom:'2027-04'}));render()});
W=await wage(p,'2027-03');ok(W.fix===174000&&W.rate===58,'本採用になる前の月は、固定給も歩合率も試採用のまま');

console.log('2. 公出（公休出勤）');
await p.evaluate(()=>{settings=cleanSettings(Object.assign({},settings,{dwKind:'shi',dwHonFrom:''}));days['2027-03-07']={type:'day',date:'2027-03-07',startTime:'07:00',endTime:'02:00',breaks:[],trips:[{id:'k1',t:'09:00',fare:66000,pay:'cash',ts:1}],kou:1};saveLocal();render()});
W=await wage(p,'2027-03');
ok(W.kn===1&&W.cut===432000&&W.base===720000&&W.kou===36900&&W.wage===341040+36900,'公出の日は足切りに入れず、税抜60,000円 × 61.5% ＝ 36,900円を足す '+JSON.stringify([W.kn,W.cut,W.base,W.kou,W.wage]));
await gm(p,'2027-03');
let t=await p.textContent('#mm-wage');
ok(/公出 36,900円/.test(t)&&/公出1回の税抜営収 60,000円 × 61.5%/.test(t)&&/労働条件通知書/.test(t),'月集計に公出の額と計算: '+t.slice(0,90));
console.log('3. 日報の「乗務情報」で公出を選ぶ');
await p.evaluate(()=>{cur='2027-03-16';days[cur]={type:'day',date:cur,startTime:'07:00',breaks:[],trips:[{id:'z',t:'08:00',fare:3000,pay:'cash',ts:1}]};saveLocal();location.hash='#day';route();renderDay();document.getElementById('meta').open=true});await p.waitForTimeout(300);
ok(await p.locator('#kou-w').isVisible(),'大和自動車交通のときは「この日の乗務」が出る');
await p.locator('#kouchips [data-kou="1"]').click();await p.waitForTimeout(300);
ok(await p.evaluate(()=>days['2027-03-16'].kou===1),'押すと公出になる');
await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(1200);
ok(await p.evaluate(()=>days['2027-03-16']&&days['2027-03-16'].kou===1),'開き直しても公出のまま（保存される）');
await p.evaluate(()=>{cur='2027-03-16';location.hash='#day';route();renderDay();document.getElementById('meta').open=true});await p.waitForTimeout(300);
ok(/公出/.test(await p.textContent('#meta-sum'))&&await p.getAttribute('#kouchips [data-kou="1"]','aria-pressed')==='true','見出しにも「公出」');
ok(await p.evaluate(()=>JSON.parse(backupText()).days['2027-03-16'].kou===1&&cleanDay('x',{trips:[],kou:'yes'}).kou===undefined),'バックアップに入り、おかしな値は外す');
await p.locator('#kouchips [data-kou="0"]').click();await p.waitForTimeout(200);
ok(await p.evaluate(()=>days['2027-03-16'].kou===undefined),'「所定の乗務」に戻せる');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('4. 日勤は足切りが半分');
p=await page({coPreset:'daiwa',dwGuar:'none',work:'day'});
W=await wage(p,'2027-03');
ok(W.cut===216000&&W.comm===Math.round((720000-216000)*0.58),'平日12乗務の足切り 216,000円 '+W.cut);
await gm(p,'2027-03');
ok(/平日12×18,000/.test(await p.textContent('#mm-wage')),'足切りの内訳も半分の額');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('5. 15日締め（1月は14日・2月は13日）');
p=await page({coPreset:'daiwa',closeDay:20});
const r=await p.evaluate(()=>({c:settings.closeDay,j:periodOf('2027-01'),f:periodOf('2027-02'),m:periodOf('2027-03'),d:periodOf('2026-12'),
  m1:monthOf('2027-01-14'),m2:monthOf('2027-01-15'),m3:monthOf('2027-02-13'),m4:monthOf('2027-02-14'),m5:monthOf('2026-12-15'),m6:monthOf('2026-12-16')}));
ok(r.c===15,'大和自動車交通を選ぶと締め日は15日（前の設定の20日は使わない）');
ok(r.d.join()==='2026-11-16,2026-12-15'&&r.j.join()==='2026-12-16,2027-01-14'&&r.f.join()==='2027-01-15,2027-02-13'&&r.m.join()==='2027-02-14,2027-03-15','12月分 11/16〜12/15、1月分 12/16〜1/14、2月分 1/15〜2/13、3月分 2/14〜3/15: '+JSON.stringify([r.d,r.j,r.f,r.m]));
ok(r.m1==='2027-01'&&r.m2==='2027-02'&&r.m3==='2027-02'&&r.m4==='2027-03'&&r.m5==='2026-12'&&r.m6==='2027-01','どの日がどの月分か');
await gm(p,'2027-02');
ok(/2027年2月分/.test(await p.textContent('#mlabel'))&&/1\/15〜2\/13/.test(await p.textContent('#mlabel')),'月集計の見出し: '+(await p.textContent('#mlabel')));
await p.evaluate(()=>{location.hash='#set';route()});await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.getElementById('s-close').disabled&&document.getElementById('s-close').value==='15'),'設定の締め日は15日で変えられない');
ok(await p.evaluate(()=>!document.getElementById('dwcut')&&!document.getElementById('s-dwfix')),'「足切りの額」「固定給」の欄はない');
await p.locator('#cochips [data-co=""]').click();await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.getElementById('s-close').disabled&&settings.closeDay===15),'「自分で入れる」に戻すと締め日を選べる（15日のまま）');
await p.evaluate(()=>{location.hash='#day';route();cur='2027-03-16';renderDay();document.getElementById('meta').open=true});await p.waitForTimeout(200);
ok(await p.locator('#kou-w').isHidden(),'自分で入れるときは「この日の乗務」を出さない');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('6. 給与保証は公出も入れた額と比べる');
p=await page({coPreset:'daiwa',dwGuar:'tok',dwGStart:'2027-01'});
W=await wage(p,'2027-03');
ok(W.g&&W.g.amt===350000&&W.wage===350000&&W.calc===341040,'保証額 350,000円のほうが高い');
ok(W.need===Math.ceil(432000+(350000-174000)/0.58-720000),'保証額を上回るまでの税抜営収 '+W.need);
await p.evaluate(()=>{days['2027-03-07']={type:'day',date:'2027-03-07',startTime:'07:00',endTime:'02:00',breaks:[],trips:[{id:'k1',t:'09:00',fare:66000,pay:'cash',ts:1}],kou:1};render()});
W=await wage(p,'2027-03');ok(W.calc===377940&&W.wage===377940,'公出を足すと保証額を上回る '+W.wage);
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
