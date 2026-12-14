import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalog,localizeScenario} from '../src/catalog.js';
import {validateScenario,startRun,decide,summarize,badges,band,scoreEvidence} from '../src/engine.js';
import {openStore} from '../src/storage.js';

for (const meta of catalog) {
 test(meta.id+' validates and every decision path terminates',async()=>{
  const raw=JSON.parse(await readFile(new URL('../scenarios/'+meta.id+'.json',import.meta.url)));
  const scenario=validateScenario({...localizeScenario(raw,'en'),...meta});
  for(const lang of ['en','fr']) assert.doesNotThrow(()=>validateScenario({...localizeScenario(raw,lang),...meta}));
  let outcomes=0;
  function walk(run){
   if(run.finished!==null){
    const result=summarize(scenario,run);
    assert.ok(result && (result.risk===null || result.risk>=0 && result.risk<=100));
    assert.equal(decide(scenario,run,0),run);
    assert.equal(result.elapsed,100);
    outcomes++;
   }else scenario.nodes[run.node].choices.forEach((_,i)=>walk(decide(scenario,run,i,200)));
  }
  walk(startRun(scenario,'learning','test',100));
  assert.ok(outcomes>1);
  assert.equal(decide(scenario, startRun({...scenario,id:'different'},'learning','test'),0).node,scenario.startNode);
 });
}
test('risk boundaries and completion-only badges',()=>{
 assert.deepEqual([null,15,16,40,41].map(band),['unavailable','low','elevated','elevated','high']);
 assert.deepEqual(badges([]),[]);
 assert.deepEqual(badges([{rawRisk:0,risk:0,safeDecisions:1}]),['first-safe','clean']);
});
test('legacy migration, completion idempotency and reset',()=>{
 const initial=JSON.stringify({runs:4,bestRisk:2,avgRisk:3,perScenario:{test:{runs:4,avgRisk:3}},missedFlags:{urgency:2}});
 const data=new Map([['cybersense_stats_v1',initial]]);
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const store=openStore(storage);
 assert.equal(store.legacy.runs,4);
 assert.deepEqual(store.sessions,[]);
 assert.ok(store.complete({id:'x'}));
 assert.equal(store.complete({id:'x'}),false);
 assert.equal(store.reset(),true);
 assert.equal(openStore(storage).legacy,null);
 assert.equal(data.get('cybersense_stats_v1'),initial);
});
test('storage denial, malformed JSON and quota failures remain recoverable',()=>{
 const unavailable=openStore({getItem(){throw Error();},setItem(){throw Error();}});
 assert.equal(unavailable.faulty,true);
 assert.equal(unavailable.setActive({}),false);
 assert.equal(unavailable.reset(),false);
 assert.ok(openStore({getItem:()=>'{bad'}).faulty);
 const quota=openStore({getItem:()=>null,setItem(){throw Error();}});
 assert.equal(quota.complete({id:'in-memory'}),true);
 assert.equal(quota.sessions.length,1);
 assert.ok(quota.faulty);
});
test('evidence scores correctly distinguish misses and false positives',()=>{
 const items=[{id:'a',flag:true},{id:'b',flag:false},{id:'c',flag:true}];
 assert.deepEqual(scoreEvidence(items,['a','b']),{total:3,correct:1,warningCount:2,missed:['c'],falsePositives:['b']});
});

import {csv} from '../src/reports.js';
test('CSV neutralizes formulas and quotes delimiters',()=>{
 assert.equal(csv([['=SUM(1,2)',' +1','plain "quote"']]), '"\'=SUM(1,2)","\' +1","plain ""quote"""');
});

test('validator rejects broken references, cycles and missing translations',()=>{
 const root={id:'invalid',startNode:'a',nodes:{a:{text:'Context',choices:[{label:'Verify',risk:0,next:'b',explain:'Reason'}]}}};
 assert.throws(()=>validateScenario(root),/Missing node/);
 root.nodes.a.choices[0].next='a';
 assert.throws(()=>validateScenario(root),/cycle/);
 assert.throws(()=>validateScenario({...root,nodes:{a:{end:true,text:undefined}}}),/Missing node text/);
});
