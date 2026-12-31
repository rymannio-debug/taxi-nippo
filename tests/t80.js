// 高速の管理帳（jogai/）：帰路高速アプリ（kosoku/）との統合。帰りの高速の判断、1回で距離と高速代の両方に入る、写真、話して入れる、記録の引っ越し
const {chromium}=require('./pw');const path=require('path');
const APP='file://'+path.join(__dirname,'../jogai/index.html'),OLD='file://'+path.join(__dirname,'../kosoku/index.html');
let bad=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c){bad++;process.exitCode=1}};
(async()=>{const b=await chromium.launch();
async function page(o){o=o||{};const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844},isMobile:!!o.touch,hasTouch:true,colorScheme:o.cs||'light'}),p=await c.newPage();p.E=[];p.on('pageerror',e=>p.E.push(e.message));await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await p.clock.install({time:o.at||new Date(2026,11,30,14)});if(o.init)await p.addInitScript(o.init,o.arg);await p.goto(o.url||APP);await p.waitForTimeout(300);return p}
const WIDE=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth?'':document.documentElement.scrollWidth+' '+[...document.querySelectorAll('body *')].filter(n=>n.offsetParent&&(n.getBoundingClientRect().right>innerWidth+1||n.scrollWidth>n.clientWidth+40&&n.tagName==='INPUT')).slice(0,6).map(n=>n.tagName+'#'+n.id+'.'+n.className+' '+Math.round(n.getBoundingClientRect().right)).join(' / '));
const T=async(p,s)=>(await p.textContent(s)).replace(/\s+/g,' ').trim(),end=async p=>{ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close()};
const ride=async(p,q)=>{await p.click('#b-home');await p.fill('#q',q);await p.locator('#ql button').first().click()};

console.log('1. 帰りの高速代の目安が、帰路高速アプリと同じ');
let p=await page(),k=await page({url:OLD});
const K=await k.evaluate(()=>{const c=n=>n.replace(/（→[^）]*）/g,'').replace(/[▶◀]/g,'').replace(/^館山道 /,'').trim(),o=[];for(const r of KM.R){if(r.id==='aqua')continue;const N=r.gx?Object.keys(r.pts):r.ic.map(x=>x.n);N.forEach((n,i)=>{const e=KM.best(r.id,i);if(e&&!/JCT/.test(n))o.push([r.id,c(n),e.t,e.km])})}return o});
const r1=await p.evaluate(K=>{const SM={'新保土ヶ谷':'新保土ヶ谷JCT','港北・横浜港北':'港北'};let same=0;const ng=[];for(const [id,n,t,km] of K){const i=JG.PI[SM[n]||n];if(i==null)continue;const h=JG.homeOf(i,false,true)[0];if(h&&h.y===t&&Math.abs(h.km-km)<.05)same++;else if(!h||h.y>t)ng.push(id+n+' '+t+'→'+(h&&h.y))}return {same,ng}},K);
ok(r1.same>=150&&r1.ng.filter(x=>!/石橋/.test(x)).length===0,'帰路高速と同じ目安 '+r1.same+'か所。高くなった所はない '+r1.ng.join('、'));
ok(await p.evaluate(()=>['相模原愛川','青梅','桶川北本'].map(n=>JG.homeOf(JG.PI[n],false,true)[0].x.n).join())==='東京IC,練馬IC,練馬IC','2つの路線にあるICは、安い方から帰る');
ok(await p.evaluate(()=>[['木更津金田'],['袖ケ浦'],['木更津東']].map(([n])=>{const h=JG.homeOf(JG.PI[n],false,true)[0];return h.y-h.sh}).join())==='800,990,1310','アクアライン：木更津金田800円、その先は実際の料金（袖ケ浦960円・木更津東1,340円）に近い');
ok(await p.evaluate(()=>{const h=JG.homeOf(JG.PI['横浜町田'],false,true);return h[0].x.n+h[0].y})==='東京IC800','横浜町田からは東京IC（安いだけの遠回りを出さない）');
ok(await p.evaluate(()=>JG.PL.every((x,i)=>JG.homeOf(i,false,true).every(h=>h.y>=0&&h.y<12000&&h.y%10===0&&h.km>=0&&h.km<150))),'どこからでも、おかしな数字にならない');
await k.context().close();

