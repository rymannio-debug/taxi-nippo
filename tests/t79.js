// 除外高速の管理帳（jogai/）：控除距離一覧表（研修マニュアル27〜28ページ）との照合、乗った所→降りた所、365kmの残り、乗務記録の数字、
// 締める・直す・元に戻す、月（15日締め）、バックアップ、Claude版で電波がないとき、狭い画面
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const fs=require('fs');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'jogai/index.html');
async function page(w,h,opt,init,at){const ctx=await b.newContext(Object.assign({viewport:{width:w||390,height:h||844},hasTouch:true,isMobile:(w||390)<700},opt||{}));await fr(ctx);
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.clock.install({time:at||new Date(2026,11,30,9,30)});
  if(init)await p.addInitScript(init);
  await p.goto(APP);await p.waitForTimeout(400);return p}
const T=async(p,s)=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
const add=async(p,q,re)=>{await p.click('#b-add');await p.fill('#q',q);const l=p.locator('#ql button');await (re?l.filter({hasText:re}):l).first().click();await p.waitForTimeout(200)};
const res=async p=>(await T(p,'#rs-t'))+' '+(await T(p,'#rs-k'));
const calc=(p,a,b)=>p.evaluate(([a,b])=>JG.paths(JG.PI[a],JG.PI[b]).map(x=>x.km),[a,b]);

console.log('1. 控除距離一覧表との照合');
const blk=f=>{const s=fs.readFileSync(__dirname+'/../'+f,'utf8'),i=s.indexOf('const R=['),j=s.indexOf('\n];',i);return s.slice(i,j)};
ok(blk('jogai/index.html')===blk('kosoku/index.html')&&blk('jogai/index.html').length>5000,'表の数字は、帰路高速アプリと同じ');
let p=await page();
const chk=await p.evaluate(()=>{const {R,PI,paths}=JG,cl=n=>n.replace(/（→[^）]*）/g,'').replace(/[▶◀]/g,'').trim(),SM={'館山道 市原':'市原','館山道 姉崎袖ケ浦':'姉崎袖ケ浦','横浜町田JCT':'横浜町田','新保土ヶ谷':'新保土ヶ谷JCT','港北・横浜港北JCT':'港北'};
  const O={tomei:['東京'],chuo:['高井戸'],kanetsu:['練馬','大泉JCT'],tohoku:['川口JCT'],joban:['三郷JCT'],keiyo:['篠崎','高谷JCT'],higashikanto:['高谷JCT','篠崎'],aqua:['浮島JCT'],daisan:['玉川'],yokoshin:['玉川','三ツ沢（首都高K2）'],yokoyoko:['玉川','三ツ沢（首都高K2）'],hodogaya:['新保土ヶ谷JCT'],odaatsu:['厚木'],seisho:['国道134号（大磯東）'],togane:['千葉東JCT'],honcho:['横須賀'],kanazawa:['並木']};
  let n=0;const ng=[];const t=(a,b,k,all)=>{if(k==null||a===b)return;n++;const l=paths(PI[a],PI[b]).map(x=>x.km);if(!(all?l.some(v=>Math.abs(v-k)<.05):Math.abs(l[0]-k)<.05))ng.push(a+'→'+b+' 表'+k+' 計算'+l.join('/'))};
  for(const r of R){if(r.gx){for(const T of r.T)T.cols.forEach((c,j)=>T.rows.forEach(x=>{const v=x[1+j];if(v!=null&&v!=='乗')t(c,cl(x[0]),parseFloat(v),1)}));continue}
    for(const x of r.ic){const c=cl(x[0]),nm=SM[c]||c,ks=Array.isArray(x[1])?x[1]:[x[1]];ks.forEach((k,j)=>{if(k===0)return;t(O[r.id][j],nm,k,nm==='新保土ヶ谷JCT')})}}
  return {n,ng}});
ok(chk.n>330&&chk.ng.length===0,'表の数字 '+chk.n+'個が全部合う '+chk.ng.slice(0,5).join('、'));
const PH=require('./kojo-photo'),ph=await p.evaluate(PH=>{const PI=JG.PI,SM={'新保土ヶ谷':'新保土ヶ谷JCT','港北・横浜港北JCT':'港北','横浜町田JCT':'横浜町田'},O={tomei:['東京'],chuo:['高井戸'],kanetsu:['練馬','大泉JCT'],tohoku:['川口JCT'],joban:['三郷JCT'],keiyo:['篠崎','高谷JCT'],higashikanto:['高谷JCT','篠崎'],aqua:['浮島JCT'],daisan:['玉川'],yokoshin:['玉川','三ツ沢（首都高K2）'],yokoyoko:['玉川','三ツ沢（首都高K2）'],hodogaya:['新保土ヶ谷JCT'],odaatsu:['厚木'],seisho:['国道134号（大磯東）'],togane:['千葉東JCT'],honcho:['横須賀'],kanazawa:['並木']};
  let n=0;const ng=[],t=(a,b,k)=>{if(a===b||k===0)return;n++;const l=JG.paths(PI[a],PI[b]),k2=/K2/.test(a)&&b==='新保土ヶ谷JCT';if(!(k2?l.some(q=>Math.abs(q.km-k)<.05):l[0]&&Math.abs(l[0].km-k)<.05))ng.push(a+'→'+b+' 写真'+k+' 画面'+l.map(q=>q.km).join('/'))};
  for(const id in O)PH[id].split(' ').forEach(s=>{const m=s.match(/^(.*?)([\d.]+)(?:\|([\d.]+))?$/),nm=SM[m[1]]||m[1];t(O[id][0],nm,+m[2]);if(m[3]!=null)t(O[id][1],nm,+m[3])});
  for(const T of [PH.out,PH.inn])for(const [nm,v] of Object.entries(T.rows))v.forEach((k,i)=>t(T.cols[i],nm,k));return {n,ng}},PH);
