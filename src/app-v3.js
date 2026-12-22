import {highlightedParts,excerpt} from './text-search.js';
import {readVacationBasis,saveVacationBasis} from './entitlement-rules.js';
import {referenceMonths,readPremiumHistory,savePremiumHistory,vacationHistoryBasis} from './vacation-history.js';
import {createProfileSync,markProfileDirty} from './profile-sync.js';
import {profileOwner,readPersonal,savePersonal} from './personal-profile.js';
import {loadPayrollFacts,loadPayrollPeriods} from './computo-cloud-v2.js';
import {euros,percentage} from './economics-v2.js';
import {rateEuros} from './payroll-rates.js';
import {calculateStrike} from './strike-deductions.js';
import {forecastStrikeExtras,strikeExtraForPayment,extraStrikeHistoryPeriods} from './strike-extra-forecast.js';
import {monthNames,extraPaymentMonths,extraReferencePeriod,periodLabel,shiftPeriod,periodContext,visibleFacts,metrics,unitsFor,hideZeroConcept,fixedConcepts,variableConcepts,extraConcepts,normalizedDictionary,calculate,isPeriod,ruleFor,salaryIncreaseJanuary,conceptIncrease2027} from './month-model-v3.js';

const root=document.querySelector('main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>n===null||n===undefined?'Pendent':new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(n);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
const dictionary=normalizedDictionary();
let year=2026,query='',generation=0,cache=new Map(),profileEditing=false,profileSyncState={message:'Comprovant sincronització del perfil…'};
const syncProfile=createProfileSync(localStorage,fetch,today);
async function syncPersonal(choice){profileSyncState=await syncProfile(choice);if(route()==='profile'&&profileEditing){const el=root.querySelector('#profile-message');if(el)el.textContent=profileSyncState.message;return;}render();}
const href=route=>`#${route}`;
function route(){return decodeURIComponent(location.hash.slice(1));}
function ensure(period){
 if(cache.has(period))return;
 cache.set(period,{loading:true});const g=generation;
 loadPayrollFacts(period).then(data=>{if(g!==generation)return;cache.set(period,data);render();});
}
function ensurePeriods(periods){
 const missing=periods.filter(p=>!cache.has(p));if(!missing.length)return;
 missing.forEach(p=>cache.set(p,{loading:true}));const g=generation;
 loadPayrollPeriods(missing).then(results=>{if(g!==generation)return;for(const p of missing)cache.set(p,results[p]);render();});
}
function availability(data){return data?.loading?'Consultant Cómputo…':data?.reason?esc(data.reason):data?.profile?`Contracte ${percentage(data.profile.percent)} · ${esc(data.profile.turn||'')} ${esc(data.profile.subturn||'')}`:'Fets pendents de Cómputo';}
function dates(facts,metric){
 const ds=facts?.days.filter(d=>d.metrics[metric]?.state==='known'&&d.metrics[metric].value>0)||[];
 return ds.length?`<details><summary>Dates que originen les unitats</summary><ul>${ds.map(d=>`<li>${d.date}: ${number(d.metrics[metric].value/(metric==='nightPayableMinutes'?60:1))} ${metric==='nightPayableMinutes'?'h':esc(d.metrics[metric].unit)}</li>`).join('')}</ul></details>`:'';
}
function labourText(l){
 if(!l||l.value===null)return 'Pendent / No disponible';
 return `${number(l.value)} ${l.unit==='day'?'dies':esc(l.unit)}${l.state==='complete'?'':' · subtotal conegut'}`;
}
function personal(){try{return readPersonal(localStorage,profileOwner(localStorage),today());}catch{return null;}}
function increaseAmount(n){return n===null?'Pendent':(n>0?'+':'')+euros(n);}
function conceptIncreaseMarkup(c,params){
 const r=conceptIncrease2027(c,params);
 if(!r)return '';
 return `<div class="increase-concept"><span class="meta">Increment salarial 2027 · +4,5 %</span><strong>${increaseAmount(r.delta)}${r.partial&&r.delta!==null?' · parcial':''}</strong>${r.before===null?'':`<small>Amb tarifes 2026: ${euros(r.before)} · Amb tarifes 2027: ${euros(r.after)}</small>`}</div>`;
}
function card(c,data,facts,period,history=[]){
 const owner=profileOwner(localStorage),vacPeriod=facts?.period||period;
 const autoBasis=c.id==='vacation-premiums'?vacationHistoryBasis(vacPeriod,[...cache.values()],readPremiumHistory(localStorage,owner)).basis:null;
 const result=calculate(c,{profile:data?.profile,facts,period,personal:personal(),history:history.length?history:[...cache.values()],vacationBasis:readVacationBasis(localStorage,owner,vacPeriod)||autoBasis,receivedHistory:readPremiumHistory(localStorage,owner)});
 if(hideZeroConcept(result))return '';
 const rawLabel=result.label||(result.expected===null?'Pendent de calcular':result.state==='partial'?'Estimació':'Calculat');
 const label=rawLabel==='Regla coneguda'?'Pendent de calcular':rawLabel;
 const amount=result.expected===null?label:euros(result.expected);
 const r=result.rule;
 const formula=result.calculation|| (r?.formula==='proportional'?`${euros(r.base)} × ${percentage(data?.profile?.percent??null)}`:r?.rate!==undefined?`${r.formula==='tariff-only'?'Tarifa '+period.slice(0,4)+': ':r.formula==='family'?'Tarifa per fill: ':result.labour?.value===null?'Unitats no disponibles × ':number(result.labour?.value)+' '+(r.unit==='h'?'h':'unitats')+' × '}${rateEuros(r.rate)}/${r.unit==='h'?'h':'unitat'}`:result.message||'Regla o dades encara no disponibles');
 const counted=result.labour?.value!==null&&result.labour?.value!==undefined?`<p><b>${result.labour.unit==='day'?'Dies computats':'Temps computat'}:</b> ${labourText(result.labour)}</p>`:'';
 const pendingMessage=result.expected===null&&result.message?`<p class="notice">${esc(result.message)}</p>`:result.warning?`<p class="notice">${esc(result.warning)}</p>`:'';
 const caveat=c.id==='conveni'?'<p class="meta">Estimació: els permisos, retards i absències poden modificar aquest import. El recompte encara no incorpora tots aquests ajustos.</p>':c.id==='vacation-premiums'&&autoBasis&&result.expected!==null&&!readVacationBasis(localStorage,owner,vacPeriod)?'<p class="notice">Previsió provisional amb els imports percebuts i el calendari original. El criteri de dies i el període de TMB encara s’han de contrastar; pot diferir del rebut.</p>':'';
 return `<article class="pay-card"><div class="pay-card-head"><h3>${esc(c.name)}</h3><strong class="amount ${result.expected===null?'pending':''}">${amount}</strong></div><span class="badge">${c.id==='conveni'&&result.expected!==null?'Estimació':label}</span><p class="concept-purpose">${esc(c.note)}</p>${counted}${result.expected!==null?`<p class="calculation">${formula}</p>`:''}${conceptIncreaseMarkup(c,{period,profile:data?.profile,personal:personal(),facts,result})}${caveat}${pendingMessage}<details class="calculation-details"><summary>Detall del càlcul i fonts</summary>${result.labour?`<p>${result.labour.missing===null?'Dades del període pendents.':`${result.labour.pending} dates pendents · ${result.labour.missing} dates sense dades.`}</p>`:''}${result.message&&result.expected!==null?`<p>${esc(result.message)}</p>`:''}${result.rows?`<table><thead><tr><th>Mes</th><th>Nocturnitat percebuda</th><th>Regularització mateixa paga</th></tr></thead><tbody>${result.rows.map(row=>`<tr><td>${esc(row.period)}</td><td>${euros(row.amount)}</td><td>${row.adjustment===null?'Pendent':euros(row.adjustment)}</td></tr>`).join('')}</tbody></table>`:''}${r?`<p class="meta">${esc(r.source)}. ${result.state==='component'?'Import abans d’ajustos; no és el net a cobrar.':result.state==='partial'?'Subtotal; el total definitiu continua pendent.':'Previsió, no certificació de pagament.'}</p>`:''}${result.dates?.length?`<p>Dates de dret: ${result.dates.map(esc).join(', ')}</p>`:''}${c.metric?dates(facts,c.metric):''}</details></article>`;
}
function personalPage(){
 const p=personal()||{joined:'',children:[]};
 return `<h1>Perfil</h1><p>Només les dades que Nòmina necessita. El percentatge i les unitats laborals continuen arribant de Cómputo.</p><form id="personal-form"><label>Data d’incorporació a l’empresa<input type="date" name="joined" value="${esc(p.joined||'')}" max="${today()}"></label><h2>Fills</h2><p>Només data de naixement, sense noms. Desa sense files si no tens fills.</p><div id="children">${p.children.map(c=>childInput(c.birth)).join('')}</div><button type="button" id="add-child" class="secondary">+ Afegir fill</button><div class="actions"><button type="submit">Desar perfil</button></div><p id="profile-message" role="status">${esc(profileSyncState.message)}</p>${profileSyncState.state==='conflict'?'<div class="actions"><button type="button" id="cloud-profile">Utilitzar perfil del compte</button><button type="button" id="local-profile" class="secondary">Conservar aquest perfil</button></div>':''}</form><p class="meta">Sincronitzat amb el teu compte de TMB Agent. Les dades locals anteriors es pugen en obrir aquesta versió; sense connexió es conserven i es tornen a intentar sincronitzar. Eliminar una fila i desar elimina aquella data del perfil.</p>`;
}
function childInput(birth=''){return `<div class="fields"><label>Data de naixement<input type="date" name="birth" required max="${today()}" value="${esc(birth)}"></label><button type="button" class="secondary remove-child">Eliminar fill</button></div>`;}
function variables(period,previous=false){return variableConcepts.filter(c=>!c.historical&&(!c.annual||period.endsWith('-01'))&&(!c.annualMonth||period.endsWith('-'+String(c.annualMonth).padStart(2,'0')))&&(!previous||c.timing!=='same'));}

function summary(facts){
 return `<div class="facts-grid">${metrics.filter(([key])=>!['plusFestiuDays','specialRetributiveDays'].includes(key)).map(([key,label,unit])=>{const v=unitsFor(facts,key);if(key!=='ordinaryHours'&&hideZeroConcept({labour:v}))return '';return `<article><span>${label}</span><strong>${number(v.value)}${v.value===null?'':' '+unit}</strong><small>${v.state==='complete'?'Unitats disponibles':v.missing===null?'Sense export disponible':`${v.pending} pendents · ${v.missing} absents`}</small></article>`;}).join('')}${['official-holiday','worked-holiday-e','special-day'].map(id=>{const c=variableConcepts.find(c=>c.id===id),r=calculate(c,{facts,profile:facts?.profile,period:facts?.period||route(),history:[...cache.values()]});if(hideZeroConcept(r))return '';return `<article><span>${esc(c.name)}</span><strong>${r.labour?.value===undefined?'Pendent':number(r.labour.value)+' dies'}</strong><small>${r.labour?'Unitats estimades segons condicions':esc(r.message||'Falten dades')}</small></article>`;}).join('')}</div>`;
}
function nav(){return `<nav class="v3-nav" aria-label="Navegació principal"><a href="#">Mesos</a><a href="#extras">Pagues extra</a><a href="#dictionary">Diccionari</a><a href="#profile">Perfil</a></nav>`;}
function home(){return `<section class="hero"><img src="./assets/nomina-192.png" width="96" height="96" alt=""><div><p class="eyebrow">Nòmina V3</p><h1>La nòmina, mes a mes</h1><p>Fets de Cómputo i previsió econòmica</p></div></section><label class="year-picker">Any<select id="year">${Array.from({length:8},(_,i)=>2020+i).map(y=>`<option value="${y}" ${y===year?'selected':''}>${y}</option>`).join('')}</select></label><div class="months-grid">${monthNames.map((name,i)=>{const p=`${year}-${String(i+1).padStart(2,'0')}`;return `<a class="month-card" href="${href(p)}"><strong>${name}</strong><span>${year}</span><small>${periodContext(p,today()).state}</small></a>`;}).join('')}</div><p class="meta">Obre un mes per veure els seus fets laborals. Cada variable indica el seu període: nocturnitat, Hora Nona, conveni i festiu E al mateix mes. Els fixos pertanyen al mes de nòmina. Extres i endarreriments van separats.</p>`;}
function monthNavigation(period){
 const arrow=(delta)=>{
  const target=shiftPeriod(period,delta),previous=delta<0;
  const label=`${previous?'Mes anterior':'Mes següent'}: ${periodLabel(target)}`;
  const icon=`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${previous?'m15 18-6-6 6-6':'m9 18 6-6-6-6'}"/></svg>`;
  return target<'2020-01'||target>'2027-12'
   ? `<span class="month-nav-arrow" aria-disabled="true" aria-label="${previous?'Mes anterior':'Mes següent'}">${icon}</span>`
   : `<a class="month-nav-arrow" href="${href(target)}" aria-label="${label}" title="${label}">${icon}</a>`;
 };
 return `<nav class="month-navigation" aria-label="Canviar de mes">${arrow(-1)}<h1>${periodLabel(period)}</h1>${arrow(1)}</nav>`;
}
function strikeSection(data,facts,period){
 const r=calculateStrike({facts,period,personal:personal()});
 if(!r.visible)return '';
 const duration=minutes=>minutes===null?'Pendent':`${Math.floor(minutes/60)} h ${String(minutes%60).padStart(2,'0')} min`;
 const amount=r.expected===null?'Pendent de calcular':euros(-r.expected);
 return `<section class="strike-section"><h2>Descompte per vaga</h2><article class="pay-card"><div class="pay-card-head"><h3>Vaga de jornada completa</h3><strong class="amount ${r.expected===null?'pending':''}">${amount}</strong></div><span class="badge">${r.state==='partial'?'Estimació parcial':'Estimació'}</span><p>Es descompta el servei previst més la part proporcional del descans setmanal. Els fixos de més amunt es mostren íntegres; aquesta minoració es presenta separada, com al rebut.</p><p class="calculation">Hores de vaga × 1,4 → unitats arrodonides a dos decimals × tarifa de cada concepte.</p>${r.pending?'<p class="notice">Falta la durada prevista d’alguna jornada de vaga. Obre Còmput actualitzat i deixa que sincronitzi el calendari; no es dedueixen les hores a partir d’altres dies.</p>':''}${r.rows.some(row=>row.rate===null)?'<p class="notice">Falten bases o tarifes per completar els sis conceptes. Revisa la data d’incorporació al Perfil. Les tarifes reconstruïdes disponibles són de 2026.</p>':''}${r.incomplete?'<p class="notice">El calendari del mes és incomplet o té situacions pendents: només es mostren les vagues identificades.</p>':''}<details><summary>Jornades i detall del descompte</summary><table><thead><tr><th>Data</th><th>Jornada prevista</th><th>Unitats × 1,4</th></tr></thead><tbody>${r.days.map(d=>`<tr><td>${esc(d.date)}</td><td>${duration(d.minutes)}${d.schedule?`<br><small>${esc(d.schedule)}</small>`:''}</td><td>${number(d.units)}</td></tr>`).join('')}</tbody></table><table><thead><tr><th>Concepte</th><th>€/unitat</th><th>Descompte</th></tr></thead><tbody>${r.rows.map(row=>`<tr><td>${esc(row.name)}</td><td>${row.rate===null?'Pendent':number(row.rate)}</td><td>${row.amount===null?'Pendent':euros(-row.amount)}</td></tr>`).join('')}</tbody></table><p>Tarifa reconstruïda: component mensual al 100 % / 228, arrodonit a cèntims abans de multiplicar. L’antiguitat usa els trams abonables de cada persona. Les hores de vaga ja reflecteixen la jornada contractual: no s’aplica un segon percentatge.</p><p class="meta">Regla reconstruïda del contrast amb nòmina ordinària de 2026; revisable amb altres rebuts. No és una tarifa interna publicada. El factor 1,4 i les unitats s’apliquen a cada jornada; després se sumen les unitats del mes i s’arrodoneix l’import de cada concepte.</p><p class="meta">El total és brut, abans d’IRPF i cotitzacions. Les variables de servei ja depenen de l’activitat de Còmput i no es resten una segona vegada. Aquest bloc no estima ajustos futurs de pagues extra.</p></details></article></section>`;
}
function futureStrikeExtras(facts){
 const forecast=forecastStrikeExtras({facts,personal:personal()});if(!forecast.length)return '';
 const complete=forecast.every(r=>r.expected!==null),total=complete?forecast.reduce((n,r)=>n+r.expected,0):null;
 return `<section class="strike-section"><h2>Previsió de la vaga en les properes pagues extra</h2><p>Repercussió de les vagues registrades a ${periodLabel(facts.period)}. Aquests imports corresponen a pagues futures: no es resten de nou de la nòmina d’aquest mes.</p><table><thead><tr><th>Paga extra</th><th>Descompte brut</th><th>Tarifes</th></tr></thead><tbody>${forecast.map(r=>`<tr><td><a href="#extra/${r.paymentPeriod}">${periodLabel(r.paymentPeriod)}</a></td><td>${r.expected===null?'Pendent':euros(-r.expected)}</td><td>${r.scenario?'Previsió amb +4,5 % (2027)':r.tariffPeriod?.slice(0,4)||'Pendent'}</td></tr>`).join('')}</tbody></table>${complete?`<p><b>Total estimat de les quatre pagues: ${euros(-total)}</b></p>`:'<p class="notice">Falten durades o dades d’antiguitat/tarifes per completar la previsió.</p>'}<p class="notice">${forecast.some(r=>r.scenario)?'Previsió 2027 amb increment del 4,5 %; tarifes i criteri de descompte pendents de contrast.':forecast.some(r=>r.tariffPeriod)?'Previsió reconstruïda, pendent de contrast amb els rebuts.':'Falten tarifes reconstruïdes per a les pagues d’aquest exercici.'}</p><details><summary>Concepte a concepte i criteri de previsió</summary>${strikeExtraExplanation()}${forecast.map(r=>strikeExtraRows(r)).join('')}</details></section>`;
}
function strikeExtraExplanation(){return '<p class="meta">Previsió reconstruïda del patró anual dels rebuts: les quatre pagues des del mes de vaga, dins dels 12 mesos següents. La tarifa estimada de cada component és la base íntegra mensual / (228 × 12), arrodonida a cèntims abans de multiplicar les unitats de vaga. A desembre, només salari base i antiguitat porten el factor 1,3333.</p><p class="notice">Els imports de 2027 incorporen el 4,5 % anunciat i l’antiguitat prevista en la data de la paga. Poden canviar amb la taula definitiva i la regularització. El període de meritació i les tarifes de descompte estan reconstruïts, pendents de contrast amb els propers rebuts.</p><p class="meta">No s’anticipen regularitzacions salarials ni ajustos fiscals. Turno Noche i Primes en Vacances continuen usant les seves mitjanes; no s’hi aplica un segon descompte de vaga.</p>';}
function strikeExtraRows(r){return `<h3>${periodLabel(r.paymentPeriod)}</h3><p>${number(r.units)} unitats de vaga${r.pending?' · hi ha durades pendents':''}.</p><table><thead><tr><th>Component</th><th>€/unitat</th><th>Descompte</th></tr></thead><tbody>${r.rows.map(row=>`<tr><td>${esc(row.name)}</td><td>${row.rate===null?'Pendent':number(row.rate)}</td><td>${row.amount===null?'Pendent':euros(-row.amount)}</td></tr>`).join('')}</tbody></table>`;}
function strikeExtraSection(paymentPeriod){
 const r=strikeExtraForPayment({paymentPeriod,history:[...cache.values()],personal:personal()});
 if(!r?.visible)return '';
 return `<section class="strike-section"><h2>Descompte de vaga · paga extra ${periodLabel(paymentPeriod)}</h2><article class="pay-card"><div class="pay-card-head"><h3>Repercussió de les vagues registrades</h3><strong class="amount ${r.expected===null?'pending':''}">${r.expected===null?'Pendent':euros(-r.expected)}</strong></div><span class="badge">${r.scenario?'Previsió amb +4,5 % (2027)':'Estimació reconstruïda'}</span><p>Els components de la paga es mostren íntegres; aquesta minoració es presenta separada i s’aplica una sola vegada.</p><p>Dates d’origen: ${r.days.map(d=>esc(d.date)).join(', ')}.</p>${r.missingPeriods.length?'<p class="notice">L’historial anual és incomplet. Aquest import correspon només a les vagues que han arribat de Còmput; no es pressuposa zero en els mesos que falten.</p>':''}<details><summary>Detall i criteri de previsió</summary>${strikeExtraRows(r)}${strikeExtraExplanation()}</details></article></section>`;
}
function januaryIncrease(period,data,facts){
 const r=salaryIncreaseJanuary(period,data?.profile,personal());
 if(!r)return '';
 const person=personal(),profile=data?.profile,history=[...cache.values()];
 const items=[...fixedConcepts,...variables(period)].map(c=>{const result=calculate(c,{profile,personal:person,period,facts,history});return {c,result,row:conceptIncrease2027(c,{period,profile,personal:person,facts,result})};}).filter(x=>x.row&&!hideZeroConcept(x.result));
 const rows=items.map(({c,row})=>`<tr><th scope="row">${esc(c.name)}${row.partial&&row.delta!==null?'<small>Parcial</small>':''}</th><td>${row.before===null?'Pendent':euros(row.before)}</td><td>${row.after===null?'Pendent':euros(row.after)}</td><td><strong>${increaseAmount(row.delta)}</strong></td></tr>`).join('');
 return `<section><h2>Increment salarial 2027</h2><article class="pay-card"><div class="pay-card-head"><h3>Increment confirmat des de l’1 de gener</h3><strong class="amount">+4,50 %</strong></div><p><strong>Increment brut mensual dels fixos: ${r.amount===null?'Pendent del percentatge contractual':euros(r.amount)}</strong>${r.partial&&r.amount!==null?' · sense antiguitat (pendent de perfil)':''}</p><p class="meta">Comparació amb les tarifes de desembre de 2026, mantenint el mateix percentatge i els mateixos trams. El total dels fixos no inclou variables, extres, deduccions ni ajustos. Ja incorporat als conceptes salarials: no se suma de nou.</p><details class="increase-breakdown" open><summary>Desglossament per concepte</summary><p class="meta">Mateixes unitats de gener i mateix contracte, amb tarifes de desembre de 2026 i les previstes de 2027. Els imports pendents no es tracten com a zero. La diferència és entre imports mostrats en cèntims; el total dels fixos pot variar un cèntim per arrodoniment.</p><div class="table-wrap"><table><thead><tr><th scope="col">Concepte</th><th scope="col">2026</th><th scope="col">2027</th><th scope="col">Increment</th></tr></thead><tbody>${rows}</tbody></table></div></details><p class="notice">InfoCIM 22/12/2026 · imports previstos fins al contrast amb les taules definitives i SAP. Endarreriments del 0,5 % de 2026 i regularització 2027 encara pendents.</p></article></section>`;
}
function month(period){
 ensure(period);const previous=shiftPeriod(period,-1);ensure(previous);ensurePeriods(extraStrikeHistoryPeriods(period));
 const data=cache.get(period),prior=cache.get(previous),ctx=periodContext(period,today());
 const facts=visibleFacts(data?.facts,period),priorFacts=visibleFacts(prior?.facts,previous);
 if(facts?.days.some(d=>d.activity?.vacation===true))referenceMonths(period).forEach(ensure);
 return `<a class="link" href="#">← Mesos de ${year}</a><p class="eyebrow">${ctx.state}</p>${monthNavigation(period)}${januaryIncrease(period,data,facts)}<section><h2>Resum de Cómputo · ${periodLabel(period)}</h2><p>${availability(data)}</p>${period>=today().slice(0,7)?'<p>Previsió del mes complet segons Còmput, inclosos els dies futurs. S’actualitza amb els canvis sincronitzats del calendari.</p>':''}${summary(facts)}<p class="meta">Els imports són una previsió. Revisa les condicions de cada complement i els avisos de dades pendents.</p>${data?.syncedAt?`<p class="meta">Última sincronització: ${esc(data.syncedAt)}</p>`:''}</section><section><h2>Fixos / contractuals · nòmina ${periodLabel(period)}</h2><div class="pay-grid">${fixedConcepts.map(c=>card(c,data,facts,period)).join('')}</div></section>${strikeSection(data,facts,period)}${futureStrikeExtras(facts)}${strikeExtraSection(period)}<section class="variables-section"><p class="period-flow">Treball ${periodLabel(period)} · liquidació segons concepte</p><h2>Variables del mes treballat</h2><p>Cada fitxa explica què remunera el complement i les condicions que poden modificar-ne l’import. Consulta el detall per veure les dates i les fonts.</p><div class="pay-grid">${variables(period).map(c=>card(c,data,facts,c.timing==='same'?period:ctx.liquidation)).join('')}</div>${vacationBasisForm(period)}</section><details class="receipt-section"><summary>Variables a mes vençut de la nòmina ${periodLabel(period)}: treball ${periodLabel(previous)}</summary><p>${availability(prior)}</p><div class="pay-grid">${variables(period,true).map(c=>card(c,prior,priorFacts,period)).join('')}</div></details><section><h2>Pagues extra i endarreriments</h2><p>No formen part del total ordinari. No s’afegeixen ajustos sense període d’origen i regla acreditats.</p><a class="button secondary" href="#extras">Veure pagues extra</a><p><strong>Endarreriments: Pendent</strong> · No es pressuposa zero.</p></section>`;
}
function vacationBasisForm(period){
 const b=readVacationBasis(localStorage,profileOwner(localStorage),period)||{};
 const received=readPremiumHistory(localStorage,profileOwner(localStorage)),h=vacationHistoryBasis(period,[...cache.values()],received);
 const missing=h.missingReceipts.length?`Falten rebuts: ${h.missingReceipts.join(', ')}.`:'';
 const calendars=[...h.missingCalendars,...h.pendingCalendars];
 return `<details><summary>Historial de Primes en Vacances</summary><p>El càlcul combina les sis primes percebudes amb els dies del calendari de Còmput. El preu del rebut que comprovem no s’utilitza per calcular la previsió.</p><p>${received?.months.length||0} mesos d’historial importats. ${esc(missing)}</p>${calendars.length?`<p>Calendari pendent: ${esc([...new Set(calendars)].sort().join(', '))}. Si ja el tens carregat, obre Còmput actualitzat perquè el sincronitzi.</p>`:''}<label>Importar historial de primes<input id="premium-history-file" type="file" accept="application/json,.json"></label><p class="meta">Fitxer d’historial preparat a partir dels rebuts. Es conserva només en aquest dispositiu i compte; no s’envia al servidor.</p><p id="premium-history-message" role="status"></p>${h.basis?`<p>${esc(h.from)}–${esc(h.to)}: ${euros(h.basis.total)} / ${h.basis.calendarDays} dies del calendari original.</p><table><thead><tr><th>Mes</th><th>Primes percebudes</th><th>Dies originals</th></tr></thead><tbody>${h.rows.map(r=>`<tr><td>${esc(r.period)}</td><td>${euros(r.total)}</td><td>${number(r.calendarDays)}</td></tr>`).join('')}</tbody></table>`:''}<details><summary>Base manual acreditada</summary><p>Només per aplicar una base contrastada que cobreixi tots els dies de vacances d’aquest mes. Té prioritat sobre la previsió automàtica.</p><form id="vacation-basis-form" data-period="${period}"><label>Suma de les sis primes dels 12 mesos anteriors al canvi de vacances (€)<input name="total" type="number" min="0" step="0.01" required value="${esc(b.total??'')}"></label><label>Dies del calendari laboral del mateix interval<input name="calendarDays" type="number" min="1" step="1" required value="${esc(b.calendarDays??'')}"></label><label>Interval exacte i font dels imports<input name="source" maxlength="400" required value="${esc(b.source||'')}" placeholder="Dates inicial/final i rebuts o certificat"></label><label><input name="confirmed" type="checkbox" required ${b.confirmed?'checked':''}>Confirmo imports, divisor i que aquesta mitjana és aplicable a tots els dies/blocs de vacances d’aquest període.</label><button>Desar base i calcular</button><p id="vacation-basis-message" role="status"></p></form></details></details>`;
}
function extras(){return `<h1>Pagues extra · ${year}</h1><p>Les quatre pagues extraordinàries nominals són <b>març, juny, setembre i desembre/Nadal</b>. Alguns PDF es generen o s’encapçalen el mes següent; això no canvia el nom del concepte PE.</p><div class="months-grid">${extraPaymentMonths.map(m=>`<a class="month-card" href="#extra/${year}-${String(m).padStart(2,'0')}"><strong>${monthNames[m-1]}</strong><span>${year}</span></a>`).join('')}</div><section><h2>Què vol dir «16,33 pagues»?</h2><p>És una equivalència anual acreditada per a <b>Salari Base i Antigüedad</b>: 12 mensualitats + 3 extres ordinàries + la paga de desembre amb factor 1,3333. No és un multiplicador de tota la nòmina.</p><p class="meta">Prima Fija i Plus Especial tenen quatre abonaments extra sense el terç addicional de Nadal. La Gratificació Vacances de gener és una percepció anual separada.</p></section><section><h2>Pagament anual separat</h2><article class="pay-card"><div class="pay-card-head"><h3>Gratificació Vacances · Gener</h3></div><p>No forma part de les 16,33 pagues ni és una cinquena paga extra. Es mostra dins de la nòmina ordinària de gener.</p><a class="button secondary" href="#${year}-01">Veure gener ${year}</a></article></section><a class="link" href="#">← Canviar any / Mesos</a>`;}
function extraHistoryImport(){const h=readPremiumHistory(localStorage,profileOwner(localStorage));return `<details><summary>Historial de nocturnitat percebuda</summary><p>${h?.months.length||0} mesos d’historial importats. La previsió monetària no necessita reconstruir horaris ni tornar a aplicar el percentatge de jornada. Els mesos sense nocturnitat també han de constar en un rebut complet.</p><label>Importar historial de primes<input id="premium-history-file" type="file" accept="application/json,.json"></label><p class="meta">El mateix historial que Primes en Vacances. Només es conserva en aquest dispositiu i compte; no s’envia al servidor.</p><p id="premium-history-message" role="status"></p></details>`;}
function extra(paymentPeriod){
 const referencePeriod=extraReferencePeriod(paymentPeriod);
 ensure(referencePeriod);
 const priorPeriods=Array.from({length:12},(_,i)=>shiftPeriod(referencePeriod,-(i+1)));
 ensurePeriods([...new Set([...priorPeriods,...extraStrikeHistoryPeriods(referencePeriod)])]);
 const data=cache.get(referencePeriod),history=priorPeriods.map(p=>cache.get(p)).filter(Boolean);
 return `<a class="link" href="#extras">← Pagues extra</a><h1>Paga extra · ${periodLabel(paymentPeriod)}</h1><p>${availability(data)}</p><p>Període nominal de la paga. El PDF pot generar-se o mostrar un encapçalament del mes següent sense canviar el concepte PE. Turno Noche usa la mitjana monetària dels 12 mesos anteriors quan l’historial és complet.</p><div class="pay-grid">${extraConcepts.map(c=>card(c,data,null,referencePeriod,history)).join('')}</div>${strikeExtraSection(referencePeriod)}${extraHistoryImport()}`;
}
const normalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function economicConcept(c){
 return [...fixedConcepts,...variableConcepts,...extraConcepts].find(x=>x.id===c.id||x.name===c.name)||null;
}
function rulePrice(rule,concept){
 if(rule?.formula==='family'&&typeof rule.rate==='number')return `${euros(rule.rate)}/fill/mes`;
 if(typeof rule?.rate==='number'){
  const unit=rule.unit==='h'?'h':rule.unit==='day'?'dia':'unitat';
  return `${rateEuros(rule.rate)}/${unit}`;
 }
 if(typeof rule?.base==='number'){
  if(rule.formula==='proportional')return `Base ${euros(rule.base)} × % contractual`;
  if(rule.formula==='seniority')return `Base de càlcul ${euros(rule.base)} · 5 % per quadrienni · 2,5 % bienni inicial`;
  if(rule.formula==='annual')return `Base anual ${euros(rule.base)}`;
  return `Base ${euros(rule.base)}`;
 }
 return null;
}
function seniorityDictionaryPricing(){
 const periods=[
  {label:'Gener–març 2026',base:1459.67},
  {label:'Abril–desembre 2026',base:1485.15},
 ];
 const current=today().slice(0,7),profile=cache.get(current)?.profile,percent=typeof profile?.percent==='number'?profile.percent:null;
 const money=n=>euros(Math.round((n+Number.EPSILON)*100)/100);
 return `<h2>Quant val l’antiguitat?</h2>${periods.map(({label,base})=>{
   const bien=Math.round((base*.025+Number.EPSILON)*100)/100;
   const quad=Math.round((base*.05+Number.EPSILON)*100)/100;
   const ownBien=percent?bien*percent/100:null,ownQuad=percent?quad*percent/100:null;
   return `<div class="calculation"><strong>${esc(label)}</strong>
     <p><b>Primer bienni · en complir 2 anys:</b> ${money(bien)}/mes al 100 %${percent?` · Amb el teu contracte (${esc(percentage(percent))}): <b>${euros(ownBien)}/mes</b>`:''}</p>
     <p><b>Primer quadrienni · en complir 4 anys:</b> ${money(quad)}/mes al 100 %${percent?` · Amb el teu contracte (${esc(percentage(percent))}): <b>${euros(ownQuad)}/mes</b>`:''}</p>
     <p class="meta">El bienni inicial no se suma al primer quadrienni: en arribar als 4 anys és substituït pel primer quadrienni. Cada nou quadrienni afegeix un altre ${money(quad)}/mes al 100 %.</p>
     <p class="meta">Fórmula: bienni inicial = 2,5 % del salari base; cada quadrienni = 5 % del salari base.</p>
   </div>`;
 }).join('')}<p class="meta">L’efecte retributiu s’aplica segons la regla d’antiguitat documentada a l’app. L’import personal depèn del percentatge contractual vigent.</p><p><strong>Exemple:</strong> amb 4 quadriennis, a raó d’un 5 % per quadrienni, l’antiguitat equival al 20 % del salari base. El bienni inicial del 2,5 % no s’hi suma perquè queda substituït pel primer quadrienni.</p>`;
}

function dictionaryPricing(c){
 if(c.name==='Plus Festivo Oficial'||c.name==='P.Festivo Oficial E')return `<h2>Tarifa per unitat</h2><div class="calculation"><table><thead><tr><th>Any</th><th>Íntegre E</th><th>Proporcional al 85,81 % (exemple)</th></tr></thead><tbody><tr><td>2024</td><td>79,86 €</td><td>68,53 €</td></tr><tr><td>2025</td><td>84,93 €</td><td>72,88 €</td></tr><tr><td>2026</td><td>90,00 €</td><td>77,23 €</td></tr><tr><td>2027 (previsió)</td><td>94,05 €</td><td>80,70 €</td></tr></tbody></table><p>El percentatge real arriba de Còmput per a la data corresponent. La variant E es paga al 100 %. No es classifica amb un llindar de cinc hores.</p><p>Les unitats confirmades per SAP o rebut prevalen sobre la previsió automàtica. En aquesta previsió, un mateix festiu travessat per torns de vigília i dia es compta una vegada. Exemple contrastat 11–12 d’octubre 2026: SAP l’atribueix a l’inici del torn, l’11; 77,23 € amb 85,81 %.</p><p>Festivo Oficial, Festivo Oficial E, Festivo Trabajado E i Dia Especial són conceptes diferents. Les compatibilitats es comproven per situació retributiva.</p></div>`;
 if(c.id==='discounts-general')return `<h2>Com es tracten?</h2><div class="calculation"><strong>Dues classes de descompte diferents</strong><p><b>Retencions i cotitzacions:</b> IRPF i aportacions del treballador a la Seguretat Social. Es calculen sobre les bases i amb els tipus aplicables, no descomptant un percentatge diferent de cada complement.</p><p><b>Minoracions i regularitzacions salarials:</b> línies negatives que TMB pot associar a salari base, antiguitat o altres complements per una incidència o ajust concret. La denominació «Dto» no demostra com s'ha calculat.</p><p><b>Vaga de jornada completa:</b> les hores previstes de cada jornada arriben de Còmput. Es multipliquen per 1,4, s’arrodoneixen a dos decimals i s’aplica la tarifa horària de cada component fix. Les tarifes de 2026 es reconstrueixen dividint el component mensual al 100 % entre 228 i arrodonint a cèntims; l’antiguitat depèn dels trams abonables de cada persona. No es torna a aplicar el percentatge contractual. És una regla de previsió contrastada amb nòmina, revisable amb altres rebuts.</p><p>El descompte brut es mostra separat dels fixos íntegres. No duplica la pèrdua de variables ja excloses per Còmput. La previsió separada de les quatre pagues extra manté les unitats de vaga dins una finestra anual reconstruïda i calcula cada component amb una dotzena part de la tarifa mensual. Desembre aplica el factor específic només a salari base i antiguitat. Les tarifes de 2027 incorporen el 4,5 % anunciat, pendent de contrast. No s’anticipen regularitzacions salarials desconegudes. Els paros parcials i altres absències necessiten dades i regles específiques.</p><p class="meta">Les denominacions originals i els imports dels rebuts històrics es mantenen per permetre el contrast, però no apareixen com a fitxes salarials independents.</p></div><p class="meta">Fonts: <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430" target="_blank" rel="noopener noreferrer">Estatut dels Treballadors, art. 29</a> · <a href="https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10957/583?changeLanguage=es" target="_blank" rel="noopener noreferrer">Seguretat Social · cotitzacions</a> · <a href="https://transparencia.tmb.cat/ca/organitzacio-i-empleats/recursos-humans/acords-funcionarials-laborals-o-sindicals" target="_blank" rel="noopener noreferrer">Conveni FMB 2023–2027</a>.</p>`;
 const concept=economicConcept(c);
 if(c.name==='Antigüedad')return seniorityDictionaryPricing();
 if(c.id==='extra-salary')return `<h2>Com es calcula?</h2><div class="calculation"><strong>Equivalència anual 16,33 · només Salari Base</strong><p>12 mensualitats ordinàries + 3 pagues extra ordinàries + desembre amb factor <b>1,3333</b>.</p><p>Aquest 0,33 addicional està integrat a la paga de desembre; no crea una cinquena paga al gener.</p><p class="meta">El factor 1,3333 és el que reprodueix les tarifes documentades; no se substitueix automàticament per 4/3 exacte.</p></div>`;
 if(c.id==='extra-night')return `<h2>Com es calcula?</h2><div class="calculation"><strong>Mitjana monetària dels 12 mesos anteriors</strong><p>Se sumen els imports definitius de <b>Nocturnidad Variable</b> dels 12 mesos anteriors i es divideixen entre 12.</p><p>No s’aplica de nou el percentatge contractual: els imports mensuals ja són personals.</p><p>Amb historial econòmic s’utilitzen els imports percebuts i es concilien per separat les regularitzacions de la mateixa paga dins de l’interval. Aquest criteri de conciliació és observat en rebuts, pendent de validar com a regla general. Sense rebuts només hi ha una previsió d’hores × tarifa. A desembre, el contrast longitudinal mostra un factor específic d’1,3333 sobre la mitjana.</p><p class="meta">La previsió pot diferir alguns cèntims del rebut final per regularitzacions, imputacions de vacances o precisió interna de TMB. La regla base prové d’I-102 i el comportament de desembre queda identificat per contrast de pagues extra.</p></div>`;
 if(c.name==='Gratificación Vacaciones')return `<h2>Pagament anual</h2><div class="calculation"><strong>Gener · percepció separada</strong><p>La Gratificació Vacances és un abonament anual independent. No forma part de les «16,33 pagues» i no és el mateix que Primas en Vacaciones.</p><p class="meta">Els rebuts 2020–2026 confirmen la seva presència anual a gener; l’origen històric exacte del concepte continua pendent de documentació original.</p></div>`;
 if(c.id==='extra-seniority')return `<h2>Com es calcula?</h2><div class="calculation"><strong>Març, juny i setembre</strong><p>Es pren l’antiguitat reconeguda en la data d’efecte, es multiplica pel valor documentat de cada tram i després pel percentatge aplicable de la paga.</p><p><b>2026:</b> març · quadrienni 72,99 € / bienni 36,49 €; juny i setembre · quadrienni 74,26 € / bienni 37,13 €.</p><p>Exemple juny 2026: 6 quadriennis × 74,26 € = 445,56 € al 100 %. Amb 85,81 %: 382,34 €. A desembre, la base d’antiguitat s’amplia amb el factor 1,3333.</p><p class="meta">El percentatge de Cómputo s’utilitza com a previsió; el percentatge efectiu de meritació d’una paga concreta pot diferir. El factor 1,3333 de desembre està acreditat per a l’antiguitat; la meritació individual i els ajustos continuen tractant-se com a previsió.</p></div>`;
 if(!concept)return '<h2>Tarifa / base documentada</h2><p class="meta">No hi ha una tarifa o base universal acreditada per a aquest concepte.</p>';
 const rows=[];
 const displayMonths=concept.kind==='extra'?extraPaymentMonths:Array.from({length:12},(_,i)=>i+1);
 for(const month of displayMonths){
  const paymentPeriod=`2026-${String(month).padStart(2,'0')}`,period=concept.kind==='extra'?extraReferencePeriod(paymentPeriod):paymentPeriod,rule=ruleFor(concept,period),price=rulePrice(rule,concept);
  if(!rule||!price)continue;
  const key=JSON.stringify({price,source:rule.source,message:rule.message||'',estimated:!!rule.estimated,formula:rule.formula});
  let row=rows.find(x=>x.key===key);
  if(!row){row={key,price,source:rule.source,message:rule.message||'',estimated:!!rule.estimated,formula:rule.formula,months:[]};rows.push(row);}
  row.months.push(month);
 }
 if(!rows.length)return '<h2>Tarifa / base documentada</h2><p class="meta">No hi ha una tarifa o base universal acreditada per a aquest concepte.</p>';
 const monthsLabel=(months,row)=>{
  if(row.formula==='family')return '2026 · 10 mensualitats · setembre–juny';
  if(months.length===12)return '2026 · tot l’any';
  const consecutive=months.every((m,i)=>i===0||m===months[i-1]+1);
  if(consecutive&&months.length>1)return `2026 · ${monthNames[months[0]-1]}–${monthNames[months.at(-1)-1]}`;
  return `2026 · ${months.map(m=>monthNames[m-1]).join(', ')}`;
 };
 const missingExtra=concept.kind==='extra'&&rows.reduce((s,r)=>s+r.months.length,0)<4
   ? '<p class="meta">Les bases de paga extra que encara no estan acreditades per a 2026 es mantenen pendents; no s’extrapola cap import.</p>'
   : '';
 return `<h2>${concept.id==='night'?'Tarifa de càlcul / preu imprès':'Tarifa / base documentada'}</h2>${rows.map(row=>`<div class="calculation"><strong>${esc(row.price)}</strong><br><small>${esc(monthsLabel(row.months,row))}</small>${row.estimated?'<p class="meta"><strong>Tarifa de referència:</strong> el càlcul econòmic continua sent una estimació.</p>':''}${row.source?`<p class="meta">${esc(row.source)}</p>`:''}${row.message?`<p class="meta">${esc(row.message)}</p>`:''}</div>`).join('')}${missingExtra}<p class="meta">Són tarifes o bases de referència de 2026; les reconstruccions s’identifiquen en cada regla. No són l’import net personal: el càlcul final pot dependre d’unitats, percentatge contractual, meritació, absències o altres ajustos.</p>`;
}
function marked(value){return highlightedParts(String(value??''),query).map(p=>p.match?`<mark>${esc(p.text)}</mark>`:esc(p.text)).join('');}
function dictionaryResults(){const words=normalize(query).split(/\s+/).filter(Boolean);return dictionary.filter(c=>words.every(w=>normalize([c.name,...c.aliases,c.description,c.formula,c.limits,c.note].join(' ')).includes(w))).map(c=>{const text=[c.description,c.formula,c.limits,c.note,...c.aliases].filter(Boolean).join(' · ');return `<a class="dictionary-link" href="#concept/${c.id}"><div><strong>${marked(c.name)}</strong>${query.trim()?`<p class="dictionary-preview">${marked(excerpt(text,query,300))}</p>`:''}</div><span>›</span></a>`;}).join('')||'<p>Cap coincidència.</p>';}
function dict(){return `<h1>Diccionari</h1><p>Cerca el nom, l’origen de cobrament o les condicions d’un concepte.</p><label>Cerca un concepte<input id="search" type="search" value="${esc(query)}" placeholder="Salario Base, nocturnidad…"></label><div class="dictionary-list">${dictionaryResults()}</div>`;}
function concept(id){const c=dictionary.find(c=>c.id===id);if(!c)return dict();if(c.name==='Antigüedad')ensure(today().slice(0,7));return `<a class="link" href="#dictionary">← Diccionari</a><h1>${marked(c.name)}</h1><article class="pay-card"><p>${marked(c.description)}</p>${dictionaryPricing(c)}<h2>Fórmula / criteri</h2><p>${marked(c.formula)}</p><p>${marked(c.limits||c.note)}</p>${c.sourceUrl?`<p class="meta">Font del criteri: <a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.sourceLabel)}</a> · requereix accés a la intranet.</p>`:''}${c.aliases.length>1?`<details><summary>Denominacions originals segons la paga</summary><ul>${c.aliases.map(a=>`<li>${marked(a)}</li>`).join('')}</ul></details>`:''}<p class="meta">Fonts històriques de desenvolupament. Les tarifes/base mostrades són regles documentades de l’app; no s’utilitzen com a dada personal sense aplicar el criteri corresponent.</p></article>`;}
function render(){
 const r=route();let body;
 if(isPeriod(r)){year=+r.slice(0,4);body=month(r);}
 else if(r.startsWith('extra/')&&isPeriod(r.slice(6))){year=+r.slice(6,10);body=extra(r.slice(6));}
 else body=r==='profile'?personalPage():r==='extras'?extras():r==='dictionary'?dict():r.startsWith('concept/')?concept(r.slice(8)):home();
 root.innerHTML=nav()+body;
 root.querySelector('#personal-form')?.addEventListener('input',()=>{profileEditing=true;});
 root.querySelector('#cloud-profile')?.addEventListener('click',()=>{profileEditing=false;syncPersonal('remote');});
 root.querySelector('#local-profile')?.addEventListener('click',()=>{profileEditing=false;syncPersonal('local');});
 root.querySelector('#add-child')?.addEventListener('click',()=>{profileEditing=true;root.querySelector('#children').insertAdjacentHTML('beforeend',childInput());});
 root.querySelector('#children')?.addEventListener('click',e=>{if(e.target.matches('.remove-child')){profileEditing=true;e.target.closest('.fields').remove();}});
 const formOwner=profileOwner(localStorage);
 root.querySelector('#premium-history-file')?.addEventListener('change',async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>2000000)throw Error('El fitxer és massa gran');const content=await file.text();if(profileOwner(localStorage)!==formOwner)throw Error('El compte ha canviat');const saved=savePremiumHistory(localStorage,formOwner,content);render();const message=root.querySelector('#premium-history-message');if(message)message.textContent=`Historial desat: ${saved.months.length} mesos.`;}catch(error){root.querySelector('#premium-history-message').textContent=error.message;}});
 root.querySelector('#vacation-basis-form')?.addEventListener('submit',e=>{e.preventDefault();try{if(profileOwner(localStorage)!==formOwner)throw Error('El compte ha canviat');const f=e.target;saveVacationBasis(localStorage,formOwner,f.dataset.period,{total:f.elements.total.value,calendarDays:f.elements.calendarDays.value,source:f.elements.source.value,confirmed:f.elements.confirmed.checked});render();}catch(error){root.querySelector('#vacation-basis-message').textContent=error.message;}});
 root.querySelector('#personal-form')?.addEventListener('submit',e=>{e.preventDefault();try{if(profileOwner(localStorage)!==formOwner)throw Error('El compte ha canviat; torna a obrir Perfil');markProfileDirty(localStorage,formOwner);savePersonal(localStorage,profileOwner(localStorage),{joined:e.target.elements.joined.value,children:[...e.target.querySelectorAll('[name=birth]')].map(i=>({birth:i.value}))},today());profileEditing=false;root.querySelector('#profile-message').textContent='Desat localment. Sincronitzant…';syncPersonal();}catch(error){root.querySelector('#profile-message').textContent=error.message;}});
 root.querySelector('#year')?.addEventListener('change',e=>{year=+e.target.value;render();});
 root.querySelector('#search')?.addEventListener('input',e=>{query=e.target.value;root.querySelector('.dictionary-list').innerHTML=dictionaryResults();});
}
window.addEventListener('hashchange',()=>{profileEditing=false;render();window.scrollTo(0,0);});
function refresh(){generation++;cache=new Map();if(route()!=='profile')render();}
window.addEventListener('focus',()=>{refresh();if(!profileEditing)syncPersonal();});
window.addEventListener('online',()=>{if(!profileEditing)syncPersonal();});
window.addEventListener('storage',()=>{generation++;cache=new Map();profileEditing=false;render();syncPersonal();});
document.querySelector('[data-section="home"]')?.addEventListener('click',()=>{location.hash='';render();});
render();syncPersonal();
if('serviceWorker' in navigator&&!['127.0.0.1','localhost'].includes(location.hostname))navigator.serviceWorker.register('./sw.js').catch(()=>{});

