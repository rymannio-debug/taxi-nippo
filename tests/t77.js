// 帰路高速アプリの除外高速マップ：路線と降りたICを選ぶと、乗務距離から除ける距離（研修マニュアル27〜28ページの表）が出る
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

console.log('1. ページの路線図から開く');
let p=await page();
ok(await p.locator('#map-mini path.rt').count()>20,'ページに小さな路線図が出る');
await p.locator('#mp-open').click();await p.waitForTimeout(400);
ok(await p.locator('#mv').isVisible()&&await p.evaluate(()=>document.body.classList.contains('mv-open')),'押すとマップが開く（後ろは動かない）');
ok(await p.locator('#rchips button').count()===18,'路線のボタンが18');
const vb0=await p.getAttribute('#map','viewBox');

console.log('2. 東名：首都高から乗って降りたIC');
await p.locator('#rchips [data-id=tomei]').click();await p.waitForTimeout(400);
ok(W(await p.getAttribute('#map','viewBox'))<W(vb0)&&await p.locator('#jr-pick').isHidden(),'路線を選ぶと、地図がその路線に寄る');
ok(await p.locator('#map .rt.sel').count()===3&&await p.locator('#map .rt.dim').count()>10,'東名（本線と圏央道2本）だけが目立つ');
await ic(p,'横浜町田').click();
ok(await res(p)==='東名 東京→横浜町田 19.7km','東京→横浜町田 19.7km');
await p.check('#mr-rt');
ok(await res(p)==='東名 東京⇄横浜町田（往復） 39.4km'&&/片道 19\.7km × 2/.test(await T(p,'#mr-sub')),'往復で39.4km（研修マニュアルの例と同じ）');
await p.locator('#mr-add').click();ok(/^39\.4/.test(await T(p,'#ms-k')),'合計に足す');
await p.uncheck('#mr-rt');
await p.locator('#mp-sel circle.ich[data-i="0"]').dispatchEvent('click');
ok(await res(p)==='東名 東京→東名川崎 7.6km','地図の点を押しても選べる（東名川崎 7.6km）');
let bb=await p.locator('#mp-sel circle.ich[data-i="8"]').boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(100);
ok(/大井松田/.test(await T(p,'#mr-t')),'地図の点を指で押せる（大井松田）');
ok(await p.locator('#mp-sel text',{hasText:'大井松田 57.9'}).count()===1,'選んだICの名前と距離が地図に出る');

console.log('3. 途中のICから乗ったとき');
await p.check('#jr-mid');ok(/① 乗ったIC/.test(await T(p,'#jr-step'))&&await p.locator('#mr').isHidden(),'まず乗ったICを押す');
await ic(p,'横浜青葉').click();ok(/② 降りたIC.*横浜青葉/.test(await T(p,'#jr-step')),'次に降りたIC');
await ic(p,/^厚木（/).click();ok(await res(p)==='東名 横浜青葉→厚木 21.7km','横浜青葉→厚木 35.0 − 13.3 ＝ 21.7km');
await p.uncheck('#jr-mid');await p.check('#jr-mid');
await ic(p,'横浜町田').click();await ic(p,/^相模原愛川/).click();
ok(await res(p)==='東名 横浜町田→圏央道（外） 相模原愛川 26.2km','圏央道に乗り継いだ所も（45.9 − 19.7）');
await p.uncheck('#jr-mid');await p.check('#jr-mid');
await ic(p,/^伊勢原JCT/).click();await ic(p,/^海老名35\.8/).click();
ok(await p.locator('#mr').evaluate(e=>e.classList.contains('err'))&&/別の線/.test(await T(p,'#mr-t'))&&await p.locator('#mr-add').isDisabled(),'本線の先と乗り継ぎ先は、表から出せないと出る');

console.log('4. 乗った所が2つある路線（関越）');
await p.locator('#jr-change').click();await p.locator('#rchips [data-id=kanetsu]').click();await p.waitForTimeout(300);
ok(!(await p.isChecked('#jr-mid'))&&(await p.locator('#jr-col button').count())===2,'路線を変えると最初から。乗った所が2つ');
await p.locator('#jr-col button',{hasText:'大泉JCT'}).click();
ok(await ic(p,/^大泉JCT/).isDisabled(),'表にないICは押せない');
await ic(p,'川越').click();ok(await res(p)==='関越 大泉JCT→川越 20.4km','大泉JCTから川越 20.4km');
await p.locator('#mr-add').click();ok(/^59\.8/.test(await T(p,'#ms-k'))&&(await p.locator('#ms-l li').count())===2,'合計 39.4 ＋ 20.4 ＝ 59.8km');

