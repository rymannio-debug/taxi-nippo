// ボイスメモ要約（voice-memo/）：Geminiのキー（日報アプリと共通）・文字の要約・ボイスメモの音声の取り込み・読めない形式を WAV に直して送り直す・削除と元に戻す・Claude版の案内
// Gemini には実際にはつながず、ここで答えを作る
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'voice-memo/index.html');
const SUM={title:'明日の点検と洗車',oneLine:'明日8時に車庫で点検し、帰りに洗車を予約する。',points:['明日は朝8時に車庫で点検','帰りに洗車の予約を入れる'],todos:['洗車の予約（明日の帰り）'],facts:[{label:'日時',value:'明日 8:00'},{label:'場所',value:'車庫'}],tags:['仕事','点検']};
const TR='えーと、明日は朝8時に車庫で点検。帰りに洗車の予約を入れる。';
/* 1秒・8kHz・16bit のWAV（ボイスメモのファイルの代わり） */
function wav(){const n=8000,bf=Buffer.alloc(44+n*2);bf.write('RIFF',0);bf.writeUInt32LE(36+n*2,4);bf.write('WAVE',8);bf.write('fmt ',12);bf.writeUInt32LE(16,16);bf.writeUInt16LE(1,20);bf.writeUInt16LE(1,22);bf.writeUInt32LE(8000,24);bf.writeUInt32LE(16000,28);bf.writeUInt16LE(2,32);bf.writeUInt16LE(16,34);bf.write('data',36);bf.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)bf.writeInt16LE(Math.round(Math.sin(i/8000*2*Math.PI*440)*8000),44+i*2);return bf}
const G={calls:[],mode:'ok',m4aBad:false,failOnce:0,cut:false,delay:0};
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
async function gemini(ctx){await ctx.route(/generativelanguage\.googleapis\.com/,async r=>{
  const q=r.request(),u=q.url();
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
  const js=(s,o)=>r.fulfill({status:s,contentType:'application/json',headers:H,body:JSON.stringify(o)});
  const sse=a=>r.fulfill({status:200,contentType:'text/event-stream',headers:H,body:a.map(o=>'data: '+JSON.stringify(o)+'\r\n\r\n').join('')}).catch(()=>{});
  const say=(t,fin)=>{const k=Math.ceil(t.length/2);return sse([{candidates:[{content:{parts:[{text:'（考え中）',thought:true}]}}]},{candidates:[{content:{parts:[{text:t.slice(0,k)}]}}]},{candidates:[{content:{parts:[{text:t.slice(k)}]},finishReason:fin||'STOP'}]}])};
  if(q.method()==='GET')return js(200,{models:[]});
  const body=JSON.parse(q.postData()||'{}'),parts=((body.contents||[])[0]||{}).parts||[];
  const au=parts.find(p=>p.inline_data),tx=(parts.find(p=>p.text)||{}).text||'';
  if(G.delay)await new Promise(x=>setTimeout(x,G.delay));
  G.calls.push({think:((body.generationConfig||{}).thinkingConfig||{}).thinkingLevel,url:u,key:q.headers()['x-goog-api-key'],model:(u.match(/models\/([^:]+):/)||[])[1],json:(body.generationConfig||{}).responseMimeType,mime:au&&au.inline_data.mime_type,data:au&&au.inline_data.data,text:tx});
  if(G.mode==='abort'||(G.failOnce&&G.failOnce--))return r.abort('failed').catch(()=>{});
  if(G.hang){G.hang--;return}
  if(G.noThink&&(body.generationConfig||{}).thinkingConfig)return js(400,{error:{message:'Thinking level is not supported for this model.',status:'INVALID_ARGUMENT'}});
  if(G.mode==='empty')return sse([{candidates:[{content:{parts:[{text:''}]},finishReason:'MAX_TOKENS'}]}]);
  if(G.mode==='429')return js(429,{error:{message:'Resource has been exhausted',status:'RESOURCE_EXHAUSTED'}});
  if(au){if(G.m4aBad&&au.inline_data.mime_type==='audio/m4a')return js(400,{error:{message:'Unsupported MIME type: audio/m4a',status:'INVALID_ARGUMENT'}});return say(TR,G.cut?'MAX_TOKENS':'STOP')}
  if(/「はい」/.test(tx))return say('はい');
  return say(JSON.stringify(SUM));
})}
async function page(opt){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});if(opt&&opt.clock)await ctx.clock.install();await fr(ctx);await gemini(ctx);
  if(opt&&opt.rec)await ctx.grantPermissions(['microphone']).catch(()=>{});
  if(opt&&opt.rec)await ctx.addInitScript(w=>{
    /* 偽のマイク：止めると1秒のWAVを返す（iPhoneのSafariと同じく audio/mp4 で録る） */
    /* WebKit では途中で本物の getUserMedia に戻ることがあるので、MediaDevices の元（prototype）にも入れる。呼ばれた回数を数える */
    let md=navigator.mediaDevices;if(!md){md={};Object.defineProperty(navigator,'mediaDevices',{value:md,configurable:true})}
    window.__mic='ok';window.__gum=0;window.__tr=[];
    const gum=async()=>{window.__gum++;await new Promise(r=>setTimeout(r,window.__wait||0));const tr={stop(){this.off=true},onended:null,kind:'audio'};if(window.__mic==='deny'){const e=new Error('denied');e.name='NotAllowedError';throw e}window.__tr.push(tr);return{getTracks:()=>[tr],getAudioTracks:()=>[tr]}};
    md.getUserMedia=gum;try{if(window.MediaDevices)MediaDevices.prototype.getUserMedia=gum}catch(e){}
    class FMR{constructor(st,o){this.mimeType=(o&&o.mimeType)||'audio/mp4';this.state='inactive'}static isTypeSupported(t){return t==='audio/mp4'}
      start(){this.state=window.__rs='recording';this.iv=setInterval(()=>{if(this.state==='recording')this.ondataavailable({data:new Blob([new Uint8Array(50)],{type:this.mimeType})})},window.__slice||1e9)}pause(){this.state=window.__rs='paused'}resume(){this.state=window.__rs='recording'}
      stop(){clearInterval(this.iv);this.state=window.__rs='inactive';setTimeout(()=>{const b=Uint8Array.from(atob(w),c=>c.charCodeAt(0));this.ondataavailable&&this.ondataavailable({data:new Blob([b],{type:this.mimeType})});this.onstop&&this.onstop()},30)}}
    window.MediaRecorder=FMR;
  },wav().toString('base64'));
  if(opt&&opt.cdb)await ctx.addInitScript(s=>{ /* 偽のデータベース（Claude版）：書けない・答えが遅い、を切りかえられる */
    const w=ms=>new Promise(r=>setTimeout(r,ms)),D=window.__D={},O=window.__O={noWrite:sessionStorage.nw==='1',slow:10},subs=[];
    const snap=()=>({docs:Object.values(D).map(v=>({id:v.id,data:()=>Object.freeze({...v})}))}),fire=()=>setTimeout(()=>subs.forEach(f=>f(snap())),5);
    const db={doc:k=>({set:async v=>{await w(5);if(O.noWrite)throw{code:'unavailable'};D[v.id]=v;fire()},delete:async()=>{delete D[k.split('/').pop()];fire()}}),collection(){const q={orderBy:()=>q,limit:()=>q,onSnapshot(f){subs.push(f);fire()}};return q}};
    window.claude={use:async n=>n==='sample'?async()=>{await w(O.slow);return{text:JSON.stringify(s)}}:n==='db'?db:n==='user'?{id:async()=>'u1'}:null}},SUM);
  if(opt&&opt.claude)await ctx.addInitScript(s=>{window.claude={use:async n=>n==='sample'?async()=>({text:JSON.stringify(s)}):null}},SUM);
  const p=await ctx.newPage();const E=[];p.on('pageerror',e=>E.push(e.message));p.E=E;await p.goto(APP);await p.waitForTimeout(400);return p}