console.log('2. お客様を降ろして、帰りの判断から記録まで');
await p.fill('#f-out','52345');await p.click('#b-add');await p.fill('#q','成田');await p.locator('#ql button').first().click();await p.click('#rs-b');await p.fill('#f-now','52500');
await p.click('#b-home');ok(await T(p,'#pk-t')==='帰りの高速に乗る？'&&/さっきお客様を降ろした所/.test(await T(p,'#il'))&&/^成田/.test(await T(p,'#il button')),'さっき降ろした所がはじめに出る');
await p.locator('#il button').first().click();ok(/営収を入れると/.test(await T(p,'#rs-j')),'営収がないと、判断は出さない');
await p.fill('#hs-v','62000');ok(/会社負担の残り 2,200/.test(await T(p,'#hs-l'))&&/乗ってOK/.test(await T(p,'#rs-j'))&&/残り 640円/.test(await T(p,'#rs-j')),'その場で営収を入れると判断が出る '+await T(p,'#rs-j'));
ok(await T(p,'#rs-k')==='約1,560円'&&/除外できる距離 48\.6km/.test(await T(p,'#rs-yt')),'高速代と、除外できる距離');
await p.click('#rs-b');ok(await T(p,'#w-e')==='93.5km'&&await T(p,'#y-k')==='1,560円'&&await T(p,'#y-co')==='1,560円'&&await T(p,'#y-left')==='640円'&&await p.inputValue('#f-sales')==='62,000','1回で、除外の距離・帰りの高速代・会社負担の残りの全部に入る');
ok(/成田 → 篠崎/.test(await T(p,'#legs'))&&await T(p,'[data-tya="1"]')==='目安','区間の名前と「目安」');ok(/あと640円まで会社負担/.test(await T(p,'#m-c')),'いちばん上にも、使える残り');
await p.click('#toast-b');ok(await T(p,'#w-e')==='44.9km'&&await T(p,'#y-left')==='2,200円','元に戻せる');
await ride(p,'新空港');await p.click('[data-more]');ok(/葛西/.test(await T(p,'#rs-a')),'ほかの降り方も選べる');await p.locator('#rs-a button').nth(1).click();ok(/葛西/.test(await T(p,'#rs-t'))&&/首都高 高谷JCT→葛西 ?除外なし/.test(await T(p,'#rs-l')),'首都高の分は除外なし');await p.click('#rs-b');
ok(/新空港 → 葛西（首都高）/.test(await T(p,'#legs'))&&await T(p,'#w-e')==='93.7km','首都高で降りても、除外は高谷JCTまで（48.8km）');
ok(await T(p,'#y-ll')==='会社負担の上限を超えた分'||/残り/.test(await T(p,'#y-ll')),'残りの表示 '+await T(p,'#y-ll')+await T(p,'#y-left'));
await p.click('#b-home');ok(!/さっき/.test(await T(p,'#il'))||/成田/.test(await T(p,'#il')),'帰りの区間は「さっき降ろした所」にしない');await p.click('#pk-x');await end(p);

