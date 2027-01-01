'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),baseline=process.argv.includes('--baseline');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const p=path.join(root,new URL(req.url,'http://localhost').pathname.replace(/^\//,'')||'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}try{res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404).end()}});
const report={baseline,checks:[],screens:[]};
function ok(name){report.checks.push(name);console.log('PASS',name)}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port, browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'en-US',reducedMotion:'reduce'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 async function ready(){await page.waitForSelector('#app-frame.ready');const f=page.frames().find(f=>f!==page.mainFrame());await f.waitForFunction(()=>window.__TMS60_RC3_HARDENED__&&window.__TMS60_WORD_NAV_QOL__);return f}
 await page.goto(origin);let f=await ready();
 await page.locator('#onboarding:not(.hidden)').waitFor();let clicks=0;
 if(!baseline){
  assert.equal(await page.locator('#app-frame').evaluate(e=>e.inert),true);
  await page.locator('#finish-onboarding').focus();await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.querySelector('#onboarding').contains(document.activeElement)),true);
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'finish-onboarding');
  ok('onboarding keyboard focus stays inside dialog');
 }
 while(await page.locator('#wizard-next').isVisible()){await page.locator('#wizard-next').click();clicks++}
 await page.locator('#finish-onboarding').click();clicks++;
 await page.locator('#onboarding.hidden').waitFor({state:'attached'});if(!baseline)assert.equal(await page.locator('#app-frame').evaluate(e=>e.inert),false);assert.equal(clicks,baseline?4:1);ok('fresh onboarding actions '+clicks);
 await f.waitForFunction(()=>document.querySelector('#view-home [data-action="start-guided"]'));
 const info=await f.evaluate(()=>({count:document.querySelectorAll('#view-home [data-action="start-guided"]').length,stage:state.progress[1].stage,keys:VERSES.map(v=>v.id),key:KEY,queue:buildGuidedQueue().map(t=>({mode:t.mode,verseId:t.verseId})),exact:compareText(VERSES[0].text,VERSES[0].text),hub:typeof TMSOpenHubEntry}));
 assert.equal(info.keys.length,60);assert.equal(new Set(info.keys).size,60);assert.equal(info.stage,0);assert.equal(info.count,baseline?2:1);assert.equal(info.key,'tms60-esv-memory-lab-v1');assert.equal(info.exact.exact,true);assert.equal(info.hub,'function');ok('canonical IDs, exact scoring, initial queue, home primary actions '+info.count);
 const start=Date.now();await f.locator('#view-home [data-action="start-guided"]').first().click();await f.locator('#view-study.active').waitFor();assert.equal(await f.evaluate(()=>hasActiveSession()),true);console.log('loaded-to-active ms',Date.now()-start);ok('one-action start');
 await f.evaluate(()=>switchView('library'));assert.equal(await f.evaluate(()=>document.documentElement.dataset.view),'study');ok('protected navigation');
 if(baseline){await f.locator('.learn-check').nth(0).check();await f.locator('.learn-check').nth(1).check();await f.locator('.learn-check').nth(2).check()}
 await f.locator('#complete-learn').click();await f.waitForFunction(()=>state.progress[1].stage===1);const saved=await f.evaluate(()=>({p:JSON.parse(localStorage.getItem(KEY)).progress[1],ev:state.events.length}));assert.equal(saved.p.stage,1);assert.equal(saved.ev,1);assert.equal(saved.p.wording.lastProof,0);ok('assisted learning persisted without objective proof');
 await page.reload();f=await ready();await page.waitForTimeout(300);assert.equal(await f.evaluate(()=>state.progress[1].stage),1);assert.equal(await page.locator('#onboarding').evaluate(e=>e.classList.contains('hidden')),true);ok('returning user retains progress and skips onboarding');
 const result=await f.evaluate(()=>{const raw=JSON.parse(localStorage.getItem(KEY)),copy=sanitizeState(raw);return {stage:copy.progress[1].stage,events:copy.events.length,keys:Object.keys(copy.progress).length,merge:mergeStates(copy,copy).events.length,wrong:compareText(VERSES[0].text,'wrong words').exact}});assert.deepEqual(result,{stage:1,events:1,keys:60,merge:1,wrong:false});ok('sanitize, merge idempotence and wrong wording');
 const editions=await page.evaluate(()=>TMSVersions.list().map(v=>({id:v.id,key:v.saveKey})));assert.equal(editions.length,7);assert.equal(new Set(editions.map(v=>v.key)).size,7);ok('seven independent translation storage keys');
 if(!baseline){for(const width of [320,375,390,412,1280]){await page.setViewportSize({width,height:844});await f.evaluate(()=>switchView('home'));await f.waitForTimeout(50);const dims=await f.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('#view-home [data-action="start-guided"]').getBoundingClientRect().height,settings:!!document.querySelector('.topbar [data-view="settings"]')}));assert.ok(dims.scroll<=dims.w+1,JSON.stringify(dims));assert.ok(dims.button>=44);assert.ok(dims.settings);ok('responsive Today '+width+'px')}}
 console.log('page errors',JSON.stringify(errors));assert.deepEqual(errors,[]);
 await context.close();
}finally{await browser.close();server.close();console.log(JSON.stringify(report))}})().catch(e=>{server.close();console.error(e);process.exitCode=1});
