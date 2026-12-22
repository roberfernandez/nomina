import test from 'node:test';
import assert from 'node:assert/strict';
import {nightRateFor,rateEuros} from '../src/payroll-rates.js';
import {euros} from '../src/economics-v2.js';
import {calculate,variableConcepts,extraConcepts,shiftPeriod,unitsFor} from '../src/month-model-v3.js';

const night=variableConcepts.find(c=>c.id==='night');
const extra=extraConcepts.find(c=>c.id==='extra-night');
const known=(value,unit)=>({state:'known',value,unit});
function monthFacts(period,minutes,{dailyRounded=true}={}){
 const count=new Date(Date.UTC(+period.slice(0,4),+period.slice(5),0)).getUTCDate();
 return {schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period,
  ...(dailyRounded?{nightHoursMethod:'daily-rounded-2'}:{}),
  days:Array.from({length:count},(_,i)=>({date:`${period}-${String(i+1).padStart(2,'0')}`,
   metrics:{nightPayableMinutes:known(minutes,'min'),nightPayableHours:known(Number((minutes/60).toFixed(2)),'h')}}))};
}

test('calculation precision is distinct from printed price and bounded by tariff period',()=>{
 const r=nightRateFor('2026-10');
 assert.equal(r.rate,2.8358);assert.equal(r.printedRate,2.84);
 assert.equal(r.rateDecimals,4);assert.equal(r.rateStatus,'reconstructed');
 assert.match(r.message,/reconstruït/);assert.match(r.message,/no és una tarifa interna publicada/);
 for(const p of ['2026-04','2026-12'])assert.equal(nightRateFor(p).rate,2.8358);
 for(const p of ['2026-01','2026-03'])assert.equal(nightRateFor(p).rate,2.79);
 for(const p of [null,'','2026-00','2026-13','2026-4','2028-01','2025-12'])assert.equal(nightRateFor(p),null);
 r.rate=0;assert.equal(nightRateFor('2026-10').rate,2.8358);
});

test('synthetic full month multiplies the full tariff once, never the printed price or daily euros',()=>{
 const facts=monthFacts('2026-04',195);
 const r=calculate(night,{period:facts.period,facts,profile:{percent:50}});
 assert.equal(r.labour.value,97.5);assert.equal(r.state,'complete');
 assert.ok(Math.abs(r.expected-276.4905)<1e-10);
 assert.match(euros(r.expected),/276,49/);
 assert.notEqual(r.expected.toFixed(2),(97.5*2.84).toFixed(2));
 assert.notEqual(r.expected.toFixed(2),(Number((3.25*2.8358).toFixed(2))*30).toFixed(2));
 assert.equal(r.rule.printedRate,2.84);assert.equal(r.label,'Estimació');
});

test('all contractual percentages reuse payable hours without another proration',()=>{
 const facts=monthFacts('2026-04',195);
 for(const percent of [25,50,75,85.81,100]){
  const r=calculate(night,{period:facts.period,facts,profile:{percent}});
  assert.equal(r.expected.toFixed(2),'276.49');
 }
});

test('daily rounding of Còmput hours is preserved and legacy minutes are converted only once',()=>{
 const rounded=monthFacts('2026-04',40),legacy=monthFacts('2026-04',40,{dailyRounded:false});
 assert.equal(unitsFor(rounded,'nightPayableMinutes').value,20.1);
 assert.equal(unitsFor(legacy,'nightPayableMinutes').value,20);
 assert.equal(calculate(night,{period:'2026-04',facts:rounded}).expected.toFixed(2),'57.00');
 assert.equal(calculate(night,{period:'2026-04',facts:legacy}).expected.toFixed(2),'56.72');
});

test('known zero, missing facts and partial months keep their existing meaning',()=>{
 assert.equal(calculate(night,{period:'2026-10'}).expected,null);
 const zero=monthFacts('2026-04',0);
 assert.equal(calculate(night,{period:'2026-04',facts:zero}).expected,0);
 const partial=monthFacts('2026-04',195);partial.days.pop();
 const r=calculate(night,{period:'2026-04',facts:partial});
 assert.equal(r.state,'partial');assert.equal(r.labour.missing,1);
 assert.equal(r.label,'Estimació');assert.equal(r.expected.toFixed(2),'267.27');
 partial.days[0].metrics.nightPayableHours={state:'pending',value:null,unit:'h'};
 assert.equal(calculate(night,{period:'2026-04',facts:partial}).labour.pending,1);
 assert.equal(calculate(night,{period:'2027-01',facts:monthFacts('2027-01',195)}).expected.toFixed(2),(31*3.25*2.9634).toFixed(2));
});

test('extra-night reconstruction shares the precise 2026 revaluation without changing older rates',()=>{
 assert.equal(nightRateFor('2025-05',{revalued:true}).rate,2.46);
 assert.equal(nightRateFor('2025-06',{revalued:true}).rate,2.56);
 assert.equal(nightRateFor('2026-01',{revalued:true}).rate,2.8358);
 const period='2026-12';
 const history=Array.from({length:12},(_,i)=>{
  const p=shiftPeriod(period,-(i+1)),f=monthFacts(p,0);
  f.days[0].metrics={nightPayableMinutes:known(600,'min'),nightPayableHours:known(10,'h')};
  return f;
 });
 const r=calculate(extra,{period,history,profile:{percent:25}});
 const expected=(10*2.56+11*10*2.8358)/12*1.3333;
 assert.ok(Math.abs(r.expected-expected)<1e-10);
 assert.match(r.message,/2,8358/);assert.match(r.warning,/reconstruïda/);
 history.pop();assert.equal(calculate(extra,{period,history}).expected,null);
});

test('unit-price presentation exposes four decimals while monetary totals remain in cents',()=>{
 assert.match(rateEuros(2.8358),/^2,8358/);
 assert.match(rateEuros(2.79),/^2,79/);
 assert.match(rateEuros(10.35),/^10,35/);
 assert.match(euros(97.5*2.8358),/^276,49/);
});

 test('2027 rate preserves calculation precision and is provisional',()=>{const r=nightRateFor('2027-01');assert.equal(r.rate,2.9634);assert.equal(r.printedRate,2.96);assert.equal(r.rateStatus,'projected');});
