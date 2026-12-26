/* ボイスメモ要約アプリのオフライン用。ページは電波があれば毎回新しく取り、取れないときだけ保存した写しを使う。
   日報アプリ（ひとつ上の sw.js）・帰路高速アプリとは別の保存の名前にし、おたがいのファイルに手を出さない。試し版（…/test/voice-memo/）も別の名前。 */
const STAGE=/\/test\/voice-memo\/sw\.js$/.test(location.pathname),PFX=STAGE?'voice-memo-stage-':'voice-memo-';
const CACHE=PFX+'b6';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PFX)&&/^b\d+$/.test(k.slice(PFX.length))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const fresh=r=>fetch(new Request(r,{cache:'no-cache'}));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(location.pathname.replace(/sw\.js$/,'')))return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('/index.html');
  e.respondWith(caches.open(CACHE).then(async c=>{
    if(page){
      try{const res=await Promise.race([fresh(r),new Promise((_,no)=>setTimeout(no,4000))]);if(res&&res.ok){c.put(r,res.clone());return res}}catch(x){}
      return (await c.match(r,{ignoreSearch:true}))||(await c.match('index.html'))||fetch(r);
    }
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fresh(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
