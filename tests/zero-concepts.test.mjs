import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as model from '../src/month-model-v3.js';
import * as economics from '../src/economics-v2.js';
import {readVacationBasis} from '../src/entitlement-rules.js';

const concept=id=>model.variableConcepts.find(c=>c.id===id);
function month(period,percent=85.81){
 const count=new Date(Date.UTC(+period.slice(0,4),+period.slice(5),0)).getUTCDate();
 return {schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period,profile:{percent},days:Array.from({length:count},(_,i)=>({date:`${period}-${String(i+1).padStart(2,'0')}`,schedule:'—',activity:{version:1,status:'FEST',working:false,ordinary:false,weeklyRest:true,scheduleResolved:true,vacation:false},metrics:Object.fromEntries(Object.entries(economics.units).map(([key,unit])=>[key,{state:'known',value:0,unit}]))}))};
}
function calculate(id,facts,extra={}){return model.calculate(concept(id),{facts,period:facts?.period||'2026-10',profile:facts?.profile,...extra});}
function work(facts,day,mode){Object.assign(facts.days[day-1],{schedule:'18:46–02:50',activity:{version:1,status:'AGCG',working:true,ordinary:true,weeklyRest:false,scheduleResolved:true,vacation:false,officialHolidayMode:mode}});}

test('all months and percentages hide resolved zero units, including estimated special and vacation premiums',()=>{
 for(const year of [2024,2025,2026])for(let m=1;m<=12;m++)for(const percent of [50,75,85.81,100]){
  const f=month(`${year}-${String(m).padStart(2,'0')}`,percent);
  for(const id of ['night','nona','conveni','vacation-premiums','official-holiday-e']){
   const r=calculate(id,f);assert.equal(r.labour.value,0,`${id} ${f.period}`);assert.equal(model.hideZeroConcept(r),true);
  }
  const previous=model.shiftPeriod(f.period,-1);
  const r=calculate('special-day',f,{history:[month(previous,percent)]});
  assert.equal(r.label,'Estimació');assert.equal(r.expected,0);assert.equal(model.hideZeroConcept(r),true);
 }
});
test('partial zero, missing days and unresolved activity remain visible',()=>{
 const f=month('2026-10');f.days.pop();
 for(const id of ['night','nona','conveni','special-day','vacation-premiums','official-holiday-e'])assert.equal(model.hideZeroConcept(calculate(id,f)),false,id);
 for(const id of ['night','nona','conveni','special-day','vacation-premiums','official-holiday-e'])assert.equal(model.hideZeroConcept(calculate(id,null)),false,id);
 const complete=month('2026-10');complete.days[0].activity.working=null;
 assert.equal(model.hideZeroConcept(calculate('official-holiday-e',complete)),false);
});
test('positive official and E units keep their own rates; vacation days without an economic basis stay visible',()=>{
 const f=month('2026-10');work(f,11,'PROPORTIONAL');
 const official=calculate('official-holiday',f);assert.equal(official.expected,77.23);assert.equal(model.hideZeroConcept(official),false);
 assert.equal(model.hideZeroConcept(calculate('official-holiday-e',f)),true);
 work(f,11,'E');const e=calculate('official-holiday-e',f);assert.equal(e.expected,90);assert.equal(model.hideZeroConcept(e),false);
 f.days[0].activity.vacation=true;
 const vacation=calculate('vacation-premiums',f);assert.equal(vacation.expected,null);assert.equal(vacation.labour.value,1);assert.equal(model.hideZeroConcept(vacation),false);
 // Zero money with a real entitlement is not zero units.
 const zeroBasis=calculate('vacation-premiums',f,{vacationBasis:{total:0,calendarDays:200,source:'Synthetic complete basis',confirmed:true}});
 assert.equal(zeroBasis.expected,0);assert.equal(model.hideZeroConcept(zeroBasis),false);
});
test('the shipped card and summary actually omit zero concepts and preserve pending cards',async()=>{
 const source=(await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').split("window.addEventListener('hashchange'")[0];
 const ctx={...model,...economics,readVacationBasis,document:{querySelector:()=>({})},localStorage:{getItem:()=>null},location:{hash:'#2026-10'},createProfileSync:()=>()=>{},profileOwner:()=>null,readPersonal:()=>null,readPremiumHistory:()=>null,vacationHistoryBasis:()=>({basis:null}),fetch:()=>{},Intl,Date};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const f=month('2026-10'),data={profile:f.profile};
 for(const id of ['special-day','vacation-premiums','official-holiday-e','nona','night','conveni'])assert.equal(ctx.card(concept(id),data,f,f.period),'',id);
 assert.doesNotMatch(ctx.summary(f),/Plus día Especial|Nocturnitat abonable|Hora Nona|Plus Convenio/);
 assert.match(ctx.card(concept('official-holiday-e'),data,null,f.period),/Falten dades/);
 f.days[0].activity.vacation=true;
 assert.match(ctx.card(concept('vacation-premiums'),data,f,f.period),/Primas en Vacaciones/);
 work(f,11,'PROPORTIONAL');
 assert.match(ctx.card(concept('official-holiday'),data,f,f.period),/77,23/);
 assert.match(ctx.summary(f),/Plus Festivo Oficial/);
});