ok(ph.n===349&&!ph.ng.length,'写真から書き写した数字 '+ph.n+'個が、最初に出る数字と同じ '+ph.ng.slice(0,5).join('、'));
ok((await calc(p,'松戸','京葉JCT'))[0]===5.3&&(await calc(p,'三郷南','三郷JCT'))[0]===4.1,'マニュアルの例：松戸→京葉JCT 5.3km、三郷南→三郷JCT 4.1km');
ok((await calc(p,'高谷JCT','蘇我'))[0]===29.5&&(await calc(p,'篠崎','千葉北'))[0]===22.5,'東関道経由の蘇我 29.5、京葉道経由の千葉北 22.5（宮野木JCTで乗り継ぎ）');
ok((await calc(p,'新空港','三郷JCT'))[0]===68.4&&(await calc(p,'東京','平塚'))[0]===43.6,'路線をまたぐ：新空港→外環→三郷JCT 68.4、東京→厚木→平塚 43.6');
ok((await calc(p,'新空港','大栄')).length===0&&(await calc(p,'木更津南','君津')).length===0,'表から出せない組み合わせは出さない');
ok(await p.evaluate(()=>{const n=JG.PL.length;for(let a=0;a<n;a++)for(let b=0;b<n;b+=7){for(const x of JG.paths(a,b))if(!(x.km>=0)||!x.legs.length||Math.abs(x.legs.reduce((s,l)=>s+l.km,0)-x.km)>.05)return false}return true}),'どの組み合わせでも、区間の足し算と合計が合う');

console.log('2. 最初の画面');
ok(await T(p,'#m-d')==='365.0km'&&/この乗務で走れる距離/.test(await T(p,'#m-l'))&&await p.inputValue('#f-date')==='2026-12-30','365.0km、乗務日は今日');
ok(await p.locator('#b-close').isDisabled()&&await p.locator('#rows-0').isVisible(),'何も入れていないうちは締められない');

console.log('3. 名前で探して足す');
await add(p,'町田');
ok(await T(p,'#fa-n')==='東京'&&/首都高3号/.test(await T(p,'#fa-s'))&&await res(p)==='東京 → 横浜町田 19.7km','「町田」→ 東京（首都高3号）から 19.7km');
await p.click('#rt-2');ok(await res(p)==='東京 ⇄ 横浜町田 39.4km','往復 39.4km（マニュアルの例）');
await p.click('#rs-b');ok(await p.locator('#pk').isHidden()&&/39\.4/.test(await T(p,'#s-ex'))&&await T(p,'#m-d')==='404.4km','足すと、走れる距離が 404.4km にのびる');
ok(await p.locator('#toast-b').isVisible(),'元に戻すが出る');await p.click('#toast-b');ok(await p.locator('#legs li').count()===0&&await T(p,'#m-d')==='365.0km','元に戻せる');
await add(p,'なりた',/^新空港/);ok(await res(p)==='高谷JCT → 新空港 48.8km','ひらがなの「なりた」で新空港も');await p.click('#rs-b');
await add(p,'三郷から川越まで往復');ok(await res(p)==='三郷JCT ⇄ 川越 100.0km','「三郷から川越まで往復」（外環 29.6 ＋ 関越 20.4）× 2 '+await res(p));
await p.click('#pk-x');
await p.click('#b-add');await p.fill('#q','逗葉新道');ok(/対象外です。除けません/.test(await T(p,'#ql')),'対象外の道路は、除けないと出る');
await p.fill('#q','むりむり');ok(/表にありません/.test(await T(p,'#ql')),'ない名前の案内');await p.fill('#q','');await p.click('#pk-x');