const T=(p,s)=>p.textContent(s);
const waitMsg=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('msg').textContent),re.source,{timeout:15000}).then(()=>true,()=>false);
const items=p=>p.locator('#list .item').count();

console.log('1. 開いたとき（単体版・キーなし）');
let p=await page();
ok(await p.evaluate(()=>document.documentElement.className)==='solo'&&await p.locator('#set').isVisible(),'単体版：Geminiのキーの設定が出る');
ok(await T(p,'#rt')==='金曜の打ち合わせ準備'&&await p.locator('#sn').isVisible(),'見本の要約が出る');
ok(/キーが入っていません/.test(await T(p,'#kline')),'キーがないことを案内');
await p.locator('#audio').click();
ok(/Geminiのキー/.test(await T(p,'#msg')),'キーがないまま「音声を取り込む」→ キーを入れるよう案内');

console.log('2. キー（日報アプリと共通）');
await p.fill('#key','AIzaTEST');await p.locator('#ksave').click();
await p.waitForFunction(()=>/保存しました/.test(document.getElementById('kst').textContent),null,{timeout:10000}).catch(()=>{});
ok(await p.evaluate(()=>localStorage.getItem('taxi-nippo-ai-key'))==='AIzaTEST','確かめて保存 → 日報アプリと同じ場所（taxi-nippo-ai-key）に入る');
ok(/日報アプリと共通/.test(await T(p,'#kline')),'「日報アプリと共通のキー」と出る');

