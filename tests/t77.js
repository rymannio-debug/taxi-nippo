// 帰りの高速道路マップ：帰りに乗るICを選ぶと、営業区域（23区・武蔵野市・三鷹市）に入る出口までの高速代の目安・会社負担で足りるか・除ける距離が出る
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'kosoku/index.html');
async function page(w,h,opt){const ctx=await b.newContext(Object.assign({viewport:{width:w||390,height:h||844},hasTouch:true,isMobile:(w||390)<700},opt||{}));await fr(ctx);
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.clock.install({time:new Date(2026,11,5,9,30)});
  await p.addInitScript(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear()});
  await p.goto(APP);await p.waitForTimeout(500);return p}
const T=(p,s)=>p.textContent(s);
const W=v=>+String(v).split(' ')[2];
const ic=(p,re)=>p.locator('#jr-list button').filter({hasText:re}).first();
const keys=async(p,s)=>{await p.waitForTimeout(300);for(const ch of s)await p.locator('#keys [data-k="'+ch+'"]').click()};
const yen=async p=>(await T(p,'#mr-k')).replace(/[^\d,]/g,'');
async function sales(p,v,toll){await p.locator('#f-sales').click();await p.waitForTimeout(300);await p.locator('#keys [data-k="clr"]').click();await keys(p,v);await p.locator('#k-ok').click();
  if(toll!=null){await p.locator('#keys [data-k="clr"]').click();await keys(p,toll)}await p.locator('#k-ok').click()}
const open=async p=>{await p.locator('#b-map').click();await p.waitForTimeout(400)};
const find=async(p,q)=>{await p.fill('#jr-q',q);await p.locator('#jr-qr button').first().click();await p.waitForTimeout(300)};

console.log('1. 会社負担の判断（看板）');
let p=await page();
await sales(p,'66000','2600');
ok(/自己負担 200円。営収があと約5,500円（税込）増えれば全額会社負担/.test(await T(p,'#o-verdict')),'高速代2,600円：自己負担200円、営収があと5,500円で全額 → '+await T(p,'#o-verdict'));
await p.locator('#f-toll').click();await p.waitForTimeout(300);await p.locator('#keys [data-k="clr"]').click();await keys(p,'1320');await p.locator('#k-ok').click();
ok(/全額会社負担です（上限まであと 1,080円）/.test(await T(p,'#o-verdict')),'高速代1,320円：全額会社負担（あと1,080円）');

console.log('2. 帰りに乗るICで探す（首都圏に帰る）');
await open(p);
ok(await p.locator('#mv').isVisible()&&/上限\s*2,400/.test(await T(p,'#tl-cap'))&&!(await p.isChecked('#tl-night')),'看板のボタンでマップ。上限2,400円、昼は深夜割引なし');
ok(await T(p,'#mv-step')==='帰りに乗るIC（点）か路線を押す','次にすることの案内');
ok(await p.locator('#mp-sel circle.vd.v-ok').count()>50&&await p.locator('#mp-sel circle.vd.v-ng').count()+await p.locator('#mp-sel circle.vd.v-mid').count()>=5,'地図の全部のICが、乗ってOK（緑）・ギリギリ（黄）・自己負担（赤）で色分け');
await p.fill('#jr-q','町田');
ok(/横浜町田.*約800円/.test(await T(p,'#jr-qr button:first-child'))&&await p.locator('#jr-qr button:first-child .vdot.v-ok').count()===1,'「町田」→ 横浜町田 約800円（緑）');
await p.locator('#jr-qr button').first().click();await p.waitForTimeout(400);
ok(await T(p,'#ff-n')==='横浜町田'&&await T(p,'#ft-n')==='東京IC（世田谷区）'&&/23区・武蔵野市・三鷹市に入って最初の出口/.test(await T(p,'#ft-s')),'乗るIC 横浜町田 → 東京IC（世田谷区）で降りる');
ok(await yen(p)==='800'&&/乗ってOK：全額会社負担の見込み（上限まであと 1,600円）/.test(await T(p,'#mr-j')),'約800円、乗ってOK（あと1,600円）');
const legs=await p.locator('#mr-legs li').allTextContents();
ok(legs.length===1&&/東名 横浜町田 → 東京.*800円/.test(legs[0]),'内訳：東名800円だけ（東京ICで降りるので首都高なし） '+legs.join(' / '));
ok(/^19\.7/.test(await T(p,'#mr-jg'))&&/帰りだけ/.test(await T(p,'#mr-jgs')),'除ける距離 19.7km');
await p.locator('#mr-rt').click();ok(/^39\.4/.test(await T(p,'#mr-jg')),'行きも高速なら往復 39.4km');
await p.locator('#mr-add').click();ok(/^39\.4/.test(await T(p,'#ms-k'))&&await p.locator('#mr-add').isDisabled(),'距離を合計に足す');
await p.locator('#mr-ow').click();
await p.check('#tl-night');ok(await yen(p)==='560','深夜割引：東名3割引で560円');
await p.uncheck('#tl-night');

