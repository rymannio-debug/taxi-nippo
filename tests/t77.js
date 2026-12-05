// 帰路高速アプリの除外高速マップ：乗った所 → 降りた所を選ぶと、乗務距離から除ける距離（研修マニュアル27〜28ページの表）が出る
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'kosoku/index.html');
async function page(w,h,opt){const ctx=await b.newContext(Object.assign({viewport:{width:w||390,height:h||844},hasTouch:true,isMobile:(w||390)<700},opt||{}));await fr(ctx);
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;
  await p.addInitScript(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear()});
  await p.goto(APP);await p.waitForTimeout(500);return p}
const T=(p,s)=>p.textContent(s);
const W=v=>+String(v).split(' ')[2];
const ic=(p,re)=>p.locator('#jr-list button').filter({hasText:re}).first();
const res=async p=>(await T(p,'#mr-t'))+' '+(await T(p,'#mr-k'));
const from=async(p,re)=>{await p.locator('#f-from').click();await ic(p,re).click()};

console.log('1. ページの路線図から開く');
let p=await page();
ok(await p.locator('#map-mini path.rt').count()>20,'ページに小さな路線図が出る');
await p.locator('#mp-open').click();await p.waitForTimeout(400);
ok(await p.locator('#mv').isVisible()&&await p.evaluate(()=>document.body.classList.contains('mv-open')),'押すとマップが開く（後ろは動かない）');
ok(await p.locator('#rchips button').count()===18&&/横浜・厚木/.test(await T(p,'#rchips [data-id=tomei]')),'路線のボタンが18。行き先の地名つき');
ok(await T(p,'#mv-step')==='路線（線）を押す','地図の上に、次にすること');
const vb0=await p.getAttribute('#map','viewBox');

console.log('2. 降りたICの名前で探す（いちばん多い使い方：首都高から乗って降りた）');
await p.fill('#jr-q','町田');
ok(await p.locator('#jr-qr button').count()===2&&/東名高速道路/.test(await T(p,'#jr-qr')),'「町田」で横浜町田（東名）と横浜町田JCT（保土ヶ谷BP）');
await p.locator('#jr-qr button').first().click();await p.waitForTimeout(400);
ok(W(await p.getAttribute('#map','viewBox'))<W(vb0)&&await p.locator('#jr-pick').isHidden(),'地図が東名に寄る');
ok(await T(p,'#ff-n')==='東京'&&await T(p,'#ff-s')==='首都高3号から'&&await T(p,'#ft-n')==='横浜町田','乗った所は首都高から（東京）、降りた所は横浜町田');
ok(await res(p)==='東京 → 横浜町田 19.7km'&&/除ける距離・片道/.test(await T(p,'#mr-sub')),'19.7km');
await p.locator('#mr-rt').click();
ok(await res(p)==='東京 ⇄ 横浜町田 39.4km'&&/片道 19\.7km × 2/.test(await T(p,'#mr-sub')),'往復で39.4km（研修マニュアルの例と同じ）');
await p.locator('#mr-add').click();
ok(/^39\.4/.test(await T(p,'#ms-k'))&&await p.locator('#mr-add').isDisabled()&&await T(p,'#mr-add')==='足しました','合計に足す（2回は足せない）');
await p.locator('#mr-ow').click();
ok(await p.locator('#mr-add').isEnabled(),'片道に変えると、また足せる');
ok(/7\.6km/.test(await T(p,'#jr-list button[data-k="i0"]'))&&/降りた所を押して/.test(await T(p,'#jr-step')),'一覧に、乗った所からの距離が並ぶ');
ok(await T(p,'#mv-step')==='降りた所を押す','地図の上の案内も「降りた所」');

console.log('3. 地図の点で選ぶ');
await p.locator('#mp-sel circle.ich[data-i="0"]').dispatchEvent('click');
ok(await res(p)==='東京 → 東名川崎 7.6km','点を押すと降りた所になる（東名川崎 7.6km）');
let bb=await p.locator('#mp-sel circle.ich[data-i="8"]').boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(100);
ok(await T(p,'#ft-n')==='大井松田','点を指で押せる（大井松田）');
ok(await p.locator('#mp-sel text',{hasText:'降 大井松田 57.9'}).count()===1&&await p.locator('#mp-sel text',{hasText:'乗 東京'}).count()===1,'地図に「乗」「降」と距離');

