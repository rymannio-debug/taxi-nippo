// ボイスメモ要約（voice-memo/）：Geminiのキー（日報アプリと共通）・文字の要約・ボイスメモの音声の取り込み・読めない形式を WAV に直して送り直す・削除と元に戻す・Claude版の案内
// Gemini には実際にはつながず、ここで答えを作る
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const ok=(c,m)=>console.log((c?'  ✓ ':'  ✗ ')+m);
const APP=(process.env.APP_URL||'file://'+__dirname+'/../index.html').replace(/index\.html$/,'voice-memo/index.html');
const SUM={title:'明日の点検と洗車',oneLine:'明日8時に車庫で点検し、帰りに洗車を予約する。',points:['明日は朝8時に車庫で点検','帰りに洗車の予約を入れる'],todos:['洗車の予約（明日の帰り）'],facts:[{label:'日時',value:'明日 8:00'},{label:'場所',value:'車庫'}],tags:['仕事','点検']};
const TR='えーと、明日は朝8時に車庫で点検。帰りに洗車の予約を入れる。';
/* 1秒・8kHz・16bit のWAV（ボイスメモのファイルの代わり） */
function wav(){const n=8000,bf=Buffer.alloc(44+n*2);bf.write('RIFF',0);bf.writeUInt32LE(36+n*2,4);bf.write('WAVE',8);bf.write('fmt ',12);bf.writeUInt32LE(16,16);bf.writeUInt16LE(1,20);bf.writeUInt16LE(1,22);bf.writeUInt32LE(8000,24);bf.writeUInt32LE(16000,28);bf.writeUInt16LE(2,32);bf.writeUInt16LE(16,34);bf.write('data',36);bf.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)bf.writeInt16LE(Math.round(Math.sin(i/8000*2*Math.PI*440)*8000),44+i*2);return bf}
const G={calls:[],mode:'ok',m4aBad:false};
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
async function gemini(ctx){await ctx.route(/generativelanguage\.googleapis\.com/,async r=>{
  const q=r.request(),u=q.url();
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
  const js=(s,o)=>r.fulfill({status:s,contentType:'application/json',headers:H,body:JSON.stringify(o)});
  const say=t=>js(200,{candidates:[{content:{parts:[{text:t}]},finishReason:'STOP'}]});
  if(q.method()==='GET')return js(200,{models:[]});
  const body=JSON.parse(q.postData()||'{}'),parts=((body.contents||[])[0]||{}).parts||[];
  const au=parts.find(p=>p.inline_data),tx=(parts.find(p=>p.text)||{}).text||'';
  G.calls.push({key:q.headers()['x-goog-api-key'],model:(u.match(/models\/([^:]+):/)||[])[1],json:(body.generationConfig||{}).responseMimeType,mime:au&&au.inline_data.mime_type,data:au&&au.inline_data.data,text:tx});
  if(G.mode==='abort')return r.abort('failed');
  if(G.mode==='empty')return js(200,{candidates:[{content:{parts:[{text:''}]},finishReason:'MAX_TOKENS'}]});
  if(G.mode==='429')return js(429,{error:{message:'Resource has been exhausted',status:'RESOURCE_EXHAUSTED'}});
  if(au){if(G.m4aBad&&au.inline_data.mime_type==='audio/m4a')return js(400,{error:{message:'Unsupported MIME type: audio/m4a',status:'INVALID_ARGUMENT'}});return say(TR)}
  if(/「はい」/.test(tx))return say('はい');
  return say(JSON.stringify(SUM));
})}
async function page(opt){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await fr(ctx);await gemini(ctx);
  if(opt&&opt.rec)await ctx.addInitScript(w=>{
    /* 偽のマイク：止めると1秒のWAVを返す（iPhoneのSafariと同じく audio/mp4 で録る） */
    let md=navigator.mediaDevices;if(!md){md={};Object.defineProperty(navigator,'mediaDevices',{value:md,configurable:true})}
    const tr={stop(){},onended:null,kind:'audio'};window.__mic='ok';
    md.getUserMedia=async()=>{if(window.__mic==='deny'){const e=new Error('denied');e.name='NotAllowedError';throw e}return{getTracks:()=>[tr],getAudioTracks:()=>[tr]}};
    class FMR{constructor(st,o){this.mimeType=(o&&o.mimeType)||'audio/mp4';this.state='inactive'}static isTypeSupported(t){return t==='audio/mp4'}
      start(){this.state=window.__rs='recording'}pause(){this.state=window.__rs='paused'}resume(){this.state=window.__rs='recording'}
      stop(){this.state=window.__rs='inactive';setTimeout(()=>{const b=Uint8Array.from(atob(w),c=>c.charCodeAt(0));this.ondataavailable&&this.ondataavailable({data:new Blob([b],{type:this.mimeType})});this.onstop&&this.onstop()},30)}}
    window.MediaRecorder=FMR;
  },wav().toString('base64'));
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
ok(G.calls.length===1&&G.calls[0].key==='AIzaTEST'&&G.calls[0].json==='application/json'&&/明日は朝8時/.test(G.calls[0].text),'Geminiにキーと本文を送り、JSONで受け取る');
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
G.mode='abort';
const dbg=async w=>console.log('  [調べ] '+w+' msg='+JSON.stringify(await T(p,'#msg'))+' recp='+(await p.locator('#recp').isVisible())+' rec.disabled='+(await p.locator('#rec').isDisabled())+' rs='+(await p.evaluate(()=>window.__rs))+' toast='+(await p.locator('#toast').isVisible())+' busyGo='+JSON.stringify(await T(p,'#go')));
await dbg('2回目の前');
try{await p.locator('#rec').click({timeout:5000})}catch(e){console.log('  [調べ] rec.click 失敗 '+e.message.split('\n').slice(0,6).join(' / '))}
await p.waitForTimeout(300);await dbg('2回目を押した後');
try{await p.locator('#rstop').click({timeout:5000})}catch(e){console.log('  [調べ] rstop.click 失敗 '+e.message.split('\n').slice(0,8).join(' / '));await p.evaluate(()=>document.getElementById('rstop').click())}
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

await b.close();
})();
