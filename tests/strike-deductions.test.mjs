import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {calculateStrike} from '../src/strike-deductions.js';
import * as model from '../src/month-model-v3.js';
import * as economics from '../src/economics-v2.js';

const personal={joined:'2018-02-01',children:[]};
function month(period='2026-11',minutes=360,percent=75){
 const count=new Date(Date.UTC(+period.slice(0,4),+period.slice(5),0)).getUTCDate();
 return {schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period,profile:{percent,turn:'T8'},days:Array.from({length:count},(_,i)=>({date:`${period}-${String(i+1).padStart(2,'0')}`,activity:{version:1,status:i===16?'HUELGA_LEGAL':'FEST',working:false,ordinary:false,weeklyRest:i!==16,scheduleResolved:true,vacation:false,...(i===16?{strike:{version:1,minutes,schedule:'18:00–00:00'}}:{})},metrics:{}}))};
}
const calc=(facts,extra={})=>calculateStrike({facts,period:facts?.period||'2026-11',personal,...extra});

test('whole-day strike uses each service and full-time tariffs without a second percentage',()=>{
 for(const percent of [50,75,78.14,78.91,85,85.81,100]){
  const r=calc(month('2026-11',360,percent));
  assert.equal(r.units,8.4);assert.equal(r.state,'complete');
  assert.deepEqual(r.rows.map(x=>x.rate),[6.51,.65,.73,1.26,.58,.33]);
  assert.deepEqual(r.rows.map(x=>x.amount),[54.68,5.46,6.13,10.58,4.87,2.77]);
  assert.equal(r.expected,84.49);
 }
 assert.equal(calc(month('2026-11',480)).units,11.2);
 assert.equal(calc(month('2026-11',510)).units,11.9);
});
test('round units for each day, then aggregate and round six component amounts',()=>{
 const f=month('2026-11',361);f.days[19].activity={...f.days[16].activity,strike:{version:1,minutes:361}};
 const r=calc(f);assert.equal(r.days[0].units,8.42);assert.equal(r.units,16.84);assert.equal(r.rows[0].amount,109.63);
});
test('missing, old or malformed strike facts never become zero or worked hours',()=>{
 for(const mutation of [a=>delete a.strike,a=>a.strike.minutes=null,a=>a.strike.minutes=-1,a=>a.strike.minutes=1441,a=>a.strike.minutes=6.5,a=>a.strike.version=2]){
  const f=month();mutation(f.days[16].activity);const r=calc(f);
  assert.equal(r.visible,true);assert.equal(r.expected,null);assert.equal(r.pending,1);
 }
 const f=month();f.days.pop();assert.equal(calc(f).state,'partial');
 assert.equal(calc(month(),{personal:null}).expected,null);
 assert.equal(calc(month('2027-11')).expected,null);
 assert.throws(()=>calculateStrike({facts:month(),period:'2026-10'}));
});
test('no strike and known rest zero stay hidden; unknown activity is partial',()=>{
 const f=month();f.days[16].activity.status='FEST';assert.equal(calc(f).visible,false);
 assert.equal(calc(month('2026-11',0),{personal:null}).visible,false);
 assert.equal(calc(month('2026-11',0),{personal:null}).expected,0);
 assert.equal(calc(null).visible,false);
 f.days[16].activity=month().days[16].activity;f.days[0].activity=null;
 assert.equal(calc(f).state,'partial');
});
test('seniority comes from each person and year window is respected',()=>{
 assert.equal(calc(month(),{personal:{joined:'2026-01-01'}}).rows[1].amount,0);
 assert.equal(calc(month(),{personal:{joined:'2014-01-01'}}).rows[1].rate,.98);
 const march=calc(month('2026-03'));assert.equal(march.rows[0].rate,6.4);
});
test('actual month UI renders negative deduction separately and hides months without strike',async()=>{
 const source=(await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').split("window.addEventListener('hashchange'")[0];
 const ctx={...model,...economics,calculateStrike,document:{querySelector:()=>({})},localStorage:{getItem:()=>null},location:{hash:'#2026-11'},createProfileSync:()=>()=>{},profileOwner:()=>null,readPersonal:()=>personal,fetch:()=>{},Intl,Date};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const f=month();const html=ctx.strikeSection({profile:f.profile},f,f.period);
 assert.match(html,/-84,49/);assert.match(html,/360|6 h 00 min/);assert.match(html,/Salario Base/);
 assert.match(html,/IRPF/);assert.match(html,/no es resten una segona vegada/);
 f.days[16].activity.status='FEST';assert.equal(ctx.strikeSection({},f,f.period),'');
 assert.match(source,/strikeSection\(data,facts,period\)/);
});
