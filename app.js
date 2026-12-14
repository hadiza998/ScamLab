import {catalog,loadScenario} from './src/catalog.js';
import {lessons} from './src/learning.js';
import {csv,download} from './src/reports.js';
import {openStore} from './src/storage.js';
import {startRun,decide,replay,summarize,band,badges,scoreEvidence} from './src/engine.js';

let browserStorage;
try { browserStorage=window.localStorage; } catch { browserStorage=null; }
const store=openStore(browserStorage);
const main=document.querySelector('main');
const nav=document.querySelector('#routes');
const status=document.querySelector('#status');
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let lang=store.settings.lang==='fr'?'fr':'en';
let scenario=null;
let run=null;
let assessment=null;
let loading=null;
let generation=0;
let statusTimer;
let lastRoute='';
const t=(en,fr)=>lang==='fr'?fr:en;
const clean=(value)=>String(value??'').replace(/[✅⚠❌️]/gu,'').trim();
const routes={
 dashboard:['Dashboard','Tableau de bord','grid'],simulations:['Simulations','Simulations','shield'],
};
const category=(key)=>({workplace:t('Workplace','Milieu professionnel'),identity:t('Identity & privacy','Identité et confidentialité'),everyday:t('Everyday safety','Sécurité au quotidien'),financial:t('Financial safety','Sécurité financière')})[key]??key;
const channel=(key)=>({chat:t('Workplace chat','Messagerie professionnelle'),recruitment:t('Recruitment','Recrutement'),sms:'SMS',email:t('Email','Courriel'),bank:t('Banking notice','Avis bancaire'),social:t('Social message','Message social'),phone:t('Call transcript','Transcription d’appel'),browser:t('Browser exercise','Exercice navigateur'),message:t('Message','Message')})[key]??key;
const difficulty=(key)=>({easy:t('Introductory','Introduction'),medium:t('Intermediate','Intermédiaire'),hard:t('Advanced','Avancé')})[key]??key;
const modeName=(key)=>({learning:t('Learning','Apprentissage'),challenge:t('Challenge','Défi'),investigation:t('Investigation','Enquête'),assessment:t('Assessment','Évaluation')})[key]??key;
const num=(number)=>number===null||number===undefined?'—':new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(number);
const flagLabel=(key)=>({urgency:t('Urgency','Urgence'),mfa_theft:t('Authentication code request','Demande de code d’authentification'),link_spoof:t('Unverified link','Lien non vérifié'),credential_request:t('Sensitive information request','Demande de données sensibles'),independent_verification:t('Independent verification','Vérification indépendante'),verify_out_of_band:t('Separate verification channel','Canal de vérification distinct'),verify_identity:t('Identity verification','Vérification de l’identité'),partial_verify:t('Incomplete verification','Vérification incomplète'),paperwork_request:t('Document request','Demande de document'),fee_request:t('Fee request','Demande de frais'),pii_request:t('Personal information request','Demande de renseignements personnels'),recruiter_spoof:t('Unverified recruiter','Recruteur non vérifié')})[key]??t('Other warning sign','Autre signal d’alerte');
const date=(value)=>new Intl.DateTimeFormat(lang,{dateStyle:'medium'}).format(value);
const metaFor=(id)=>catalog.find(item=>item.id===id);
const name=(item)=>item ? t(item.title,item.fr) : '—';
const route=()=> (location.hash.slice(1)||'dashboard').split('/');
const go=(value)=>{if(location.hash==='#'+value) render();else location.hash=value;};
function el(tag,props={},...children){
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(props)){
  if(value===null||value===undefined||value===false)continue;
  if(key.startsWith('on'))node.addEventListener(key.slice(2),value);
  else if(value===true)node.setAttribute(key,'');
  else node.setAttribute(key,value);
 }
 node.append(...children.flat(Infinity).filter(value=>value!==null&&value!==undefined));
 return node;
}
const paths={grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',shield:'M12 22s7-4 7-10V5l-7-3-7 3v7c0 6 7 10 7 10zM9 12l2 2 4-4',book:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4z',chart:'M3 3v18h18M8 16v-4m4 4V8m4 8V5',award:'M8 14l-2 7 6-3 6 3-2-7M19 8a7 7 0 1 1-14 0 7 7 0 0 1 14 0',settings:'M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-6 1v4',info:'M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',menu:'M4 6h16M4 12h16M4 18h16'};
function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:19,height:19,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',paths[key]);svg.append(path);return svg;
}
const btn=(label,click,primary=false)=>el('button',{type:'button',class:primary?'primary':'',onclick:click},label);
const link=(label,to,primary=false)=>el('a',{href:'#'+to,class:'button'+(primary?' primary':'')},label);
const card=(...content)=>el('section',{class:'card'},content);
const grid=(...content)=>el('div',{class:'grid'},content);
const actions=(...content)=>el('div',{class:'actions'},content);
const h=(text)=>el('h1',{},text);
const p=(text,cls)=>el('p',{class:cls},text);
const logo=()=>el('img',{class:'hero-logo',src:'assets/scamlab-logo.webp',alt:'ScamLab',width:720,height:240});
const badge=(text)=>el('span',{class:'badge'},text);
const metric=(value,label)=>el('div',{class:'card metric'},el('strong',{},value),el('span',{},label));
function announce(message){
 clearTimeout(statusTimer);status.textContent=message;
 statusTimer=setTimeout(()=>{status.textContent='';},4500);
}
function storeWarning(){
 return store.faulty ? p(t('Some saved data could not be read or written. Current work is available in this tab.','Certaines données n’ont pas pu être lues ou enregistrées. Le travail actuel reste disponible dans cet onglet.'),'feedback') : null;
}
function preference(value){
 document.documentElement.dataset.theme=value==='system'?(systemTheme.matches?'dark':'light'):value;
}
function settingsUpdate(changes){
 store.setSettings({...store.settings,...changes});
 preference(store.settings.theme??'dark');
 document.documentElement.dataset.motion=store.settings.reduceMotion?'off':'system';
}
function stats(sessions){
 const measured=sessions.filter(s=>s.scoring==='2.0'&&Number.isFinite(s.risk));
 return {runs:sessions.length,unique:new Set(sessions.map(s=>s.scenarioId)).size,
   avg:measured.length?measured.reduce((sum,s)=>sum+s.risk,0)/measured.length:null};
}
function dashboard(){
 const current=stats(store.sessions);
 const evidence=store.sessions.filter(session=>session.evidence?.total>0);
 const evaluated=evidence.reduce((total,session)=>total+session.evidence.total,0);
 const accuracy=evaluated?100*evidence.reduce((total,session)=>total+session.evidence.correct,0)/evaluated:null;
 const preferred=catalog.find(item=>!store.sessions.some(s=>s.scenarioId===item.id));
 return [
  el('section',{class:'hero'},logo(),p(t('Cybersecurity awareness lab','Laboratoire de sensibilisation'),'eyebrow'),
   h(t('Think before you trust.','Réfléchissez avant de faire confiance.')),
   p(t('Practice safer decisions in fictional scenarios. Recognize warning signs, verify requests and protect sensitive information.','Entraînez-vous dans des scénarios fictifs. Repérez les signaux d’alerte, vérifiez les demandes et protégez les données sensibles.')),
   actions(link(t('Start training','Commencer'), 'simulations',true),store.active?.scenarioId && !store.active.finished ? btn(t('Continue training','Reprendre'),resume) : null)),
  grid(metric(current.runs,t('Completed runs','Sessions terminées')),metric(current.unique,t('Unique labs completed','Exercices distincts terminés')),metric(current.avg===null?'—':num(current.avg)+'%',t('Average simulation risk','Risque simulé moyen')),metric(accuracy===null?'—':num(accuracy)+'%',t('Evidence classification accuracy','Précision de classification')),metric(badges(store.sessions).length,t('Earned badges','Badges obtenus'))),
  preferred?card(el('h2',{},t('Recommended training','Exercice recommandé')),p(t('First uncompleted lab in the catalog.','Premier exercice non terminé du catalogue.'),'muted'),btn(name(preferred),()=>begin(preferred.id,'learning'))):null,
  card(el('h2',{},t('Recent activity','Activité récente')),store.sessions.length?el('ul',{},store.sessions.slice(-4).reverse().map(item=>el('li',{},el('a',{href:'#results/'+item.id},name(metaFor(item.scenarioId))), ' · ',date(item.finished)))):p(t('Complete a scenario to start building your local training history.','Terminez un scénario pour commencer votre historique local.'))),
  el('h2',{class:'section-heading'},t('Browse by topic','Parcourir par thème')),grid(...[...new Set(catalog.map(item=>item.category))].map(key=>card(el('h3',{},category(key)),p(num(catalog.filter(item=>item.category===key).length)+t(' labs',' exercices'),'muted'),btn(t('Browse labs','Voir les exercices'),()=>{dashboardCategory=key;go('simulations');})))),
  store.legacy?card(el('h2',{},t('Imported legacy totals','Totaux historiques importés')),p(t('Previous completions: ','Sessions précédentes : ')+num(store.legacy.runs))):null,
 ];
}
function option(text,value){return el('option',{value},text);}
function select(label,options){return el('label',{},label,el('select',{},options.map(([key,text])=>option(text,key))));}
let dashboardCategory='';
function simulations(){
 const filters=el('div',{class:'filters'});
 const input=el('input',{type:'search'});
 const group=select(t('Category','Catégorie'),[['',t('All','Toutes')],...[...new Set(catalog.map(s=>s.category))].map(key=>[key,category(key)])]);
 const level=select(t('Difficulty','Difficulté'),[['',t('All','Toutes')],...['easy','medium','hard'].map(key=>[key,difficulty(key)])]);
 const media=select(t('Channel','Canal'),[['',t('All','Tous')],...[...new Set(catalog.map(s=>s.channel))].map(key=>[key,channel(key)])]);
 const complete=select(t('Completion','Progression'),[['',t('All','Tous')],['yes',t('Completed','Terminés')],['no',t('Not completed','À faire')]]);
 const mode=select(t('Mode','Mode'),[['learning',modeName('learning')],['challenge',modeName('challenge')],['investigation',modeName('investigation')]]);
 filters.append(el('label',{},t('Search','Rechercher'),input),group,level,media,complete,mode);
 const list=grid();
 const searchStatus=el('p',{role:'status',class:'muted'});
 const get=(filter)=>filter.querySelector('select').value;
 function fill(){
  const filtered=catalog.filter(item=>{
   const done=store.sessions.some(s=>s.scenarioId===item.id);
   return (name(item)+' '+channel(item.channel)+' '+category(item.category)).toLocaleLowerCase(lang).includes(input.value.trim().toLocaleLowerCase(lang)) &&
    (!get(group)||item.category===get(group))&&(!get(level)||item.difficulty===get(level))&&(!get(media)||item.channel===get(media))&&
    (!get(complete)||done===(get(complete)==='yes'));
  });
  searchStatus.textContent=filtered.length?t(`${filtered.length} labs`,`${filtered.length} exercices`):t('No labs match these filters.','Aucun exercice ne correspond aux filtres.');
  list.replaceChildren(...filtered.map(item=>{
   const scores=store.sessions.filter(s=>s.scenarioId===item.id&&s.scoring==='2.0'&&Number.isFinite(s.risk)).map(s=>s.risk);
   const done=store.sessions.some(s=>s.scenarioId===item.id);
   return card(icon('shield'),el('h2',{},name(item)),badge(category(item.category)),badge(channel(item.channel)),badge(difficulty(item.difficulty)),
    p(item.objective?t(...item.objective):t('Practice independently verifying a request before trusting it.','Entraînez-vous à vérifier une demande par un canal indépendant.')),
    p(t('Estimated ','Durée estimée : ')+item.duration+' min'+(done?t(' · Completed',' · Terminé'):'')+(scores.length?t(' · Best risk: ',' · Meilleur risque : ')+num(Math.min(...scores))+'%':''),'muted'),
    btn(t('Start','Démarrer'),()=>begin(item.id,get(mode)),true));
  }));
 }
 filters.addEventListener('input',fill);
 if(dashboardCategory){group.querySelector('select').value=dashboardCategory;dashboardCategory='';}
 fill();
 return [h(t('Simulation library','Bibliothèque de simulations')),filters,actions(btn(t('Reset filters','Réinitialiser les filtres'),()=>{
   input.value='';for(const item of [group,level,media,complete]) item.querySelector('select').selectedIndex=0;fill();
  }),btn(t('Workplace collection','Collection professionnelle'),()=>{group.querySelector('select').value='workplace';fill();}),
  btn(t('Start assessment','Démarrer l’évaluation'),startAssessment)),searchStatus,list];
}
function render(){
 const [key,param]=route();
 document.documentElement.lang=lang;
 const active=key==='run'?'simulations':key==='results'?'analytics':key;
 nav.replaceChildren(...Object.entries(routes).map(([id,[en,fr,glyph]])=>el('a',{href:'#'+id,'aria-current':active===id?'page':null},icon(glyph),t(en,fr))));
 document.querySelector('#context').textContent=routes[active]?t(...routes[active]):'ScamLab';
 nav.setAttribute('aria-label',t('Main navigation','Navigation principale'));
 document.querySelector('#sidebar-note').textContent=t('Individual edition · Browser-local data','Édition individuelle · Données locales');
 document.querySelector('#footer').textContent=t('ScamLab · Educational simulations','ScamLab · Simulations pédagogiques');
 document.querySelector('[data-skip]').textContent=t('Skip to content','Aller au contenu');
 document.querySelector('#language').textContent=t('Français','English');
 document.querySelector('#theme').textContent=document.documentElement.dataset.theme==='dark'?t('Light mode','Mode clair'):t('Dark mode','Mode sombre');
 document.querySelector('#menu').setAttribute('aria-label',t('Toggle navigation','Afficher ou masquer la navigation'));
 const views={dashboard,simulations,run:training,results:resultsView};
 Object.assign(views,extraViews);
 const view=views[key];
 main.replaceChildren(...[storeWarning(),...(view?view(param):[h(t('Page unavailable','Page indisponible')),link(t('Dashboard','Tableau de bord'),'dashboard')])].filter(Boolean));
 if(key!==lastRoute){
  if(lastRoute){
   const heading=main.querySelector('h1');
   heading?.setAttribute('tabindex','-1');
   heading?.focus({preventScroll:true});
  }
  lastRoute=key;
  window.scrollTo(0,0);
 }
}
const extraViews={};
document.querySelector('#menu').append(icon('menu'));
document.querySelector('[data-skip]').onclick=event=>{event.preventDefault();main.focus();};
document.querySelector('#menu').onclick=event=>{
 const mobile=matchMedia('(max-width:820px)').matches;
 const state=mobile?document.querySelector('.sidebar').classList.toggle('open'):!document.body.classList.toggle('compact');
 event.currentTarget.setAttribute('aria-expanded',String(state));
};
document.querySelector('#language').onclick=()=>changeLanguage(lang==='fr'?'en':'fr');
document.querySelector('#theme').onclick=()=>{settingsUpdate({theme:document.documentElement.dataset.theme==='dark'?'light':'dark'});render();};
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.querySelector('.sidebar').classList.contains('open')){
  closeMenu();document.querySelector('#menu').focus();
 }
});
function closeMenu(){document.querySelector('.sidebar').classList.remove('open');document.querySelector('#menu').setAttribute('aria-expanded','false');}
window.addEventListener('hashchange',()=>{status.textContent='';closeMenu();if(route()[0]!=='run'&&loading){loading.abort();loading=null;generation++;}render();});
settingsUpdate({});

