// 帰路高速アプリ（kosoku/）: 数字キー、声の読み取り、同じ日の上書き確認、精算済み、写真、首都高の目安、バックアップ、
// Claude版で電波がないときの一時保存（にせの db で確かめる）、狭い画面
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'kosoku/index.html');
async function page(w,init){const ctx=await b.newContext({viewport:{width:w||390,height:844},hasTouch:true,isMobile:true});await fr(ctx);
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.clock.install({time:new Date(2026,11,5,9,30)});
  await p.addInitScript(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear()});
  if(init)await p.addInitScript(init);
  await p.goto(APP);await p.waitForTimeout(500);return p}
const keys=async(p,s)=>{await p.waitForTimeout(300);for(const ch of s)await p.locator('#keys [data-k="'+(ch==='+'?'plus':ch)+'"]').click()};
const txt=(p,s)=>p.textContent(s);
/* 数字キーは、開いてすぐ（0.25秒）の押し間違いを受け付けないので、少し待ってから消す */
const clr=async p=>{await p.waitForTimeout(300);await p.locator('#keys [data-k="clr"]').click()};

console.log('1. 数字キーで入れる・上限と首都高の目安');
let p=await page();
ok(await p.inputValue('#f-date')==='2026-12-04','正午前に開くと、出番の日は前の日');
await p.locator('#f-sales').click();ok(await p.locator('#pad').isVisible(),'営収を押すと大きな数字キーが出る');
ok(await p.locator('#k-plus').isDisabled(),'営収では「＋」は押せない');
await keys(p,'66000');ok(await p.inputValue('#f-sales')==='66,000','66,000 と入る');
await p.locator('#k-ok').click();ok(await p.locator('#f-toll').evaluate(e=>e.classList.contains('on')),'「次へ」で高速代へ');
await keys(p,'930+390');ok(await p.inputValue('#f-toll')==='930+390','＋で2区間を足せる');
await p.locator('#k-ok').click();ok(await p.locator('#pad').isHidden(),'「確定」で数字キーが閉じる');
ok(/2,400/.test(await txt(p,'#o-cap'))&&/1,320円/.test(await txt(p,'#o-co'))&&/^0円/.test(await txt(p,'#o-me')),'上限2,400円、会社負担1,320円、自己負担0円');
ok(/どこまで乗っても全額会社負担/.test(await txt(p,'#o-shuto')),'上限が2,130円以上なら首都高はどこまでも');
ok(await p.evaluate(()=>[KK.shutoToll(0),KK.shutoToll(10),KK.shutoToll(55),KK.shutoToll(80),KK.shutoKm(1000),KK.shutoKm(200),KK.capOf(62300)].join())==='300,520,2130,2130,23.5,0,2400','首都高の料金の式（300円〜2,130円）と、1,000円なら23.5kmまで');
await p.locator('#f-sales').click();await keys(p,'');await clr(p);await keys(p,'27500');await p.locator('#k-ok').click();await p.locator('#k-ok').click();
ok(/約23\.5km/.test(await txt(p,'#o-shuto'))||/約2\d\.\dkm/.test(await txt(p,'#o-shuto')),'営収27,500円（上限900円）で首都高の距離の目安: '+(await txt(p,'#o-shuto')));

console.log('2. 記録する・同じ日の確認・精算済み');
await p.locator('#f-sales').click();await clr(p);await keys(p,'66000');await p.locator('#k-ok').click();await clr(p);await keys(p,'2600');await p.locator('#k-ok').click();
await p.fill('#f-memo','錦糸町 → 堤通');await p.locator('#b-save').click();await p.waitForTimeout(200);
ok(/12\/4を記録しました。会社負担 2,400円・自己負担 200円/.test(await txt(p,'#msg')),'記録: '+await txt(p,'#msg'));
ok(/12月分（11\/16〜12\/15）/.test(await txt(p,'#m-title'))&&(await p.locator('#list tr').count())===1,'15日締めの月に並ぶ');
await p.locator('#f-sales').click();await keys(p,'66000');await p.locator('#k-ok').click();await keys(p,'500');await p.locator('#k-ok').click();
await p.locator('#b-save').click();await p.waitForTimeout(150);
ok(await p.locator('#choice').isVisible()&&/はもう記録があります（高速代 2,600円）/.test(await txt(p,'#choice-t')),'同じ日をもう一度記録すると、足すか置き換えるか聞く');
await p.locator('#c-add').click();await p.waitForTimeout(200);
let r=await p.evaluate(()=>KK.recsNow());ok(r.length===1&&r[0].toll===3100,'「足す」で高速代が合計 3,100円 '+JSON.stringify(r.map(x=>x.toll)));
ok(/自己負担の合計/.test(await txt(p,'.figs'))&&/700円/.test(await txt(p,'#s-me'))&&/2,400円/.test(await txt(p,'#s-wait')),'自己負担700円、まだ精算していない会社負担2,400円');
await p.locator('#list tr').first().click();await p.waitForTimeout(150);
ok(await p.inputValue('#f-toll')==='3100'&&await p.locator('#b-del').isVisible(),'行を押すと直せる');
await p.check('#f-paid');await p.locator('#b-save').click();await p.waitForTimeout(200);
ok((await p.evaluate(()=>KK.recsNow()))[0].paid===true&&/精算済み/.test(await txt(p,'#list'))&&/^0円/.test(await txt(p,'#s-wait')),'精算済みにすると、未精算の合計が0円');
ok(await p.locator('#choice').isHidden(),'直すときは、同じ日の確認は出ない');