console.log('3. 遠くから・ギリギリ・降りる所を変える');
await ic(p,'御殿場').click();
ok(await yen(p)==='2,620'&&/自己負担 約220円/.test(await T(p,'#mr-j'))&&/営収があと約8,800円（税込）/.test(await T(p,'#mr-more')),'御殿場：2,620円（ETC普通車の料金と同じ）、自己負担約220円、営収があと8,800円');
await ic(p,'足柄SIC').click();ok(await yen(p)==='2,550'&&await p.locator('#mr-j.v-mid').count()===1&&/ギリギリ：約150円 自己負担になるかも/.test(await T(p,'#mr-j')),'足柄SIC：約2,550円はギリギリ（目安なので）');
await ic(p,/^厚木（/).click();ok(await yen(p)==='1,300'&&/^35\.0/.test(await T(p,'#mr-jg')),'厚木：1,300円、35.0km');
await p.locator('#f-to').click();ok(/降りる所を押して/.test(await T(p,'#jr-step'))&&/23区・武蔵野・三鷹まで高速で帰る/.test(await T(p,'#jr-list'))&&/東京IC（世田谷区）で降りる/.test(await T(p,'#jr-list')),'「降りる所」を押すと、降りる所の一覧');
await ic(p,'横浜町田').click();ok(await yen(p)==='660'&&/^15\.3/.test(await T(p,'#mr-jg')),'途中の横浜町田で降りる：660円、15.3km');
await p.locator('#f-to').click();await p.locator('#jr-list [data-k="d"]').click();ok(await T(p,'#ft-n')==='東京IC（世田谷区）','23区まで高速に戻せる');

console.log('4. いろいろな路線');
await p.locator('#jr-change').click();await find(p,'草加');
ok(await yen(p)==='830'&&/外環 草加 → 三郷JCT.*400円/.test(await T(p,'#mr-legs'))&&/加平/.test(await T(p,'#mr-legs'))&&await T(p,'#ft-n')==='首都高 加平（足立区）'&&/^7\.2/.test(await T(p,'#mr-jg')),'外環 草加：三郷JCT→首都高 加平（足立区）がいちばん安い 830円、7.2km');
await p.locator('#jr-change').click();await find(p,'川越');
ok(await yen(p)==='850'&&await T(p,'#ft-n')==='練馬IC（練馬区）'&&/^21\.2/.test(await T(p,'#mr-jg')),'関越 川越：練馬ICまで 850円、21.2km');
await p.locator('#jr-change').click();await find(p,'幕張');
ok(await yen(p)==='330'&&await T(p,'#ft-n')==='篠崎IC（江戸川区）','京葉道路 幕張：篠崎ICまで330円');
await p.check('#tl-night');ok(await yen(p)==='330','深夜：京葉道路は深夜割引なし');await p.uncheck('#tl-night');
await p.locator('#jr-change').click();await find(p,'岩槻');ok(/扇大橋/.test(await T(p,'#ft-n'))&&/加賀・鹿浜橋では降りられません/.test(await T(p,'#mr-legs')),'東北道：首都高川口線の上りは扇大橋（足立区）まで');
await p.locator('#jr-change').click();await p.fill('#jr-q','袖ケ浦');await p.locator('#jr-qr button').filter({hasText:/^袖ケ浦東京湾アクアライン/}).click();await p.waitForTimeout(300);ok(/空港中央/.test(await T(p,'#ft-n'))&&/320円/.test(await T(p,'#mr-legs')),'アクアライン：首都高 空港中央（大田区）まで320円');
await p.locator('#jr-change').click();await p.locator('#rchips [data-id=odaatsu]').click();await ic(p,'平塚').click();
ok(/一部の料金/.test(await T(p,'#mr-k'))&&/料金は入っていません/.test(await T(p,'#mr-legs'))&&await p.locator('#mr-j.v-ok').count()===0,'小田原厚木：料金がわからない区間は「＋一部の料金」で、緑にしない');