console.log('3. 文字を要約');
await p.fill('#txt','明日は朝8時に車庫で点検、帰りに洗車の予約');
G.calls=[];await p.locator('#go').click();
ok(await waitMsg(p,/要約して保存しました/),'「要約する」→ 要約して保存');
ok(await T(p,'#rt')===SUM.title&&await p.locator('#rp li').count()===2&&await p.locator('#rd input').count()===1&&await p.locator('#rf dd').count()===2,'タイトル・要点2・やること1・日時など2');
ok(G.calls.length===1&&/:streamGenerateContent\?alt=sse$/.test(G.calls[0].url)&&G.calls[0].key==='AIzaTEST'&&G.calls[0].json==='application/json'&&/明日は朝8時/.test(G.calls[0].text),'Geminiにキーと本文を送り、答えを少しずつ（SSE）受け取る');
ok(await items(p)===1&&await T(p,'#go')==='もう一度要約する','一覧に1件。ボタンは「もう一度要約する」');
await p.locator('#rd input').first().check();await p.waitForTimeout(200);
await p.reload();await p.waitForTimeout(600);
ok(await items(p)===1&&/明日は朝8時/.test(await p.inputValue('#txt'))&&await T(p,'#rt')===SUM.title,'開き直しても残る（端末の中に保存）');
ok(await p.locator('#rd input').first().isChecked(),'やることのチェックも残る');

console.log('4. ボイスメモの音声を取り込む');
G.calls=[];await p.evaluate(()=>{document.getElementById('msg').textContent=''});
await p.setInputFiles('#afile',{name:'新規録音 3.m4a',mimeType:'audio/x-m4a',buffer:wav()});
ok(await waitMsg(p,/音声を文字にして要約し、保存しました/),'m4a を選ぶ → 文字起こしして要約・保存');
const a=G.calls.find(c=>c.mime);
ok(a&&a.mime==='audio/m4a'&&a.data.startsWith('UklGR')&&a.model==='gemini-flash-latest','音声はそのまま audio/m4a で送る（まず Flash）');
ok(G.calls.length===2&&G.calls[1].text.includes('明日は朝8時に車庫で点検'),'文字起こしを要約にまわす');
ok((await p.inputValue('#txt'))===TR,'文字起こしが入力欄に入る');
ok(await items(p)===2&&/音声/.test(await T(p,'#list .item:first-child .mut'))&&/音声/.test(await T(p,'#when')),'一覧の先頭に「音声」のメモ');
ok(await p.locator('#acard').isHidden()&&!(await p.locator('#audio').isDisabled()),'終わったら進み具合が消え、ボタンが戻る');

console.log('5. 読めない形式は WAV に直して送り直す');
G.calls=[];G.m4aBad=true;await p.evaluate(()=>{document.getElementById('msg').textContent=''});
await p.setInputFiles('#afile',{name:'録音.qta',mimeType:'',buffer:wav()});
ok(await waitMsg(p,/音声を文字にして要約し、保存しました/),'qta → 断られても WAV に直して取り込める');
const au=G.calls.filter(c=>c.mime);
const hdr=au[1]?Buffer.from(au[1].data.slice(0,64),'base64'):Buffer.alloc(44);
ok(au.length===2&&au[0].mime==='audio/m4a'&&au[1].mime==='audio/wav'&&hdr.toString('ascii',0,4)==='RIFF'&&[16000,22050].includes(hdr.readUInt32LE(24))&&hdr.readUInt16LE(22)===1,'1回目 audio/m4a（断られる）→ 2回目 1チャンネルのWAV（'+(au[1]?hdr.readUInt32LE(24):'-')+'Hz）');
ok(await items(p)===3,'一覧に3件');
G.m4aBad=false;
await p.setInputFiles('#afile',{name:'memo.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});
ok(/音声のファイルを選んで/.test(await T(p,'#msg')),'音声でないファイルは断る');

console.log('6. 削除と元に戻す');
await p.locator('#list .del').first().click();await p.waitForTimeout(200);
ok(await items(p)===2&&await p.locator('#toast').isVisible(),'削除 → 2件、「元に戻す」が出る');
await p.locator('#undo').click();await p.waitForTimeout(300);
ok(await items(p)===3,'元に戻す → 3件');
await p.reload();await p.waitForTimeout(600);
ok(await items(p)===3,'開き直しても3件');

console.log('6b. メモをリセット');
ok(!(await p.locator('#reset').isDisabled())&&await p.locator('#rst').isHidden(),'「メモをリセット」が押せる。確かめる欄はまだ出ない');
await p.locator('#reset').click();
ok(await p.locator('#rst').isVisible()&&/3件/.test(await T(p,'#rst-n')),'押すと「保存したメモ 3件と、入力中の文をすべて消します」');
await p.locator('#rst-no').click();
ok(await p.locator('#rst').isHidden()&&await items(p)===3,'やめる → 何も消えない');
await p.locator('#reset').click();await p.locator('#rst-ok').click();await p.waitForTimeout(300);
ok(await items(p)===0&&(await p.inputValue('#txt'))===''&&await T(p,'#rt')==='金曜の打ち合わせ準備'&&await p.locator('#reset').isDisabled(),'すべて消す → 0件・入力欄も空・見本に戻る');
ok(await p.evaluate(()=>localStorage.getItem('taxi-nippo-ai-key'))==='AIzaTEST','Geminiのキーは残る');
await p.locator('#undo').click();await p.waitForTimeout(400);
ok(await items(p)===3&&(await p.inputValue('#txt'))===TR&&await T(p,'#rt')===SUM.title,'元に戻す → 3件と入力中の文が戻る');
await p.locator('#reset').click();await p.locator('#rst-ok').click();await p.waitForTimeout(300);
await p.reload();await p.waitForTimeout(600);
ok(await items(p)===0&&(await p.inputValue('#txt'))==='','消したあと開き直しても0件');

console.log('7. 回数の上限');
G.mode='429';
await p.locator('#new').click();await p.fill('#txt','テスト');await p.locator('#go').click();
ok(await waitMsg(p,/無料で使える回数/),'429 → 無料の回数を超えたと案内');
G.mode='ok';
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));