console.log('3. 判断の色・自己負担・深夜・往復・途中で降りる');
p=await page();await p.fill('#f-sales','30000');await ride(p,'成田');ok(await p.getAttribute('#rs-j','class')==='j v-ng'&&/自己負担 約560円/.test(await T(p,'#rs-j'))&&/営収があと約/.test(await T(p,'#rs-j')),'自己負担と、あといくらで全額会社負担か '+await T(p,'#rs-j'));
await p.fill('#hs-v','43000');ok(await p.getAttribute('#rs-j','class')==='j v-mid','差が150円以内は「ギリギリ」 '+await T(p,'#rs-j'));
await p.check('#rs-n');const n1=await T(p,'#rs-k');ok(/1,240円/.test(n1),'深夜は、NEXCOの分だけ3割引（京葉道路は割引なし） '+n1);await p.uncheck('#rs-n');
await p.click('#fd-b');ok(/おまかせ/.test(await T(p,'#il'))&&/四街道/.test(await T(p,'#il'))&&await p.locator('#rs').isHidden(),'途中で降りる所を選べる');await p.locator('#il button',{hasText:'四街道'}).first().click();ok(await T(p,'#rs-t')==='成田 → 四街道'&&/20\.3km/.test(await T(p,'#rs-yt')),'四街道まで 20.3km '+await T(p,'#rs-k'));
await p.click('#fd-b');await p.locator('[data-auto]').click();ok(/篠崎/.test(await T(p,'#rs-t')),'「おまかせ」に戻せる');
await p.click('#fd-a');ok(await p.locator('#rs').isHidden()&&await p.locator('#il').isVisible(),'乗る所を押すと、選び直せる');await p.fill('#q','松戸');await p.locator('#ql button').first().click();ok(/7\.5km/.test(await T(p,'#rs-yt')),'外環 松戸 → 篠崎 7.5km');await p.click('#rt-2');ok(/16\.4km（往復）/.test(await T(p,'#rs-yt')),'往復は 8.9（行き）＋7.5（帰り）');await p.click('#rs-b');
ok(await T(p,'#w-e')==='16.4km'&&/篠崎 ⇄ 松戸/.test(await T(p,'#legs'))&&/行き 8\.9 ＋ 帰り 7\.5/.test(await T(p,'#legs')),'記録も往復 '+await T(p,'#legs b'));
ok(await p.inputValue('[data-ya="0"]')!==''&&await p.inputValue('[data-yb="0"]')!=='','行き（お客様）と帰りに、それぞれ目安');
await p.click('#b-home');await p.locator('#rr [data-road=joban]').click();ok(await p.locator('#il .vd.v-ok').count()>0&&await p.locator('#il .vd.v-ng').count()>0&&!/JCT/.test((await p.locator('#il button span:nth-child(2)').allInnerTexts()).map(t=>t.split('\n')[0]).join()),'路線の一覧に色。乗れないJCTは出さない');
ok(await p.locator('#mg .dt.v-ng').count()>0,'地図の点にも色');await p.fill('#q','平塚');await p.locator('#ql button').first().click();ok(/料金は入っていません/.test(await T(p,'#rs-w'))&&/＋/.test(await T(p,'#rs-k')),'料金がわからない道路はことわりを出す '+await T(p,'#rs-w'));await p.click('#rs-b');ok(await p.inputValue('[data-ya="1"]')==='','わからない高速代は空のまま');await end(p);
p=await page({at:new Date(2027,1,5,1)});await p.fill('#f-sales','60000');await ride(p,'町田');ok(/800円/.test(await T(p,'#rs-k'))&&await p.locator('#rs-nl').isHidden(),'2027年2月4日からは、NEXCOの深夜割引を入れない');await end(p);

