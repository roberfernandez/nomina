// Calculation rates and printed prices are separate. Never round a rate to
// cents before multiplying it by Còmput's already resolved payable hours.
const periodOK=p=>typeof p==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(p);
export const INCREASE_2027=1.045;
export const INCREASE_SOURCE='InfoCIM 22/12/2026 · increment del 4,5 % des de gener; imports calculats pendents de taula definitiva i contrast SAP.';
export const increase2027=(value,decimals=2)=>Math.round((value*INCREASE_2027+Number.EPSILON)*10**decimals)/10**decimals;
const reconstructed2026=Object.freeze({
 rate:2.8358,printedRate:2.84,rateDecimals:4,rateStatus:'reconstructed',
 source:'Contrast amb nòmina · tarifa de càlcul reconstruïda de 2026',
 message:'Tarifa de càlcul: 2,8358 €/h; preu imprès: 2,84 €/h. Es conserven els quatre decimals en multiplicar les hores abonables de Còmput i l’import es mostra en cèntims al final. Valor reconstruït del contrast amb nòmina, revisable amb altres rebuts; no és una tarifa interna publicada per TMB.'
});
export function nightRateFor(period,{revalued=false}={}){
 if(!periodOK(period))return null;
 const year=+period.slice(0,4),month=+period.slice(5);
 // Preserve the existing historical/revaluation windows. The reconstructed
 // precision must not silently spread to a different year or printed price.
 if(year===2025&&revalued)return {rate:month<=5?2.46:2.56,rateStatus:'printed'};
 if(year===2027)return {rate:increase2027(reconstructed2026.rate,4),printedRate:increase2027(reconstructed2026.rate),rateDecimals:4,rateStatus:'projected',source:INCREASE_SOURCE,message:'Tarifa de càlcul prevista: 2,9634 €/h (+4,5 % sobre 2,8358 €/h reconstruïts); preu imprès orientatiu 2,96 €/h. No és una tarifa oficial publicada.'};
 if(year!==2026)return null;
 if(month<=3&&!revalued)return {rate:2.79,printedRate:2.79,rateDecimals:2,rateStatus:'printed',source:'Contrast documental 2026',message:'Estimació amb la tarifa impresa disponible de 2,79 €/h; no s’hi extrapola la precisió reconstruïda de la tarifa posterior.'};
 return {...reconstructed2026};
}
// Monetary totals use euros(); a unit price must expose its calculation digits.
export const rateEuros=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:4}).format(n);