console.log('4. 路線・地図から選ぶ');
await p.click('#b-add');await p.locator('#rr [data-road=gaikan]').click();await p.waitForTimeout(300);
ok(/どこから乗りましたか/.test(await T(p,'#q-l'))&&/首都高5号池袋線/.test(await T(p,'#il')),'外環は入口がいくつもあるので、乗った所から聞く');
await p.locator('#il button',{hasText:'三郷JCT'}).first().click();await p.locator('#il button',{hasText:'市川北'}).first().click();await p.waitForTimeout(200);
ok(await res(p)==='三郷JCT → 市川北 6.2km'&&await p.locator('#rs-w').isHidden()&&await p.locator('#rs-a').isHidden(),'表に印刷された数字（三郷JCT→市川北 6.2）は、そのまま。別の数字は出さない');
await p.click('#fd-s');ok(await T(p,'#fa-n')==='市川北'&&await T(p,'#fb-n')==='三郷JCT'&&/11\.6/.test(await T(p,'#rs-k')),'⇄で乗り降りを入れかえ（内回り 11.6）');
await p.click('#fd-a');ok(/どこから乗りましたか/.test(await T(p,'#q-l'))&&/首都高・一般道から入った所/.test(await T(p,'#il')),'乗った所を押して変えられる');
await p.click('#pk-x');await p.click('#b-add');await p.locator('#rr [data-road=tomei]').click();await p.waitForTimeout(400);
const pos=await p.evaluate(()=>{const e=document.getElementById('map').getBoundingClientRect(),v=JG.view(),s=Math.min(e.width/v.w,e.height/v.h),q=JG.XY[JG.PI['大井松田']];return [e.left+(e.width-v.w*s)/2+(q[0]-v.x)*s,e.top+(e.height-v.h*s)/2+(q[1]-v.y)*s]});
await p.mouse.click(pos[0]+4,pos[1]-3);await p.waitForTimeout(400);ok(await res(p)==='東京 → 大井松田 57.9km','地図の点の近くを押すと選べる');
ok(await p.locator('#mg .way').count()===1,'走った所が地図に太い線で出る');
const v0=await p.getAttribute('#map','viewBox'),bx=await p.locator('#map').boundingBox();await p.mouse.move(bx.x+120,bx.y+100);await p.mouse.down();await p.mouse.move(bx.x+180,bx.y+130,{steps:5});await p.mouse.up();
ok(await p.getAttribute('#map','viewBox')!==v0&&await T(p,'#fb-n')==='大井松田','地図を動かしても、選び直しにならない');
await p.keyboard.press('Escape');ok(await p.locator('#pk').isHidden(),'Escで閉じる');

console.log('5. メーターと残り');
await p.fill('#f-out','52345');ok(await T(p,'#m-l')==='上限になるオドメーター'&&await T(p,'#m-d')==='52758','出庫時だけ入れると、上限のオドメーター（52345＋365＋48.8）');
await p.fill('#f-now','５２６９０');ok(await T(p,'#m-l')==='あと走れる距離'&&await T(p,'#m-d')==='68.8km','今のメーター（全角でも）→ あと68.8km');
ok(await T(p,'#w-m')==='345km'&&await T(p,'#w-e')==='48.8km'&&await T(p,'#w-r')==='296.2km','乗務記録：メーター粁345、高速利用k48.8、実走行k296.2');
await p.fill('#f-now','52740');ok(/残りわずか/.test(await T(p,'#m-w')),'残り30km以下で注意');
await p.fill('#f-now','52800');ok(/上限を超えています/.test(await T(p,'#m-l'))&&await T(p,'#m-d')==='41.2km'&&/理由書/.test(await T(p,'#m-w')),'41.2km超えると、超えたと出る');
await p.fill('#f-now','100');ok(/小さくなっています/.test(await T(p,'#m-w'))&&await T(p,'#w-r')==='―','出庫時より小さいと注意');
await p.fill('#f-now','53800');ok(/1,000km/.test(await T(p,'#m-w')),'1,000kmを超えると確かめる');
await p.fill('#f-now','52690');
ok(await p.evaluate(()=>{const b=document.querySelector('[data-two="0"]');document.getElementById('f-now').focus();document.getElementById('f-now').blur();return new Promise(r=>setTimeout(()=>r(b.isConnected),50))}),'入力欄を離れても、押す途中のボタンが入れ替わらない');
await p.locator('[data-two="0"]').click();ok(await T(p,'#w-e')==='97.6km','足したあとで、往復に変えられる');await p.locator('[data-one="0"]').click();
await p.locator('[data-x="0"]').click();ok(await p.locator('#legs li').count()===0,'区間を消せる');await p.click('#toast-b');ok(await T(p,'#w-e')==='48.8km','消したのも戻せる');
await p.click('#b-add');await p.locator('#hd summary').click();await p.fill('#h-n','新東名 伊勢原→秦野');await p.fill('#h-k','12.3');await p.click('#h-b');ok(await T(p,'#w-e')==='61.1km'&&/手で入れた距離/.test(await T(p,'#legs')),'表にない区間を距離で足せる');
await p.reload();await p.waitForTimeout(400);ok(await T(p,'#w-e')==='61.1km'&&await p.inputValue('#f-out')==='52345','開き直しても残る');

