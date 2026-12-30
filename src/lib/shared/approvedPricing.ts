// @ts-nocheck
// Owner-approved launch pricing, 29 December 2026. Currency minor units; all prices exclude tax.
export const PRICING_VERSION=20;
export const APPROVED_CATEGORIES=["Retail shops", "Grocery stores", "Tea shops", "Cafés & coffee shops", "Restaurants", "Bakeries", "Food trucks", "Salons & beauty", "Boutiques & clothing", "Electronics & mobile", "Wholesale businesses", "Small service businesses", "Game centers"];
export const PRICE_MATRIX={"US": ["USD", [14.99, 19.99, 9.99, 19.99, 29.99, 14.99, 12.99, 14.99, 14.99, 19.99, 24.99, 14.99, 19.99], 4.99], "CA": ["CAD", [19.99, 24.99, 12.99, 24.99, 39.99, 19.99, 16.99, 19.99, 19.99, 24.99, 29.99, 19.99, 24.99], 5.99], "GB": ["GBP", [11.99, 14.99, 7.99, 14.99, 24.99, 11.99, 9.99, 11.99, 11.99, 14.99, 19.99, 11.99, 14.99], 3.99], "EUROPE": ["EUR", [14.99, 19.99, 9.99, 19.99, 29.99, 14.99, 12.99, 14.99, 14.99, 19.99, 24.99, 14.99, 19.99], 4.99], "AE": ["AED", [49, 59, 29, 59, 99, 49, 39, 49, 49, 59, 79, 49, 59], 15], "SA": ["SAR", [49, 59, 29, 59, 99, 49, 39, 49, 49, 59, 79, 49, 59], 15], "SG": ["SGD", [19.9, 24.9, 12.9, 24.9, 39.9, 19.9, 15.9, 19.9, 19.9, 24.9, 29.9, 19.9, 24.9], 5.9], "MY": ["MYR", [29, 39, 19, 39, 59, 29, 25, 29, 29, 39, 49, 29, 39], 10], "QA": ["QAR", [39, 49, 25, 49, 79, 39, 29, 39, 39, 49, 59, 39, 49], 15], "KW": ["KWD", [4.5, 5.5, 2.5, 5.5, 8.5, 4.5, 3.5, 4.5, 4.5, 5.5, 6.5, 4.5, 5.5], 1.5], "OM": ["OMR", [4.5, 5.5, 2.5, 5.5, 8.5, 4.5, 3.5, 4.5, 4.5, 5.5, 6.5, 4.5, 5.5], 1.5], "BH": ["BHD", [4.5, 5.5, 2.5, 5.5, 8.5, 4.5, 3.5, 4.5, 4.5, 5.5, 6.5, 4.5, 5.5], 1.5], "BT": ["BTN", [499, 699, 299, 699, 999, 499, 399, 499, 499, 699, 799, 499, 699], 150], "IN": ["INR", [399, 499, 249, 499, 799, 399, 349, 399, 399, 499, 599, 399, 499], 150]};
const euroCountries=new Set('AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA'.split(' '));
export const pricingKey=country=>euroCountries.has(country)?'EUROPE':country;
export function digits(currency){return new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits}
export function minor(value,currency){return Math.round(value*10**digits(currency))}
export function approvedPrice(category,country='IN'){
 const index=APPROVED_CATEGORIES.indexOf(category),key=pricingKey(country),row=PRICE_MATRIX[key];
 if(!row||index<0)return null;
 return {currency:row[0],fee:minor(row[1][index],row[0]),seatFee:category==='Restaurants'?minor(row[2],row[0]):0,trialDays:15,enabled:true};
}
export function approvedPlans(existing=[]){
 const result=APPROVED_CATEGORIES.map(name=>{
  const old=existing.find(p=>p.name===name)||{},markets={...old.markets},regions={...old.regions};
  for(const key of Object.keys(PRICE_MATRIX)){
   if(key==='IN')continue;
   const row=approvedPrice(name,key);
   if(key==='EUROPE')regions.EUROPE=row;else markets[key]=row;
  }
  return {...old,name,fee:approvedPrice(name,'IN').fee,enabled:old.enabled!==false,trialDays:old.trialDays??15,note:old.note||'',markets,regions};
 });
 return [...result,...existing.filter(p=>!APPROVED_CATEGORIES.includes(p.name))];
}
export function taxLabel(country){return country==='IN'?'+ 18% GST':'+ applicable local taxes'}
export function quote(plan,staffCount=0,chefCount=0){
 const count=Math.max(0,Math.trunc(staffCount))+Math.max(0,Math.trunc(chefCount));
 const seats=plan.name==='Restaurants'?count:0;
 const approved=approvedPrice(plan.name,plan.country),seatFee=plan.name==='Restaurants'&&approved?.currency===plan.currency?approved.seatFee:0;
 const base=plan.fee,addOns=seats*seatFee,subtotal=Number.isSafeInteger(base)?base+addOns:null;
 // Indian GST indicative pending CA classification. Other jurisdictional taxes require applicable tax determination.
 const tax=plan.country==='IN'&&subtotal!==null?Math.round(subtotal*.18):null;
 return {base,seatFee,staffCount,chefCount,seats,addOns,subtotal,tax,total:tax===null?null:subtotal+tax,currency:plan.currency,taxLabel:taxLabel(plan.country)};
}
export function formatPrice(amount,currency){return amount==null||!currency?'Price on request':new Intl.NumberFormat('en',{style:'currency',currency,currencyDisplay:'code'}).format(amount/10**digits(currency))}
