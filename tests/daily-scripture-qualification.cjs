'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
let releaseMode='original';
const server=http.createServer((req,res)=>{const p=path.resolve(root,new URL(req.url,'http://localhost').pathname.slice(1)||'index.html');if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');
 if(releaseMode==='broken'&&p.endsWith('/recall-reference-fix.js'))return res.writeHead(503).end('fixture missing');
 if(releaseMode!=='original'&&p.endsWith('/sw.js'))return res.end(fs.readFileSync(p,'utf8').replace(/const CACHE='[^']+'/, "const CACHE='tms60-ds01-fixture-update-"+releaseMode+"'"));
 res.end(fs.readFileSync(p))}
 catch{return res.writeHead(404).end()}});
const checks=[];function ok(name){checks.push(name);console.log('PASS',name)}
const editionDefs={niv:'proxy',nlt:'proxy',hfa:'proxy',schlachter1951:'schlachter',klb1985:'proxy',krv1961:'korean'};
async function seed(context,signedIn=false){
 await context.addInitScript(({defs,signedIn})=>{
  if(window!==window.top)return;
  localStorage.setItem('tms60-onboarding-v2','1');localStorage.setItem('tms60-onboarding-v3','1');
  localStorage.setItem('tms60-ui-language-v1','en');
  if(!localStorage.getItem('tms60-active-translation-v1'))localStorage.setItem('tms60-active-translation-v1','esv');
  for(const [id,api] of Object.entries(defs)){
   const key='tms60-translation-texts-v2-'+id;
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({schema:2,api,fetchedAt:new Date().toISOString(),copyright:api==='proxy'?'Synthetic fixture':'',verses:Array.from({length:60},(_,i)=>({id:i+1,text:'Synthetic '+id+' '+(i+1)}))}));
  }
  if(signedIn){
   if(!localStorage.getItem('tms60-account-sync-prefs-v1'))localStorage.setItem('tms60-account-sync-prefs-v1',JSON.stringify({autoSync:false,boundUserByTranslation:{esv:'fixture-user',niv:'fixture-user',hfa:'different-user'}}));
   window.fixture={rows:{},queries:[],delayPull:false,waiting:false,release:null,user:'fixture-user'};
  }
 },{defs:editionDefs,signedIn});
}
// Pure in-memory Supabase-shaped test double; never connects to any remote host.
const fakeVendor=`
window.supabase={createClient(){
 const db=top.fixture;
 const getSession=()=>({data:{session:db.user?{user:{id:db.user,email:'fixture@example.invalid'}}:null},error:null});
 return {auth:{getSession:async()=>getSession(),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from(table){
  let operation='select',filters={},payload;
  const execute=async()=>{
   db.queries.push({table,operation,filters:{...filters},translation:payload?.translation_id});
   if(table==='account_user_apps')return {data:null,error:null};
   if(table!=='tms60_sync_state')throw Error('Unexpected fixture table '+table);
   const key=(filters.user_id||payload?.user_id)+'/'+(filters.translation_id||payload?.translation_id);
   if(operation==='select'){
    if(db.delayPull){db.waiting=true;await new Promise(resolve=>{db.release=resolve});db.waiting=false;db.delayPull=false}
    return {data:structuredClone(db.rows[key]||null),error:null};
   }
   if(operation==='insert'){if(db.rows[key])return {error:{code:'23505'}};db.rows[key]=structuredClone(payload);}
   if(operation==='update'){if(!db.rows[key]||db.rows[key].revision!==filters.revision)return {data:null,error:null};db.rows[key]={...db.rows[key],...structuredClone(payload)};}
   return {data:{revision:db.rows[key].revision,updated_at:db.rows[key].updated_at},error:null};
  };
  const q={select(){return q},eq(k,v){filters[k]=v;return q},insert(x){operation='insert';payload=x;return q},update(x){operation='update';payload=x;return q},upsert(x){operation='upsert';payload=x;return q},maybeSingle:execute,single:execute,then(a,b){return execute().then(a,b)}};return q;
 }};
}};
`;
async function ready(page){await page.waitForSelector('#app-frame.ready');const f=page.frames().find(x=>x!==page.mainFrame());await f.waitForFunction(()=>window.TMS60Account&&window.TMSRuntimeTranslation&&window.__TMS60_WORD_NAV_QOL__);return f}
async function activate(page,id){const result=await page.evaluate(v=>activateVersion(v),id);assert.equal(result,true,id);return ready(page)}
async function capture(f){return f.evaluate(()=>{let value;const original=download;try{download=(name,text)=>value={name,text};exportJSON();return value}finally{download=original}})}
async function offline(browser,origin){
 const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});await seed(c);await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 try{
  const p=await c.newPage();await p.goto(origin);let f=await ready(p);
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:20000});
  assert.ok((await p.evaluate(()=>caches.keys())).some(k=>k.startsWith('tms60-ds02-')));
  await f.evaluate(()=>{state.progress[1].starred=true;save()});
  // Test genuine offline reload from installed worker and query-busted runtime.
  await c.setOffline(true);await p.reload();f=await ready(p);
  assert.equal(await f.evaluate(()=>state.progress[1].starred),true);
  assert.equal(await f.evaluate(()=>VERSES.length),60);
  assert.equal(await f.evaluate(()=>TMS60Account.translationId),'esv');
  ok('installed PWA boots and preserves progress offline');
  f=await activate(p,'niv');assert.equal(await f.evaluate(()=>TMS60Account.translationId),'niv');
  assert.equal(await f.evaluate(()=>VERSES[0].text),'Synthetic niv 1');assert.equal(await f.evaluate(()=>state.progress[1].starred),false);
  f=await activate(p,'esv');assert.equal(await f.evaluate(()=>state.progress[1].starred),true);ok('cached edition switching and isolation while offline');
 }finally{await c.close()}
}
async function updateWorker(browser,origin){
 const c=await browser.newContext({serviceWorkers:'allow'});await seed(c);
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 try{
  let p=await c.newPage();await p.goto(origin);let f=await ready(p);
  await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  await f.evaluate(()=>{state.progress[1].starred=true;save()});
  const oldCaches=await p.evaluate(()=>caches.keys());
  releaseMode='broken';
  const failure=await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   await reg.update();
   const worker=reg.installing;
   if(worker)await new Promise(resolve=>{if(worker.state==='redundant')resolve();else worker.addEventListener('statechange',()=>{if(worker.state==='redundant')resolve()})});
   return {waiting:!!reg.waiting,active:!!reg.active,caches:await caches.keys()};
  });
  assert.deepEqual(failure.caches,oldCaches);assert.equal(failure.waiting,false);assert.equal(failure.active,true);
  await c.setOffline(true);await p.reload();f=await ready(p);assert.equal(await f.evaluate(()=>state.progress[1].starred),true);
  await c.setOffline(false);await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));ok('failed real PWA update preserves active release and offline learner data');
  releaseMode='complete';
  await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
  const installed=await p.evaluate(()=>caches.keys());assert.ok(installed.includes('tms60-ds01-fixture-update-complete'));assert.ok(oldCaches.every(x=>installed.includes(x)));
  await f.evaluate(()=>startSession('guided'));assert.equal(await f.evaluate(()=>hasActiveSession()),true);
  // Waiting worker cannot replace this live session.
  const sessionWorker=await p.evaluate(async()=>({waiting:!!(await navigator.serviceWorker.getRegistration()).waiting,controlled:!!navigator.serviceWorker.controller,caches:await caches.keys()}));
  assert.equal(sessionWorker.controlled,true,JSON.stringify(sessionWorker));
  assert.ok(oldCaches.every(x=>sessionWorker.caches.includes(x)),JSON.stringify(sessionWorker));
  await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
  await f.evaluate(()=>clearSession());await p.close();
  p=await c.newPage();await p.goto(origin);f=await ready(p);
  await p.waitForFunction(async()=>{const reg=await navigator.serviceWorker.getRegistration();return !!reg?.active&&!reg.waiting&&(await caches.keys()).length===1&&(await caches.keys())[0]==='tms60-ds01-fixture-update-complete'});
  assert.equal(await f.evaluate(()=>state.progress[1].starred),true);
  ok('complete PWA update waits for clients and activates with preserved progress');
 }finally{releaseMode='original';await c.close()}
}
async function durableSession(browser,origin){
 const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await seed(c);
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 try{
  let p=await c.newPage();await p.goto(origin);let f=await ready(p);
  await f.evaluate(()=>{state.settings.activePerSession=4;state.settings.newPerDay=0;for(const id of [1,2]){state.progress[id].stage=5;state.progress[id].wording.phase='learning';state.progress[id].wording.due=now()}save();renderAll()});
  await f.locator('[data-action="daily-profile"][data-minutes="15"]').click();
  await f.locator('#view-home [data-action="start-guided"]').click();
  const ids=await f.evaluate(()=>session.tasks.map(t=>t.id));assert.equal(ids.length,2);
  const target=await f.evaluate(()=>currentVerse().text);await f.locator('#typing-answer').fill(target.slice(0,12));
  await p.reload();f=await ready(p);assert.deepEqual(await f.evaluate(()=>session.tasks.map(t=>t.id)),ids);
  assert.equal(await f.evaluate(()=>dsProfile()),15);await f.locator('#view-home [data-view="study"]').click();
  assert.equal(await f.locator('#typing-answer').inputValue(),target.slice(0,12));ok('reload preserves exact plan, profile and partially typed draft');
  await f.locator('#typing-answer').fill(target);await f.locator('[data-action="check-typing"]').click();
  await p.reload();f=await ready(p);await f.locator('#view-home [data-view="study"]').click();
  assert.equal(await f.evaluate(()=>session.exercise.checked),true);
  const n=await f.evaluate(()=>state.events.length);
  await f.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===KEY)throw Object.assign(new Error('fixture quota'),{name:'QuotaExceededError'});return window.originalSetItem.call(this,k,v)}});
  await f.locator('[data-action="rate"][data-rate="2"]').click();
  assert.equal(await f.evaluate(()=>state.events.length),n);assert.equal(await f.evaluate(()=>session.index),0);
  await f.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem});await f.locator('[data-action="rate"][data-rate="2"]').click();
  await f.waitForFunction(()=>session.index===1);assert.equal(await f.evaluate(()=>state.events.length),n+1);
  await p.reload();f=await ready(p);assert.equal(await f.evaluate(()=>session.index),1);assert.equal(await f.evaluate(()=>state.events.length),n+1);
  await f.locator('#view-home [data-view="study"]').click();assert.equal(await f.evaluate(()=>currentTask().id),ids[1]);
  ok('checked answer, failed save rollback and atomic attempt position survive reload exactly once');
  await f.locator('#typing-answer').fill('partial');await f.locator('[data-action="pause-daily-session"]').click();
  await f.waitForFunction(()=>document.documentElement.dataset.view==='home');assert.equal(await f.evaluate(()=>hasActiveSession()),true);
  await f.evaluate(()=>switchView('library'));assert.equal(await f.evaluate(()=>document.documentElement.dataset.view),'study');
  await f.locator('[data-action="pause-daily-session"]').click();await f.locator('#view-home [data-view="study"]').click();
  assert.equal(await f.locator('#typing-answer').inputValue(),'partial');ok('pause returns to Today without revealing protected Scripture; resume retains draft');
  await f.evaluate(()=>clearSession());await p.reload();f=await ready(p);assert.equal(await f.evaluate(()=>hasActiveSession()),false);assert.equal(await f.evaluate(()=>state.events.length),n+1);ok('discard removes only session checkpoint and keeps completed attempt');
 }finally{await c.close()}
}
async function account(browser,origin){
 const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await seed(c,true);
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname.endsWith('/vendor/supabase-2.116.0.js'))return r.fulfill({contentType:'text/javascript',body:fakeVendor});return r.continue()});
 try{
  const p=await c.newPage();await p.goto(origin);let f=await ready(p);await f.waitForFunction(()=>TMS60Account.signedIn());
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await f.evaluate(()=>{state.progress[1].starred=true;save()});
  await f.evaluate(()=>TMS60Account.sync());assert.equal(await p.evaluate(()=>fixture.rows['fixture-user/esv'].state.progress[1].starred),true);ok('signed-in fixture uploads to its own ESV row');
  // Inject remote progress and suspend pull so a local event can occur during it.
  await p.evaluate(()=>{fixture.rows['fixture-user/esv'].state.progress[2].starred=true;fixture.rows['fixture-user/esv'].state.progress[2].starChangedAt=Date.now();fixture.delayPull=true});
  await f.evaluate(()=>{window.pendingTestSync=TMS60Account.sync()});await p.waitForFunction(()=>fixture.waiting);
  assert.equal(await p.evaluate(()=>activateVersion('niv')),false);
  await f.evaluate(()=>{applyManualProgressState(3,'learning',7,'learning');save()});
  await p.evaluate(()=>fixture.release());await f.evaluate(()=>window.pendingTestSync);
  assert.equal(await f.evaluate(()=>state.progress[3].stage>0&&state.progress[2].starred),true);
  assert.equal(await p.evaluate(()=>fixture.rows['fixture-user/esv'].state.progress[3].stage>0),true);
  ok('delayed remote pull preserves in-flight local progress and blocks edition switch');
  const before=await capture(f),source=JSON.parse(before.text);assert.equal(source.bibleVersion.id,'esv');
  await f.evaluate(()=>switchView('settings'));f=await activate(p,'niv');await f.waitForFunction(()=>TMS60Account.signedIn());
  assert.equal(await f.evaluate(()=>TMS60Account.translationId),'niv');assert.equal(await f.evaluate(()=>KEY),'tms60-niv-memory-lab-v1');
  assert.equal(await f.evaluate(()=>state.progress[1].starred),false);
  await f.evaluate(()=>{state.progress[4].starred=true;save()});await f.evaluate(()=>TMS60Account.sync());
  assert.equal(await p.evaluate(()=>fixture.rows['fixture-user/niv'].state.progress[4].starred),true);
  assert.equal(await p.evaluate(()=>fixture.rows['fixture-user/esv'].state.progress[4].starred),false);
  const niv=await capture(f);assert.equal(JSON.parse(niv.text).bibleVersion.id,'niv');ok('cold translation switch rebinds signed-in account and backup identity');
  // Wrong-edition backup must be rejected without changing local progress.
  await f.evaluate(text=>previewImport(new File([text],'wrong.json',{type:'application/json'})),before.text);
  await f.waitForTimeout(250);assert.equal(await f.evaluate(()=>pendingImport),null);assert.equal(await f.evaluate(()=>state.progress[4].starred),true);ok('cross-edition backup rejection preserves data');
  // A different account binding is blocked and no remote row is written.
  f=await activate(p,'hfa');await f.waitForFunction(()=>TMS60Account.signedIn());
  await assert.rejects(f.evaluate(()=>TMS60Account.sync()),/different THIEPN Account/);
  assert.equal(await p.evaluate(()=>Boolean(fixture.rows['fixture-user/hfa'])),false);ok('different-account binding refuses sync');
  f=await activate(p,'esv');assert.equal(await f.evaluate(()=>state.progress[1].starred&&state.progress[3].stage>0),true);
  // Real file import/restore on isolated fixture, not production.
  await f.evaluate(()=>{state.progress[5].starred=true;save()});
  await f.evaluate(text=>previewImport(new File([text],'same.json',{type:'application/json'})),before.text);
  await f.locator('[data-action="import-replace"]').click();
  assert.equal(await f.evaluate(()=>state.progress[5].starred),false);
  assert.equal(await f.evaluate(()=>state.progress[1].starred&&state.progress[3].stage>0),true);
  assert.ok(await f.evaluate(()=>readSnapshots().some(x=>x.state.progress[5].starred)));
  ok('same-edition backup restore creates recoverable pre-restore snapshot');
  assert.deepEqual(errors,[]);
 }finally{await c.close()}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});await offline(browser,origin);await updateWorker(browser,origin);await account(browser,origin);await durableSession(browser,origin);console.log('Qualification passed',checks.length)}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