function confirmAction(message){
 return new Promise(resolve=>{
  const dialog=el('dialog',{'aria-label':message},p(message));
  dialog.append(actions(btn(t('Cancel','Annuler'),()=>dialog.close('cancel')),btn(t('Confirm','Confirmer'),()=>dialog.close('confirm'),true)));
  dialog.addEventListener('close',()=>{const accepted=dialog.returnValue==='confirm';dialog.remove();resolve(accepted);},{once:true});
  document.body.append(dialog);dialog.showModal();dialog.querySelector('button').focus();
 });
}
async function begin(id,mode,existing=null,batch=null){
 const before=generation;
 if (!existing && store.active && !store.active.finished &&
  !await confirmAction(t('Replace the saved run? Unfinished progress will be lost.','Remplacer la session enregistrée ? La progression non terminée sera perdue.'))) return false;
 if (generation!==before) return false;
 const item=metaFor(id);
 if (!item) return false;
 loading?.abort();
 const controller=new AbortController();
 const token=++generation;
 loading=controller;scenario=null;run=null;
 go('run/'+id);
 render();
 try{
  const loaded=await loadScenario(item,lang,controller.signal);
  if(token!==generation)return false;
  scenario=loaded;
  assessment=batch??existing?.batch??null;
  if(mode==='investigation'){
   run=existing?.mode==='investigation'&&Array.isArray(existing.selected)?existing:{id:crypto.randomUUID(),scenarioId:id,scenarioVersion:scenario.version??1,mode,started:Date.now(),finished:null,selected:[],decisions:[]};
  }else{
   run=existing&&!existing.finished&&replay(scenario,existing)?existing:startRun(scenario,mode,crypto.randomUUID());
  }
  if(assessment)run={...run,batch:assessment};
  store.setActive(run);
  loading=null;render();
  return true;
 }catch(error){
  if(token!==generation)return false;
  loading=null;render();
  announce(t('The scenario could not be loaded. Try again from the library.','Impossible de charger le scénario. Réessayez depuis la bibliothèque.'));
  return false;
 }
}
function resume(){const active=store.active;if(active?.scenarioId)return begin(active.scenarioId,active.mode,active);return go('simulations');}
async function changeLanguage(value){
 lang=value;settingsUpdate({lang});render();
 if(route()[0]==='run'&&store.active&&!store.active.finished) await resume();
}
function evidenceFor(item){
 const specific={
  chat:[t('The request asks for secret authentication information.','La demande porte sur une information d’authentification secrète.'),t('The request asks to bypass the usual support process.','La demande contourne la procédure habituelle du support.')],
  sms:[t('An unexpected message requests information outside the official app.','Un message inattendu demande des informations en dehors de l’application officielle.'),t('The sender cannot be independently confirmed from the message.','L’identité de l’expéditeur ne peut pas être vérifiée à partir du message.')],
  recruitment:[t('The listing cannot be verified on the organization’s careers page.','L’offre ne figure pas sur le site officiel de recrutement.'),t('The request asks for information before the employer has been verified.','Des données sont demandées avant la vérification de l’employeur.')],
 };
 const [a,b]=specific[item.channel]??[t('The request asks to bypass a known verification process.','La demande contourne une procédure de vérification connue.'),t('The recipient is asked to disclose information before confirming who needs it.','Le destinataire doit divulguer des informations avant de confirmer qui en a besoin.')];
 return [
  {id:'process',flag:true,label:a,why:t('Verify through an independently located contact before acting.','Vérifiez via un contact obtenu indépendamment avant d’agir.')},
  {id:'timestamp',flag:false,label:t('The message displays a date and time.','Le message affiche une date et une heure.'),why:t('A timestamp alone does not establish legitimacy or fraud.','Un horodatage seul ne prouve ni la légitimité ni la fraude.')},
  {id:'verification',flag:true,label:b,why:t('Protect sensitive information until the request is confirmed.','Protégez les informations sensibles jusqu’à confirmation de la demande.')},
  {id:'format',flag:false,label:t('The interface uses a plain text layout.','L’interface présente un texte sans mise en forme particulière.'),why:t('Appearance alone is not reliable evidence.','L’apparence seule ne constitue pas une preuve fiable.')},
 ];
}
function investigation(){
 const items=evidenceFor(scenario);
 const checklist=el('div',{});
 for(const item of items){
  const mark=el('input',{type:'checkbox',checked:run.selected.includes(item.id),onchange:event=>{
   run={...run,selected:event.target.checked?[...new Set([...run.selected,item.id])]:run.selected.filter(id=>id!==item.id)};
   store.setActive(run);
  }});
  checklist.append(el('label',{class:'check'},mark,item.label));
 }
 return [
  p(t('This is an independent fictional evidence board inspired by the selected topic. Mark only the observations you consider warning signs.','Ce tableau de preuves fictif est inspiré du thème choisi. Cochez uniquement les observations qui constituent des signaux d’alerte.')),
  checklist,btn(t('Submit classifications','Soumettre les classifications'),()=>{
   if(run.finished)return;
   const finished=Date.now();
   const evidence=scoreEvidence(items,run.selected);
   run={...run,finished:Math.max(finished,run.started)};
   commit({...run,category:scenario.category,scoring:'2.0',elapsed:run.finished-run.started,rawRisk:null,risk:null,evidence,safeDecisions:0});
  },true),
 ];
}
function training(param){
 if(loading)return [h(t('Loading simulation…','Chargement de la simulation…')),p(t('Preparing the fictional environment.','Préparation de l’environnement fictif.')),link(t('Return to library','Retour à la bibliothèque'),'simulations')];
 if(!run||scenario?.id!==param){
  if(store.active?.scenarioId===param)return [h(name(metaFor(param))),btn(t('Resume saved run','Reprendre la session'),resume,true)];
  const item=metaFor(param);
  return [h(item?name(item):t('Simulation unavailable','Simulation indisponible')),
   item?btn(t('Start learning','Commencer l’apprentissage'),()=>begin(param,'learning'),true):null,
   link(t('Library','Bibliothèque'),'simulations')];
 }
 const {id,mode}=run;
 const pause=()=>{const saved=store.setActive(run);scenario=null;run=null;go('simulations');announce(saved?t('Run saved in this browser.','Session enregistrée dans ce navigateur.'):t('Run held in this tab only.','Session conservée dans cet onglet uniquement.'));};
 async function abandon(restart){
  if(!await confirmAction(t('Discard unfinished progress?','Abandonner la progression non terminée ?')))return;
  if(run?.id!==id)return;
  const batch=run.batch;
  store.setActive(null);run=null;scenario=null;
  if(restart)begin(param,mode,null,batch);else go('simulations');
 }
 const context=card(p(t('Fictional educational simulation','Simulation pédagogique fictive'),'eyebrow'),
  el('h2',{},t('Briefing','Contexte')),p(scenario.intro),badge(channel(scenario.channel)),badge(difficulty(scenario.difficulty)),badge(modeName(mode)),
  p(t('Decisions completed: ','Décisions terminées : ')+run.decisions.length,'muted'),
  actions(btn(t('Pause','Pause'),pause),btn(t('Restart','Recommencer'),()=>abandon(true)),btn(t('Exit','Quitter'),()=>abandon(false))));
 if(mode==='investigation')return [h(name(scenario)),el('div',{class:'sim-layout'},context,card(...investigation()))];
 const steps=replay(scenario,run);
 if(!steps)return [h(t('Saved run is invalid','Session invalide')),link(t('Library','Bibliothèque'),'simulations')];
 const node=scenario.nodes[run.node];
 const transcript=run.decisions.map((step,i)=>[
  el('div',{class:'message'},el('small',{},channel(scenario.channel)),clean(scenario.nodes[step.node].text)),
  el('div',{class:'message'},el('small',{},t('Your decision','Votre décision')),clean(steps[i].label)),
  mode==='learning'?p(clean(steps[i].explain),'feedback'):null,
 ]);
 const choices=el('div',{class:'choices'});
 (node.choices??[]).forEach((choice,index)=>choices.append(btn(clean(choice.label),()=>{
  if(run?.id!==id||run.node!==nodeId)return;
  const next=decide(scenario,run,index);
  if(next===run)return;
  run=next;
  if(run.finished!==null){
   const summary=summarize(scenario,run);
   commit({...summary,safeDecisions:replay(scenario,run).filter(choice=>choice.risk===0).length});
  }else{
   store.setActive(run);render();
   document.querySelector('.choices button')?.focus({preventScroll:true});
   if(mode==='learning')announce(clean(choice.explain));
   else announce(t('Decision recorded.','Décision enregistrée.'));
  }
 })));
 const nodeId=run.node;
 const hint=mode==='learning'?el('details',{},el('summary',{},t('Show a defensive hint','Afficher un indice de défense')),
  p(t('Pause and think about how to verify the request using a channel you already trust.','Faites une pause et vérifiez la demande par un canal déjà connu et fiable.'))):null;
 const surface=card(el('h2',{},channel(scenario.channel)),transcript,el('div',{class:'message','aria-live':'polite'},
  el('small',{},t('Simulated message','Message simulé')),clean(node.text)),hint,choices);
 surface.dataset.channel=scenario.channel;
 return [h(name(scenario)),el('div',{class:'sim-layout'},context,surface)];
}
function commit(summary){
 const previous=new Set(badges(store.sessions));
 const earned=badges([...store.sessions,summary]).filter(id=>!previous.has(id));
 const item={...summary,earned};
 store.complete(item);
 if(item.mode==='assessment'&&item.batch){
  const batch={...item.batch,completed:[...item.batch.completed,item.id]};
  const next=batch.ids[batch.completed.length];
  if(next){
   store.setActive(null);
   setTimeout(()=>{if(route()[0]==='run')begin(next,'assessment',null,batch);},0);
   return;
  }
 }
 store.setActive(null);
 go('results/'+item.id);
}
function startAssessment(){
 const ids=catalog.slice(0,3).map(item=>item.id);
 begin(ids[0],'assessment',null,{ids,completed:[]});
}
let resultRequest=null;
let resultToken=0;
function resultsView(id){
 const item=store.sessions.find(session=>session.id===id);
 if(!item)return [h(t('Result unavailable','Résultat indisponible')),link(t('Library','Bibliothèque'),'simulations')];
 if(item.mode==='assessment' && item.batch && store.active?.batch?.ids?.join()===item.batch.ids.join() && store.active.batch.completed.includes(item.id))return [h(t('Assessment in progress','Évaluation en cours')),p(t('Finish the assessment to review these decisions.','Terminez l’évaluation pour revoir ces décisions.')),btn(t('Resume','Reprendre'),resume,true)];
 const frame=el('div',{},p(t('Loading debrief…','Chargement du bilan…')));
 const request=++resultToken;
 resultRequest?.abort();
 resultRequest=new AbortController();
 loadScenario(metaFor(item.scenarioId),lang,resultRequest.signal).then(loaded=>{
  if(request===resultToken&&route().join('/')==='results/'+id)frame.replaceChildren(...debrief(item,loaded));
 }).catch(()=>{
  if(request===resultToken)frame.replaceChildren(p(t('The scenario could not be reopened.','Impossible de rouvrir le scénario.')),btn(t('Retry loading','Réessayer'),render));
 });
 return [h(t('Training debrief','Bilan de la formation')),frame];
}
function debrief(item,loaded){
 const items=evidenceFor(loaded);
 const decisions=replay(loaded,item)??[];
 const resultBand=band(item.risk);
 const next=catalog.find(candidate=>!store.sessions.some(session=>session.scenarioId===candidate.id))??catalog.find(candidate=>candidate.id!==item.scenarioId);
 const recommendation=next?btn(t('Next recommended training','Exercice recommandé suivant'),()=>begin(next.id,'learning')):null;
 const batch=item.batch?store.sessions.filter(session=>[...item.batch.completed,item.id].includes(session.id)):[];
 const review=item.evidence?el('ul',{class:'review'},items.map(evidence=>el('li',{},
  el('strong',{},evidence.label),p(evidence.why),p(item.selected.includes(evidence.id)===evidence.flag?t('Correct classification','Classification correcte'):t('Review this classification','Classification à revoir'),'muted')))):
  el('ol',{class:'review'},decisions.map(choice=>el('li',{},el('strong',{},clean(choice.label)),p(clean(choice.explain)),p(t('Raw risk points: ','Points de risque bruts : ')+num(choice.risk),'muted'))));
 return [
  card(logo(),el('h2',{},name(loaded)),p(modeName(item.mode)+' · '+date(item.finished)),
   p(t('Simulated training outcome','Résultat de simulation pédagogique'),'eyebrow'),
   item.evidence ? grid(metric(num(100*item.evidence.correct/item.evidence.total)+'%',t('Classification accuracy','Précision de classification')),
    metric(`${item.evidence.warningCount-item.evidence.missed.length}/${item.evidence.warningCount}`,t('Warning signs detected','Signaux d’alerte détectés')),
    metric(num(item.evidence.falsePositives.length),t('False positives','Faux positifs'))) :
   grid(metric(item.risk===null?'—':num(item.risk)+'%',t('Normalized risk · v2.0','Risque normalisé · v2.0')),metric(item.safeDecisions,t('Zero-risk decisions','Décisions sans risque')),metric(item.decisions.length-item.safeDecisions,t('Risky decisions','Décisions risquées'))),
   !item.evidence?p(t('Risk band: ','Niveau de risque : ')+({low:t('Low','Faible'),elevated:t('Elevated','Élevé'),high:t('High','Important'),unavailable:t('Unavailable','Indisponible')})[resultBand],'risk-'+resultBand):null,
   Number.isFinite(item.risk)?el('progress',{class:'score-meter',max:100,value:item.risk,'aria-label':t('Normalized simulation risk','Risque simulé normalisé')}):null,
   !item.evidence?p(clean(loaded.nodes[item.node]?.text)):null,
   item.earned?.length?p(t('New badges: ','Nouveaux badges : ')+item.earned.map(id=>{const item=badgeInfo.find(b=>b[0]===id);return item?t(item[1],item[2]):id;}).join(' · '),'feedback'):null,
   p(t('Duration: ','Durée : ')+num(item.elapsed/1000)+' s','muted'),
   item.missed?.length?el('div',{},el('h3',{},t('Warning signs to review','Signaux d’alerte à revoir')),el('ul',{},item.missed.map(flag=>el('li',{},flagLabel(flag))))):null),
  batch.length?card(el('h2',{},t('Assessment results','Résultats de l’évaluation')),el('ul',{},batch.map(s=>el('li',{},el('a',{href:'#results/'+s.id},name(metaFor(s.scenarioId))), ' · ',num(s.risk)+'%')))):null,
  card(el('h2',{},t('Decision review','Revue des décisions')),review,
   el('h3',{},t('Defensive next steps','Conseils de protection')),(loaded.advice??[]).length?el('ul',{},loaded.advice.map(advice=>el('li',{},clean(advice)))):p(t('Verify independently and protect sensitive information.','Vérifiez indépendamment et protégez les données sensibles.')),
   p(t('These results describe a fictional exercise.','Ces résultats concernent un exercice fictif.'),'muted')),
  actions(btn(t('Retry','Réessayer'),()=>begin(item.scenarioId,item.mode==='assessment'?'challenge':item.mode),true),recommendation,link(t('Return to library','Retour à la bibliothèque'),'simulations'),...reportActions(item,loaded)),
 ].filter(Boolean);
}

