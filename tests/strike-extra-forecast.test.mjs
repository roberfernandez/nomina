import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as forecast from '../src/strike-extra-forecast.js';
import * as model from '../src/month-model-v3.js';
import * as economics from '../src/economics-v2.js';
import {calculateStrike} from '../src/strike-deductions.js';
import {loadPayrollPeriods} from '../src/computo-cloud-v2.js';
const personal={joined:'2018-02-01',children:[]};
function month(period='2026-11',minutes=360,percent=75){
 const count=new Date(Date.UTC(+period.slice(0,4),+period.slice(5),0)).getUTCDate();
 return {schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period,profile:{percent,turn:'T8'},days:Array.from({length:count},(_,i)=>({date:`${period}-${String(i+1).padStart(2,'0')}`,activity:{version:1,status:i===16&&minutes!==false?'HUELGA_LEGAL':'FEST',working:false,ordinary:false,weeklyRest:i!==16,scheduleResolved:true,vacation:false,...(i===16&&minutes!==false?{strike:{version:1,minutes,schedule:'18:00–00:00'}}:{})},metrics:{}}))};
}
test('annual reconstructed window carries a November strike into exactly four extras across years',()=>{
 assert.deepEqual(forecast.extraStrikePeriods('2026-11'),['2026-12','2027-03','2027-06','2027-09']);
 assert.deepEqual(forecast.extraStrikePeriods('2025-03'),['2025-03','2025-06','2025-09','2025-12']);
 for(let m=1;m<=12;m++)assert.equal(forecast.extraStrikePeriods(`2026-${String(m).padStart(2,'0')}`).length,4);
 assert.equal(forecast.extraStrikeHistoryPeriods('2027-12')[0],'2027-01');
 assert.deepEqual(forecast.extraStrikeHistoryPeriods('2027-02'),[]);
 assert.throws(()=>forecast.extraStrikePeriods('2026-13'));
});
test('four individual components use one twelfth and only December salary/seniority have the extra factor',()=>{
 const f=forecast.forecastStrikeExtras({facts:month(),personal});
 assert.deepEqual(f[0].rows.map(r=>r.rate),[.72,.07,.06,.11]);
 assert.deepEqual(f[0].rows.map(r=>r.amount),[6.05,.59,.5,.92]);
 assert.equal(f[0].expected,8.06);
 assert.deepEqual(f[1].rows.map(r=>r.rate),[.54,.05,.06,.11]);
 assert.equal(f[1].expected,6.38);
 assert.equal(f[0].scenario,false);assert.equal(f[1].scenario,true);assert.equal(f[1].tariffPeriod,'2026-12');
 assert.equal(model.ruleFor({id:'salary'},'2027-03'),null,'scenario must not create an ordinary 2027 tariff');
});
test('forecast reuses actual hours for all percentages and keeps missing durations/base pending',()=>{
 for(const p of [50,75,78.14,78.91,85,85.81,100])assert.equal(forecast.forecastStrikeExtras({facts:month('2026-11',360,p),personal})[0].expected,8.06);
 const nullDuration=forecast.forecastStrikeExtras({facts:month('2026-11',null),personal});assert.ok(nullDuration.every(r=>r.expected===null));
 assert.equal(forecast.forecastStrikeExtras({facts:month(),personal:null})[0].expected,null);
 assert.deepEqual(forecast.forecastStrikeExtras({facts:month('2026-11',false),personal}),[]);
 assert.deepEqual(forecast.forecastStrikeExtras({facts:month('2026-11',0),personal}),[]);
 assert.deepEqual(forecast.forecastStrikeExtras({facts:null,personal}),[]);
 assert.equal(forecast.forecastStrikeExtras({facts:month('2027-11'),personal})[1].expected,null,'no extrapolation into 2028');
});
test('payment view collects known strikes once, expires them and flags missing historical months',()=>{
 const facts=month(),get=(p,h)=>forecast.strikeExtraForPayment({paymentPeriod:p,history:h,personal});
 const r=get('2027-03',[facts,{facts}]);assert.equal(r.units,8.4);assert.equal(r.expected,6.38);assert.equal(r.days.length,1);assert.equal(r.state,'partial');
 assert.equal(get('2027-12',[facts]).visible,false);
 const full=forecast.extraStrikeHistoryPeriods('2027-03').map(p=>p===facts.period?facts:month(p,false));
 assert.equal(get('2027-03',full).missingPeriods.length,0);
 full[0].days.pop();assert.ok(get('2027-03',full).missingPeriods.includes('2026-04'));
 const next=month('2027-01',420);assert.equal(get('2027-03',[facts,next]).days.length,2);
 assert.equal(get('2027-02',[facts]),null);
});
test('a later payable seniority anniversary changes future PE rates, not the missed duration',()=>{
 const f=forecast.forecastStrikeExtras({facts:month(),personal:{joined:'2023-02-01'}});
 assert.equal(f[0].units,f[1].units);assert.notEqual(f[0].rows[1].base,f[1].rows[1].base);
});
test('yearly history batch reuses Auth, never loads another account, and cancels switched sessions',async()=>{
 const session={access_token:'synthetic',expires_at:9999999999},storage={getItem:()=>JSON.stringify(session)},urls=[];
 const response=x=>({ok:true,json:async()=>x});
 const request=async url=>{urls.push(url);if(url.includes('/auth/'))return response({id:'only-owner'});if(url.includes('solicitudes'))return response([{estado:'aprobado'}]);const year=url.includes('2027')?2027:2026;return response([{payload:{schema:'metro-payroll-facts-v1',year,profile:{percent:75},months:{11:month('2026-11')}}}]);};
 const periods=forecast.extraStrikeHistoryPeriods('2027-03'),result=await loadPayrollPeriods(periods,storage,request);
 assert.equal(urls.length,4);assert.equal(result['2026-11'].facts.period,'2026-11');assert.equal(result['2027-03'].facts,null);
 assert.ok(urls.filter(u=>u.includes('computo_sync')).every(u=>u.includes('user_id=eq.only-owner')));
 let calls=0;const switched={getItem:()=>JSON.stringify({...session,access_token:calls>=3?'switched':'synthetic'})};
 const bad=await loadPayrollPeriods(['2026-11'],switched,async url=>{calls++;return request(url);});assert.equal(bad['2026-11'].facts,null);
 assert.equal((await loadPayrollPeriods(['2026-11'],{getItem:()=>null},()=>{throw Error('must not fetch')}))['2026-11'].facts,null);
 let denied=0;await loadPayrollPeriods(['2026-11'],storage,async()=>response(++denied===1?{id:'owner'}:[{estado:'pendiente'}]));assert.equal(denied,2);
 await assert.rejects(()=>loadPayrollPeriods(['bad'],storage,request));
});
test('shipped UI shows next payments, source dates and explicit price scenarios without NaN',async()=>{
 const source=(await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').split("window.addEventListener('hashchange'")[0];
 const ctx={...model,...economics,...forecast,calculateStrike,document:{querySelector:()=>({})},localStorage:{getItem:()=>null},location:{hash:'#2026-11'},createProfileSync:()=>()=>{},profileOwner:()=>null,readPersonal:()=>personal,fetch:()=>{},Intl,Date};
 vm.createContext(ctx);vm.runInContext(source,ctx);const html=ctx.futureStrikeExtras(month());
 for(const p of ['2026-12','2027-03','2027-06','2027-09'])assert.match(html,new RegExp(`#extra/${p}`));
 assert.match(html,/tarifes 2026/);assert.match(html,/no es resten de nou/);assert.doesNotMatch(html,/NaN|undefined/);
 vm.runInContext('cache.set("2026-11",{facts:inputFacts})',Object.assign(ctx,{inputFacts:month()}));
 const extra=ctx.strikeExtraSection('2027-03');assert.match(extra,/-6,38/);assert.match(extra,/2026-11-17/);assert.doesNotMatch(extra,/NaN|undefined/);
 assert.equal(ctx.strikeExtraSection('2027-12'),'');
});
