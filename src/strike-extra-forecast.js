import {parseComputoFacts} from './economics-v2.js';
import {calculateStrike,STRIKE_RULE} from './strike-deductions.js';
import {ruleFor,isPeriod,shiftPeriod} from './month-model-v3.js';
import {payableSeniority} from './resolved-rules-v3.js';

const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const components=[['salary','Salario Base'],['seniority','Antigüedad'],['fixed-premium','Prima Fija'],['special-fixed','Plus Especial']];
const quarter=p=>isPeriod(p)&&[3,6,9,12].includes(+p.slice(5));

// Reconstructed annual windows include the nominal payment month. These are
// forecasting assumptions supported by historic receipts, not an internal
// TMB devengo specification. No account IDs or universal strike dates.
export function extraStrikePeriods(period){
 if(!isPeriod(period))throw Error('Període de vaga no vàlid');
 return Array.from({length:12},(_,i)=>shiftPeriod(period,i)).filter(quarter);
}
export function extraStrikeHistoryPeriods(paymentPeriod){
 if(!quarter(paymentPeriod))return [];
 return Array.from({length:12},(_,i)=>shiftPeriod(paymentPeriod,i-11));
}
function tariffs(paymentPeriod,personal){
 const documented=paymentPeriod.startsWith('2026-');
 // Keep 2027 explicitly as a constant-2026-price scenario. Do not silently
 // populate the ordinary tariff tables or extrapolate to later years.
 const tariffPeriod=documented?paymentPeriod:paymentPeriod.startsWith('2027-')?'2026-12':null;
 const december=paymentPeriod.endsWith('-12');
 const rows=components.map(([id,name])=>{
  const rule=tariffPeriod?ruleFor({id},tariffPeriod):null;
  let base=rule?.formula==='proportional'?rule.base:null;
  if(id==='seniority'&&rule?.formula==='seniority'){
   const s=payableSeniority(personal?.joined,paymentPeriod);
   base=s?s.quarters*rule.quarterRate+(s.initialBiennium?rule.bienniumRate:0):null;
  }
  const factor=december&&['salary','seniority'].includes(id)?1.3333:1;
  const rate=Number.isFinite(base)?round(base*factor/(STRIKE_RULE.monthlyDivisor*12)):null;
  return {id,name,base,factor,rate};
 });
 return {rows,tariffPeriod,scenario:!documented&&tariffPeriod!==null};
}
function paymentResult(paymentPeriod,days,personal,missingPeriods=[]){
 const pending=days.filter(d=>d.units===null).length;
 const units=round(days.reduce((n,d)=>n+(d.units??0),0));
 const t=tariffs(paymentPeriod,personal);
 const rows=t.rows.map(row=>({...row,amount:pending||row.rate===null?null:round(units*row.rate)}));
 const expected=rows.every(r=>r.amount!==null)?round(rows.reduce((n,r)=>n+r.amount,0)):null;
 return {paymentPeriod,days,units,pending,...t,rows,expected,visible:pending>0||units>0,missingPeriods,state:pending||missingPeriods.length?'partial':expected===null?'pending':'estimate'};
}
export function forecastStrikeExtras({facts,personal=null}){
 if(!facts)return [];
 const checked=parseComputoFacts(facts),strike=calculateStrike({facts:checked,period:checked.period,personal});
 if(!strike.visible)return [];
 return extraStrikePeriods(checked.period).map(period=>paymentResult(period,strike.days,personal));
}
export function strikeExtraForPayment({paymentPeriod,history=[],personal=null}){
 if(!quarter(paymentPeriod))return null;
 const periods=extraStrikeHistoryPeriods(paymentPeriod),byMonth=new Map();
 for(const item of history){const facts=item?.facts||item;if(facts?.schema==='computo-economic-facts-v1'&&periods.includes(facts.period))byMonth.set(facts.period,parseComputoFacts(facts));}
 const dates=new Map(),missingPeriods=[];
 for(const period of periods){
  const facts=byMonth.get(period);
  if(!facts){missingPeriods.push(period);continue;}
  const r=calculateStrike({facts,period,personal});
  const count=new Date(Date.UTC(+period.slice(0,4),+period.slice(5),0)).getUTCDate();
  if(facts.days.length!==count||facts.days.some(d=>!d.activity||d.activity.status==='REVISAR'))missingPeriods.push(period);
  for(const d of r.days)dates.set(d.date,d);
 }
 return paymentResult(paymentPeriod,[...dates.values()].sort((a,b)=>a.date.localeCompare(b.date)),personal,missingPeriods);
}