Object.assign(routes,{
 learning:['Learning Center','Centre de formation','book'],analytics:['Analytics','Statistiques','chart'],
 achievements:['Achievements','Réussites','award'],settings:['Settings','Paramètres','settings'],about:['About','À propos','info'],
});
const badgeInfo=[
 ['first-safe','First Safe Decision','Première décision sûre','Complete a run with a zero-risk decision.','Terminez une session avec une décision sans risque.'],
 ['mfa','MFA Protector','Protection MFA','Complete the helpdesk scenario with zero raw risk.','Terminez le scénario du support sans point de risque brut.'],
 ['clean','Clean Run','Parcours sans risque','Complete a branching run with zero normalized risk and no risky decisions.','Terminez un parcours avec zéro risque normalisé et sans décision risquée.'],
 ['explorer','Threat Awareness Explorer','Exploration des menaces','Complete branching runs in three distinct categories.','Terminez des parcours dans trois catégories distinctes.'],
 ['detective','Investigation Detective','Détective numérique','Classify every evidence item correctly in a completed investigation.','Classez correctement chaque élément d’une enquête terminée.'],
];
function report(item,loaded){
 const title=t('ScamLab training report','Rapport de formation ScamLab');
 const review=replay(loaded,item)??[];
 const lines=['# '+title,'',name(loaded)+' · '+modeName(item.mode),'',
  t('Completed: ','Terminé : ')+date(item.finished),t('Duration in seconds: ','Durée en secondes : ')+num(item.elapsed/1000),
  t('Scoring version: ','Version du barème : ')+item.scoring,''];
 if(item.evidence){
  lines.push(t('Correct classifications: ','Classifications correctes : ')+item.evidence.correct+'/'+item.evidence.total,
   t('Missed warnings: ','Signaux manqués : ')+item.evidence.missed.length,
   t('False positives: ','Faux positifs : ')+item.evidence.falsePositives.length,'');
  for(const evidence of evidenceFor(loaded)){
   lines.push('- '+evidence.label+' — '+(item.selected.includes(evidence.id)===evidence.flag?t('Correct','Correct'):t('Review','À revoir'))+' — '+evidence.why);
  }
 }else{
  lines.push(t('Raw risk: ','Risque brut : ')+num(item.rawRisk),t('Normalized risk: ','Risque normalisé : ')+num(item.risk)+(item.risk===null?'':'%'),
   t('Normalized by the maximum reachable path; unsafe ending minimum 41%.','Normalisé par le maximum des parcours possibles ; minimum de 41 % pour une issue risquée.'),'',clean(loaded.nodes[item.node]?.text),'');
  review.forEach(choice=>lines.push('- '+clean(choice.label)+' — '+clean(choice.explain)));
 }
 lines.push('','## '+t('Defensive guidance','Conseils de protection'),...(loaded.advice??[]).map(advice=>'- '+clean(advice)),'',t('Educational exercise only.','Exercice pédagogique uniquement.'));
 return lines.join('\n');
}
function reportActions(item,loaded){
 return [
  btn(t('Markdown report','Rapport Markdown'),()=>download('scamlab-'+item.id+'.md',report(item,loaded),'text/markdown')),
  btn(t('Copy report','Copier le rapport'),async()=>{
   try{await navigator.clipboard.writeText(report(item,loaded));announce(t('Report copied.','Rapport copié.'));}
   catch{announce(t('Clipboard unavailable. Download the Markdown report instead.','Presse-papiers indisponible. Téléchargez le rapport Markdown.'));}
  }),btn(t('Print / Save PDF','Imprimer / Enregistrer en PDF'),()=>window.print()),
 ];
}
function lessonsView(){
 return [h(t('Learning Center','Centre de formation')),grid(...lessons.map(([en,fr,summary,summaryFr,misconception,misconceptionFr,url,id])=>card(
  icon('book'),el('h2',{},t(en,fr)),p(t(summary,summaryFr)),el('h3',{},t('Defensive checklist','Checklist de défense')),
  el('ul',{},el('li',{},t(summary,summaryFr)),el('li',{},t('Use an established reporting channel when appropriate.','Utilisez un canal de signalement établi si nécessaire.'))),
  p(t(misconception,misconceptionFr),'feedback'),
  actions(btn(t('Practice','S’entraîner'),()=>begin(id,'learning'),true),
  el('a',{href:url,rel:'noopener noreferrer',target:'_blank'},t('Authoritative guidance','Source officielle'))))))];
}
function analytics(){
 const mode=select(t('Mode','Mode'),[['',t('All','Tous')],...['learning','challenge','investigation','assessment'].map(key=>[key,modeName(key)])]);
 const group=select(t('Category','Catégorie'),[['',t('All','Toutes')],...[...new Set(catalog.map(item=>item.category))].map(key=>[key,category(key)])]);
 const start=el('input',{type:'date'}),end=el('input',{type:'date'});
 const filters=el('div',{class:'filters'},mode,group,el('label',{},t('From','Du'),start),el('label',{},t('Through','Au'),end));
 const body=el('div');
 function subset(){
  return store.sessions.filter(item=>(!mode.querySelector('select').value||mode.querySelector('select').value===item.mode)&&
   (!group.querySelector('select').value||group.querySelector('select').value===item.category)&&
   (!start.value||item.finished>=new Date(start.value+'T00:00').getTime())&&
   (!end.value||item.finished<=new Date(end.value+'T23:59:59.999').getTime()));
 }
 function fill(){
  const rows=subset();const current=stats(rows);
  const rankedFlags=Object.entries(rows.flatMap(s=>s.missed??[]).reduce((counts,key)=>{counts[key]=(counts[key]??0)+1;return counts;},Object.create(null))).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const trend=rows.filter(s=>s.scoring==='2.0'&&Number.isFinite(s.risk)).slice(-8);
  const byCategory=[...new Set(rows.map(s=>s.category))].map(key=>[key,stats(rows.filter(s=>s.category===key))]);
  const table=el('div',{class:'table-scroll',tabindex:'0','aria-label':t('Session history','Historique des sessions')},el('table',{},
   el('thead',{},el('tr',{},[t('Scenario','Scénario'),t('Date','Date'),t('Mode','Mode'),t('Risk','Risque')].map(label=>el('th',{scope:'col'},label)))),
   el('tbody',{},[...rows].reverse().map(item=>el('tr',{},
    el('td',{},el('a',{href:'#results/'+item.id},name(metaFor(item.scenarioId)))),
    el('td',{},date(item.finished)),el('td',{},modeName(item.mode)),el('td',{},item.risk===null?'—':num(item.risk)+'%'))))));
  body.replaceChildren(grid(metric(current.runs,t('Completed','Terminées')),metric(current.unique,t('Unique labs','Exercices distincts')),
   metric(current.avg===null?'—':num(current.avg)+'%',t('Average risk · v2.0','Risque moyen · v2.0'))),
   card(el('h2',{},t('Risk by category','Risque par catégorie')),byCategory.length?byCategory.map(([key,result])=>el('div',{class:'chart-row'},
    el('span',{},category(key)),result.avg===null?el('span',{},t('No scored branching runs','Aucun parcours noté')):el('progress',{max:100,value:result.avg,'aria-label':category(key)}),
    el('span',{},result.avg===null?'—':num(result.avg)+'%'))):p(t('No matching training data.','Aucune donnée pour ces filtres.'))),
   card(el('h2',{},t('Recent risk trend','Évolution récente du risque')),trend.length<2?p(t('Complete two scored branching runs to compare risk.','Terminez deux parcours notés pour comparer le risque.')):trend.map(item=>el('div',{class:'chart-row'},el('span',{},date(item.finished)),el('progress',{value:item.risk,max:100,'aria-label':name(metaFor(item.scenarioId))}),el('span',{},num(item.risk)+'%')))),
   card(el('h2',{},t('Warning signs to review','Signaux d’alerte à revoir')),rankedFlags.length?el('ul',{},rankedFlags.map(([flag,total])=>el('li',{},flagLabel(flag)+' · '+num(total)))):p(t('No missed warnings in the selected runs.','Aucun signal manqué dans les parcours sélectionnés.'))),
   card(el('h2',{},t('Session history','Historique des sessions')),rows.length?table:p(t('No completed sessions match these filters.','Aucune session terminée ne correspond à ces filtres.'))),
   ...(store.legacy?[card(el('h2',{},t('Legacy raw statistics','Statistiques brutes historiques')),
    p(t('These imported raw values are separate from v2.0 scores.','Ces valeurs brutes importées sont distinctes des scores v2.0.')),
    p(t('Runs: ','Sessions : ')+num(store.legacy.runs)+' · '+t('Average raw risk: ','Risque brut moyen : ')+num(store.legacy.avgRisk),
    ),el('ul',{},Object.entries(store.legacy.perScenario).map(([id,legacy])=>el('li',{},(metaFor(id)?name(metaFor(id)):id)+' · '+num(legacy.runs)+' · '+num(legacy.avgRisk)))) )]:[]));
 }
 filters.addEventListener('input',fill);fill();
 return [h(t('Analytics','Statistiques')),filters,actions(btn(t('Export filtered CSV','Exporter le CSV filtré'),()=>{
  const columns=[t('Scenario','Scénario'),t('Date','Date'),t('Mode','Mode'),t('Scoring version','Version du barème'),t('Raw risk','Risque brut'),t('Normalized risk','Risque normalisé'),t('Duration seconds','Durée en secondes')];
  download('scamlab-history.csv',csv([columns,...subset().map(item=>[name(metaFor(item.scenarioId)),new Date(item.finished).toISOString(),modeName(item.mode),item.scoring,item.rawRisk,item.risk,item.elapsed/1000])]),'text/csv');
 })),body];
}
function achievements(){
 const earned=new Set(badges(store.sessions));
 return [h(t('Achievements','Réussites')),grid(...badgeInfo.map(([id,en,fr,rule,ruleFr])=>card(icon('award'),el('h2',{},t(en,fr)),
  badge(earned.has(id)?t('Unlocked','Débloqué'):t('Locked','Verrouillé')),p(t(rule,ruleFr)))))];
}
function settings(){
 const themeMode=select(t('Theme','Thème'),[['system',t('System','Système')],['light',t('Light','Clair')],['dark',t('Dark','Sombre')]]);
 themeMode.querySelector('select').value=store.settings.theme??'dark';
 themeMode.addEventListener('change',event=>{settingsUpdate({theme:event.target.value});render();});
 const language=select(t('Language','Langue'),[['en','English'],['fr','Français']]);
 language.querySelector('select').value=lang;language.addEventListener('change',event=>changeLanguage(event.target.value));
 return [h(t('Settings','Paramètres')),card(el('h2',{},t('Appearance and language','Affichage et langue')),
  el('div',{class:'filters'},themeMode,language),
  el('label',{class:'check'},el('input',{type:'checkbox',checked:store.settings.reduceMotion,onchange:event=>settingsUpdate({reduceMotion:event.target.checked})}),t('Reduce motion','Réduire les animations'))),
  card(el('h2',{},t('Local data','Données locales')),p(t('Progress is stored in this browser. It does not sync across devices. Exports are downloaded to your device.','La progression est enregistrée dans ce navigateur. Elle n’est pas synchronisée. Les exports sont téléchargés sur votre appareil.')),
   actions(btn(t('Export data JSON','Exporter les données JSON'),()=>download('scamlab-data.json',JSON.stringify({version:2,settings:store.settings,legacy:store.legacy,sessions:store.sessions},null,2),'application/json')),
    btn(t('Reset progress','Réinitialiser la progression'),async()=>{
     if(!await confirmAction(t('Reset ScamLab sessions, imported totals and paused training? Theme and language preferences and the original legacy backup are kept.','Réinitialiser les sessions, les totaux importés et la progression en pause ? Le thème, la langue et la sauvegarde d’origine sont conservés.')))return;
     const success=store.reset();
     announce(success?t('Progress reset.','Progression réinitialisée.'):t('The browser did not allow the reset.','Le navigateur a refusé la réinitialisation.'));
     render();
    })))];
}
function about(){
 return [card(logo(),h(t('About ScamLab','À propos de ScamLab')),p(t('ScamLab helps individuals practice defensive judgment in fictional cybersecurity scenarios. All simulated choices stay inside the exercise.','ScamLab permet de travailler son jugement défensif dans des scénarios fictifs de cybersécurité. Les choix restent dans l’exercice.')),
  p(t('Runs and preferences are stored in this browser. ScamLab does not issue professional credentials.','Les sessions et préférences sont enregistrées dans ce navigateur. ScamLab ne délivre aucune certification professionnelle.')))];
}
Object.assign(extraViews,{learning:lessonsView,analytics,achievements,settings,about});
systemTheme.addEventListener('change',()=>{if(store.settings.theme==='system')preference('system');});
render();
