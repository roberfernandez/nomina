import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dictionary} from '../src/dictionary-v2.js';
import {shiftPeriod,extraPaymentMonths,extraReferencePeriod,periodContext,visibleFacts,unitsFor,fixedConcepts,variableConcepts,extraConcepts,normalizedDictionary,calculate,ruleFor} from '../src/month-model-v3.js';
const known=(value,unit)=>({state:'known',value,unit});
const facts=()=>({schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period:'2026-02',profile:{percent:50,turn:'T1'},days:Array.from({length:28},(_,i)=>({date:`2026-02-${String(i+1).padStart(2,'0')}`,metrics:{horaNonaHours:known(.25,'h'),nightPayableMinutes:known(60,'min'),plusFestiuDays:known(1,'day')}}))});
test('V3 keeps work and liquidation distinct across years',()=>{
 assert.equal(shiftPeriod('2026-01',-1),'2025-12');assert.equal(shiftPeriod('2026-12',1),'2027-01');
 assert.deepEqual(periodContext('2026-09','2026-10-04'),{work:'2026-09',liquidation:'2026-10',previousWork:'2026-08',state:'Mes finalitzat'});
});
test('V3 keeps complete Còmput forecasts in current, future and closed months',()=>{
 const f=facts();
 for(const today of ['2026-01-03','2026-02-03','2026-03-03']){
  const visible=visibleFacts(f,'2026-02',today);
  assert.equal(visible,f);
  assert.equal(unitsFor(visible,'horaNonaHours').value,7);
  assert.equal(unitsFor(visible,'nightPayableMinutes').value,28);
  assert.equal(unitsFor(visible,'plusFestiuDays').value,28);
 }
 assert.equal(f.days.length,28);assert.throws(()=>visibleFacts(f,'2026-03','2026-03-03'));
});
test('V3 absence stays pending, known zero stays zero',()=>{
 const c=variableConcepts.find(c=>c.id==='nona');
 assert.equal(calculate(c,{period:'2026-03',facts:null}).expected,null);
 const f=facts();for(const d of f.days)d.metrics.horaNonaHours=known(0,'h');
 assert.equal(calculate(c,{period:'2026-03',facts:f}).expected,0);
});
test('V3 uses Hora Nona without percentage, reclassification or confirmation',()=>{
 const r=calculate(variableConcepts.find(c=>c.id==='nona'),{profile:{percent:25},period:'2026-03',facts:facts()});
 assert.equal(r.expected,7*10.35);assert.equal(r.state,'complete');
 assert.equal(unitsFor(facts(),'nightPayableMinutes').value,28);
});
test('Hora Nona dictionary uses the confirmed I-53 conditions and same-month settlement',async()=>{
 const c=normalizedDictionary().find(c=>c.name==='Prima Hora Nona');
 assert.match(c.description,/vuitena i la novena/);
 assert.match(c.description,/personal en actiu d’explotació adscrit a còmput horari/);
 assert.match(c.description,/divendres, dissabte, diumenge o festiu oficial/);
 assert.match(c.description,/vigília entre setmana no hi dona dret/);
 assert.match(c.formula,/quart d’hora/);assert.match(c.formula,/màxim d’una hora/);
 assert.match(c.formula,/sense aplicar de nou el percentatge/);
 assert.match(c.limits,/mateix mes/);assert.match(c.limits,/12 mensualitats ordinàries/);
 assert.match(c.limits,/no concreta l’arrodoniment/);
 assert.equal(new URL(c.sourceUrl).hostname,'tmbbcn.sharepoint.com');
 assert.ok(c.sourceUrl.endsWith('/METRO/53.aspx'));
 const variable=variableConcepts.find(c=>c.id==='nona');
 assert.equal(variable.timing,'same');
 assert.match(variable.note,/divendres, dissabte, diumenge o festiu oficial/);
 const app=await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8');
 assert.match(app,/Font del criteri/);assert.match(app,/c\.sourceUrl/);
 assert.match(app,/nocturnitat, Hora Nona, conveni i festiu E al mateix mes/);
 assert.doesNotMatch(c.description+c.limits+variable.note,/hipòtesi|hipotètica|pendent de contrast/);
});
test('V3 fixed components support all percentages and tariff periods',()=>{
 const salary=fixedConcepts.find(c=>c.id==='salary');
 for(const percent of [75,78.14,78.91,85,85.81,100])assert.equal(calculate(salary,{profile:{percent},period:'2026-04'}).expected,1485.15*percent/100);
 assert.equal(ruleFor(salary,'2026-03').base,1459.67);
 assert.equal(calculate(salary,{profile:{percent:100},period:'2027-01'}).expected,1551.98);assert.equal(calculate(salary,{profile:{percent:100},period:'2028-01'}).expected,null);
 assert.equal(calculate(salary,{profile:{},period:'2026-04'}).expected,null);
});
test('Prima Var. Productividad is forecast only in October using the contractual percentage',()=>{
 const c=variableConcepts.find(c=>c.id==='productivity');
 assert.ok(c);assert.equal(c.annualMonth,10);assert.equal(c.timing,'same');
 assert.equal(ruleFor(c,'2026-09'),null);assert.equal(ruleFor(c,'2026-11'),null);assert.equal(ruleFor(c,'2025-10'),null);
 assert.equal(ruleFor(c,'2026-10').base,1300);
 assert.equal(calculate(c,{profile:{percent:85.81},period:'2026-10'}).expected.toFixed(2),'1115.53');
 assert.equal(calculate(c,{profile:{percent:100},period:'2026-10'}).expected,1300);
 assert.equal(calculate(c,{profile:{},period:'2026-10'}).expected,null);
 assert.equal(ruleFor(c,'2027-10').estimated,true);
 assert.equal(calculate(c,{profile:{percent:85.81},period:'2027-10'}).label,'Estimació');
});
test('official holiday is assigned to the October payslip, not a pending November variable',()=>{
 const official=variableConcepts.find(c=>c.id==='official-holiday');
 assert.equal(official.timing,'same');
 assert.equal(official.name,'Plus Festivo Oficial');
});
test('Diccionari explains one official holiday unit across eve and day',async()=>{
 const c=normalizedDictionary().find(c=>c.name==='Plus Festivo Oficial');
 assert.ok(c);assert.match(c.description,/només compta una unitat/);
 assert.match(c.formula,/Unitats elegibles/);
 assert.match(c.formula,/percentatge de jornada/);
 const app=await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8');
 assert.match(app,/Les unitats confirmades per SAP o rebut prevalen/);
 assert.match(app,/No es classifica amb un llindar de cinc hores/);
});
test('V3 festive concepts remain distinct and economically pending',()=>{
 for(const id of ['official-holiday','worked-holiday','special-day'])assert.equal(calculate(variableConcepts.find(c=>c.id===id),{facts:facts(),period:'2026-03'}).expected,null);
 assert.equal(unitsFor(facts(),'plusFestiuDays').value,28);
 assert.equal(calculate(variableConcepts.find(c=>c.id==='worked-holiday-e'),{facts:facts(),period:'2026-03'}).labour,null);
});
test('V3 groups extra labels and hides 34 individual Dto entries',()=>{
 const dto=name=>/^Dto(?:\.|\s|$)/i.test(name);
 const historical=dictionary.filter(c=>dto(c.name));
 assert.equal(historical.length,34);
 const list=normalizedDictionary();assert.equal(list.length,36);
 assert.equal(list.filter(c=>c.id==='discounts-general').length,1);
 assert.ok(list.every(c=>!dto(c.name)));
 assert.deepEqual(list.filter(c=>c.id!=='discounts-general').flatMap(c=>c.aliases).sort(),dictionary.filter(c=>!dto(c.name)).map(c=>c.name).sort());
 assert.equal(extraConcepts.length,5);assert.ok(extraConcepts.every(c=>!/(Marzo|Junio|Septiembre|Diciembre)/.test(c.id+c.name)));
 assert.deepEqual(extraPaymentMonths,[3,6,9,12]);
 assert.equal(extraReferencePeriod('2026-06'),'2026-06');
 assert.equal(extraReferencePeriod('2026-03'),'2026-03');
 assert.equal(ruleFor(extraConcepts[0],'2026-06').base,1485.15);
 const decemberSalary=ruleFor(extraConcepts[0],'2026-12');assert.equal(decemberSalary.base,1485.15*1.3333);
 const decemberSeniority=ruleFor(extraConcepts.find(c=>c.id==='extra-seniority'),'2026-12');assert.equal(decemberSeniority.factor,1.3333);
});
test('V3 unknown seniority, extra night and personal adjustments stay pending',()=>{
 for(const c of [fixedConcepts.find(c=>c.id==='seniority'),extraConcepts.find(c=>c.id==='extra-night')])assert.equal(calculate(c,{profile:{percent:100},period:'2026-06'}).expected,null);
});
test('V3 shipped UI is month first; received premiums are imported separately from labour facts',async()=>{
 const app=await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8');
 assert.match(app,/months-grid/);assert.match(app,/loadPayrollFacts/);assert.match(app,/Endarreriments: Pendent/);assert.match(app,/extraPaymentMonths/);assert.match(app,/extraReferencePeriod/);assert.match(app,/16,33 pagues/);assert.match(app,/Gratificació Vacances · Gener/);
 assert.doesNotMatch(app,/metro-year-|calcDay\(|documentary-examples|observed/);
 assert.doesNotMatch(app,/Acumulat fins al|No inclou dies futurs/);
 assert.match(app,/Previsió del mes complet segons Còmput/);
 assert.match(app,/premium-history-file/);assert.match(app,/savePremiumHistory/);assert.match(app,/c\.annualMonth/);
 assert.match(await readFile(new URL('../index.html',import.meta.url),'utf8'),/app-v3\.js/);
});

test('Nòmina uses Còmput daily-rounded payable hours without reconverting raw minutes',()=>{
 const f=facts();f.nightHoursMethod='daily-rounded-2';
 for(const d of f.days){d.metrics.nightPayableMinutes=known(170,'min');d.metrics.nightPayableHours=known(2.83,'h');}
 assert.equal(unitsFor(f,'nightPayableMinutes').value,79.24);
 const r=calculate(variableConcepts.find(c=>c.id==='night'),{period:'2026-04',facts:f});
 assert.equal(r.expected.toFixed(2),'224.71');
});

test('97 raw hours remain 96.97 payable hours after the producer daily rounding',()=>{
 const minutes=[...Array(13).fill(170),...Array(4).fill(484),...Array(3).fill(510),144,...Array(9).fill(0)];
 const f={schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period:'2026-04',nightHoursMethod:'daily-rounded-2',days:minutes.map((m,i)=>({date:`2026-04-${String(i+1).padStart(2,'0')}`,metrics:{nightPayableMinutes:known(m,'min'),nightPayableHours:known(Number((m/60).toFixed(2)),'h')}}))};
 assert.equal(minutes.reduce((a,b)=>a+b,0)/60,97);
 assert.equal(unitsFor(f,'nightPayableMinutes').value,96.97);
 assert.equal(calculate(variableConcepts.find(c=>c.id==='night'),{period:'2026-04',facts:f}).expected.toFixed(2),'274.99');
});

test('January increase is informational, fixed-only, personal and never repeated',async()=>{const {salaryIncreaseJanuary,ruleFor}=await import('../src/month-model-v3.js');
 const r=salaryIncreaseJanuary('2027-01',{percent:85.81});assert.equal(r.partial,true);assert.equal(r.amount.toFixed(2),'82.94');
 const full=salaryIncreaseJanuary('2027-01',{percent:100},{joined:'2018-02-01'});assert.equal(full.partial,false);assert.ok(full.amount>r.amount);
 assert.equal(salaryIncreaseJanuary('2027-02',{percent:100}),null);assert.equal(salaryIncreaseJanuary('2026-01',{percent:100}),null);assert.equal(salaryIncreaseJanuary('2027-01',{}).amount,null);
 assert.equal(ruleFor({id:'salary'},'2027-03').base,1551.98);assert.equal(ruleFor({id:'extra-salary'},'2027-03').base,1551.98);assert.equal(ruleFor({id:'salary'},'2026-03').base,1459.67);
 assert.equal(ruleFor({id:'conveni'},'2027-01').rate,3.98);assert.equal(ruleFor({id:'nona'},'2027-01').rate,10.82);assert.equal(ruleFor({id:'school'},'2027-01'),null);
});
