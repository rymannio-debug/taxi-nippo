// 高速の管理帳（jogai/）：カメラで取り込む。AIの返事はまねたもの（写真の読み取りの正しさは確かめられない。返事をどう確かめ、どう記録に入れるか）
const {chromium}=require('./pw');const path=require('path');
const APP='file://'+path.join(__dirname,'../jogai/index.html');
let bad=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c){bad++;process.exitCode=1}};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAFUlEQVR42mP8z8Dwn4EIwDiqkL4KAcT9BP2SdYl4AAAAAElFTkSuQmCC','base64'),IMG={name:'a.png',mimeType:'image/png',buffer:PNG};
(async()=>{const b=await chromium.launch();
/* ai：Geminiの返事。関数なら1回ごとに {status,json|text} を返す */
async function page(o){o=o||{};const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844},hasTouch:true,isMobile:(o.w||390)<700}),p=await c.newPage();p.E=[];p.sent=[];p.on('pageerror',e=>p.E.push(e.message));await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await p.route(/generativelanguage\.googleapis\.com/,async r=>{const q=r.request(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});p.sent.push({url:q.url(),key:q.headers()['x-goog-api-key'],body:q.postData()});let a=typeof p.ai==='function'?p.ai(p.sent.length):p.ai;if(a==='abort')return r.abort();if(a==='hang')return;if(!a||!a.status)a=a&&a.text!=null?{status:200,text:a.text}:{status:200,json:a};
    if(a.status!==200)return r.fulfill({status:a.status,headers:cors,contentType:'application/json',body:JSON.stringify({error:{code:a.status,message:a.msg||'x',status:'E'}})});
    const t=a.text!=null?a.text:JSON.stringify(a.json),h=Math.ceil(t.length/2);return r.fulfill({status:200,headers:Object.assign({'content-type':'text/event-stream'},cors),body:[t.slice(0,h),t.slice(h)].map(x=>'data: '+JSON.stringify({candidates:[{content:{parts:[{text:x}]}}]})+'\n\n').join('')})});
  await p.clock.install({time:o.at||new Date(2026,11,30,14)});if(o.init)await p.addInitScript(o.init,o.arg);await p.goto(APP);if(o.key!==false&&!o.init)await p.evaluate(()=>localStorage.setItem('taxi-nippo-ai-key','AIzaTEST'));await p.waitForTimeout(250);return p}
const T=async(p,s)=>(await p.textContent(s)).replace(/\s+/g,' ').trim(),end=async p=>{ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close()};
const shot=async(p,ai,f)=>{p.ai=ai;await p.click('#b-cam');await p.setInputFiles('#cm-cam',f||IMG);await p.waitForFunction(()=>!/読み取っています/.test(document.getElementById('cm-t').textContent),null,{timeout:8000})};
const val=(p,k,i)=>p.inputValue('[data-c="'+k+'"][data-i="'+(i||0)+'"]');

console.log('1. メーターの写真');
let p=await page();await shot(p,{records:[{date:null,meter:52345,out:null,now:null,sales:null,tolls:[]}]});
ok(await T(p,'#cm-t')==='写真と見くらべて、確かめてください'&&await val(p,'meter')==='52345'&&await p.locator('#cm-p img').count()===1,'写真と読み取った数字を並べて見せる');ok(await p.getAttribute('[data-g="mo"]','aria-pressed')==='true','まだ出庫がないときは「出庫時」');
ok(p.sent.length===1&&p.sent[0].key==='AIzaTEST'&&/inlineData/.test(p.sent[0].body)&&/推測で数字を作らない/.test(p.sent[0].body)&&/カード番号/.test(p.sent[0].body),'写真を送るのは1回。個人の情報は書き写さないよう頼む');
await p.click('#cm-ok');ok(await p.inputValue('#f-out')==='52345'&&await p.locator('#cm').isHidden(),'出庫時のメーターに入る');await shot(p,{records:[{meter:'52,640.3 km'}]});ok(await val(p,'meter')==='52640'&&await p.getAttribute('[data-g="mn"]','aria-pressed')==='true','次は「今（帰庫時）」。カンマ・小数・単位が付いていても読める');
await p.fill('[data-c="meter"]','52340');ok(/小さくなっています/.test(await T(p,'[data-w="0"]')),'出庫より小さければ知らせる');await p.fill('[data-c="meter"]','52641');await p.click('#cm-ok');ok(await p.inputValue('#f-now')==='52641'&&await T(p,'#w-m')==='296km','直した数字が入る');
await p.click('#toast-b');ok(await p.inputValue('#f-now')===''&&await p.inputValue('#f-out')==='52345','元に戻せる');
await shot(p,{records:[{out:52345,now:52640,sales:66000,taxIncluded:true}]});ok(!(await T(p,'#cm-l')).includes('52345。入れると')&&await val(p,'sales')==='66,000','同じ数字なら置き換えの知らせは出さない');await p.fill('[data-c="out"]','52000');await p.click('#cm-stop');ok(await p.inputValue('#f-out')==='52345','「閉じる」なら何も変わらない');await end(p);