console.log('5. 外環（向きと乗ったJCTの列）');
await p.locator('#jr-change').click();await p.locator('#rchips [data-id=gaikan]').click();await p.waitForTimeout(300);
ok((await p.locator('#jr-dir button').count())===2&&(await p.locator('#jr-col button').count())===5,'向き2つ、乗ったJCT 5つ');
await p.locator('#jr-col button',{hasText:'美女木JCT'}).click();
ok(!(await p.locator('#jr-list').textContent()).includes('和光北')&&/美女木JCT.*乗った所/.test(await T(p,'#jr-list .orow')),'乗ったJCTより手前のICは出ない');
await ic(p,'草加').click();ok(await res(p)==='外環 美女木JCT→草加 13.9km','外回り 美女木JCT→草加 13.9km');
await p.locator('#jr-col button',{hasText:'三郷JCT'}).click();await p.check('#jr-mid');
await ic(p,'松戸').click();await ic(p,/^京葉JCT/).click();
ok(await res(p)==='外環 松戸→京葉JCT 5.3km','三郷JCTの列で 14.8 − 9.5 ＝ 5.3km（研修マニュアルの例）');
await p.uncheck('#jr-mid');await ic(p,'市川北').click();
ok(/6\.2/.test(await T(p,'#mr-k'))&&await p.locator('#mr-w').isVisible(),'原本で順番が合わない数字には※と注意');
await p.locator('#jr-dir button',{hasText:'内回り'}).click();
ok(await p.locator('#jr-col button[aria-pressed=true]').textContent()==='三郷JCT','向きを変えても、同じJCTの列のまま');
await p.locator('#jr-col button',{hasText:'京葉JCT'}).click();await p.check('#jr-mid');
await ic(p,'三郷南').click();await ic(p,/^三郷JCT/).click();
ok(await res(p)==='外環 三郷南→三郷JCT 4.1km','内回り 京葉JCTの列で 16.2 − 12.1 ＝ 4.1km（研修マニュアルの例）');
await p.uncheck('#jr-mid');await p.check('#jr-mid');await ic(p,/^三郷JCT/).click();await ic(p,'三郷南').click();
ok(/より先/.test(await T(p,'#mr-t')),'向きと逆に選ぶと注意');

console.log('6. 地図を動かす');
await p.locator('#jr-change').click();await p.locator('#mp-hit [data-r=chuo]').first().dispatchEvent('click');await p.waitForTimeout(400);
ok(await T(p,'#jr-name')==='中央自動車道','地図の線を押すと、その路線になる');
const v1=await p.getAttribute('#map','viewBox'),box=await p.locator('#map').boundingBox();
await p.mouse.move(box.x+120,box.y+120);await p.mouse.down();await p.mouse.move(box.x+190,box.y+150,{steps:6});await p.mouse.up();await p.waitForTimeout(100);
ok(await p.getAttribute('#map','viewBox')!==v1&&await T(p,'#jr-name')==='中央自動車道','指で動かせる（動かしても選び直しにならない）');
const w1=W(await p.getAttribute('#map','viewBox'));await p.locator('#z-in').click();await p.waitForTimeout(350);
ok(W(await p.getAttribute('#map','viewBox'))<w1,'＋で大きく');
await p.locator('#z-all').click();await p.waitForTimeout(350);ok(W(await p.getAttribute('#map','viewBox'))>w1,'「全体」で全部');

console.log('7. 合計を区間のメモへ・残る');
await p.reload();await p.waitForTimeout(500);await p.locator('#mp-open').click();await p.waitForTimeout(300);
ok(/^59\.8/.test(await T(p,'#ms-k')),'開き直しても合計が残る');
await p.locator('#ms-l [data-del="1"]').click();ok(/^39\.4/.test(await T(p,'#ms-k')),'×で1行消せる');
await p.locator('#ms-memo').click();await p.waitForTimeout(100);
ok(await p.locator('#mv').isHidden()&&await p.inputValue('#f-memo')==='東名 東京⇄横浜町田 往復 除外39.4km','「区間のメモに入れる」でメモに入り、マップが閉じる');
ok(/区間のメモに入れました/.test(await T(p,'#msg')),'知らせが出る');
await p.locator('#mp-open').click();await p.waitForTimeout(200);await p.keyboard.press('Escape');ok(await p.locator('#mv').isHidden(),'Escで閉じる');
await p.locator('#mp-open').click();await p.locator('#ms-clr').click();ok(await p.locator('#ms').isVisible(),'消すは1回では消えない');
await p.locator('#ms-clr').click();ok(await p.locator('#ms').isHidden(),'2回押すと消える');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('8. 狭い画面・広い画面・夜の色');
p=await page(320,640);await p.locator('#mp-open').click();await p.waitForTimeout(300);await p.locator('#rchips [data-id=higashikanto]').click();await p.waitForTimeout(300);await ic(p,'成田').click();
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('mv-panel').scrollWidth<=document.getElementById('mv-panel').clientWidth),'320pxで横にはみ出さない');
ok(await res(p)==='東関道 高谷JCT→新空港道 成田 44.9km','新空港道の成田 44.9km');
const mr=await p.locator('#mr').boundingBox();ok(mr&&mr.y+mr.height<=641,'結果が画面の下に見えている');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page(1180,800,{colorScheme:'dark'});await p.locator('#mp-open').click();await p.waitForTimeout(300);
const a=await p.locator('.mv-map').boundingBox(),c=await p.locator('#mv-panel').boundingBox();
ok(c.x>=a.x+a.width-1&&a.height>500,'広い画面では地図と選ぶ所が横に並ぶ');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