console.log('4. 乗った所を変える');
await p.locator('#f-from').click();
ok(/乗った所を押して/.test(await T(p,'#jr-step'))&&await T(p,'#mv-step')==='乗った所を押す'&&/首都高・ほかの道から入った/.test(await T(p,'#jr-list')),'「乗った所」を押すと、乗った所を選ぶ一覧');
await ic(p,'横浜青葉').click();
ok(await T(p,'#ff-n')==='横浜青葉'&&await T(p,'#ff-s')==='途中のIC'&&/降りた所を押して/.test(await T(p,'#jr-step')),'途中のICを押すと、次は降りた所');
ok(await res(p)==='横浜青葉 → 大井松田 44.6km','降りた所はそのまま、距離が変わる（57.9 − 13.3）');
await ic(p,/^厚木（/).click();ok(await res(p)==='横浜青葉 → 厚木 21.7km','横浜青葉→厚木 21.7km');
await ic(p,/^相模原愛川/).click();ok(await res(p)==='横浜青葉 → 圏央道（外） 相模原愛川 32.6km','圏央道に乗り継いだ所も（45.9 − 13.3）');
await from(p,/^伊勢原JCT/);
ok(await ic(p,/^海老名―/).isDisabled(),'本線の先から乗り継ぎ先は「―」で押せない');
await p.locator('#mp-sel circle.ich[data-i="13"]').dispatchEvent('click');
ok(await p.locator('#mr').evaluate(e=>e.classList.contains('err'))&&/表から出せません/.test(await T(p,'#mr-t')),'地図で押したときは、出せない理由');
await p.locator('#f-from').click();await p.locator('#mp-sel circle.ich[data-o="0"]').dispatchEvent('click');
ok(await T(p,'#ff-n')==='東京','地図の起点（東京）を押して、首都高からに戻せる');

console.log('5. 入口が2つある路線（関越）');
await p.locator('#jr-change').click();await p.locator('#rchips [data-id=kanetsu]').click();await p.waitForTimeout(300);
ok(await T(p,'#ff-n')==='練馬','路線を変えると、乗った所はその路線の起点');
await p.locator('#f-from').click();await p.locator('#jr-list [data-k="o1"]').click();
ok(await T(p,'#ff-n')==='大泉JCT'&&await ic(p,/^大泉JCT/).isDisabled(),'外環の大泉JCTから入った。表にないICは押せない');
await ic(p,'川越').click();ok(await res(p)==='大泉JCT → 川越 20.4km','大泉JCTから川越 20.4km');
await p.locator('#mr-add').click();ok(/^59\.8/.test(await T(p,'#ms-k'))&&(await p.locator('#ms-l li').count())===2&&/合計 59\.8km/.test(await T(p,'#ms-msg')),'合計 39.4 ＋ 20.4 ＝ 59.8km');

console.log('6. 外環（向きは自動）');
await p.locator('#jr-change').click();await p.locator('#rchips [data-id=gaikan]').click();await p.waitForTimeout(300);
ok(/乗った所を押して/.test(await T(p,'#jr-step'))&&(await p.locator('#jr-list button').count())===21,'外環はまず乗った所（21か所）');
ok(/首都高大宮線とつながる/.test(await T(p,'#jr-list [data-k="i4"]')),'JCTには、つながる道');
await ic(p,'美女木JCT').click();
ok(/市川・高谷の方へ（外回り）/.test(await T(p,'#jr-list'))&&/和光・大泉の方へ（内回り）/.test(await T(p,'#jr-list')),'降りた所は、外回り・内回りに分けて並ぶ');
await ic(p,'草加').click();ok(await res(p)==='美女木JCT → 草加 13.9km'&&/外回り/.test(await T(p,'#mr-sub')),'美女木JCT→草加 13.9km（外回り）');
await from(p,'松戸');await ic(p,'京葉JCT').click();
ok(await res(p)==='松戸 → 京葉JCT 5.3km','松戸→京葉JCT 14.8 − 9.5 ＝ 5.3km（研修マニュアルの例）');
await from(p,'三郷南');await ic(p,'三郷JCT').click();
ok(await res(p)==='三郷南 → 三郷JCT 4.1km'&&/内回り/.test(await T(p,'#mr-sub')),'三郷南→三郷JCT 16.2 − 12.1 ＝ 4.1km（内回り・研修マニュアルの例）');
await from(p,/^和光$/);await ic(p,'大泉JCT').click();ok(await res(p)==='和光 → 大泉JCT 3.4km','和光→大泉JCT 3.4km');
await from(p,'三郷JCT');await ic(p,'市川北').click();
ok(/6\.2/.test(await T(p,'#mr-k'))&&await p.locator('#mr-w').isVisible(),'原本で順番が合わない数字には※と注意');