console.log('2. ETCの明細');
p=await page();await p.fill('#f-out','1000');
const etc={receipt:true,records:[{date:'2026-12-30',tolls:[{from:'首都高速 錦糸町',to:'首都高速 市川',yen:'630円',time:'10:20',who:null},{from:'高谷',to:'成田',yen:1620,time:'10:50',who:null},{from:'成田',to:'高谷JCT',yen:1620,time:'13:10'},{from:'',to:'新空港',yen:1750,time:'12:00'},{from:'川崎浮島',to:'なぞの料金所',yen:800,time:'9:00'},{from:null,to:null,yen:null}]}]};
await shot(p,etc);const L=await p.locator('.cl').allInnerTexts();ok(L.length===5,'5行（中身のない行は出さない）');ok(/高谷JCT → 成田/.test(L[1])&&/除外 44\.9km/.test(L[1]),'表のICと名前が合えば、除外の距離も出る '+L[1].split('\n').slice(0,2).join(' '));
ok(await p.getAttribute('[data-g="pk"][data-q="2"]','aria-pressed')==='true'&&await p.getAttribute('[data-g="pc"][data-q="1"]','aria-pressed')==='true','都内へ向かうのは「帰り」、出ていくのは「お客様」');ok(/乗った所は高谷JCTとみています/.test(L[3]),'乗った所がないときは、ことわって補う');ok(/除外の距離は入りません/.test(L[4])&&!/km/.test(L[0].split('\n')[1]||''),'わからない所と首都高は、代金だけ '+L[4].split('\n')[1]);
ok(await p.isChecked('#cm-keep'),'明細の写真は、はじめから「記録に付ける」');await p.locator('[data-c="leg"][data-q="3"]').uncheck();await p.fill('[data-c="yen"][data-q="0"]','650');await p.click('[data-g="pk"][data-q="4"]');await p.click('#cm-ok');await p.waitForTimeout(400);
ok(await T(p,'#w-e')==='89.8km'&&await T(p,'#y-c')==='2,270円'&&await T(p,'#y-k')==='2,420円','除外の距離・お客様の分・帰りの分に入る '+[await T(p,'#w-e'),await T(p,'#y-c'),await T(p,'#y-k')].join(' '));ok(await p.locator('.ph').count()===1,'写真も付く');ok(await p.inputValue('#f-out')==='1000','ほかの数字はそのまま');
await shot(p,etc);ok(!(await p.isChecked('[data-c="leg"][data-q="1"]'))&&/もう入っている/.test((await p.locator('.cl').allInnerTexts())[1])&&await p.isChecked('[data-c="leg"][data-q="3"]'),'同じ明細をもう一度撮っても、二重にならない');await p.click('#cm-stop');
await p.evaluate(()=>{document.getElementById('toast').hidden=true});await end(p);

p=await page();await shot(p,{records:[{date:'2026-12-30',tolls:[{from:'首都高速 葛西',to:'',yen:630,time:'13:25'},{from:'成田',to:'高谷',yen:1620,time:'13:10'},{from:'',to:'首都高速 用賀',yen:950,time:'18:00'}]}]});ok(await p.getAttribute('[data-g="pk"][data-q="0"]','aria-pressed')==='true'&&await p.getAttribute('[data-g="pc"][data-q="2"]','aria-pressed')==='true','帰りの高速にすぐ続く首都高は「帰り」。離れた首都高は「お客様」');await end(p);

