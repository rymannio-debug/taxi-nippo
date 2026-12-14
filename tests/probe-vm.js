// 調べ用：WebKit で2回目の録音が「マイクが許可されていません」になる理由
(async()=>{const {chromium}=require('./pw');const fr=require('./fontroute');const b=await chromium.launch();
const APP=(process.env.APP_URL||'').replace(/index\.html$/,'voice-memo/index.html');
const log=(...a)=>console.log('  [調べ]',...a);
/* A. 本物のマイク（Playwright の偽の機器）で、ボタンから2回続けて録音できるか。AudioContext を先に作る・作らない */
async function trial(withAC){
  const ctx=await b.newContext();await fr(ctx);
  try{await ctx.grantPermissions(['microphone'])}catch(e){log('grantPermissions 失敗',e.message.split('\n')[0])}
  const p=await ctx.newPage();p.on('pageerror',e=>log('pageerror',e.message));
  await p.goto(APP);await p.waitForTimeout(300);
  await p.evaluate(w=>{const bt=document.createElement('button');bt.id='probe';bt.textContent='probe';bt.style.cssText='position:fixed;top:0;left:0;z-index:99;width:200px;height:60px';document.body.appendChild(bt);
    window.__r=[];
    bt.onclick=async()=>{let ac=null;if(w){try{ac=new AudioContext()}catch(e){window.__r.push('AC失敗 '+e.name)}}
      try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});window.__r.push('ok tracks='+st.getTracks().length);
        await new Promise(r=>setTimeout(r,300));st.getTracks().forEach(t=>t.stop());window.__r.push('stopped')}
      catch(e){window.__r.push('NG '+e.name+': '+e.message)}
      try{if(ac)await ac.close()}catch(e){}};
  },withAC);
  for(let i=0;i<3;i++){await p.click('#probe');await p.waitForTimeout(900)}
  log('AudioContext を先に作る='+withAC,JSON.stringify(await p.evaluate(()=>window.__r)));
  await ctx.close();
}
await trial(false);await trial(true);
/* B. 同じ handler で、getUserMedia を一度失敗させずに2回目：止めてから少し待つ */
{const ctx=await b.newContext();await fr(ctx);try{await ctx.grantPermissions(['microphone'])}catch(e){}
  const p=await ctx.newPage();await p.goto(APP);await p.waitForTimeout(300);
  log('mediaDevices あり='+await p.evaluate(()=>!!navigator.mediaDevices)+' MediaRecorder あり='+await p.evaluate(()=>typeof MediaRecorder)+' mp4='+await p.evaluate(()=>window.MediaRecorder&&MediaRecorder.isTypeSupported('audio/mp4')));
  log('上書きできるか', await p.evaluate(()=>{const f=async()=>1;try{navigator.mediaDevices.getUserMedia=f}catch(e){return 'throw '+e.message}return navigator.mediaDevices.getUserMedia===f}));
  await p.locator('#rec').click();await p.waitForTimeout(1500);
  log('アプリ1回目', await p.textContent('#msg'),'recp='+await p.locator('#recp').isVisible());
  await p.locator('#rcancel').click().catch(e=>log('rcancel',e.message.split('\n')[0]));await p.waitForTimeout(800);
  log('取り消し後', await p.textContent('#msg'));
  await p.locator('#rec').click();await p.waitForTimeout(1500);
  log('アプリ2回目', await p.textContent('#msg'),'recp='+await p.locator('#recp').isVisible());
  await p.locator('#rcancel').click().catch(()=>{});await p.waitForTimeout(800);
  await p.locator('#rec').click();await p.waitForTimeout(1500);
  log('アプリ3回目', await p.textContent('#msg'),'recp='+await p.locator('#recp').isVisible());
  await ctx.close();}
await b.close();
})();
