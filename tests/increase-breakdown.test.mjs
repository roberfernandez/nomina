import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/month-model-v3.js';
import * as economics from '../src/economics-v2.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const concept=id=>[...m.fixedConcepts,...m.variableConcepts,...m.extraConcepts].find(c=>c.id===id);
const profile={percent:85.81},personal={joined:'2002-03-27',children:[]};
const ctx={period:'2027-01',profile,personal};
const change=(id,params=ctx)=>{const c=concept(id),result=m.calculate(c,params);return m.conceptIncrease2027(c,{...params,result});};
test('fixed amounts retain same contract and payable seniority; differences match shown cents',()=>{
 assert.deepEqual(change('salary'),{before:1274.41,after:1331.75,delta:57.34,partial:false});
 assert.deepEqual(change('fixed-premium'),{before:143.33,after:149.78,delta:6.45,partial:false});
 assert.equal(change('seniority').before,382.34);
 assert.equal(change('seniority',{...ctx,personal:null}).delta,null);
 assert.equal(change('salary',{...ctx,profile:null}).delta,null);
 assert.equal(change('salary',{...ctx,period:'2026-12'}),null);
 assert.equal(change('salary',{...ctx,period:'2028-01'}),null);
});
test('variable comparison uses same hours and precise tariffs without another percentage',()=>{
 const facts={schema:'computo-economic-facts-v1',producer:'computo-aac',version:'1',period:'2027-01',days:[{date:'2027-01-01',metrics:{nightPayableMinutes:{state:'known',value:600,unit:'min'},horaNonaHours:{state:'known',value:2,unit:'h'},plusConveniDays:{state:'known',value:1,unit:'day'}}}]};
 const r=change('night',{...ctx,facts});assert.equal(r.before,28.36);assert.equal(r.after,29.63);assert.equal(r.delta,1.27);assert.equal(r.partial,true);
 assert.deepEqual(change('night',{...ctx,facts,profile:{percent:100}}),r);
 assert.equal(change('nona',{...ctx,facts}).delta,.94);
 assert.equal(change('night',{...ctx,facts:null}).delta,null);
 assert.equal(change('night',{...ctx,facts:{...facts,period:'2026-12',days:[]}}),null);
 for(const id of ['productivity','school','nursery','vacation-premiums','extra-night'])assert.equal(change(id),null);
});
test('official holiday uses per-day actual mode and percent; extra December factor remains',()=>{
 const c=concept('official-holiday'),result={expected:174.75,state:'component',unitsByDate:[{percent:85.81,mode:'PROPORTIONAL'},{percent:100,mode:'E'}]};
 assert.deepEqual(m.conceptIncrease2027(c,{...ctx,result}),{before:167.23,after:174.75,delta:7.52,partial:false});
 const extra=change('extra-salary',{...ctx,period:'2027-12',profile:{percent:100}});
 assert.equal(extra.before,Number((1485.15*1.3333).toFixed(2)));assert.equal(extra.after,Number((1551.98*1.3333).toFixed(2)));
});
test('January breakdown and individual display are informative and bounded by year',async()=>{
 const source=(await readFile(new URL('../src/app-v3.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').split("window.addEventListener('hashchange'")[0];
 const sandbox={...m,...economics,document:{querySelector:()=>({})},localStorage:{getItem:()=>null},location:{hash:'#2027-01'},createProfileSync:()=>()=>{},profileOwner:()=>null,readPersonal:()=>personal,fetch:()=>{},Intl,Date};
 vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const html=sandbox.januaryIncrease('2027-01',{profile},null);
 assert.match(html,/Desglossament per concepte/);assert.match(html,/Salario Base/);assert.match(html,/57,34/);assert.match(html,/Pendent/);assert.match(html,/no se suma de nou/);assert.doesNotMatch(html,/NaN|undefined/);
 assert.equal(sandbox.januaryIncrease('2027-02',{profile},null),'');
 const c=concept('salary'),result=m.calculate(c,ctx);
 assert.match(sandbox.conceptIncreaseMarkup(c,{...ctx,result}),/57,34/);
 assert.equal(sandbox.conceptIncreaseMarkup(c,{...ctx,period:'2026-12',result}),'');
});