console.log('3. 声の読み取り');
const v=await p.evaluate(()=>{const t=new Date(2026,11,5,9,30);return [KK.parseSpeech('営収6万6000円、高速930と390',t),KK.parseSpeech('水揚げ五万二千三百 首都高千三百二十 昨日',t),KK.parseSpeech('税抜6万 高速代800 12月3日',t),KK.parseSpeech('66000 1320',t)]});
ok(v[0].sales===66000&&v[0].toll===1320,'「営収6万6000、高速930と390」→ 66,000・1,320');
ok(v[1].sales===52300&&v[1].toll===1320&&v[1].date==='2026-12-04','漢数字と「昨日」');
ok(v[2].sales===60000&&v[2].incl===false&&v[2].toll===800&&v[2].date==='2026-12-03','「税抜」と「12月3日」');
ok(v[3].sales===66000&&v[3].toll===1320,'言葉がなくても大きいほうを営収に');
await p.locator('#b-voice').click();await p.waitForTimeout(200);
ok(await p.locator('#vs').isVisible(),'「話して入れる」で聞く画面が開く');
if(await p.locator('#vs-type').isVisible()){await p.fill('#vs-in','営収5万5000 高速1100');await p.locator('#vs-read').click()}
else{await p.evaluate(()=>{})}
if(await p.locator('#vs-type').isVisible()){
  ok(/55,000円/.test(await txt(p,'#vs-res'))&&/1,100円/.test(await txt(p,'#vs-res')),'キーボードのマイクで話した文を読み取る');
  await p.locator('#vs-ok').click();ok(await p.inputValue('#f-sales')==='55,000'&&await p.inputValue('#f-toll')==='1100','「これで入れる」で欄に入る');
}else{await p.locator('#vs-no').click();ok(true,'（このブラウザは音声認識あり。読み取りは上で確かめた）')}

console.log('4. 写真');
await p.locator('#b-cancel').isVisible()&&await p.locator('#b-cancel').click();
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP8z4APMOGVHbIKAEMjARBhG5qhAAAAAElFTkSuQmCC','base64');
await p.fill('#f-date','2026-12-02');await p.locator('#f-sales').click();await clr(p);await keys(p,'70000');await p.locator('#k-ok').click();await clr(p);await keys(p,'1950');await p.locator('#k-ok').click();
await p.setInputFiles('#f-photo',{name:'r.png',mimeType:'image/png',buffer:png});await p.waitForTimeout(600);
ok(await p.locator('#photos .ph img').count()===1,'写真を付けると小さく出る '+(await p.evaluate(()=>window.__phErr||'')));
await p.locator('#b-save').click();await p.waitForTimeout(300);
r=await p.evaluate(()=>KK.recsNow().find(x=>x.id==='2026-12-02'));ok(r&&r.photos&&r.photos.length===1,'記録に写真が付く');
ok(/写真1/.test(await txt(p,'#list')),'一覧に「写真1」');
await p.reload();await p.waitForTimeout(600);
await p.locator('#list tr',{hasText:'12/2'}).click();await p.waitForTimeout(500);
ok(await p.locator('#photos .ph img').evaluate(i=>i.complete&&i.naturalWidth>0),'開き直しても写真が見られる（端末に保存）');
await p.locator('#photos .ph img').click();ok(await p.locator('#pv').isVisible(),'押すと大きく見られる');await p.locator('#pv-close').click();

