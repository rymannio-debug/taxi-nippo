// 全画面・全状態の点検（総点検）: エラー、NaN/undefined、ページの横はみ出し、表やボタンの中身のはみ出し（数字の重なり）、押す場所の小ささ
// iPhone版（390px・ふつう、320px・特大・夜）とClaude版（375px・大）で、日報・一覧・月集計・年集計・地図・設定とシートを全部開く
(async()=>{const pw=require('./pw');const fr=require('./fontroute');
const BR=process.env.BROWSER||'chromium';const b=await pw.chromium.launch();const fs=require('fs'),path=require('path');
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html');const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const pad=n=>String(n).padStart(2,'0'),hm=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
let seed=3;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const PL=['調布市布田一丁目','府中市宮町一丁目','三鷹市下連雀三丁目','新宿区西新宿一丁目','羽田空港第3ターミナル','東京駅','ホテルニューオータニ'];
const D={};let id=0;
for(let y=2025;y<=2026;y++)for(let mo=1;mo<=12;mo++)for(let d=1;d<=28;d+=3){if(y===2026&&(mo>11||(mo===11&&d>19)))continue;const k=y+'-'+pad(mo)+'-'+pad(d);
 const s=7*60,e=26*60,brs=[[12*60,12*60+50],[18*60,18*60+40]],trips=[];let m=s+20;
 while(m<e-30){const br=brs.find(b=>m>=b[0]&&m<b[1]);if(br){m=br[1]+5;continue}const ride=7+Math.floor(rnd()*20);let f=Math.round((420+ride*92+rnd()*560)/10)*10;if(rnd()<.05)f=12000+Math.round(rnd()*9000/10)*10;
  const inb=rnd()<.08;trips.push({id:'r'+(id++),t:hm(m),tin:hm(m),tout:hm(m+ride),fare:f,pay:['cash','cash','card','emoney','qr','app','ticket'][Math.floor(rnd()*7)],from:PL[Math.floor(rnd()*PL.length)],to:PL[Math.floor(rnd()*PL.length)],g1:[35.65+rnd()*.05,139.5+rnd()*.2],g2:[35.65+rnd()*.05,139.5+rnd()*.2],src:['nagashi','wait','app','radio','resv'][Math.floor(rnd()*5)],seg:inb?'inbound':['biz','senior','hosp','shop','drink'][Math.floor(rnd()*5)],inb:inb?{lang:['zh','en','ko'][Math.floor(rnd()*3)],reg:'asia',party:'family',pay:'card'}:undefined,wx:{w:['晴れ','雨','曇り'][Math.floor(rnd()*3)],t:12},ts:id,km:Math.round(ride*.45*10)/10,pax:1+Math.floor(rnd()*3),mukae:rnd()<.1,toll:rnd()<.05?1320:undefined,note:rnd()<.05?'忘れ物の問い合わせ':undefined});
  m+=ride+12+Math.floor(rnd()*40)}
 D[k]={type:'day',date:k,startTime:hm(s),endTime:hm(e),odoStart:50000+id*3,odoEnd:50000+id*3+280,mCount:trips.length,mKm:120,mFare:trips.reduce((a,t)=>a+t.fare,0),cash:null,breaks:brs.map((b,i)=>({id:'b'+k+i,s:hm(b[0]),e:hm(b[1]),ts:1,pl:'調布市'})),trips}}
D['2026-11-20']={type:'day',date:'2026-11-20',startTime:'07:00',odoStart:52310,breaks:[{id:'bx',s:'09:30',e:null,ts:5}],trips:[{id:'t1',t:'07:40',tin:'07:40',tout:'07:58',fare:2400,pay:'cash',ts:900,from:'調布市布田一丁目',to:'府中市宮町一丁目'}]};
const SET={closeDay:20,dayGoal:60000,monthGoal:700000,breakGoal:180,hourGoal:3800,coPreset:'daiwa',name:'山田 太郎',emp:'1234',slips:{'2026-10':{g:331400,n:265200},'2026-04':{g:301000,n:240000,bg:120000,bn:98000}}};
/* WebKit は遅いので、iPhone版の2つだけ（Claude版は Chromium で見る） */
const CFG=(process.env.CFG||(BR==='webkit'?'iphone-390-1-light,iphone-320-1.3-dark':'iphone-390-1-light,iphone-320-1.3-dark,claude-375-1.15-light')).split(',');
const bad=[];const add=(c,v,m)=>{bad.push('['+c+'] '+v+': '+m)};
const scan=(ctx)=>({c:ctx});
for(const cf of CFG){const [mode,w,fsc,th]=cf.split('-');const W=+w,H=W===320?568:844;
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:BR==='chromium',colorScheme:th});await fr(ctx);
 await ctx.route(/nominatim|open-meteo|generativelanguage|cyberjapan|tile\./,r=>r.abort());
 if(mode==='stage'){const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'st-'));require('child_process').execFileSync('python3',[path.join(__dirname,'../tools/stage.py'),path.join(__dirname,'..'),dir+'/test']);
  await ctx.route(/\/test\//,r=>{const f=path.join(dir,'test',decodeURIComponent(new URL(r.request().url()).pathname.split('/test/')[1]||'index.html'));if(!fs.existsSync(f))return r.fulfill({status:404});r.fulfill({status:200,body:fs.readFileSync(f),contentType:f.endsWith('.html')?'text/html':undefined})})}
 const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|ERR_FAILED|status of 404/.test(m.text()))E.push('console: '+m.text().slice(0,160))});
 await p.clock.install({time:new Date(2026,10,20,10,30)});
 await p.addInitScript(([sd,st,mode,fsc])=>{
   if(mode==='claude'||mode==='ctest'){const sample=async(i,o)=>{o&&o.onText&&o.onText({text:'【傾向】\n- テスト [[a1]]'});return {text:'【傾向】\n- テスト [[a1]]\n【改善点】\n- テスト\n【気をつけること】\n- テスト',modelTierApplied:'default'}};sample.limits=async()=>({modelTiers:['quick','default','complex']});
     const mcp={callTool:async()=>{throw {code:'tool_error',message:'x'}}};window.claude={use:n=>Promise.resolve(n==='sample'?sample:n==='mcp'?mcp:null)}}
   if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();
   if(mode==='ctest')localStorage.setItem('taxi-nippo-cmode','test');
   const K=mode==='stage'?'taxi-nippo-stage-':'taxi-nippo-';
   localStorage.setItem(K+'ui-v1',JSON.stringify({fs:+fsc}));window.__st=st},[D,SET,mode,fsc]);
 await p.goto(mode==='stage'?APP.replace('index.html','test/index.html'):APP);await p.waitForTimeout(1500);
 await p.evaluate(([sd,st])=>{days=cleanDays(sd);saveLocal();try{settings=cleanSettings(Object.assign({},settings,st));saveSettings()}catch(e){}render()},[D,SET]);await p.waitForTimeout(300);
 const check=async(v)=>{const r=await p.evaluate(()=>{const out=[],VW=document.documentElement.clientWidth;
   if(document.documentElement.scrollWidth>VW+1)out.push('ページが横にはみ出す '+document.documentElement.scrollWidth+'>'+VW);
   const vis=e=>{if(!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'};
   const txt=[...document.querySelectorAll('body *')].filter(e=>vis(e)&&!e.closest('script,style,.leaflet-container')&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
   const T=txt.map(e=>e.textContent).join('\n');const m=T.match(/NaN|undefined|Infinity|\[object|null円|¥null|null件/g);if(m)out.push('おかしな文字 '+[...new Set(m)].join(','));
   for(const e of txt){const s=getComputedStyle(e);if(s.overflowX!=='visible'||s.display==='inline'||s.textOverflow==='ellipsis')continue;
     if(e.scrollWidth>e.clientWidth+2&&e.clientWidth>0){let p=e,clip=false;while(p=p.parentElement){const ps=getComputedStyle(p);if(ps.overflowX==='auto'||ps.overflowX==='scroll'){clip=true;break}}
       if(!clip||((e.tagName==='TD'||e.tagName==='TH')&&!e.closest('.tw')))out.push('中身がはみ出す '+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+'.'+String(e.className).split(' ')[0]+' 「'+e.textContent.trim().slice(0,24)+'」 '+e.scrollWidth+'>'+e.clientWidth)}
     const q=e.getBoundingClientRect();if(q.right>VW+2&&q.width>0){let p=e,sc=false;while(p=p.parentElement){const ps=getComputedStyle(p);if(ps.overflowX==='auto'||ps.overflowX==='scroll'||ps.overflowX==='hidden'){sc=true;break}}if(!sc)out.push('画面の外 '+e.tagName.toLowerCase()+'.'+String(e.className).split(' ')[0]+' 「'+e.textContent.trim().slice(0,20)+'」 right='+Math.round(q.right))}}
   document.querySelectorAll('button,a[href],input:not([type=hidden]),select,summary,[role=button]').forEach(e=>{if(!vis(e))return;const q=e.getBoundingClientRect();if(q.width<2||q.height<2)return;
     if(e.closest('.leaflet-control-attribution,.leaflet-control-zoom,.mv-body,.manpage'))return;if(e.tagName==='A'&&e.closest('p,.hint,.disp-n,.mnote,small,li'))return;
     if(q.height<43.5||(q.width<43.5&&!e.closest('.mtable,table')))out.push('押す場所が小さい '+(e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+String(e.className).split(' ')[0])+' 「'+(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().slice(0,12)+'」 '+Math.round(q.width)+'x'+Math.round(q.height))});
   return [...new Set(out)]});
   r.forEach(m=>add(cf,v,m));if(E.length){add(cf,v,'エラー '+[...new Set(E)].join(' / '));E.length=0}};
 const go=async h=>{await p.evaluate(h=>{location.hash=h;route()},h);await p.waitForTimeout(350)};
 const clickAll=async sel=>{await p.evaluate(s=>{document.querySelectorAll(s).forEach(e=>{if(e.getClientRects().length)e.click()})},sel);await p.waitForTimeout(300)};
 const cl=async sel=>{const ok=await p.evaluate(s=>{const e=document.querySelector(s);if(e&&e.getClientRects().length){e.click();return true}return false},sel);await p.waitForTimeout(300);return ok};
 // 日報
 await go('#day');await check('日報（休憩中）');
 await p.evaluate(()=>{const d=days['2026-11-20'];d.breaks[0].e='09:50';saveLocal();render()});await p.waitForTimeout(200);await check('日報（空車）');
 await p.evaluate(()=>{ui.mbig=true;saveUi();mFold();render()});await p.waitForTimeout(200);await check('日報（営収を大きく）');await cl('#m-more');await check('日報（内訳）');
 await p.evaluate(()=>{document.getElementById('meta').open=true});await p.waitForTimeout(200);await check('日報（乗務情報・目標）');await p.evaluate(()=>{document.getElementById('meta').open=false});
 if(mode!=='claude'){await cl('#ride-b');await p.clock.runFor(2500);await p.waitForTimeout(300);await check('日報（乗車中）');await cl('#ride-b');await p.clock.runFor(2500);await p.waitForTimeout(400);await check('料金の数字キー');
  await cl('[data-xk="memo"]');await check('メモの画面');await cl('#memo-close');await cl('#np-kf .pmore');await check('その他の支払い');
  await p.evaluate(()=>{try{npClose&&npClose()}catch(e){}});await p.keyboard.press('Escape');await p.waitForTimeout(200)}
 await p.evaluate(()=>{try{openReport('2026-11-19',false)}catch(e){window.__e=e.message}});await p.waitForTimeout(500);await check('日報を1枚で見る');await p.evaluate(()=>{document.getElementById('rv').hidden=true});
 await p.evaluate(()=>{cur='2026-11-19';render()});await p.waitForTimeout(300);await check('日報（帰庫後の日）');await p.evaluate(()=>{cur=defaultDate();render()});
 await cl('#man-b');await p.waitForTimeout(500);await check('マニュアルのシート');await p.evaluate(()=>{const c=document.getElementById('mv-close');c&&c.click()});await p.waitForTimeout(200);
 // 一覧
 await go('#list');await check('一覧 1日分');await cl('[data-ls="month"]');await check('一覧 1か月分');await cl('[data-ls="day"]');
 // 月集計
 await go('#month');await cl('#m-view [data-av="sum"]');await check('月集計 集計');
 for(const c of ['prev','yoy','multi']){if(await cl('#m-cmp [data-cm="'+c+'"]'))await check('月集計 比べる '+c)}
 await cl('#m-view [data-av="ana"]');await check('月集計 分析');await clickAll('#m-ana [data-aopen]');await check('月集計 分析（全部開く）');
 await cl('#m-a10 [data-adv="go"]');await p.waitForTimeout(800);await check('月集計 AIのアドバイス');
 await p.evaluate(()=>{curMonth='2026-04';renderMonth()});await p.waitForTimeout(300);await cl('#m-view [data-av="sum"]');await check('月集計 4月（賞与の月）');await p.evaluate(()=>{const d=document.getElementById('mm-slip-ed');if(d)d.open=true});await check('月集計 給与明細を開く');
 // 年集計
 await go('#year');for(const ym of ['cal','fy','range']){await cl('#ymode [data-ym="'+ym+'"]');await cl('#y-view [data-av="sum"]');await check('年集計 '+ym);for(const c of ['prev','yoy','multi']){if(await cl('#y-cmp [data-cm="'+c+'"]'))await check('年集計 '+ym+' 比べる '+c)}
   await cl('#y-view [data-av="ana"]');await clickAll('#y-ana [data-aopen]');await check('年集計 '+ym+' 分析')}
 await cl('#ymode [data-ym="cal"]');await cl('#y-view [data-av="sum"]');for(let q=1;q<=4;q++){if(await cl('#yq [data-q="'+q+'"]'))await check('年集計 四半期'+q)}
 // 地図
 await go('#map');await p.waitForTimeout(600);await check('地図');
 // 設定
 await go('#set');await p.evaluate(()=>document.querySelectorAll('#v-set details').forEach(d=>d.open=true));await p.waitForTimeout(200);await check('設定');
 if(mode==='iphone'){await p.evaluate(()=>{settings=cleanSettings(Object.assign({},settings,{coPreset:'self',rate:60,cut:400000}));saveSettings();render()});await p.waitForTimeout(200);await check('設定（自分で入れる）')}
 await ctx.close()}
const cat=re=>bad.filter(x=>re.test(x));
ok(!cat(/エラー/).length,'エラーが出ない '+cat(/エラー/).slice(0,5).join(' | '));
ok(!cat(/おかしな文字/).length,'NaN・undefined などが出ない '+cat(/おかしな文字/).slice(0,5).join(' | '));
ok(!cat(/ページが横にはみ出す|画面の外/).length,'ページが横にはみ出さない '+cat(/ページが横にはみ出す|画面の外/).slice(0,5).join(' | '));
ok(!cat(/中身がはみ出す/).length,'表やボタンの文字が隣に重ならない '+cat(/中身がはみ出す/).slice(0,8).join(' | '));
ok(!cat(/押す場所が小さい/).length,'押す場所はどれも44px以上 '+cat(/押す場所が小さい/).slice(0,8).join(' | '));
await b.close()})();