console.log('6. 締める・よく使う区間・直す・月');
await p.click('#b-close');ok(await T(p,'#m-d')==='365.0km'&&await p.locator('#legs li').count()===0&&await p.inputValue('#f-out')==='','締めると、新しい乗務になる');
ok(/1月分/.test(await T(p,'#mo-t'))&&/12\/16〜1\/14/.test(await T(p,'#mo-p'))&&/12\/30（水）.*61\.1km.*実走行 283\.9km/.test(await T(p,'#rows')),'15日締めの1月分（12/16〜1/14）に並ぶ '+await T(p,'#rows'));
ok(await p.locator('#fav-l button').count()===2,'前の区間が「よく使う区間」に出る');await p.locator('#fav-l button',{hasText:'新空港'}).click();ok(await T(p,'#w-e')==='48.8km','1回押すだけで足せる');
await p.fill('#f-date','2026-12-16');await p.locator('#f-date').blur();ok(/12\/16（水）/.test(await T(p,'#rows')),'乗務日を変えられる');
await p.locator('#rows button',{hasText:'12/30'}).click();ok(/12\/30（水）の記録です/.test(await T(p,'#n-past-t'))&&await p.locator('#b-close').isHidden()&&await p.locator('#b-del').isVisible(),'前の記録を押すと、直せる');
await p.fill('#f-now','52700');ok(/293\.9km/.test(await T(p,'#rows')),'直すと月の一覧も変わる');
await p.click('#b-del');ok(await p.locator('#rows button').count()===2,'消すは1回では消えない');await p.click('#b-del');ok(await p.locator('#rows button').count()===1,'2回で消える');
await p.click('#toast-b');ok(await p.locator('#rows button').count()===2,'消した記録を戻せる');
await p.click('#mo-b');ok(/12月分/.test(await T(p,'#mo-t'))&&await p.locator('#rows-0').isVisible(),'前の月');await p.click('#mo-n');
ok(await p.evaluate(()=>[JG.monthOf('2026-12-15'),JG.monthOf('2026-12-16'),JG.monthOf('2027-01-14'),JG.monthOf('2027-01-15'),JG.monthOf('2027-02-13'),JG.monthOf('2027-02-14')].join())==='2026-12,2027-01,2027-01,2027-02,2027-02,2027-03','締め日（1月14日・2月13日・ほか15日）');
const bk=await p.evaluate(()=>JG.backup());await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(400);ok(await p.locator('#rows button').count()===0,'消えた状態から');
await p.locator('details summary',{hasText:'バックアップ'}).click();await p.fill('#bk-t','でたらめ');await p.click('#bk-in');ok(/ではないようです/.test(await T(p,'#bk-m')),'違う文字は戻さない');
await p.fill('#bk-t',bk);await p.click('#bk-in');ok(/2件/.test(await T(p,'#bk-m'))&&await p.locator('#rows button').count()===2,'バックアップから戻せる');
ok(await p.evaluate(()=>{const n=JG.restore(JSON.stringify({app:'jogai',records:[{id:'x1',date:'2026-12-20',legs:[{a:'<img src=x onerror=window.__x=1>',b:'',km:5,via:'<b>'}],ts:1}]}));return n===1&&!document.querySelector('#rows img')&&!window.__x}),'貼り付けた文字は、文字のまま出す');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('7. 日をまたぐとき・走った距離だけのとき');
p=await page(390,844,null,null,new Date(2026,11,31,2,10));ok(await p.inputValue('#f-date')==='2026-12-30','夜中の2時に開くと、前の日の乗務');
await p.fill('#f-now','380');ok(await T(p,'#w-m')==='380km'&&/上限を超えています/.test(await T(p,'#m-l')),'出庫時を空けて、走った距離だけでも使える');
await p.clock.setSystemTime(new Date(2026,11,31,13,0));await p.reload();await p.waitForTimeout(400);ok(/12\/30の乗務が、まだ締められていません/.test(await T(p,'#n-old-t')),'次の日の昼まで締めていないと知らせる');
await p.click('#n-old-b');ok(await p.locator('#n-old').isHidden()&&await p.inputValue('#f-date')==='2026-12-31','その場で締められる');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('8. Claude版（電波がないときは端末に残して、戻ったら送る）');
p=await page(390,844,null,()=>{const store={},subs=[];window.__net={up:false,store};const snap=()=>({docs:Object.entries(store).map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))})),metadata:{fromCache:false}});const fire=()=>subs.forEach(f=>f(snap()));
  const col={doc:id=>({set:b=>window.__net.up?(store[id]=b,fire(),Promise.resolve()):new Promise(()=>{}),delete:()=>window.__net.up?(delete store[id],fire(),Promise.resolve()):new Promise(()=>{})}),onSnapshot:f=>{subs.push(f);setTimeout(()=>f(snap()),30);return ()=>{}}};
  window.claude={use:n=>Promise.resolve(n==='db'?{collection:()=>col}:null)}});