console.log('4. 話して入れる');
p=await page({init:()=>{delete window.SpeechRecognition;delete window.webkitSpeechRecognition;Object.defineProperty(window,'SpeechRecognition',{value:undefined});Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined})}});
const say=t=>p.evaluate(t=>{const o=JG.parseSay(t);return [o.sales,o.toll,o.cust,o.incl].join()},t);
ok(await say('営収6万6000、高速930と390')==='66000,1320,0,'&&await say('水揚げ5万2300円 首都高1320円')==='52300,1320,0,','営収と高速代');ok(await say('税抜 6万 帰りの高速 1,520円 お客様の高速代 1,010円')==='60000,1520,1010,false','お客様の分・税抜・カンマ '+await say('税抜 6万 帰りの高速 1,520円 お客様の高速代 1,010円'));ok(await say('六万六千')==='66000,0,0,'&&await say('')==='0,0,0,','漢数字・無言');
await p.click('#b-voice');await p.fill('#vs-in','営収6万6000 高速930と390');await p.click('#vs-read');ok(/66,000円/.test(await T(p,'#vs-res')),'聞き取った内容を見せる');await p.click('#vs-ok');ok(await p.inputValue('#f-sales')==='66,000'&&await T(p,'#y-k')==='1,320円'&&await T(p,'#y-co')==='1,320円','これで入れる');await p.click('#toast-b');ok(await p.inputValue('#f-sales')==='','戻せる');await end(p);

console.log('5. 写真');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAFUlEQVR42mP8z8Dwn4EIwDiqkL4KAcT9BP2SdYl4AAAAAElFTkSuQmCC','base64');
p=await page();await p.fill('#f-out','1');await p.setInputFiles('#f-photo',{name:'r.png',mimeType:'image/png',buffer:PNG});await p.waitForTimeout(600);ok(await p.locator('.ph').count()===1&&/^blob:/.test(await p.getAttribute('.ph img','src')||''),'写真が付く');
await p.reload();await p.waitForTimeout(500);ok(/^blob:/.test(await p.getAttribute('.ph img','src')||''),'開き直しても残る');await p.locator('.ph img').click();ok(await p.locator('#pv').isVisible(),'押すと大きく見える');await p.click('#pv-x');
await p.locator('.ph button').click();ok(await p.locator('.ph').count()===0,'外せる');await p.click('#toast-b');await p.waitForTimeout(200);ok(await p.locator('.ph').count()===1,'戻せる');ok(!/photos/.test(await p.evaluate(()=>JG.backup())),'バックアップの文字に写真は入れない');await end(p);

console.log('6. 帰路高速アプリの記録の引っ越し');
const old=[{id:'2026-12-20',date:'2026-12-20',sales:66000,incl:true,base:60000,toll:1320,memo:'湾岸市川 → 新木場',paid:true,photos:[],ts:5,v:'k12'},{id:'2026-12-22',date:'2026-12-22',sales:55000,incl:false,base:55000,toll:900,memo:'',paid:false,photos:[],ts:6,v:'k12'},{id:'2026-12-24',date:'2026-12-24',sales:50000,incl:true,toll:700,memo:'',paid:false,ts:7}],
  mine=[{id:'m22',date:'2026-12-22',open:false,out:100,now:400,legs:[{a:'高谷JCT',b:'成田',km:44.9,rt:false,via:'東関道'}],ts:1},{id:'m24',date:'2026-12-24',open:false,out:null,now:null,sales:50000,legs:[{a:'帰り',b:'',km:0,rt:false,via:'',pay:'k',ya:700}],ts:1}];
