// @ts-nocheck
import {COUNTRIES} from '@/lib/shared/countryPhone';
import {quote as subscriptionQuote} from '@/lib/shared/approvedPricing';
import {categoryList,vendorStatus,vendorMonth} from '@/lib/shared/model';

// ISO 3166-1 alpha-2 (country/territory), not broad marketing regions.
// Country-specific prices are saved as currency minor units, never FX-converted.
const ISO_CODES='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const ISO=new Set(ISO_CODES);
const countryNames=new Map(COUNTRIES.map(c=>[c.iso2,c.name]));
const currencies=new Set(Intl.supportedValuesOf('currency'));
const defaults={IN:'INR',US:'USD',GB:'GBP',CA:'CAD',AU:'AUD',NZ:'NZD',AE:'AED',SA:'SAR',QA:'QAR',OM:'OMR',BH:'BHD',KW:'KWD',SG:'SGD',MY:'MYR',JP:'JPY',CN:'CNY',HK:'HKD',BD:'BDT',LK:'LKR',BT:'BTN',NP:'NPR',PK:'PKR',ID:'IDR',TH:'THB',VN:'VND',PH:'PHP',KR:'KRW',CH:'CHF',NO:'NOK',SE:'SEK',DK:'DKK',PL:'PLN',CZ:'CZK',HU:'HUF',RO:'RON',TR:'TRY',EG:'EGP',JO:'JOD',ZA:'ZAR',BR:'BRL',MX:'MXN',NG:'NGN',KE:'KES',IL:'ILS',IS:'ISK',UA:'UAH'};
for(const c of 'AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA'.split(' '))defaults[c]='EUR';
export function normalizeCountry(value='IN'){
 if(value===undefined||value===null||value==='')return 'IN';
 const s=String(value).trim().toUpperCase();
 if(s==='INDIA')return 'IN';
 if(!ISO.has(s))throw new Error('Choose a valid ISO country code.');
 return s;
}
export const countryLabel=value=>{const code=normalizeCountry(value);return countryNames.get(code)||code};
export const MARKET_COUNTRIES=Object.freeze(['IN','US','GB','AE','SA','QA','OM','KW','BH','SG','MY',...ISO_CODES.filter(c=>!['IN','US','GB','AE','SA','QA','OM','KW','BH','SG','MY'].includes(c))].map(code=>({code,name:countryLabel(code),currency:defaults[code]||null})));
export const marketCurrency=value=>defaults[normalizeCountry(value)]||null;
const groups={EUROPE:new Set('AD AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MC ME MT NL NO PL PT RO SK SI ES SE SM VA'.split(' ')),GCC:new Set('AE BH KW OM QA SA'.split(' ')),ARAB:new Set('DZ BH KM DJ EG IQ JO KW LB LY MR MA OM PS QA SA SO SD SY TN AE YE'.split(' '))};
export const MARKET_REGIONS=Object.freeze([{code:'EUROPE',name:'Europe (EU / EEA, excluding UK)',currency:'EUR'},{code:'GCC',name:'Gulf Cooperation Council (GCC)',currency:null},{code:'ARAB',name:'Arab countries',currency:null}]);
export const countryRegions=value=>Object.keys(groups).filter(key=>groups[key].has(normalizeCountry(value)));
export function validMarketCurrency(value){return typeof value==='string'&&currencies.has(value);}
export function currencyMinorDigits(currency){if(!validMarketCurrency(currency))throw new Error('Choose a valid ISO currency.');return new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits}
export function marketMoney(minor,currency){
 if(minor===null||minor===undefined||!Number.isSafeInteger(minor)||!validMarketCurrency(currency))return 'Not configured';
 return new Intl.NumberFormat('en-IN',{style:'currency',currency,currencyDisplay:'code'}).format(minor/10**currencyMinorDigits(currency));
}
export function resolveMarketCategories(categoryPlans,country='IN'){
 const code=normalizeCountry(country);
 return categoryList({categoryPlans}).map(base=>{
  const saved=(categoryPlans||[]).find(p=>p.name===base.name),countryOverride=code==='IN'?undefined:saved?.markets?.[code];
  const region=code==='IN'||countryOverride?null:countryRegions(code).find(key=>saved?.regions?.[key]&&(key!=='EUROPE'||marketCurrency(code)==='EUR'))||null;
  const override=countryOverride||(region?saved.regions[region]:null);
  return {...base,country:code,currency:code==='IN'?'INR':override?.currency||marketCurrency(code),fee:code==='IN'?base.fee:override?.fee??null,trialDays:code==='IN'?base.trialDays:15,enabled:base.enabled&&override?.enabled!==false,marketConfigured:code==='IN'?base.fee!==null:!!override,pricingScope:code==='IN'?'IN':countryOverride?code:region};
 });
}
export function resolveMarketPlan(categoryPlans,type,country='IN'){
 return resolveMarketCategories(categoryPlans,country).find(p=>p.name===type)||{name:type,country:normalizeCountry(country),currency:marketCurrency(country),fee:null,trialDays:15,enabled:false,marketConfigured:false};
}
// Old amounts were INR. Never infer an old amount's currency from a new price.
export function marketVendorMonth(v,month){
 const record=vendorMonth(v,month),entry=v.monthlyAdmin?.[month]||{};
 return {...record,currency:entry.currencyAtIssue||entry.currency||'INR',countryAtIssue:entry.countryAtIssue||'IN',categoryAtIssue:entry.categoryAtIssue||v.type};
}
export function prepareMarketMonthlyFees(reg,month){
 let added=0;
 const vendors=reg.vendors.map(v=>{
  const country=normalizeCountry(v.country),plan=resolveMarketPlan(reg.categoryPlans,v.type,country),old=v.monthlyAdmin?.[month];
  if(vendorStatus(v)!=='Active'||!plan.enabled||plan.fee===null||!plan.currency||old?.fee!==null&&old?.fee!==undefined)return v;
  added++;
  return {...v,monthlyAdmin:{...(v.monthlyAdmin||{}),[month]:{...old,fee:subscriptionQuote(plan,v.staffCount||0,v.chefCount||0).subtotal,currencyAtIssue:plan.currency,countryAtIssue:country,paymentStatus:'Pending',reason:'',costs:old?.costs??null,categoryAtIssue:v.type}}};
 });
 return {registry:{...reg,vendors},added};
}