console.log('8. Claude版（同じファイル）');
let c=await page({claude:true});
ok(await c.evaluate(()=>document.documentElement.className)==='claude'&&await c.locator('#set').isHidden()&&await c.locator('#kline').isHidden(),'Claude版：Geminiの設定は出ない');
ok(await T(c,'#audio')==='録音・ボイスメモの取り込みをするには'&&await c.locator('#rec').isHidden(),'録音ボタンは出ず、ボタンは「録音・取り込みをするには」');
await c.locator('#audio').click();await c.waitForTimeout(300);
ok(await c.evaluate(()=>document.getElementById('guide').open)&&/単体版/.test(await T(c,'#guide .only-claude'))&&/文字起こしをコピー/.test(await T(c,'#guide .only-claude'))&&/録音/.test(await T(c,'#guide .only-claude')),'押すと、単体版とボイスメモの文字起こしの案内が開く');
await c.fill('#txt','明日は朝8時に車庫で点検');await c.locator('#go').click();
ok(await waitMsg(c,/要約して保存しました/)&&await T(c,'#rt')===SUM.title,'Claudeで要約して保存');
await c.locator('#reset').click();
ok(await c.locator('#rst .only-solo').isHidden(),'Claude版のリセットの説明に Gemini のキーは出ない');
await c.locator('#rst-ok').click();await c.waitForTimeout(300);
ok(await items(c)===0,'Claude版でもリセットできる');
ok(c.E.length===0,'ページのエラーなし '+c.E.join(' / '));

console.log('10. 録音して文字にする');
G.mode='ok';
p=await page({rec:true});
await p.fill('#key','AIzaTEST');await p.locator('#ksave').click();
await p.waitForFunction(()=>/保存しました/.test(document.getElementById('kst').textContent),null,{timeout:10000}).catch(()=>{});
const pn=()=>p.locator('#plist li').count();
ok(await p.locator('#rec').isVisible()&&await p.locator('#recp').isHidden(),'「録音する」が出る');
await p.locator('#rec').click();await p.waitForTimeout(1300);
ok(await p.locator('#recp').isVisible()&&await T(p,'#rstat')==='録音中'&&await T(p,'#rtime')==='0:01','録音中：時間が進む（'+await T(p,'#rtime')+'）');
ok(await p.locator('#rec').isDisabled()&&await p.locator('#audio').isDisabled(),'録音中は、録音・取り込みのボタンは押せない');
await p.locator('#rpause').click();await p.waitForTimeout(1100);
ok(await T(p,'#rstat')==='一時停止中'&&await T(p,'#rpause')==='再開'&&await p.evaluate(()=>window.__rs)==='paused'&&await T(p,'#rtime')==='0:01','一時停止：時間が止まる');
await p.locator('#rpause').click();
ok(await p.evaluate(()=>window.__rs)==='recording'&&await T(p,'#rstat')==='録音中','再開');
G.calls=[];await p.locator('#rstop').click();
ok(await waitMsg(p,/録音を文字にして要約し、保存しました/),'止めて文字にする → 文字起こし・要約・保存');
const ra=G.calls.find(c=>c.mime);
ok(ra&&ra.mime==='audio/m4a'&&ra.data.startsWith('UklGR'),'録音（audio/mp4）を audio/m4a で送る');
ok(/録音 \d+秒$/.test(await T(p,'#when'))&&/録音/.test(await T(p,'#list .item:first-child .mut'))&&await p.locator('#pend').isHidden(),'「録音」のメモになり、残しておいた録音は消える：'+await T(p,'#when'));
ok(await p.locator('#fullw').isVisible()&&(await T(p,'#full'))===TR&&/文字起こし（全文・\d+字）/.test(await T(p,'#fsum')),'要約の欄に文字起こしの全文');
ok(await p.locator('#recp').isHidden()&&!(await p.locator('#rec').isDisabled()),'録音の欄が閉じ、ボタンが戻る');
G.mode='abort';await p.locator('#rec').click();await p.waitForTimeout(300);await p.locator('#rstop').click();
ok(await waitMsg(p,/通信できませんでした.*録音は残してあります/),'電波がない → 録音は残してあると案内');
ok(await pn()===1&&await p.locator('#pend').isVisible(),'「まだ文字にしていない録音」に1件');
await p.reload();await p.waitForTimeout(600);
ok(await pn()===1,'開き直しても録音は残る');
G.mode='ok';await p.locator('#plist [data-act=tx]').click();
ok(await waitMsg(p,/録音を文字にして要約し、保存しました/)&&await pn()===0&&await p.locator('#pend').isHidden(),'「文字にする」→ 文字にして保存し、残しておいた録音は消える');
const nc=G.calls.length;
await p.locator('#rec').click();await p.waitForTimeout(200);await p.locator('#rcancel').click();await p.waitForTimeout(300);
ok(/取り消しました/.test(await T(p,'#msg'))&&G.calls.length===nc&&await pn()===0,'取り消す → 何も送らず、何も残さない');
G.mode='abort';await p.locator('#rec').click();await p.waitForTimeout(200);
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
await p.waitForTimeout(600);
ok(await p.locator('#recp').isHidden()&&await pn()===1,'録音中に画面を閉じる → そこで止めて残す');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
await p.locator('#plist [data-act=del]').click();await p.waitForTimeout(200);
ok(await pn()===0&&/録音を削除しました/.test(await T(p,'#tm')),'残した録音を削除');
await p.locator('#undo').click();await p.waitForTimeout(300);
ok(await pn()===1,'元に戻す → 録音が戻る');
await p.locator('#plist [data-act=del]').click();await p.waitForTimeout(200);
G.mode='ok';
await p.evaluate(()=>{window.__mic='deny'});await p.locator('#rec').click();await p.waitForTimeout(200);
ok(/マイクが許可されていません/.test(await T(p,'#msg'))&&await p.locator('#recp').isHidden(),'マイクを断られた → 案内して録音しない');
ok(await p.evaluate(()=>window.__gum)===3,'開き直したあと3回の録音で、マイクを1回ずつ頼む（'+await p.evaluate(()=>window.__gum)+'回）');
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));

