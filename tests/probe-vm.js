// 調べ用（短く・時間制限つき）：WebKit で 1) テストの偽マイクが効いているか 2) 本物の getUserMedia を2回続けて呼べるか
(async()=>{const {chromium}=require('./pw');const b=await chromium.launch();
const APP=(process.env.APP_URL||'').replace(/index\.html$/,'voice-memo/index.html');
const log=(...a)=>console.log('  [調べ]',...a);
const T=(ms,pr)=>Promise.race([pr,new Promise(r=>setTimeout(()=>r('（時間切れ）'),ms))]);
try{
 {const ctx=await b.newContext();
  await ctx.addInitScript(()=>{let md=navigator.mediaDevices;window.__had=!!md;if(!md){md={};Object.defineProperty(navigator,'mediaDevices',{value:md,configurable:true})}
    md.getUserMedia=async function fakeGUM(){return{getTracks:()=>[],getAudioTracks:()=>[]}}});
  const p=await ctx.newPage();await T(15000,p.goto(APP));
  log('1) 起動時に mediaDevices あり='+await p.evaluate(()=>window.__had)+' 今の getUserMedia='+await p.evaluate(()=>String(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia).slice(0,40))+' own='+await p.evaluate(()=>navigator.mediaDevices&&Object.prototype.hasOwnProperty.call(navigator.mediaDevices,'getUserMedia')));
  await ctx.close()}
 for(const grant of [false,true]){
  const ctx=await b.newContext();if(grant)await T(5000,ctx.grantPermissions(['microphone']).catch(e=>log('grant 失敗',e.message.split('\n')[0])));
  const p=await ctx.newPage();await T(15000,p.goto(APP));
  await p.evaluate(()=>{const bt=document.createElement('button');bt.id='probe';bt.textContent='probe';bt.style.cssText='position:fixed;top:0;left:0;z-index:99;width:200px;height:60px';document.body.appendChild(bt);window.__r=[];
    bt.onclick=()=>{const t0=Date.now();window.__r.push('押した');navigator.mediaDevices.getUserMedia({audio:true}).then(st=>{window.__r.push('ok '+(Date.now()-t0)+'ms');setTimeout(()=>{st.getTracks().forEach(t=>t.stop());window.__r.push('止めた')},300)},e=>window.__r.push('NG '+e.name+': '+e.message))}});
  for(let i=0;i<3;i++){await T(5000,p.click('#probe',{timeout:3000}).catch(e=>window.__x=1));await p.waitForTimeout(1500)}
  log('2) grant='+grant,JSON.stringify(await T(3000,p.evaluate(()=>window.__r))));
  await T(5000,ctx.close())}
}catch(e){log('例外',e.message.split('\n')[0])}
await T(5000,b.close());process.exit(0);
})();