console.log('3. 何日分かの乗務記録');
p=await page();await p.evaluate(()=>{localStorage.setItem('jogai-v1',JSON.stringify([{id:'a',date:'2026-12-20',open:false,out:100,now:400,sales:50000,incl:true,legs:[],ts:1}]))});await p.reload();await p.waitForTimeout(300);await p.fill('#f-out','7000');
await shot(p,{records:[{date:'2026-12-20',out:100,now:410,sales:52000,highwayKm:44.9},{date:'2026-12-22',out:500,now:800,sales:61000,taxIncluded:false,highwayKm:39.4},{date:'2026/12/24',tolls:[{from:'東京',to:'横浜町田',yen:800,time:'01:30'}]},{date:'2031-01-01',meter:3}]});
ok(await p.locator('.cr').count()===4,'日付ごとに分かれる（ありえない日付は、日付なしにする）');ok(/いまの記録は 400。入れると置き換わります/.test(await T(p,'.cr:nth-of-type(1)'))&&/50,000円/.test(await T(p,'.cr:nth-of-type(1)')),'入っている数字とちがえば知らせる');ok(await val(p,'date',2)==='2026-12-23','夜中1時半の利用は、前の日の乗務に入れる');
await p.locator('.cr').nth(3).locator('[data-c="on"]').uncheck();await p.click('#cm-ok');await p.waitForTimeout(200);
const R=await p.evaluate(()=>JG.recs().map(r=>[r.date,r.out,r.now,r.sales,r.incl,(r.legs||[]).map(l=>l.a+l.km+'/'+l.ya).join('+'),r.open].join()).sort());
ok(R.length===4&&R[0]==='2026-12-20,100,410,52000,true,高速利用k（写真から）44.9/null,false'&&R[1].startsWith('2026-12-22,500,800,61000,false,高速利用k（写真から）39.4/')&&R[2].startsWith('2026-12-23,')&&/東京19\.7\/800/.test(R[2])&&R[3].startsWith('2026-12-30,7000,'),'それぞれの日の記録に入る '+R.join(' ｜ '));ok(/3日分/.test(await T(p,'#toast-t')),'何日分か知らせる');
await p.click('#toast-b');ok(await p.evaluate(()=>JG.recs().map(r=>r.date+r.sales).sort().join())==='2026-12-2050000,2026-12-30null','まとめて元に戻せる');await end(p);
p=await page({at:new Date(2026,11,31,3)});await p.evaluate(()=>localStorage.setItem('jogai-v1',JSON.stringify([{id:'o',date:'2026-12-30',open:true,out:100,now:null,sales:null,legs:[],ts:1}])));await p.reload();await p.waitForTimeout(300);await shot(p,{records:[{date:'2026-12-31',tolls:[{from:'新空港',to:'高谷',yen:1750,time:'02:10'}]}]});await p.click('#cm-ok');ok(await p.evaluate(()=>JG.recs().length===1&&JG.recs()[0].legs.length===1&&JG.money(JG.recs()[0]).k===1750),'日をまたいだ乗務の明細は、いまの乗務に入る');await end(p);

console.log('4. うまくいかないとき');
p=await page({key:false});await p.click('#b-cam');ok(await p.locator('#cm-key').isVisible()&&await p.locator('#cm-pick').isHidden(),'キーがなければ、先にキーを入れる欄を出す');p.ai={status:400,msg:'API key not valid'};await p.fill('#cm-k','だめ');await p.click('#cm-kb');await p.waitForFunction(()=>/使えませんでした/.test(document.getElementById('cm-km').textContent));ok(await p.evaluate(()=>localStorage.getItem('taxi-nippo-ai-key'))===null,'使えないキーは残さない');
p.ai={text:'はい'};await p.fill('#cm-k','AIzaOK');await p.click('#cm-kb');await p.locator('#cm-pick').waitFor();ok(await p.evaluate(()=>localStorage.getItem('taxi-nippo-ai-key'))==='AIzaOK','日報アプリと同じ所にキーを残す');ok(!/AIzaOK/.test(await p.evaluate(()=>JG.backup())),'バックアップにキーは入らない');await p.click('#cm-stop');
await shot(p,{status:429,msg:'quota'});ok(/回数を超えました/.test(await T(p,'#cm-h'))&&p.sent.filter(s=>/streamGen/.test(s.url)).length<=10,'回数の上限');p.ai={records:[{sales:60000}]};await p.click('#cm-re');await p.locator('#cm-ok').waitFor();ok(await val(p,'sales')==='60,000','撮り直さずに、同じ写真でもう一度読める');await p.click('#cm-stop');
await shot(p,n=>/flash-latest/.test(p.sent[p.sent.length-1].url)?{status:503,msg:'overloaded'}:{status:200,json:{records:[{sales:61000}]}});ok(await val(p,'sales')==='61,000','混んでいるときは、別のモデルで読む');await p.click('#cm-stop');
await shot(p,{text:'すみません、読めません'});ok(/うまく読み取れませんでした/.test(await T(p,'#cm-h')),'答えの形がちがうとき');await p.click('#cm-stop');await shot(p,{records:[]});ok(/見つかりませんでした/.test(await T(p,'#cm-t'))&&await p.locator('#cm-pick').isVisible(),'何も写っていないとき');await p.click('#cm-stop');
await shot(p,{records:[{sales:-5,out:'abc',tolls:'x'},null,'y',{date:'<img src=x onerror=1>',tolls:[{from:'<b>あ</b>',to:'<i>',yen:99999999},{from:'<b>あ</b>',to:'<i>い',yen:500}]}]});ok(await p.locator('.cl').count()===2&&await p.inputValue('[data-c="yen"][data-q="0"]')===''&&await p.locator('#cm-l b:not(.cw),#cm-l i').count()===0&&!(await val(p,'date')).includes('<'),'おかしな答えは入れない。文字はそのまま文字として出す');await p.click('#cm-stop');
await p.click('#b-cam');await p.setInputFiles('#cm-cam',{name:'x.png',mimeType:'image/png',buffer:Buffer.from('zz')});await p.waitForTimeout(300);ok(/写真を開けませんでした/.test(await T(p,'#cm-h')),'こわれた写真');await p.click('#cm-stop');
p.ai='hang';await p.click('#b-cam');await p.setInputFiles('#cm-cam',IMG);await p.waitForTimeout(300);ok(/読み取っています/.test(await T(p,'#cm-t'))&&await T(p,'#cm-stop')==='やめる','読み取り中はやめられる');await p.click('#cm-stop');ok(await p.locator('#cm').isHidden()&&await p.evaluate(()=>JG.recs().length)===0,'やめたら何も入らない');await end(p);

