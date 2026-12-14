const KEY = 'scamlab_v2';
const LEGACY = 'cybersense_stats_v1';
const ACTIVE = 'scamlab_v2_active';
const SETTINGS = 'scamlab_v2_settings';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const metric = value => Number.isFinite(value) && value >= 0;
const safeMap = (value, parse) => Object.fromEntries(Object.entries(object(value) ? value : {}).flatMap(([key,item]) => {
  const converted = parse(item);
  return converted === null ? [] : [[key,converted]];
}));
const counts = value => safeMap(value,item=>count(item)?item:null);
function aggregate(value) {
  if (!object(value) || !count(value.runs)) return null;
  return {runs:value.runs,bestRisk:metric(value.bestRisk)?value.bestRisk:null,avgRisk:metric(value.avgRisk)?value.avgRisk:null,missedFlags:counts(value.missedFlags)};
}
function migrate(value) {
  const summary=aggregate(value);
  if (!summary) return null;
  return {...summary,perScenario:safeMap(value.perScenario,item=>aggregate(item))};
}

export function openStore(storage) {
  let fault = false;
  function read(key) {
    try { return JSON.parse(storage.getItem(key)); }
    catch { fault=true; return null; }
  }
  function write(key,value) {
    try { storage.setItem(key,JSON.stringify(value)); return true; }
    catch { fault=true; return false; }
  }
  const saved=read(KEY);
  if (saved && (saved.version!==2 || !Array.isArray(saved.sessions))) fault=true;
  let active=read(ACTIVE);
  let preferences=read(SETTINGS);
  if (!object(preferences)) preferences={};
  const entries=saved?.version===2&&Array.isArray(saved.sessions)?saved.sessions:[];
  const seen=new Set();
  const sessions=entries.filter(s=>{
    if (!object(s) || typeof s.id!=='string' || seen.has(s.id) || typeof s.scenarioId!=='string'
      || !Number.isFinite(s.finished) || !metric(s.elapsed)
      || !['learning','challenge','assessment','investigation'].includes(s.mode)
      || (s.risk!==null && (!metric(s.risk)||s.risk>100)) || !Array.isArray(s.decisions)) return false;
    if (s.mode==='investigation' && (!count(s.evidence?.total)||s.evidence.total===0
      || !count(s.evidence.correct)||s.evidence.correct>s.evidence.total||!Array.isArray(s.selected))) return false;
    seen.add(s.id);
    return true;
  });
  if (entries.length!==sessions.length) fault=true;
  let legacy=saved?.version===2 ? migrate(saved.legacy) : migrate(read(LEGACY));
  if (!saved && legacy) write(KEY,{version:2,legacy,sessions});
  return {
    get faulty(){return fault;}, get sessions(){return sessions;}, get legacy(){return legacy;},
    get active(){return active;}, get settings(){return preferences;},
    setActive(value){active=value;return write(ACTIVE,value);},
    setSettings(value){preferences=value;return write(SETTINGS,value);},
    complete(session){
      if (!session || sessions.some(item=>item.id===session.id)) return false;
      sessions.push(session);
      write(KEY,{version:2,legacy,sessions});
      return true;
    },
    reset(){
      if (!write(KEY,{version:2,legacy:null,sessions:[]})) return false;
      legacy=null; sessions.length=0;
      this.setActive(null);
      // The preserved pre-v2 key is suppressed by the v2 reset marker.
      return true;
    },
  };
}