console.log('9. デバッグで直したところ');
p=await page();
await p.fill('#key','AIzaTEST');await p.locator('#ksave').click();
await p.waitForFunction(()=>/保存しました/.test(document.getElementById('kst').textContent),null,{timeout:10000}).catch(()=>{});
/* m4a の中の長さ（mvhd）を読む。119.7秒 →「2分」（前は「1分60秒」になり得た） */
const mv=Buffer.alloc(140);mv.writeUInt32BE(20,0);mv.write('ftypM4A ',4);mv.writeUInt32BE(108,20);mv.write('mvhd',24);mv.writeUInt32BE(1000,40);mv.writeUInt32BE(119700,44);
await p.fill('#txt','まだ保存していない下書き');
const t0=Date.now();
await p.setInputFiles('#afile',{name:'長い録音.m4a',mimeType:'audio/x-m4a',buffer:mv});
ok(await waitMsg(p,/音声を文字にして要約し、保存しました/),'中の記録から長さを読む m4a を取り込める');
ok(/音声 2分$/.test(await T(p,'#when')),'長さは「2分」（119.7秒）と出る：'+await T(p,'#when'));
ok(Date.now()-t0<3500,'長さを待たずに進む（'+(Date.now()-t0)+'ms）');
ok(await p.locator('#toast').isVisible()&&/置きかえました/.test(await T(p,'#tm')),'保存していない下書きを置きかえたことは、終わってから知らせる');
await p.locator('#undo').click();await p.waitForTimeout(200);
ok((await p.inputValue('#txt'))==='まだ保存していない下書き'&&await T(p,'#rt')==='金曜の打ち合わせ準備'&&await T(p,'#go')==='要約する'&&await items(p)===1,'元に戻す → 下書きが戻り、音声のメモは一覧に残る（ほかのメモを上書きしない）');
ok(!(await p.evaluate(()=>document.getElementById('txt').readOnly)),'終わったら入力欄をさわれる');
G.mode='abort';await p.locator('#go').click();
ok(await waitMsg(p,/通信できませんでした/),'通信が切れた → 「通信できませんでした」');
G.mode='empty';await p.locator('#go').click();
ok(await waitMsg(p,/答えが返ってきませんでした/),'AIの答えが空 → 「答えが返ってきませんでした」');
G.mode='ok';
await p.locator('#new').click();
await p.setInputFiles('#file',{name:'sjis.txt',mimeType:'text/plain',buffer:Buffer.from([0x83,0x65,0x83,0x58,0x83,0x67])});await p.waitForTimeout(200);
ok((await p.inputValue('#txt'))==='テスト','Shift_JIS の .txt も文字化けしない');
await p.setInputFiles('#file',{name:'utf8.txt',mimeType:'text/plain',buffer:Buffer.from('\uFEFFあいう','utf8')});await p.waitForTimeout(200);
ok((await p.inputValue('#txt'))==='テスト\nあいう','UTF-8（BOM付き）も読める');
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));
const dk=await b.newContext({colorScheme:'dark'});await fr(dk);const q=await dk.newPage();await q.goto(APP);await q.waitForTimeout(300);
ok(await q.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(4, 20, 13)','暗い表示の色も出る');
await q.evaluate(()=>document.documentElement.setAttribute('data-theme','light'));
ok(await q.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(255, 255, 255)','明るい表示に切りかえられる');
ok(await q.evaluate(()=>document.documentElement.classList.contains('solo')),'html の印（solo）は付けたまま');

console.log('11. 使い勝手の検証で直したところ（390×664＝iPhoneのSafariで見える範囲）');
const db=(p,st)=>p.evaluate(st=>new Promise(r=>{const o=indexedDB.open('voice-memo-db');o.onsuccess=()=>{const q=o.result.transaction(st).objectStore(st).getAll();q.onsuccess=()=>{r(q.result.map(x=>x.text||x.k||x.id).sort());o.result.close()}}}),st);
const seen=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return e.offsetParent!==null&&r.top>=0&&r.bottom<=innerHeight},s);
async function kp(){const p=await page({rec:true});await p.setViewportSize({width:390,height:664});await p.evaluate(()=>localStorage.setItem('taxi-nippo-ai-key','AIzaTEST'));await p.reload();await p.waitForTimeout(500);return p}
const memo=async(p,t)=>{await p.locator('#new').click();await p.fill('#txt',t);await p.evaluate(()=>{document.getElementById('msg').textContent=''});await p.locator('#go').click();await waitMsg(p,/要約して保存しました/);await p.waitForTimeout(80)};
p=await kp();
await p.evaluate(()=>{window.__mic='deny'});await p.locator('#rec').click();await p.waitForTimeout(300);
ok(await seen(p,'#amsg')&&/許可されていません/.test(await T(p,'#amsg')),'マイクを断られた知らせが、画面の中に見える');
await p.evaluate(()=>{window.__mic='ok';window.__wait=300;window.__gum=0;window.__tr=[];const r=document.getElementById('rec');r.click();r.click()});await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__gum)===1,'「録音する」をすばやく2回押しても、マイクは1つ');
ok(await p.locator('#abtn').isHidden()&&await seen(p,'#rstop'),'録音中は「止めて文字にする」が見える所にある');
await p.locator('#rcancel').click();await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.__tr.every(t=>t.off))&&/取り消しました/.test(await T(p,'#tm')),'取り消す → マイクが止まる');
await p.locator('#undo').click();await p.waitForTimeout(200);
ok(await p.locator('#plist li').count()===1,'取り消した録音も「元に戻す」で戻る（押しまちがい）');
await p.locator('#plist [data-act=del]').click();await p.evaluate(()=>{window.__wait=0});
G.delay=500;await p.evaluate(()=>scrollTo(0,0));await p.locator('#rec').click();await p.waitForTimeout(250);await p.locator('#rstop').click();await p.waitForTimeout(350);
ok(await seen(p,'#amsg')&&await seen(p,'#astop')&&await p.locator('#pend').isHidden(),'文字起こし中：知らせと「やめる」が見える。処理中の録音は一覧に出さない');
await waitMsg(p,/録音を文字にして要約し、保存しました/);G.delay=0;const tv=await p.locator('#toast').isVisible();for(let i=0;i<15&&!(await seen(p,'#rt'));i++)await p.waitForTimeout(200);
ok(await seen(p,'#rt')&&tv,'終わったら要約の所へ動く');
await p.locator('#copy').click();await p.waitForTimeout(150);
ok(/コピー(しました|できません)/.test(await T(p,'#copy')),'コピーしたことが、押したボタンに出る：'+await T(p,'#copy'));

