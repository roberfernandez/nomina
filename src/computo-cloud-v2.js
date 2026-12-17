import {readAvailableComputo} from './economics-v2.js';
const SESSION='sb-hhenkvendzengggrgook-auth-token';
const URL='https://hhenkvendzengggrgook.supabase.co';
const KEY='sb_publishable_QSPDTmh3fd0FH-VvAjH5KQ_Rfvzr2x_';
const valid=p=>typeof p==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(p);
const pending=reason=>({state:'pending',facts:null,profile:null,reason});

// Read-only range loading: one authenticated yearly export per year, rather
// than downloading that same personal export twelve times for an extra.
// No persistent cache; the caller's existing account-scoped view owns results.
export async function loadPayrollPeriods(periods,storage=localStorage,request=fetch){
 if(!Array.isArray(periods)||periods.length>13||periods.some(p=>!valid(p)))throw Error('Períodes no vàlids');
 const unique=[...new Set(periods)],empty=reason=>Object.fromEntries(unique.map(p=>[p,pending(reason)]));
 if(!unique.length)return {};
 try{
  const session=JSON.parse(storage.getItem(SESSION)||'null');
  if(!session?.access_token||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now())return empty('Identifícate en TMB Agent para consultar tus hechos de Cómputo.');
  const options={headers:{apikey:KEY,Authorization:`Bearer ${session.access_token}`},cache:'no-store',signal:AbortSignal.timeout(15000)};
  const userResponse=await request(`${URL}/auth/v1/user`,options);
  if(!userResponse.ok)throw Error();
  const user=await userResponse.json();if(typeof user.id!=='string')throw Error();
  const access=await request(`${URL}/rest/v1/solicitudes_acceso?${new URLSearchParams({select:'estado',user_id:`eq.${user.id}`})}`,options);
  if(!access.ok)throw Error();
  const states=await access.json();
  if(!Array.isArray(states)||!states.some(r=>r.estado==='aprobado'))return empty('Acceso personal pendiente de autorización.');
  const years=[...new Set(unique.map(p=>p.slice(0,4)))],byYear=new Map();
  await Promise.all(years.map(async year=>{
   try{
    const key=`metro-payroll-facts-v1-${year}`;
    const response=await request(`${URL}/rest/v1/computo_sync?${new URLSearchParams({select:'payload,updated_at',user_id:`eq.${user.id}`,storage_key:`eq.${key}`})}`,options);
    if(!response.ok)throw Error();
    const rows=await response.json();if(!Array.isArray(rows)||rows.length>1)throw Error();
    if(rows.length&&!rows[0].payload?.__deleted)byYear.set(year,rows[0]);
   }catch{/* This year stays pending; never substitute a different year. */}
  }));
  const latest=JSON.parse(storage.getItem(SESSION)||'null');
  if(latest?.access_token!==session.access_token)throw Error();
  return Object.fromEntries(unique.map(period=>{
   const row=byYear.get(period.slice(0,4)),key=`metro-payroll-facts-v1-${period.slice(0,4)}`;
   if(!row)return [period,pending('Abre Cómputo y sincroniza el calendario para disponer de hechos resueltos.')];
   return [period,{...readAvailableComputo({getItem:k=>k===key?JSON.stringify(row.payload):null},period),syncedAt:row.updated_at}];
  }));
 }catch{return empty('Hechos no disponibles: no se ha podido validar la sesión o consultar la sincronización.');}
}
export async function loadPayrollFacts(period,storage=localStorage,request=fetch){
 if(!valid(period))return pending('Hechos no disponibles: período no válido.');
 return (await loadPayrollPeriods([period],storage,request))[period];
}