console.log('5. 地図で選ぶ・高速代に入れる');
await p.locator('#jr-change').click();await p.locator('#mp-hit [data-r=chuo]').first().dispatchEvent('click');await p.waitForTimeout(400);
ok(await T(p,'#jr-name')==='中央自動車道'&&await T(p,'#mv-step')==='帰りに乗るICを押す','地図の線を押すと、その路線');
await p.locator('#mp-sel circle.ich[data-i="3"]').dispatchEvent('click');
ok(await T(p,'#ff-n')==='八王子'&&/八王子 \d/.test(await p.locator('#mp-sel text.on').textContent()),'地図の点を押すと、そのICから帰る目安（地図にも金額）');
const v1=await p.getAttribute('#map','viewBox'),box=await p.locator('#map').boundingBox();
await p.mouse.move(box.x+120,box.y+120);await p.mouse.down();await p.mouse.move(box.x+190,box.y+150,{steps:6});await p.mouse.up();await p.waitForTimeout(100);
ok(await p.getAttribute('#map','viewBox')!==v1&&await T(p,'#ff-n')==='八王子','指で動かせる（選び直しにならない）');
const w1=W(await p.getAttribute('#map','viewBox'));await p.locator('#z-in').click();await p.waitForTimeout(350);ok(W(await p.getAttribute('#map','viewBox'))<w1,'＋で大きく');
const hy=await yen(p);await p.locator('#mr-use').click();await p.waitForTimeout(200);
ok(await p.locator('#mv').isHidden()&&await p.inputValue('#f-toll')===hy.replace(/,/g,'')&&/高速代の目安/.test(await T(p,'#msg')),'「この目安を高速代に入れる」で高速代に入り、看板も変わる（'+hy+'円）');
ok(!(await p.locator('#o-verdict').isHidden()),'看板に判断が出る');

console.log('6. 合計・残る・営収がないとき');
await p.reload();await p.waitForTimeout(500);await open(p);
ok(/^39\.4/.test(await T(p,'#ms-k')),'開き直しても除ける距離の合計が残る');
await p.locator('#ms-memo').click();ok(/除外39\.4km/.test(await p.inputValue('#f-memo')),'合計を区間のメモに入れる: '+await p.inputValue('#f-memo'));
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page();await open(p);
ok(/営収が入っていません/.test(await T(p,'#tl-cap'))&&await p.locator('#mp-sel circle.vd.v-na').count()>100,'営収がないと色なし（灰色）');
await find(p,'町田');ok(/営収を入れると/.test(await T(p,'#mr-j'))&&await yen(p)==='800','目安は出て、判断は「営収を入れると」');
await p.locator('#tl-sales').click();await p.waitForTimeout(300);ok(await p.locator('#mv').isHidden()&&await p.locator('#pad').isVisible(),'「営収を入れる」で数字キー');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();

console.log('7. 狭い画面・広い画面・夜の色');
p=await page(320,640);await sales(p,'50000');await open(p);await find(p,'成田');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('mv-panel').scrollWidth<=document.getElementById('mv-panel').clientWidth),'320pxで横にはみ出さない');
ok(/高谷JCT|宮野木/.test(await T(p,'#mr-legs'))&&/葛西|篠崎/.test(await T(p,'#ft-n')),'成田：東関道から葛西か篠崎へ');
const mr=await p.locator('#mr').boundingBox();ok(mr&&mr.y<640,'結果が画面に見えている');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
p=await page(1180,800,{colorScheme:'dark'});await open(p);
const a=await p.locator('.mv-map').boundingBox(),c=await p.locator('#mv-panel').boundingBox();
ok(c.x>=a.x+a.width-1&&a.height>500,'広い画面では地図と選ぶ所が横に並ぶ');
ok(!p.E.length,'エラーなし '+p.E.join('/'));await p.context().close();
await b.close()})();