ok(await p.evaluate(()=>/開く/.test(getComputedStyle(document.getElementById('fsum'),'::after').content)),'文字起こしの全文は「開く」と出て、押せると分かる');

p=await kp();await memo(p,'メモA');await p.fill('#txt','');
ok(await T(p,'#go')==='要約する','開いていたメモの文を全部消す → 新しいメモになる');
await p.fill('#txt','メモB');await p.locator('#go').click();await p.waitForTimeout(500);
ok(JSON.stringify(await db(p,'memos'))==='["メモA","メモB"]','前のメモを上書きしない');
await p.fill('#txt','メモBを直した');await p.locator('#go').click();await p.waitForTimeout(500);
ok(/書きかえました/.test(await T(p,'#tm')),'前のメモを書きかえたことを知らせる');
await p.locator('#undo').click();await p.waitForTimeout(400);
ok(JSON.stringify(await db(p,'memos'))==='["メモA","メモB","メモBを直した"]','元に戻す → 前のメモが戻り、直した方も残る');
await p.locator('#rd input').first().check();await p.locator('#go').click();await p.waitForTimeout(500);
ok(await p.locator('#rd input').first().isChecked(),'もう一度要約しても、同じ「やること」のチェックは残る');
await p.locator('#new').click();
ok(await p.locator('#out').isHidden()&&/一覧 3件/.test(await T(p,'#tolist')),'保存したメモがあれば、スマホでは見本を出さない。「一覧 3件」で飛べる');
await p.locator('#tolist').click();for(let i=0;i<15&&!(await seen(p,'#h-h'));i++)await p.waitForTimeout(200);ok(await seen(p,'#h-h'),'「一覧」→ 保存したメモが見える');
await p.locator('#reset').click();await p.locator('#rst-ok').click();await p.waitForTimeout(200);
await p.fill('#txt','メモC');G.delay=600;await p.locator('#go').click();await p.waitForTimeout(150);await p.locator('#undo').click();await p.waitForTimeout(1300);G.delay=0;
ok(JSON.stringify(await db(p,'memos'))==='["メモA","メモB","メモBを直した","メモC"]','リセットを、要約の途中で「元に戻す」→ 全部そろう：'+JSON.stringify(await db(p,'memos')));
await p.locator('#new').click();await p.fill('#txt','書きかけ');await p.locator('#list .item').first().click();await p.waitForTimeout(150);
await p.locator('#undo').click();await p.waitForTimeout(150);
ok(await p.inputValue('#txt')==='書きかけ','書きかけのまま別のメモを開いても、元に戻せる');
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));