console.log('5. Claude版');
const mock=res=>{const db={collection:()=>({doc:()=>({set:()=>Promise.resolve(),delete:()=>Promise.resolve()}),onSnapshot:f=>{setTimeout(()=>f({docs:[],metadata:{fromCache:false}}),20);return ()=>{}}})};window.__n=[];const s=()=>{};s.limits=()=>Promise.resolve(res.lim?{images:{maxCount:4}}:{});s.json=(q,o)=>{window.__n.push([q.length,o.images.length,o.images[0].type,o.cache]);return res.err?Promise.reject({code:res.err}):Promise.resolve(res.j)};window.claude={use:n=>Promise.resolve(n==='db'?db:n==='sample'?s:null)}};
p=await page({init:mock,arg:{lim:1,j:{records:[{sales:58000,taxIncluded:true}]}}});await shot(p,null);ok(await val(p,'sales')==='58,000'&&(await p.evaluate(()=>window.__n))[0].slice(1).join()==='1,image/jpeg,false'&&!p.sent.length,'Claudeが読む（Googleには送らない）');await p.click('#cm-ok');ok(await p.inputValue('#f-sales')==='58,000','記録に入る');await end(p);
p=await page({init:mock,arg:{lim:1,err:'not_granted'}});await shot(p,null);ok(/許可がない/.test(await T(p,'#cm-h')),'許可しなかったとき');await end(p);
p=await page({init:mock,arg:{lim:0}});await p.click('#b-cam');await p.waitForTimeout(100);ok(/iPhone版を使ってください/.test(await T(p,'#cm-n')),'写真を送れない画面では、そう伝える');await end(p);

console.log('6. 画面');
for(const [w,h] of [[320,600],[390,664],[1100,800]]){p=await page({w,h});await shot(p,Object.assign({},etc,{records:[Object.assign({out:123456,now:123800,sales:123456},etc.records[0])]}));
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('cm-s').scrollWidth<=document.getElementById('cm-s').clientWidth+1),w+'px 横にはみ出さない');
  ok(await p.evaluate(()=>{const g=document.getElementById('cm-ok').getBoundingClientRect();return g.bottom<=innerHeight+1&&g.height>=48}),w+'px 「これで入れる」がいつも見えている');await p.click('#cm-ok');await p.evaluate(()=>scrollTo(0,document.getElementById('b-cam').getBoundingClientRect().top+scrollY-20));
  ok(await p.evaluate(()=>['b-cam','b-voice','b-yen'].every(i=>{const n=document.getElementById(i);return n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height>=48})&&document.documentElement.scrollWidth<=innerWidth),w+'px ボタンが収まる');await end(p)}
await b.close();console.log(bad?'NG '+bad:'ALL OK')})();