await p.clock.runFor(200);await add(p,'川越');await p.click('#rs-b');await p.fill('#f-out','100');await p.clock.runFor(9500);
ok(await p.evaluate(()=>Object.keys(JG.pend()).length)===1&&await T(p,'#w-e')==='21.2km','送れないあいだも、記録は見える');
await p.evaluate(()=>{window.__net.up=true;dispatchEvent(new Event('online'))});await p.clock.runFor(31000);await p.waitForTimeout(100);
ok(await p.evaluate(()=>{const s=Object.values(__net.store);return s.length===1&&s[0].out===100&&s[0].legs[0].km===21.2&&!Object.keys(JG.pend()).length}),'電波が戻ると、最後の内容が送られる');
await p.fill('#f-now','250');await p.clock.runFor(1500);await p.waitForTimeout(100);ok(await p.evaluate(()=>Object.values(__net.store)[0].now)===250&&/Claudeに保存/.test(await T(p,'#status')),'続けて保存される');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('9. 高速代');
p=await page();
const tl=(a,b,n)=>p.evaluate(([a,b,n])=>JG.tollOf(JG.paths(JG.PI[a],JG.PI[b])[0],n).yen,[a,b,n]);
ok(await tl('東京','横浜町田')===800&&await tl('東京','御殿場')===2620&&await tl('東京','御殿場',true)===1830&&await tl('篠崎','幕張',true)===330,'目安：東京→横浜町田800円、御殿場2,620円（深夜1,830円）、京葉道路は深夜割引なし');
ok(await tl('東京','平塚')===null,'料金がわからない道路が入ると、目安を出さない');
ok(await p.evaluate(()=>JG.PL.every((x,a)=>[0,18,34,52,70,96,110,120,140,160,180].every(b=>b>=JG.PL.length||JG.paths(a,b).every(q=>{const t=JG.tollOf(q,false),n=JG.tollOf(q,true);return t.yen==null?n.yen==null:t.yen>=0&&t.yen<20000&&n.yen<=t.yen&&t.yen%10===0&&n.yen%10===0})))),'どの組み合わせでも、目安がおかしな数字にならない');
await p.click('#b-add');await p.fill('#q','町田');await p.locator('#ql button').first().click();ok(/片道 約800円/.test(await T(p,'#rs-yt'))&&!(await p.isChecked('#rs-n')),'選ぶと、高速代の目安が出る（昼は深夜割引なし）');
await p.check('#rs-n');ok(/約560円/.test(await T(p,'#rs-yt')),'深夜にすると3割引');await p.uncheck('#rs-n');await p.click('#rt-2');await p.click('#rs-b');
ok(await p.inputValue('[data-ya="0"]')==='800'&&await p.inputValue('[data-yb="0"]')==='800'&&await T(p,'[data-tya="0"]')==='目安','往復は、行き（お客様）と帰りに目安が入る');
ok(await T(p,'#y-c')==='800円'&&await T(p,'#y-k')==='800円'&&await T(p,'#y-co')==='―'&&/営収を入れると/.test(await T(p,'#y-cap')),'営収を入れるまで、会社負担は出さない');
await p.fill('#f-sales','68530');ok(/上限 2,400円/.test(await T(p,'#y-cap'))&&await T(p,'#y-co')==='800円'&&await T(p,'#y-me')==='0円','営収68,530円（税込）→ 上限2,400円（営業所の掲示の例）');
await p.locator('[data-yb="0"]').tap();const at=await p.evaluate(()=>{const n=document.activeElement;return [n.tagName,n.dataset.yb,n.value,n.placeholder].join('/')});ok(at==='INPUT/0//800','目安の欄を押すと、空になって目安が薄く残る '+at);
await p.locator('#f-sales').tap();ok(await p.inputValue('[data-yb="0"]')==='800'&&await T(p,'[data-tyb="0"]')==='目安','打たずに離れると、目安に戻る '+await p.inputValue('[data-yb="0"]'));
await p.locator('[data-yb="0"]').tap();await p.keyboard.type('2600',{delay:20});ok(await p.inputValue('[data-yb="0"]')==='2600'&&await T(p,'#y-co')==='2,400円'&&await T(p,'#y-me')==='200円'&&/営収があと約2,970円（税込）/.test(await T(p,'#y-n')),'金額を押してそのまま打つと、目安が置き換わる。途中で入力が切れない。帰り2,600円 → 会社2,400・自己200、あと2,970円 '+await T(p,'#y-n')+'／'+await p.inputValue('[data-yb="0"]'));
ok(await T(p,'[data-tyb="0"]')===''&&await T(p,'[data-tya="0"]')==='目安','直した方だけ「目安」が消える');
ok(await p.evaluate(()=>[JG.capOf(62300),JG.capOf(JG.toBase(66000,true)),JG.needMore(2600,68530,true)].join())==='2400,2400,2970','上限の計算');
await p.fill('[data-yb="0"]','12600');ok(!/営収があと/.test(await T(p,'#y-n'))&&await T(p,'#y-me')==='10,200円','とどかない営収の案内は出さない');await p.fill('[data-yb="0"]','2600');
await p.locator('#f-date').focus();await p.locator('[data-yb="0"]').focus();await p.keyboard.press('End');await p.keyboard.press('Backspace');await p.keyboard.type('5');ok(await T(p,'#y-k')==='2,605円','カンマ付きの金額を、途中から直せる '+await T(p,'#y-k'));await p.fill('[data-yb="0"]','2600');
await p.click('#t-ex');ok(/上限 2,700円/.test(await T(p,'#y-cap')),'税抜に切り替え（68,530円 → 2,700円）');await p.click('#t-in');
await p.click('#b-yen');await p.keyboard.type('1010');ok(await p.inputValue('[data-ya="1"]')==='1010'&&await T(p,'#y-c')==='1,810円'&&await T(p,'#w-e')==='39.4km','「高速代だけ足す」はすぐ金額を打てる。除外の距離は変わらない');
await p.locator('[data-pk="1"]').click();ok(await T(p,'#y-c')==='800円'&&await T(p,'#y-k')==='3,610円','お客様 → 帰り に変えられる');
await p.fill('[data-nm="1"]','首都高 用賀→錦糸町');await p.fill('[data-ya="1"]','');ok(/未入力の所が1つ/.test(await T(p,'#y-n')),'未入力があると知らせる');await p.fill('[data-ya="1"]','500');
await p.locator('[data-one="0"]').click();ok(await p.locator('[data-yb="0"]').count()===0&&await p.inputValue('[data-ya="0"]')==='800'&&await T(p,'#y-c')==='800円','往復 → 片道にすると、行きの分だけ残る');
await add(p,'新空港から高谷');await p.click('#rs-b');ok(await p.getAttribute('[data-pk="2"]','aria-pressed')==='true','都内へ向かう片道は、はじめから「帰り」');
await p.fill('[data-ya="2"]','1000');await p.check('#f-paid');ok(await T(p,'#t-c')==='800円'&&await T(p,'#t-co')==='1,500円'&&await p.locator('#b-paid').isHidden(),'月の合計。精算済みは「まだ精算していない」に入らない');
await p.uncheck('#f-paid');ok(/まだ精算していない会社負担 1,500円/.test(await T(p,'#t-w')),'まだ精算していない額');await p.click('#b-paid');ok(await p.isChecked('#f-paid')&&await T(p,'#t-w')==='','まとめて精算済み');await p.click('#toast-b');ok(!(await p.isChecked('#f-paid')),'それも戻せる');
await p.click('#b-close');ok(/高速代 お客様 800円・帰り 1,500円（会社 1,500・自己 0）/.test(await T(p,'#rows')),'一覧にも高速代 '+await T(p,'#rows'));
ok(await p.locator('#fav-l button',{hasText:'首都高 用賀→錦糸町'}).count()===1,'首都高の代金も「よく使う区間」に');
await p.reload();await p.waitForTimeout(300);ok(await T(p,'#t-co')==='1,500円','開き直しても残る');
const b2=await p.evaluate(()=>JG.backup());await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(300);await p.evaluate(t=>JG.restore(t),b2);ok(await T(p,'#t-co')==='1,500円'&&await T(p,'#t-c')==='800円','バックアップにも高速代が入る');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page(390,844,null,()=>{if(!localStorage.getItem('jogai-v1'))localStorage.setItem('jogai-v1',JSON.stringify([{id:'old1',date:'2026-12-30',open:true,out:100,now:300,legs:[{a:'東京',b:'横浜町田',km:19.7,rt:true,via:'東名'}],ts:1}]))});
ok(await T(p,'#w-e')==='39.4km'&&await p.inputValue('[data-ya="0"]')===''&&await T(p,'#y-c')==='0円','前の版の記録（高速代なし）もそのまま開ける');ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page(390,844,null,null,new Date(2027,1,4,1,0));await p.click('#b-add');await p.fill('#q','町田');await p.locator('#ql button').first().click();ok(/約800円/.test(await T(p,'#rs-yt'))&&await p.locator('#rs-nl').isHidden(),'2027年2月4日からは、深夜でも割引前の料金を出す');await p.context().close();
p=await page(390,844,null,null,new Date(2027,1,3,1,0));await p.click('#b-add');await p.fill('#q','町田');await p.locator('#ql button').first().click();ok(/約560円/.test(await T(p,'#rs-yt'))&&await p.isChecked('#rs-n'),'2月3日の深夜1時は、はじめから深夜割引');await p.context().close();