console.log('12. 録音を失わない');
p=await kp();
G.cut=true;await p.locator('#rec').click();await p.waitForTimeout(250);await p.locator('#rstop').click();
ok(await waitMsg(p,/途中までです。録音は残してあります/)&&await p.locator('#plist li').count()===1,'文字起こしが途中で切れたら、録音は消さない');G.cut=false;
await p.locator('#plist [data-act=del]').click();
await p.locator('#new').click();await p.fill('#txt','書きかけの下書き');G.cut=true;await p.evaluate(()=>{document.getElementById('msg').textContent=''});await p.locator('#rec').click();await p.waitForTimeout(250);await p.locator('#rstop').click();await waitMsg(p,/途中までです/);await p.waitForTimeout(100);
ok(/途中までです/.test(await T(p,'#tm'))&&await p.locator('#undo').isVisible(),'途中で切れたときも、書きかけの文を戻せる');
await p.locator('#undo').click();await p.waitForTimeout(150);ok(await p.inputValue('#txt')==='書きかけの下書き','元に戻す → 書きかけの文が戻る');G.cut=false;
await p.locator('#plist [data-act=del]').click();
G.failOnce=1;await p.locator('#rec').click();await p.waitForTimeout(250);await p.locator('#rstop').click();
ok(await waitMsg(p,/録音を文字にして要約し、保存しました/),'通信が1回切れても、自動でやり直す');
await p.evaluate(()=>{window.__slice=40});await p.locator('#rec').click();await p.waitForTimeout(1200);
const np=(await db(p,'part')).length;ok(np>=3,'録音中の分を端末に書いておく（'+np+'個）');
await p.locator('#rpause').click();await p.locator('#rpause').click();await p.locator('#rstop').click();await waitMsg(p,/録音を文字にして要約し、保存しました/);await p.waitForTimeout(500);
ok((await db(p,'part')).length===0&&(await db(p,'rec')).length===0,'文字にできたら、端末に書いた分も消す');
await p.locator('#rec').click();await p.waitForTimeout(900);await p.reload();await p.waitForTimeout(500);
await p.evaluate(()=>new Promise(r=>{const o=indexedDB.open('voice-memo-db');o.onsuccess=()=>{const t=o.result.transaction('part','readwrite'),s=t.objectStore('part'),q=s.getAll();q.onsuccess=()=>q.result.forEach(x=>{x.ts-=60000;s.put(x)});t.oncomplete=()=>{o.result.close();r()}}}));
await p.reload();await p.waitForTimeout(800);
ok(await p.locator('#plist li').count()===1&&/途中で止まっていました/.test(await T(p,'#amsg'))&&(await db(p,'part')).length===0,'録音中にアプリが落ちても、開き直すと途中までの録音が残っている');
await p.evaluate(()=>{const o=IDBDatabase.prototype.transaction;let n=0;IDBDatabase.prototype.transaction=function(...a){if(!n++)throw new DOMException('Connection to Indexed Database server lost','InvalidStateError');return o.apply(this,a)}});
await memo(p,'つなぎ直し');
ok((await db(p,'memos')).includes('つなぎ直し'),'保存場所との接続が切れていても、つなぎ直して保存する（iPhone）');
await p.evaluate(()=>{localStorage.setItem('voice-memo-memos',JSON.stringify([{id:'mlocal',at:1,text:'よけておいたメモ',sum:{title:'x',oneLine:'',points:[],todos:[],facts:[],tags:[]}}]))});
await p.reload();await p.waitForTimeout(700);
ok((await db(p,'memos')).includes('よけておいたメモ')&&await p.evaluate(()=>localStorage.getItem('voice-memo-memos'))===null,'保存場所を開けなかった間のメモは、次に開いたとき元の置き場に移す');
G.mode='ok';const hc=G.calls.length;await p.evaluate(()=>{window.__slice=1e9});await p.locator('#rec').click();await p.waitForTimeout(200);
const hide=v=>p.evaluate(v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},v);
await hide(true);await p.waitForTimeout(700);ok(G.calls.length===hc,'画面を閉じている間は送らない');
await hide(false);ok(await waitMsg(p,/録音を文字にして要約し、保存しました/),'画面に戻ると、自動で文字にする');
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));
console.log('13. 通信が固まったとき・Claude版の保存・本番に出したあと');
G.calls=[];G.noThink=true;p=await page({clock:true});await p.evaluate(()=>localStorage.setItem('taxi-nippo-ai-key','AIzaTEST'));
const imp=async()=>{await p.evaluate(()=>{document.getElementById('msg').textContent=''});await p.setInputFiles('#afile',{name:'a.m4a',mimeType:'audio/x-m4a',buffer:wav()})};
await imp();ok(await waitMsg(p,/音声を文字にして要約し、保存しました/)&&G.calls[0].think==='low'&&G.calls[1].think===undefined&&G.calls[1].mime==='audio/m4a','文字起こしは考えこまない設定で頼み、断られたら設定なしで頼み直す（WAVに直さない）');G.noThink=false;
const sent=async n=>{for(let i=0;i<50&&G.calls.length<n;i++)await p.waitForTimeout(60);await p.waitForTimeout(100)};
G.calls=[];G.hang=1;await imp();await sent(1);await hide2(true);await hide2(false);await p.clock.fastForward(41000);await p.waitForTimeout(100);await p.clock.fastForward(1500);
ok(await waitMsg(p,/音声を文字にして要約し、保存しました/),'画面に戻ったあと通信が固まったら、切って自動でやり直す');
G.calls=[];G.hang=9;await imp();await sent(1);await p.clock.fastForward(241000);
ok(await waitMsg(p,/時間がかかりすぎて/)&&G.calls.length===1&&await p.locator('#acard').isHidden(),'4分返事がなければ止めて知らせる（ずっと「文字起こし中」のままにしない）');G.hang=0;
async function hide2(v){await p.evaluate(v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},v)}
ok(p.E.length===0,'ページのエラーなし '+p.E.join(' / '));
p=await kp();await memo(p,'元のメモ');G.delay=500;await p.locator('#go').click();await p.waitForTimeout(100);await p.fill('#txt','');await p.fill('#txt','次のメモ');await waitMsg(p,/要約して保存しました/);await p.waitForTimeout(100);G.delay=0;
ok(await T(p,'#go')==='要約する'&&await p.inputValue('#txt')==='次のメモ','要約の途中で全部消して書いた文は、新しいメモになる');
await p.locator('#go').click();await p.waitForTimeout(500);ok(JSON.stringify(await db(p,'memos'))==='["元のメモ","次のメモ"]','前のメモはそのまま残る');
c=await page({cdb:true});await c.fill('#txt','ふつうに保存');await c.locator('#go').click();await waitMsg(c,/要約して保存しました/);await c.waitForTimeout(100);
ok(await c.evaluate(()=>Object.values(__D).length)===1&&/あなた専用/.test(await T(c,'#store')),'Claude版：自分だけのデータベースに保存');
await c.evaluate(()=>{__O.noWrite=true});await c.locator('#new').click();await c.fill('#txt','書けないとき');await c.evaluate(()=>{document.getElementById('msg').textContent=''});await c.locator('#go').click();await waitMsg(c,/要約して保存しました/);await c.waitForTimeout(100);
ok(await items(c)===2&&/この端末に置いています/.test(await T(c,'#store')),'Claude版：保存先に書けないときは、この端末によけて、そう出す');
await c.reload();await c.waitForTimeout(500);
ok(await c.evaluate(()=>Object.values(__D).map(x=>x.text).join())==='書けないとき'&&await c.evaluate(()=>localStorage.getItem('voice-memo-memos'))===null,'Claude版：次に開いたとき、保存先に移す');
/* sw.js：本番の版が、試し版や日報アプリの写しを消さない */
{const src=require('fs').readFileSync(__dirname+'/../voice-memo/sw.js','utf8'),del=[],L={};let pr;
 require('vm').runInNewContext(src,{location:{pathname:'/taxi-nippo/voice-memo/sw.js',origin:'x'},Request:class{},setTimeout,caches:{keys:async()=>['voice-memo-b1','voice-memo-stage-b5','taxi-nippo-v1','kiro-kosoku-k9'],delete:async k=>del.push(k)},self:{addEventListener:(n,f)=>{L[n]=f},clients:{claim(){}},skipWaiting(){}},URL});
 L.activate({waitUntil:x=>{pr=x}});await pr;ok(JSON.stringify(del)==='["voice-memo-b1"]','本番の写しの整理で、試し版・ほかのアプリの分は消さない：'+del.join())}
c=await page({claude:true});
ok(/taxi-nippo\/test\/voice-memo\/$/.test(await c.locator('#guide .only-claude a').getAttribute('href')),'Claude版の案内は、開ける方（試し版）のアドレス');

await b.close();
})();
