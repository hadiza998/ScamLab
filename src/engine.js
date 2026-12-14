export const SCORING = '2.0';
const record = (value) => value && typeof value === 'object' && !Array.isArray(value);

export function validateScenario(scenario) {
  const {id, startNode, nodes} = scenario;
  if (!/^[a-z0-9-]+$/.test(id) || !record(nodes) || !Object.hasOwn(nodes,startNode)) throw new Error('Invalid scenario');
  const visiting = new Set();
  const paths = new Map();
  function walk(key) {
    if (!Object.hasOwn(nodes,key) || visiting.has(key)) throw new Error('Missing node or cycle: ' + key);
    if (paths.has(key)) return paths.get(key);
    const node = nodes[key];
    if (typeof node.text !== 'string' || !node.text.trim()) throw new Error('Missing node text: ' + key);
    visiting.add(key);
    let max = 0;
    if (node.end !== true) {
      if (!Array.isArray(node.choices) || !node.choices.length) throw new Error('Unfinished branch: ' + key);
      max = Math.max(...node.choices.map(choice => {
        if (typeof choice.label !== 'string' || typeof choice.explain !== 'string' ||
          !Number.isFinite(choice.risk) || choice.risk < 0 || !Array.isArray(choice.flags ?? []) ||
          (choice.flags ?? []).some(flag => typeof flag !== 'string')) throw new Error('Invalid decision: ' + key);
        return choice.risk + walk(choice.next);
      }));
    } else if (node.choices?.length) throw new Error('Terminal node has choices');
    visiting.delete(key);
    paths.set(key,max);
    return max;
  }
  const maxRisk = walk(startNode);
  if (paths.size !== Object.keys(nodes).length) throw new Error('Unreachable scenario nodes');
  return {...scenario,maxRisk};
}

export function startRun(scenario, mode, id, now = Date.now()) {
  return {id, scenarioId:scenario.id, scenarioVersion:scenario.version ?? 1, mode, started:now, node:scenario.startNode, decisions:[], finished:null};
}

export function replay(scenario, run) {
  if (!run || run.scenarioId !== scenario.id || run.scenarioVersion !== (scenario.version ?? 1)
    || !['learning','challenge','assessment'].includes(run.mode) || typeof run.id !== 'string'
    || !Number.isFinite(run.started) || !Array.isArray(run.decisions)) return null;
  let node = scenario.startNode;
  const decisions = [];
  for (const step of run.decisions) {
    if (step?.node !== node || !Number.isInteger(step.index)) return null;
    const choice = scenario.nodes[node]?.choices?.[step.index];
    if (!choice) return null;
    decisions.push(choice);
    node = choice.next;
  }
  return node === run.node ? decisions : null;
}

export function decide(scenario, run, index, now = Date.now()) {
  if (run.finished !== null || !replay(scenario,run)) return run;
  const choice = scenario.nodes[run.node].choices?.[index];
  if (!choice) return run;
  return {...run,node:choice.next,decisions:[...run.decisions,{node:run.node,index}],
    finished:scenario.nodes[choice.next].end ? Math.max(now,run.started) : null};
}

export function summarize(scenario,run) {
  const decisions = replay(scenario,run);
  if (!decisions || !Number.isFinite(run.finished) || !scenario.nodes[run.node].end) return null;
  const rawRisk = decisions.reduce((sum,choice)=>sum+choice.risk,0);
  const escaped = scenario.nodes[run.node].unsafe === true || /end_bad/.test(run.node);
  const risk = scenario.maxRisk > 0 ? Math.min(100,Math.max(escaped ? 41 : 0,100 * rawRisk / scenario.maxRisk)) : null;
  return {...run,category:scenario.category,scoring:SCORING,rawRisk,risk,elapsed:run.finished-run.started,
    missed:[...new Set(decisions.filter(choice=>choice.risk>0).flatMap(choice=>choice.flags ?? []))]};
}

export function band(risk) {
  return risk === null ? 'unavailable' : risk <= 15 ? 'low' : risk <= 40 ? 'elevated' : 'high';
}

export function badges(sessions) {
  const earned = [];
  if (sessions.some(s=>s.safeDecisions>0)) earned.push('first-safe');
  if (sessions.some(s=>s.scenarioId==='mfa-helpdesk' && s.rawRisk===0)) earned.push('mfa');
  if (sessions.some(s=>s.rawRisk===0 && s.safeDecisions>0 && s.risk===0)) earned.push('clean');
  if (new Set(sessions.filter(s=>s.mode!=='investigation').map(s=>s.category)).size>=3) earned.push('explorer');
  if (sessions.some(s=>s.mode==='investigation' && s.evidence?.total>0 && s.evidence.correct===s.evidence.total)) earned.push('detective');
  return earned;
}

export function scoreEvidence(items, selected) {
  const picks = new Set(selected);
  const missed = items.filter(item=>item.flag&&!picks.has(item.id)).map(item=>item.id);
  const falsePositives = items.filter(item=>!item.flag&&picks.has(item.id)).map(item=>item.id);
  return {total:items.length,correct:items.length-missed.length-falsePositives.length,warningCount:items.filter(item=>item.flag).length,missed,falsePositives};
}