console.log('10. 都内を通りぬける・行き先の言葉');
p=await page();
const first=(a,b)=>p.evaluate(([a,b])=>{const q=JG.paths(JG.PI[a],JG.PI[b])[0];return q?q.km+' '+JG.viaOf(q):'なし'},[a,b]);
ok(await first('東京','成田')==='44.9 首都高など・東関道・新空港道'&&await first('高井戸','川越')==='20.4 首都高など・関越'&&await first('東京','木更津金田')==='15.1 首都高など・アクアライン','首都高は除けない：東京→成田は、高谷JCTからの44.9km（圏央道まわりの221.4kmにならない）');
ok((await calc(p,'横浜町田','成田')).join()==='64.6,51.3'&&(await calc(p,'成田','横浜町田')).join()==='64.6,51.3','横浜町田⇄成田：東京で首都高なら 19.7＋44.9、横浜青葉で首都高なら 6.4＋44.9');
ok(await first('新空港','三郷JCT')==='68.4 東関道・新空港道・外環'&&await first('三郷JCT','大泉JCT')==='29.6 外環','外環で行けるなら外環が先');
ok(await p.evaluate(()=>{const n=JG.PL.length;for(let a=0;a<n;a+=3)for(let b=0;b<n;b+=5)for(const q of JG.paths(a,b)){const r=JG.revOf(q);if(!(r.km>0)||!q.legs.some(l=>l.rid==='gaikan')&&Math.abs(r.km-q.km)>.05)return false}return true}),'帰りの距離：外環のほかは行きと同じ');
await add(p,'三郷JCTから高谷JCT');ok(/18\.2/.test(await T(p,'#rs-k')),'三郷JCT→高谷JCT は外回りの18.2km');await p.click('#rt-2');ok(/^37\.8/.test(await T(p,'#rs-k'))&&/行き 18\.2 ＋ 帰り 19\.6/.test(await T(p,'#rs-l')),'往復は、行き18.2（外回り）＋帰り19.6（内回り）＝37.8km '+await T(p,'#rs-l'));
await p.click('#rs-b');ok(await T(p,'#w-e')==='37.8km'&&/行き 18\.2 ＋ 帰り 19\.6/.test(await T(p,'#legs')),'記録も37.8km');await p.locator('[data-one="0"]').click();ok(await T(p,'#w-e')==='18.2km','片道にすると18.2km');await p.locator('[data-two="0"]').click();const bk3=await p.evaluate(()=>JG.backup());await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(300);await p.evaluate(t=>JG.restore(t),bk3);ok(await T(p,'#w-e')==='37.8km','バックアップから戻しても37.8km');await p.locator('[data-x="0"]').click();
await add(p,'松戸から市川中央');ok(/^0\.1/.test(await T(p,'#rs-k'))&&await p.locator('#rs-w').isVisible(),'引き算で出す区間で、列によって答えが変わる所だけ※ '+await T(p,'#rs-a'));await p.locator('#rs-a button').nth(1).click();ok(/^5\.5/.test(await T(p,'#rs-k')),'別の列で計算した距離も選べる');await p.click('#pk-x');
ok(await first('東京','高井戸')==='なし'&&await first('篠崎','玉川')==='なし','都内だけの移動は、除外なし');
await add(p,'横浜町田から成田');ok(await p.locator('#rs-a button').count()===2&&/どこを通りましたか/.test(await T(p,'#rs-a'))&&/首都高など 東京→高谷JCT ?除外なし/.test(await T(p,'#rs-l'))&&/＋首都高代/.test(await T(p,'#rs-yt')),'どこを通ったかを選べる '+await T(p,'#rs-a'));
ok(await p.evaluate(()=>{const g=document.querySelector('#rs .go').getBoundingClientRect();return [...document.querySelectorAll('#rs-a button')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=g.top+1})}),'選べる道順が、全部「足す」の上に見えている');await p.locator('#rs-a button').nth(1).click();ok(/51\.3/.test(await T(p,'#rs-k'))&&await p.locator('#map .way.hop').count()===1,'選ぶと距離が変わり、地図の都内は点線');await p.click('#rs-b');ok(await T(p,'#w-e')==='51.3km','足せる');
await add(p,'成田から');ok(await res(p)==='成田 → 高谷JCT 44.9km','「成田から」は、都内への帰り '+await res(p));await p.click('#rs-b');ok(await p.getAttribute('[data-pk="1"]','aria-pressed')==='true','高速代も「帰り」');
await p.click('#b-add');const say=async q=>{await p.fill('#q',q);return T(p,'#ql')};
ok(/国立府中/.test(await say('立川'))&&/^朝比奈/.test(await say('かまくら'))&&/木更津金田.*入間.*御殿場/.test(await say('アウトレット'))&&/^東京/.test(await say('用賀')),'行き先の言葉でもICが出る（立川・鎌倉・アウトレット・用賀）');
ok(/館林までです.*館林/.test(await say('宇都宮'))&&/千葉市のICです/.test(await say('大宮'))&&/^幕張/.test(await say('幕張')),'表の先・同じ名前の別の所は、ことわりを出す');
ok(/木更津金田.*木更津JCT/.test(await say('木更津'))&&/寒川北/.test(await say('圏央道')),'降りられないJCTはうしろ。「圏央道」でも探せる');
ok(/除外はありません/.test(await say('羽田'))&&/高速代だけ足す/.test(await say('羽田')),'首都高だけの所は「高速代だけ足す」へ');await p.locator('[data-yen]').click();ok(await p.locator('#pk').isHidden()&&await p.evaluate(()=>document.activeElement.dataset.ya)==='2','押すと、すぐ金額を打てる');
await p.click('#b-add');await say('鴨川');await p.locator('[data-hand]').click();ok(await p.inputValue('#h-n')==='鴨川'&&await p.evaluate(()=>document.activeElement.id)==='h-k','表にない所は、名前を入れたまま距離へ');await p.click('#pk-x');
ok(await p.locator('#b-jump').isHidden(),'メーターを入れるまで「書く数字を見る」は出さない');await p.fill('#f-out','100');await p.fill('#f-now','420');await p.click('#b-jump');await p.waitForTimeout(700);ok(await p.evaluate(()=>{const y=document.getElementById('w-top').getBoundingClientRect().top;return y>=0&&y<innerHeight/2}),'帰庫して押すと、書く数字まで動く');
await p.click('#b-close');ok(await p.locator('#toast-b').isVisible(),'締めた直後は戻せる');await p.fill('#f-out','500');ok(await p.locator('#toast').isHidden()&&await p.evaluate(()=>JG.recs().filter(r=>r.open).length)===1,'次の乗務を入れ始めたら、締めたのを戻すボタンは消える（乗務中が2つにならない）');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('11. 日の変わり目・元に戻す・2つのタブ');
p=await page(390,844,null,null,new Date(2026,11,31,6));await p.clock.setSystemTime(new Date(2027,0,2,8));await p.fill('#f-out','100');ok(await p.inputValue('#f-date')==='2027-01-02','開いたまま日が変わっても、次の乗務は今日の日付 '+await p.inputValue('#f-date'));
await p.click('#b-close');await p.locator('#rows button').first().click();await p.clock.setSystemTime(new Date(2027,0,16,8));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));ok(await p.locator('#n-past').isHidden()&&await p.inputValue('#f-date')==='2027-01-16'&&/2月分/.test(await T(p,'#mo-t')),'前の記録を見たまま日が変わったら、今日の乗務に戻る（月も）');
await p.fill('#f-date','2027-01-10');await p.locator('#f-date').blur();ok(await p.inputValue('#f-date')==='2027-01-10','自分で選んだ日付は、そのまま');await p.fill('#f-out','7');ok(await p.evaluate(()=>JG.live().date)==='2027-01-10','選んだ日付で記録される');await p.context().close();
p=await page();await add(p,'町田');await p.click('#rs-b');ok(await p.locator('#toast-b').isVisible(),'足した直後は戻せる');await p.fill('#f-out','52345');ok(await p.locator('#toast').isHidden()&&await p.inputValue('#f-out')==='52345','あとから入力したら「元に戻す」はしまう（入れた数字まで消えない）');
const bk4=await p.evaluate(()=>JG.backup());await p.click('#b-close');await p.fill('#f-out','60000');await p.evaluate(t=>JG.restore(t.replace(/"id":"s/g,'"id":"old')),bk4);ok(await p.evaluate(()=>JG.recs().filter(r=>r.open).length)===1&&await p.inputValue('#f-out')==='60000','バックアップを戻しても、乗務中は1つ');
const q2=await p.context().newPage();await q2.goto(APP);await q2.waitForTimeout(300);await q2.fill('#f-now','60200');await p.fill('#f-sales','50000');await q2.reload();await q2.waitForTimeout(300);ok(await q2.inputValue('#f-out')==='60000'&&await q2.inputValue('#f-now')==='60200'&&await q2.inputValue('#f-sales')==='50,000','2つのタブで書いても、どちらも残る');await q2.close();
await p.click('#b-add');for(const [q,no] of [['かわ',/大月まで/],['おお',/さいたま市/],['みな',/首都高だけ/],['東',/対象外/]]){await p.fill('#q',q);ok(!no.test(await T(p,'#ql'))&&await p.locator('#ql [data-p]').count()>0,'「'+q+'」の打ちかけで、関係のないことわりは出さない')}
await p.fill('#q','くに');ok(/^国立府中/.test(await T(p,'#ql')),'「くに」で国立府中');await p.fill('#q','');await p.locator('#rr [data-road=tomei]').click();await p.click('#fd-a');await p.fill('#q','厚木から');ok(/^厚木/.test(await T(p,'#ql'))&&!/→/.test(await T(p,'#ql')),'「乗った所」の欄で「厚木から」は、乗った所だけを選ぶ');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

p=await page(390,844,null,()=>{const store={},subs=[];window.__net={up:true,store};const wrap=s=>({docs:Object.entries(s).map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))})),metadata:{fromCache:false}}),copy=()=>JSON.parse(JSON.stringify(store)),fire=()=>{const s=copy();setTimeout(()=>subs.forEach(f=>f(wrap(s))),700)};
  const col={doc:id=>({set:b=>new Promise(r=>setTimeout(()=>{store[id]=JSON.parse(JSON.stringify(b));fire();r()},20)),delete:()=>new Promise(r=>setTimeout(()=>{delete store[id];fire();r()},20))}),onSnapshot:f=>{subs.push(f);setTimeout(()=>f(wrap(copy())),30);return ()=>{}}};
  window.claude={use:n=>Promise.resolve(n==='db'?{collection:()=>col}:null)}});