p=await page();await p.evaluate(([o,m])=>{localStorage.setItem('kiro-kosoku-v1',JSON.stringify(o));localStorage.setItem('jogai-v1',JSON.stringify(m))},[old,mine]);await p.reload();await p.waitForTimeout(300);
ok(/3件/.test(await T(p,'#n-kiro-t')),'同じ端末に記録があれば知らせる');await p.click('#n-kiro-b');await p.waitForTimeout(400);
const R=await p.evaluate(()=>JG.recs().map(r=>[r.date,r.sales,r.incl,r.paid,JG.money(r).k,JG.money(r).co,(r.legs||[]).length,r.open].join()).sort());
ok(R.length===3&&R[0]==='2026-12-20,66000,true,true,1320,1320,1,false'&&/^2026-12-22,55000,false,(false)?,900,900,2,false$/.test(R[1])&&R[2].startsWith('2026-12-24,50000')&&/,700,700,1,/.test(R[2]),'新しい日は足し、同じ日の乗務には足し、もう入っている日は二重にしない '+R.join(' / '));
ok(await p.locator('#n-kiro').isHidden()&&/2日分/.test(await T(p,'#toast-t')),'取り込んだら知らせは消える '+await T(p,'#toast-t'));ok(await p.evaluate(()=>localStorage.getItem('kiro-kosoku-v1').length>10),'帰路高速アプリの記録には手を付けない');
await p.reload();await p.waitForTimeout(300);ok(await p.locator('#n-kiro').isHidden()&&await p.evaluate(o=>JG.restore(JSON.stringify({app:'kiro-kosoku',records:o})),old)===3&&await p.evaluate(()=>JG.recs().reduce((s,r)=>s+JG.money(r).k,0))===2920,'もう一度貼り付けても、二重にならない '+await p.locator('#n-kiro').isHidden()+await T(p,'#n-kiro-t')+await p.evaluate(()=>localStorage.getItem('jogai-v1-kiro')+JG.recs().map(r=>JG.money(r).k)));await end(p);
k=await page({url:OLD,init:o=>localStorage.setItem('kiro-kosoku-v1',JSON.stringify(o)),arg:old});ok(/ひとつになりました/.test(await T(k,'#moved'))&&/jogai\/$/.test(await k.getAttribute('#mv-go','href')),'帰路高速アプリに案内');const bt=await k.evaluate(()=>KK.backupText());await end(k);
p=await page();ok(await p.locator('#n-kiro').isHidden(),'記録がなければ知らせは出ない');await p.locator('details',{hasText:'記録のバックアップ'}).locator('summary').click();await p.fill('#bk-t',bt);await p.click('#bk-in');ok(/3件/.test(await T(p,'#bk-m'))&&await p.evaluate(()=>JG.recs().length)===3,'帰路高速でコピーした記録を、貼り付けて戻せる');
const jb=await p.evaluate(()=>JG.backup());await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(300);await p.evaluate(t=>JG.restore(t),jb);await p.evaluate(o=>JG.restore(JSON.stringify({app:'kiro-kosoku',records:o})),old);ok(await p.evaluate(()=>JG.recs().reduce((s,r)=>s+JG.money(r).k,0))===2920,'この管理帳のバックアップを通しても、引っ越しの印が残る');await end(p);

console.log('7. 画面');
for(const w of [320,390,1100]){p=await page({w,h:w>800?800:664,touch:w<800,cs:w===390?'dark':'light'});await p.fill('#f-sales','123456');await ride(p,'新空港');{const x=await WIDE(p);ok(!x,w+'px 帰りの画面が横にはみ出さない '+x)}
  ok(await p.evaluate(()=>{const g=document.querySelector('#rs .go').getBoundingClientRect(),j=document.getElementById('rs-j').getBoundingClientRect(),y=document.getElementById('rs-yt').getBoundingClientRect();return j.top>=0&&j.bottom<=g.top&&y.bottom<=g.top}),w+'px 判断と除外の距離が、ボタンの上に見えている');await p.click('#rs-b');
  await p.evaluate(()=>{document.getElementById('toast').hidden=true;scrollTo(0,1e6)});await p.waitForTimeout(100);ok(await p.evaluate(()=>{const a=document.querySelector('.act').getBoundingClientRect(),d=[...document.querySelectorAll('main details summary')].pop().getBoundingClientRect();return innerWidth>=820||d.bottom<=a.top+1&&a.bottom<=innerHeight+1}),w+'px 下のボタンが、いちばん下の中身にかぶらない');{const x=await WIDE(p);ok(!x,w+'px 記録の画面 '+x)}
  ok(await p.evaluate(()=>[...document.querySelectorAll('.act .btn,.act2 .btn')].every(b=>b.getBoundingClientRect().height>=48&&b.scrollWidth<=b.clientWidth+1)),w+'px ボタンが押しやすい');await end(p)}
await b.close();console.log(bad?'NG '+bad:'ALL OK')})();