console.log('5. バックアップと移し替え');
const bk=await p.evaluate(()=>KK.backupText());ok(JSON.parse(bk).records.length===2&&!/photos/.test(bk),'記録を文字にできる（写真は入らない）');
await p.evaluate(()=>{localStorage.clear()});await p.reload();await p.waitForTimeout(500);
ok((await p.evaluate(()=>KK.recsNow().length))===0,'消えた状態から');
await p.locator('details.bk summary').click();await p.fill('#bk-text',bk);await p.locator('#bk-in').click();await p.waitForTimeout(300);
ok((await p.evaluate(()=>KK.recsNow().length))===2&&/2件の記録を戻しました/.test(await txt(p,'#msg')),'貼り付けて戻せる');
await p.fill('#bk-text','でたらめ');await p.locator('#bk-in').click();ok(/記録の形になっていません/.test(await txt(p,'#msg')),'形の違う文字は戻さない');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('6. Claude版：電波がないときは端末に残して、戻ったら送る');
p=await page(390,()=>{
  const store={},subs=[];window.__net={up:false,store};
  const snap=()=>({docs:Object.entries(store).map(([id,d])=>({id,exists:true,data:()=>d})),metadata:{fromCache:false}});
  const col={doc:id=>({set:b=>window.__net.up?(store[id]=b,subs.forEach(f=>f(snap())),Promise.resolve()):new Promise(()=>{}),delete:()=>window.__net.up?(delete store[id],subs.forEach(f=>f(snap())),Promise.resolve()):new Promise(()=>{})}),
    onSnapshot:(f)=>{subs.push(f);setTimeout(()=>f(snap()),50);return ()=>{}}};
  window.claude={use:n=>Promise.resolve(n==='db'?{collection:()=>col}:null)};
});
await p.waitForTimeout(400);
await p.locator('#f-sales').click();await keys(p,'66000');await p.locator('#k-ok').click();await keys(p,'800');await p.locator('#k-ok').click();
await p.locator('#b-save').click();
await p.clock.runFor(9000);await p.waitForTimeout(200);
ok(/電波が届かないため、1件/.test(await txt(p,'#status'))&&/未送信/.test(await txt(p,'#list')),'送れなかった記録は端末に残り、一覧に「未送信」');
ok(Object.keys(await p.evaluate(()=>JSON.parse(localStorage.getItem('kiro-kosoku-pending-v1')))).length===1,'端末に保存されている');
await p.evaluate(()=>{window.__net.up=true;window.dispatchEvent(new Event('online'))});await p.waitForTimeout(300);
ok(await p.evaluate(()=>Object.keys(window.__net.store).length===1&&Object.keys(KK.pending()).length===0),'電波が戻ると送られる');
ok(/Claudeに保存/.test(await txt(p,'#status'))&&!/未送信/.test(await txt(p,'#list')),'表示も戻る');
ok(/ホーム画面から1回で開ける版/.test(await txt(p,'#tip')),'Claude版には、ホーム画面版の案内');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('7. 開いたまま日が変わる・2つのタブ');
p=await page();{const D=()=>p.inputValue('#f-date'),d0=await D();await p.clock.setSystemTime(new Date(2026,11,20,15));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));ok(d0==='2026-12-04'&&await D()==='2026-12-20','日付が今日の出番に合う（'+d0+' → '+await D()+'）');
await p.fill('#f-memo','途中');await p.clock.setSystemTime(new Date(2026,11,22,15));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));ok(await D()==='2026-12-20','入れかけのときは、日付を変えない')}
await p.evaluate(()=>{localStorage.setItem('kiro-kosoku-v1',JSON.stringify([{id:'other',date:'2026-12-20',sales:50000,incl:true,toll:500}]))});await p.evaluate(()=>dispatchEvent(new StorageEvent('storage',{key:'kiro-kosoku-v1'})));ok(await p.evaluate(()=>KK.recsNow().some(r=>r.id==='other')),'ほかのタブで書いた記録も出る');ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

p=await page(390,()=>{const store={},subs=[];window.__net={up:true,store};const wrap=s=>({docs:Object.entries(s).map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))})),metadata:{fromCache:false}}),copy=()=>JSON.parse(JSON.stringify(store)),fire=()=>{const s=copy();setTimeout(()=>subs.forEach(f=>f(wrap(s))),700)};
  const col={doc:id=>({set:b=>new Promise(r=>setTimeout(()=>{store[id]=JSON.parse(JSON.stringify(b));fire();r()},20)),delete:()=>new Promise(r=>setTimeout(()=>{delete store[id];fire();r()},20))}),onSnapshot:f=>{subs.push(f);setTimeout(()=>f(wrap(copy())),30);return ()=>{}}};
  window.claude={use:n=>Promise.resolve(n==='db'?{collection:()=>col}:null)}});
{const rec=(t,s)=>({id:'2026-12-04',date:'2026-12-04',sales:s,incl:true,toll:t,memo:'',paid:false,photos:[],ts:Date.now(),v:'t'});await p.evaluate(r=>{KK.put(r)},rec(500,50000));await p.waitForTimeout(5);await p.evaluate(r=>{KK.put(r)},rec(900,60000));const seen=[];for(let i=0;i<9;i++){await p.waitForTimeout(150);seen.push(await p.evaluate(()=>KK.recsNow().map(r=>r.toll).join()))}
ok(seen.every(v=>v==='900')&&await p.evaluate(()=>window.__net.store['2026-12-04'].toll)===900,'Claude版：送っているあいだに直した分も残り、遅れた知らせで前に戻らない '+seen.join(' '))}ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('8. 狭い画面');
for(const w of [320,375]){p=await page(w);await p.locator('#f-sales').click();
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+'px で横にはみ出さない');
  ok(await p.evaluate(()=>{const k=document.querySelector('#keys [data-k="7"]').getBoundingClientRect();return k.height>=56&&k.bottom<=innerHeight}),w+'px で数字キーが大きく、画面に収まる');
  await p.context().close()}
await b.close()})();