await p.fill('#f-out','52345');let bad=0;for(let i=0;i<4;i++){await p.waitForTimeout(760);if(await p.evaluate(()=>JG.live().out+'/'+JG.live().legs.length)!=='52345/'+i)bad++;await p.click('#b-yen');await p.keyboard.type(String(100+i))}
await p.locator('[data-x="0"]').click();await p.waitForTimeout(1800);ok(bad===0&&await p.evaluate(()=>{const v=Object.values(window.__net.store);return v.length===1&&v[0].out===52345&&v[0].legs.map(l=>l.ya).join()==='101,102,103'&&JG.live().legs.length===3}),'Claude版：保存の知らせが遅れて届いても、入力が前に戻らない（戻った回数 '+bad+'）');
await p.click('#b-close');await p.waitForTimeout(900);await p.locator('#rows button').first().click();await p.click('#b-del');await p.click('#b-del');await p.waitForTimeout(760);ok(await p.locator('#rows button').count()===0,'消した記録も、遅れて届いた一覧で戻ってこない');await p.click('#toast-b');await p.waitForTimeout(1900);ok(await p.locator('#rows button').count()===1&&await p.evaluate(()=>Object.keys(window.__net.store).length)===1,'「元に戻す」も残る');ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('12. 狭い画面・広い画面・夜の色');
for(const [w,h] of [[320,568],[360,640]]){p=await page(w,h);await p.fill('#f-out','352345');const o1=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await add(p,'三郷から市川北');const r=await p.locator('#rs-b').boundingBox();ok(o1&&await p.evaluate(()=>document.getElementById('pp').scrollWidth<=document.getElementById('pp').clientWidth&&document.documentElement.scrollWidth<=innerWidth)&&r.y+r.height<=h+1,w+'pxで横にはみ出さず、「足す」が見える');
  await p.click('#rt-2');await p.click('#rs-b');await p.fill('#f-sales','123456');await p.fill('[data-yb="0"]','12345');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+'pxの記録の画面');ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close()}
p=await page(1180,800,{colorScheme:'dark'});await p.click('#b-add');await p.waitForTimeout(200);const m=await p.locator('.mapw').boundingBox(),q=await p.locator('#pp').boundingBox();ok(q.x>=m.x+m.width-1&&m.height>600,'広い画面では、地図と選ぶ所が横に並ぶ');ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
