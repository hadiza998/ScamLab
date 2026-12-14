import {validateScenario} from './engine.js';
import {addedCatalog} from './added-catalog.js';
export const catalog = [
 {id:'mfa-helpdesk',title:'IT helpdesk verification',fr:'Vérifier le support informatique',category:'workplace',channel:'chat',difficulty:'easy',duration:3},
 {id:'fake-recruiter',title:'Recruitment verification',fr:'Vérifier un recrutement',category:'identity',channel:'recruitment',difficulty:'medium',duration:4},
 {id:'delivery-scam',title:'Delivery verification',fr:'Vérifier une livraison',category:'everyday',channel:'sms',difficulty:'easy',duration:3},
  ...addedCatalog,
];
export async function loadScenario(meta,lang='en',signal) {
 const response=await fetch(new URL('../scenarios/'+meta.id+'.json',import.meta.url),{signal});
 if (!response.ok) throw new Error('Scenario unavailable');
 const raw=await response.json();
 return validateScenario({...localizeScenario(raw,lang),...meta,title:lang==='fr'?meta.fr:meta.title});
}

export function localizeScenario(raw,lang) {
 const text=value=>typeof value==='string'?value:value?.[lang];
 return {...raw,intro:text(raw.intro),advice:(raw.advice??[]).map(text),
  nodes:Object.fromEntries(Object.entries(raw.nodes).map(([key,node])=>[key,{...node,text:text(node.text),
   choices:node.choices?.map(choice=>({...choice,label:text(choice.label),explain:text(choice.explain)}))}]))};
}