console.log('7. 地図を動かす');
await p.locator('#jr-change').click();await p.locator('#mp-hit [data-r=chuo]').first().dispatchEvent('click');await p.waitForTimeout(400);
ok(await T(p,'#jr-name')==='中央自動車道','地図の線を押すと、その路線になる');
const v1=await p.getAttribute('#map','viewBox'),box=await p.locator('#map').boundingBox();
await p.mouse.move(box.x+120,box.y+120);await p.mouse.down();await p.mouse.move(box.x+190,box.y+150,{steps:6});await p.mouse.up();await p.waitForTimeout(100);
ok(await p.getAttribute('#map','viewBox')!==v1&&await T(p,'#jr-name')==='中央自動車道'&&await T(p,'#ft-n')==='押して選ぶ','指で動かせる（動かしても選んだことにならない）');
const w1=W(await p.getAttribute('#map','viewBox'));await p.locator('#z-in').click();await p.waitForTimeout(350);
ok(W(await p.getAttribute('#map','viewBox'))<w1,'＋で大きく');
await p.locator('#z-all').click();await p.waitForTimeout(350);ok(W(await p.getAttribute('#map','viewBox'))>w1,'「全体」で全部');

console.log('8. 合計を区間のメモへ・残る');
await p.reload();await p.waitForTimeout(500);await p.locator('#mp-open').click();await p.waitForTimeout(300);
ok(/^59\.8/.test(await T(p,'#ms-k')),'開き直しても合計が残る');
await p.locator('#ms-l [data-del="1"]').click();ok(/^39\.4/.test(await T(p,'#ms-k')),'×で1行消せる');
await p.locator('#ms-memo').click();await p.waitForTimeout(100);
ok(await p.locator('#mv').isHidden()&&await p.inputValue('#f-memo')==='東名 東京⇄横浜町田 往復 除外39.4km','「区間のメモに入れる」でメモに入り、マップが閉じる');
ok(/区間のメモに入れました/.test(await T(p,'#msg')),'知らせが出る');
await p.locator('#mp-open').click();await p.waitForTimeout(200);await p.keyboard.press('Escape');ok(await p.locator('#mv').isHidden(),'Escで閉じる');
await p.locator('#mp-open').click();await p.locator('#ms-clr').click();ok(await p.locator('#ms').isVisible(),'消すは1回では消えない');
await p.locator('#ms-clr').click();ok(await p.locator('#ms').isHidden(),'2回押すと消える');
await p.fill('#jr-q','あいうえ');ok(/表にありません/.test(await T(p,'#jr-qr')),'見つからないときの案内');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('9. 狭い画面・広い画面・夜の色');
p=await page(320,640);await p.locator('#mp-open').click();await p.waitForTimeout(300);await p.fill('#jr-q','成田');await p.locator('#jr-qr button').first().click();await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('mv-panel').scrollWidth<=document.getElementById('mv-panel').clientWidth),'320pxで横にはみ出さない');
ok(await res(p)==='高谷JCT → 新空港道 成田 44.9km','「成田」→ 東関道の新空港道 成田 44.9km');
const mr=await p.locator('#mr').boundingBox();ok(mr&&mr.y+mr.height<=641,'結果が画面の下に見えている');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page(1180,800,{colorScheme:'dark'});await p.locator('#mp-open').click();await p.waitForTimeout(300);
const a=await p.locator('.mv-map').boundingBox(),c=await p.locator('#mv-panel').boundingBox();
ok(c.x>=a.x+a.width-1&&a.height>500,'広い画面では地図と選ぶ所が横に並ぶ');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
