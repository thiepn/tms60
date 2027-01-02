'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),baseline=process.argv.includes('--baseline');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
let passed=0;function check(name,fn){fn();passed++;console.log('PASS',name)}
const app=read('app.html'),inline=app.split('<script>')[1].split('</script>')[0],prefix=inline.slice(0,inline.indexOf("document.addEventListener('click',e=>"));
assert.ok(prefix.length>20000);
const store=new Map(),localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const document={getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},createElement(){return {textContent:'',dataset:{},setAttribute(){}}},head:{appendChild(){}},documentElement:{dataset:{}}};
const c=vm.createContext({console,document,localStorage,requestAnimationFrame:()=>0,queueMicrotask:fn=>fn(),Date,Intl,setTimeout,clearTimeout,performance,window:null,addEventListener(){},URL,Blob});c.window=c;c.top={};
const run=s=>vm.runInContext(s,c),json=s=>JSON.parse(JSON.stringify(run(s)));
run(prefix);run('state=defaultState(); renderAll=()=>{}; renderStudy=()=>{}; applyTheme=()=>{}; toast=()=>{}; updateSaveStatus=()=>{}; switchView=()=>{};');
run(read('rc3-hardening.js'));run(read('typo-tolerance.js'));run(read('typo-scoring-finalizer.js'));
check('60 canonical unique IDs and five packs',()=>{assert.deepEqual(json('VERSES.map(v=>v.id)'),Array.from({length:60},(_,i)=>i+1));assert.equal(run('Object.keys(PACKS).length'),5)});
check('exact vs wrong answer and reference',()=>{assert.equal(run('compareText(VERSES[0].text,VERSES[0].text).exact'),true);assert.equal(run("compareText(VERSES[0].text,'unrelated answer').exact"),false);assert.equal(run('referenceCorrect(VERSES[0].reference,VERSES[0].reference)'),true);assert.equal(run("referenceCorrect(VERSES[0].reference,'John 1:1')"),false)});
check('fixed guided queue and existing backlog protection',()=>{run('state=defaultState()');assert.equal(run('buildGuidedQueue().length'),1);run('for(const v of VERSES){state.progress[v.id].stage=6;state.progress[v.id].wording.phase="review";state.progress[v.id].reference.phase="review";state.progress[v.id].wording.due=now()-DAY;state.progress[v.id].reference.due=now()-DAY;}');assert.equal(run('buildGuidedQueue().length'),120)});
check('manual known cannot establish verified mastery',()=>{run('state=defaultState();applyManualProgressState(1,"known",21,"known",{snapshot:false,notify:false,save:false})');assert.equal(run('metrics().established'),0);assert.equal(run('isWordingStable(state.progress[1])'),false)});
check('sanitize and idempotent merge retain synthetic progress/events',()=>{run('state=defaultState();applyManualProgressState(1,"known",21,"known",{snapshot:false,notify:false,save:false});state.progress[2].starred=true;');const s=json('sanitizeState(state)'),m=json('mergeStates(state,state)');assert.deepEqual(m.progress,json("mergeStates(mergeStates(state,state),state).progress"));assert.deepEqual(m.events,s.events);assert.equal(m.events.length,1);assert.equal(m.progress[2].starred,true)});
check('protected newer save preserved',()=>{run('state=defaultState(); const future=deepClone(state); future.version=99; localStorage.setItem(KEY,JSON.stringify(future));load();');assert.equal(run('storageWriteBlocked'),true);assert.equal(run('save()'),false);assert.equal(run('JSON.parse(localStorage.getItem(KEY)).version'),99)});
check('malformed save protected',()=>{run('localStorage.setItem(KEY,"{bad");load()');assert.equal(run('storageWriteBlocked'),true);assert.equal(run('save()'),false);assert.equal(run('localStorage.getItem(KEY)'),'{bad')});
check('seven edition identities and exact Hub routing',()=>{const t=vm.createContext({window:{},document,localStorage,URL,console});vm.runInContext(read('translations.js'),t);const list=t.window.TMSVersions.list();assert.equal(list.length,7);assert.equal(new Set(list.map(x=>x.saveKey)).size,7);vm.runInContext(read('hub-entry.js'),t);for(const x of list){assert.equal(t.window.TMSHubEntry.parse('#hub='+x.id+':60:wording').translation,x.id)}assert.equal(t.window.TMSHubEntry.parse('#hub=wrong:60:wording'),null)});
if(!baseline)check('Today renders a single primary session action',()=>{
 const home={innerHTML:''};document.getElementById=id=>id==='view-home'?home:null;
 run('storageWriteBlocked=false;state=defaultState();session=emptySession();renderHome()');
 assert.equal((home.innerHTML.match(/data-action="start-guided"/g)||[]).length,1);
 assert.match(home.innerHTML,/Learning tasks/);assert.match(home.innerHTML,/Last 7 days/);
 document.getElementById=()=>null;
});
function referenceLeak(){
 run('state=defaultState();session=emptySession()');
 const question=run('renderExercise({mode:"reference"},VERSES[0])');
 assert.equal(question.includes(run('VERSES[0].reference')),baseline);
 if(baseline)console.log('REPRODUCED reference question exposes answer in placeholder');
}
if(baseline)referenceLeak();else check('reference exercise does not include actual reference in its question',referenceLeak);
if(!baseline){
 check('adaptive plans respect all three budgets, retain due remainder and never change progress',()=>{
  run('state=defaultState();session=emptySession();for(const v of VERSES){const p=state.progress[v.id];p.stage=6;p.wording.phase=p.reference.phase="review";p.wording.due=p.reference.due=now()-2*DAY}');
  const before=json('state');for(const n of [1,5,15]){const p=json('dsBuildPlan('+n+')');assert.equal(p.dueTotal,120);assert.equal(p.remainder,120-p.tasks.length);assert.ok(p.seconds<=n*60||p.tasks.length===1&&p.overBudget);assert.equal(new Set(p.tasks.map(t=>t.verseId+":"+t.dimension)).size,p.tasks.length);const q=json('dsBuildPlan('+n+')');assert.deepEqual(q.tasks.map(t=>[t.verseId,t.dimension]),p.tasks.map(t=>[t.verseId,t.dimension]))}assert.deepEqual(json('state'),before);
 });
 check('oral-first is eligible only until an oral attempt after the last exact review; stage five remains exact',()=>{
  run('state=defaultState();session=emptySession();state.settings.newPerDay=0;const oralFixture=state.progress[1];oralFixture.stage=6;oralFixture.wording.phase="review";oralFixture.wording.due=now()-DAY;oralFixture.wording.lastReviewed=now()-2*DAY;oralFixture.reference.phase="review";oralFixture.reference.due=now()+DAY');
  assert.equal(run('dsBuildPlan(5).tasks[0].oralFirst'),true);assert.equal(run('dsBuildPlan(1).tasks[0].mode'),'oral');assert.equal(run('dsBuildPlan(1).seconds'),55);
  run('oralFixture.oral.lastReviewed=now()');assert.equal(run('Boolean(dsBuildPlan(5).tasks[0].oralFirst)'),false);
  run('oralFixture.stage=5;oralFixture.oral.lastReviewed=0');assert.equal(run('Boolean(dsBuildPlan(5).tasks[0].oralFirst)'),false);
 });
 check('oral recall hides all wording before reveal and verified proof is unavailable after hint or reveal',()=>{
  run('session=emptySession();session.tasks=[{id:"oral-test",verseId:1,mode:"typing",dimension:"wording",source:"due",oralFirst:true}]');
  const html=run('renderExercise(currentTask(),currentVerse())'),verse=run('currentVerse().text');assert.ok(!html.includes(verse));assert.match(html,/oral-proof/);
  run('session.exercise.hintUsed=true');assert.doesNotMatch(run('renderExercise(currentTask(),currentVerse())'),/oral-proof/);
  run('session.exercise={oralRevealed:true}');assert.doesNotMatch(run('renderExercise(currentTask(),currentVerse())'),/oral-proof/);
  run('session.exercise={oralRevealed:true,oralRating:1,oralPhrase:0,oralRepairStage:"hidden"}');assert.doesNotMatch(run('renderExercise(currentTask(),currentVerse())'),/class="verse-text"/);
 });
 check('Journey map covers 60 canonical IDs and distinguishes unverified, exact and spaced proof',()=>{
  run('state=defaultState();session=emptySession();state.progress[2].stage=1;state.progress[3].stage=6;state.progress[4].stage=6;state.progress[5].stage=6;state.progress[5].wording.interval=21;state.progress[5].reference.interval=14;state.progress[5].reference.reps=3;for(const [id,days] of [[4,1],[5,16],[5,8],[5,0]]){const stamp=now()-days*DAY;state.events.push({verseId:id,timestamp:stamp,dimension:"wording",mode:"typing",objective:true,exact:true,score:100,assisted:false,hintUsed:false,scheduledDue:stamp})}for(const days of [16,8,0])state.events.push({verseId:5,timestamp:now()-days*DAY,dimension:"reference",mode:"reference",objective:true,exact:true,score:100,assisted:false,hintUsed:false})');
  const before=json('state'),facts=json('VERSES.slice(0,5).map(dsJourneyFacts)');
  assert.deepEqual(facts.map(f=>f.status),['unseen','learning','known','established','stable']);assert.equal(facts[4].ref,'Verified');assert.equal(facts[2].ref,'Not started');
  const markup=run('dsJourneyOverview()');assert.equal((markup.match(/data-action="journey-verse"/g)||[]).length,60);assert.equal((markup.match(/class="ds-map-pack"/g)||[]).length,5);assert.deepEqual(json('state'),before);
 });
 check('all twelve pilot cards have three localized original fields and are gated by completed practice',()=>{
  const cards=json('DS_CONTEXT_V1');assert.deepEqual(cards.map(c=>c.id),Array.from({length:12},(_,i)=>i+1));for(const c of cards){assert.ok(c.passage&&c.related.length===2);for(const lang of ['en','de','ko'])assert.ok(c[lang].length===3&&c[lang].every(x=>typeof x==='string'&&x.length>20))}
  run('state=defaultState();session=emptySession()');assert.equal(run('dsContextAllowed(1)'),false);run('state.progress[1].attempts=1');assert.equal(run('dsContextAllowed(1)'),true);assert.equal(run('dsContextAllowed(13)'),false);
  run('session.tasks=[{id:"test",verseId:1}];session.index=0');assert.equal(run('dsContextAllowed(1)'),false);assert.equal(run('dsContextOpportunity()'),'');assert.equal(run('dsJourneyOpen(1)'),false);assert.equal(run('dsContextOpen(1)'),false);
  run('session.index=1;session.results=[{verseId:1}]');assert.match(run('dsContextOpportunity()'),/data-action="context-open"/);
 });
 check('no forced extra practice when all 60 are current',()=>{run('state=defaultState();for(const v of VERSES){const p=state.progress[v.id];p.stage=6;p.wording.phase=p.reference.phase="review";p.wording.due=p.reference.due=now()+DAY}');assert.equal(run('dsBuildPlan(5).tasks.length'),0)});
 check('fresh quick profile explains the indivisible task and daily new quota is respected',()=>{run('state=defaultState()');assert.equal(run('dsBuildPlan(1).overBudget'),true);run('activityToday().newIntroduced=state.settings.newPerDay');assert.equal(run('dsBuildPlan(5).tasks.length'),0)});
}
async function race(){const source=read('account-sync.js'),fn=source.slice(source.indexOf('  async function runSyncAttempt'),source.indexOf('  async function performSync'));const cx=vm.createContext({console,structuredClone});vm.runInContext(`let state={events:['initial']},KEY='esv',active=false,pendingAutoSync=false;const sanitizeState=x=>structuredClone(x),hasActiveSession=()=>active,validateRemoteState=x=>x.state,mergeStates=(a,b)=>({events:[...new Set([...a.events,...b.events])]}),persistMergedLocal=x=>{state=x},pullRemote=async()=>{state.events.push('in-flight');return {revision:1,state:{events:['remote']}}},updateRemoteCas=async()=>2; `+fn,cx);await vm.runInContext('runSyncAttempt("user",()=>true)',cx);const got=vm.runInContext('state.events',cx);assert.equal(got.includes('in-flight'),!baseline);console.log(baseline?'REPRODUCED stale local merge loses in-flight attempt':'PASS sync merge retains in-flight attempt');if(!baseline)passed++;}
async function cacheFailure(){
 const handlers={},stores=new Map([['tms60-previous',new Map()]]),url='https://fixture.invalid/sw.js',missing='/ux-patch-core.js';let skipped=false;
 const key=x=>typeof x==='string'?new URL(x,url).href:x.url;
 const caches={keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k),open:async k=>{if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);return {match:async r=>m.get(key(r)),put:async(r,v)=>m.set(key(r),v),addAll:async rs=>{for(const r of rs){if(new URL(key(r)).pathname===missing)throw Error('missing required asset');m.set(key(r),new Response('ok'))}}}}};
 const self={location:new URL(url),addEventListener:(e,fn)=>handlers[e]=fn,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{}}};
 vm.runInContext(read('sw.js'),vm.createContext({URL,Request,Response,self,location:self.location,caches,console,fetch:async r=>{if(new URL(key(r)).pathname===missing)throw Error('fixture missing');return new Response('ok')}}));
 let pending;handlers.install({waitUntil:p=>{pending=p}});
 if(baseline){await pending;assert.equal(skipped,true);console.log('REPRODUCED incomplete precache can activate');}
 else{await assert.rejects(pending,/missing required asset/);assert.deepEqual([...stores.keys()],['tms60-previous']);assert.equal(skipped,false);console.log('PASS incomplete precache preserves previous cache');passed++;}
}
(async()=>{await race();await cacheFailure();console.log('Passed',passed,'contracts')})().catch(e=>{console.error(e);process.exitCode=1});
