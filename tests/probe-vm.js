// 本物の MediaRecorder で：録音 → 送る形式、途中で落ちた録音の復元が音として読めるか、2回目の録音
(async()=>{const T0=__dirname.includes('tests')?'./':'/home/claude/taxi-nippo/tests/';
const pw=require(T0+'pw');const fr=require(T0+'fontroute');const wk=process.env.BROWSER==='webkit';
const b=await pw.chromium.launch(wk?{}:{args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const APP=process.env.APP_URL.replace(/index\.html$/,'voice-memo/index.html'),log=(...a)=>console.log('  [調べ]',...a);
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};let sent=[];
const ctx=await b.newContext({viewport:{width:390,height:664}});await fr(ctx);await ctx.grantPermissions(['microphone']).catch(e=>log('grant',e.message.split('\n')[0]));
await ctx.route(/generativelanguage/,r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});const d=q.postData()||'',m=d.match(/"mime_type":"([^"]+)","data":"([^"]*)"/);if(m)sent.push([m[1],m[2]]);
 const t=m?'テストです。':'{"title":"テスト","oneLine":"a","points":["b"],"todos":[],"facts":[],"tags":[]}';r.fulfill({status:200,headers:H,contentType:'text/event-stream',body:'data: '+JSON.stringify({candidates:[{content:{parts:[{text:t}]},finishReason:'STOP'}]})+'\r\n\r\n'})});
const p=await ctx.newPage();p.on('pageerror',e=>log('pageerror',e.message));await p.goto(APP);await p.evaluate(()=>localStorage.setItem('taxi-nippo-ai-key','AIzaTEST'));await p.reload();await p.waitForTimeout(500);
log('MediaRecorder='+await p.evaluate(()=>typeof MediaRecorder)+' mp4='+await p.evaluate(()=>!!window.MediaRecorder&&MediaRecorder.isTypeSupported('audio/mp4'))+' mediaDevices='+await p.evaluate(()=>!!navigator.mediaDevices));
const dec=(b64)=>p.evaluate(async s=>{try{const u=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),a=new AudioContext(),x=await a.decodeAudioData(u.buffer);return '読めた '+x.duration.toFixed(1)+'秒 '+u.length+'バイト'}catch(e){return '読めない '+e.message}},b64);
const wait=async(re,ms)=>{for(let i=0;i<ms/200;i++){if(re.test(await p.textContent('#msg')))return true;await p.waitForTimeout(200)}return false};
for(let k=1;k<=2;k++){sent=[];await p.click('#rec',{timeout:8000});await p.waitForTimeout(3500);log(k+'回目 録音中',await p.textContent('#rstat'),await p.textContent('#rtime'),'／',await p.textContent('#msg'));if(await p.locator('#recp').isHidden())break;await p.click('#rstop',{timeout:5000});log('終わり',await wait(/保存しました/,15000),await p.textContent('#msg'));for(const [m,d] of sent)log('送った形式',m,await dec(d))}
await p.evaluate(()=>scrollTo(0,0));await p.click('#rec',{timeout:8000});await p.waitForTimeout(8500);await p.reload();await p.waitForTimeout(500);
await p.evaluate(()=>new Promise(r=>{const o=indexedDB.open('voice-memo-db');o.onsuccess=()=>{const t=o.result.transaction('part','readwrite'),s=t.objectStore('part'),q=s.getAll();q.onsuccess=()=>{window.__n=q.result.length;q.result.forEach(x=>{x.ts-=60000;s.put(x)})};t.oncomplete=()=>{o.result.close();r()}}}));log('途中の分',await p.evaluate(()=>window.__n),'個');
await p.reload();await p.waitForTimeout(1200);log('戻った録音',await p.locator('#plist li').count(),'件',await p.textContent('#msg'));
if(await p.locator('#plist li').count()){sent=[];await p.click('#plist [data-act=tx]');await wait(/保存しました/,15000);log(await p.textContent('#msg'));for(const [m,d] of sent)log('戻った録音の形式',m,await dec(d))}
await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(0)})().catch(e=>{console.log('  [調べ] 例外',e.message.split('\n').slice(0,3).join(' / '));process.exit(0)});
