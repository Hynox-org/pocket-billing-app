import {calculate} from '../apps/portal/src/shared/model.js';
import {normalizeCountry,countryLabel,validMarketCurrency,MARKET_REGIONS} from '../apps/portal/src/shared/marketPlans.js';
export class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
export const fail=(status,message)=>{throw new HttpError(status,message)};
export const string=(v,limit=160)=>String(v??'').trim().slice(0,limit);
export const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id);
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function array(v,limit,label){if(!Array.isArray(v)||v.length>limit)fail(400,'Invalid '+label);return v}
const unique=(rows,id='id')=>new Set(rows.map(r=>r?.[id])).size===rows.length;
// Bound category operations to their permitted workspace namespaces.
export function categoryFeaturesInput(input,type,orders=[]){
 const allow=['business',...(type==='Restaurants'?['restaurant']:[]),...(['Retail shops','Grocery stores','Boutiques & clothing','Electronics & mobile','Wholesale businesses'].includes(type)?['inventory']:[]),...(['Tea shops','Cafés & coffee shops','Bakeries','Food trucks'].includes(type)?['food']:[]),...(['Salons & beauty','Small service businesses'].includes(type)?['services']:[]),...(type==='Game centers'?['gaming']:[])];
 const obj=input??{};if(!plain(obj)||Object.keys(obj).some(k=>!allow.includes(k)))fail(400,'Invalid category operations namespace.');
 if(JSON.stringify(obj).length>2500000)fail(400,'Category data limit reached.');
 function visit(v,depth=0){if(depth>12)fail(400,'Category data is too deeply nested.');if(v===null||typeof v==='boolean')return;if(typeof v==='number'){if(!Number.isFinite(v)||Math.abs(v)>1e15)fail(400,'Invalid category numeric value.');return}if(typeof v==='string'){if(v.length>4000)fail(400,'Category field too long.');return}if(Array.isArray(v)){if(v.length>20000)fail(400,'Too many category records.');for(const a of v)visit(a,depth+1);return}if(!plain(v))fail(400,'Invalid category record.');for(const [key,value] of Object.entries(v)){if(key.length>160||['__proto__','prototype','constructor'].includes(key))fail(400,'Invalid category field.');visit(value,depth+1)}}
 for(const value of Object.values(obj)){if(!plain(value))fail(400,'Invalid category operations.');visit(value)}
 const b=obj.business;if(b){
  const q=array(b.quotes||[],5000,'quotes'),sup=array(b.suppliers||[],5000,'suppliers'),exp=array(b.expenses||[],5000,'expenses'),ret=array(b.returns||[],5000,'return requests');
  for(const list of [q,sup,exp,ret])if(!unique(list)||list.some(x=>!plain(x)||!validId(x.id)))fail(400,'Invalid business record identifier.');
  if(exp.some(x=>!int(x.amount,1,1e12)||(x.supplierId&&!sup.some(s=>s.id===x.supplierId))))fail(400,'Invalid expense amount or supplier.');
  const sums=new Map();for(const x of ret){const o=orders.find(o=>o.id===x.invoiceId&&o.status==='Paid');if(!o||!int(x.amount,1,1e12))fail(400,'Return requests require a paid invoice and valid amount.');const total=(sums.get(o.id)||0)+x.amount;if(total>o.total)fail(400,'Return requests exceed original paid invoice.');sums.set(o.id,total)}
  for(const x of q){if(!Array.isArray(x.items)||!x.items.length||x.items.length>1000||x.items.some(i=>!validId(i.id)||!int(i.price,0,1e12)||!int(i.qty,1,1000000))||!int(x.total,0,1e12))fail(400,'Invalid quotation');const calc=calculate(x.items,'flat',(x.discount||0)/100,Number(x.rate)>0,x.rate,x.taxMode);if(calc.total!==x.total||calc.subtotal!==x.subtotal||calc.tax!==x.tax)fail(400,'Quotation amounts do not reconcile.')}
 }
 return obj;
}
export function validateWorkspace(input,vendor){
 if(!plain(input)||!plain(input.profile))fail(400,'Invalid workspace');
 const profile={...input.profile,type:vendor.type,name:string(input.profile.name,100),country:countryLabel(vendor.country),countryCode:vendor.country||'IN',currency:'INR'};
 if(!profile.name)fail(400,'Business name is required');
 const qr=profile.upiQRImage;if(qr&&!(typeof qr==='string'&&qr.length<=730000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(qr)))fail(400,'Invalid QR image');
 const products=array(input.products,10000,'catalog'),orders=array(input.orders,50000,'orders'),categories=array(input.categories,1000,'categories'),sessions=array(input.sessions||[],20000,'sessions'),rewards=array(input.rewards||[],1000,'rewards'),audit=array(input.audit||[],100000,'audit'),tickets=array(input.supportTickets||[],10000,'support tickets');
 if(!unique(products)||products.some(p=>!plain(p)||!validId(p.id)||!string(p.name,120)||!int(p.price,0,1e12)||!int(p.stock,0,100000000))||categories.some(c=>typeof c!=='string'||c.length>100))fail(400,'Invalid catalog product or quantity');
 if(!unique(orders)||orders.some(o=>!plain(o)||!validId(o.id)||!['Paid','Pending'].includes(o.status)||!['Cash','Card','UPI / QR','Pay Later'].includes(o.method)||!Array.isArray(o.items)||!o.items.length||o.items.length>1000||!int(o.subtotal)||!int(o.discount)||!int(o.taxable)||!int(o.tax)||!int(o.total)))fail(400,'Invalid order record');
 for(const o of orders){
  if(o.items.some(i=>!plain(i)||!validId(i.id)||!int(i.price,0,1e12)||!int(i.qty,1,1000000)||!int(i.qty*i.price)))fail(400,'Invalid bill item or quantity');
  if(o.discount>o.subtotal)fail(400,'Invalid discount');
  const result=calculate(o.items,'flat',o.discount/100,Number(o.rate)>0,o.rate,o.taxMode);
  if(result.total!==o.total||result.tax!==o.tax||result.taxable!==o.taxable||result.subtotal!==o.subtotal)fail(400,'Bill amounts do not reconcile');
 }
 // Paid orders must not be silently modified or removed. Pending orders may transition to Paid.
 const oldOrders=vendor.data.orders||[],indexed=new Map(orders.map(o=>[o.id,o]));
 for(const old of oldOrders){const next=indexed.get(old.id);if(!next)fail(409,'Existing bills cannot be deleted');if(old.status==='Paid'&&JSON.stringify(old)!==JSON.stringify(next))fail(409,'Paid invoices cannot be changed');}
 if(!int(input.counter,1,1000000000)||input.counter<(vendor.data.counter||1))fail(400,'Invalid invoice counter');
 if(!unique(sessions)||sessions.some(s=>!plain(s)||!validId(s.id)))fail(400,'Invalid session');
 if(!unique(rewards)||rewards.some(r=>!plain(r)||!validId(r.id)))fail(400,'Invalid reward');
 if(!unique(tickets)||tickets.some(t=>!plain(t)||!validId(t.id)))fail(400,'Invalid support ticket');
 const tables=vendor.type==='Restaurants'?array(input.tables||[],500,'restaurant tables'):[];
 if(!unique(tables)||tables.some(t=>!plain(t)||!validId(t.id)||!string(t.name,60)||!Array.isArray(t.items)||t.items.length>1000||t.items.some(i=>!plain(i)||!validId(i.id)||!int(i.price,0,1e12)||!int(i.qty,1,1000000))))fail(400,'Invalid table order');
 const tableIds=new Set(tables.map(t=>t.id));if(orders.some(o=>o.tableId&&(!tableIds.has(o.tableId)||vendor.type!=='Restaurants')))fail(400,'Invalid table bill');
 if(new Set(orders.filter(o=>o.tableId&&o.status==='Pending').map(o=>o.tableId)).size!==orders.filter(o=>o.tableId&&o.status==='Pending').length)fail(409,'Only one pending bill per table');
 const kitchenTickets=vendor.type==='Restaurants'?array(input.kitchenTickets||[],20000,'kitchen tickets'):[];
 if(!unique(kitchenTickets)||kitchenTickets.some(t=>!plain(t)||!validId(t.id)||!tableIds.has(t.tableId)||!['New','Preparing','Ready','Delivered'].includes(t.status)||!Array.isArray(t.items)||t.items.some(i=>!validId(i.id)||!int(i.qty,1,1000000))))fail(400,'Invalid kitchen ticket');
 const oldTickets=new Map((vendor.data.supportTickets||[]).map(t=>[t.id,t]));
 const supportTickets=tickets.map(t=>{const old=oldTickets.get(t.id);if(old)return old;const issue=string(t.issue,3000);if(!issue)fail(400,'Support issue required');return {id:t.id,subject:string(t.subject,100)||'Support request',issue,createdAt:new Date().toISOString(),status:'Open',replies:[]}});
 for(const t of oldTickets.values())if(!supportTickets.some(x=>x.id===t.id))supportTickets.push(t);
 // Only workspace fields are mutable here. Never accept role, vendor id or subscription metadata from a vendor.
 const vp=plain(input.voicePrefs)?input.voicePrefs:vendor.data.voicePrefs||{};
 const voicePrefs={language:['en-IN','ta-IN','en-US'].includes(vp.language)?vp.language:'en-IN',style:['natural','clear','bright'].includes(vp.style)?vp.style:'natural',speed:Number.isFinite(Number(vp.speed))?Math.max(0.85,Math.min(1.4,Number(vp.speed))):1.15,voiceURI:string(vp.voiceURI,200)};
 return {profile,products,categories,orders,sessions,tables,kitchenTickets,rewards,audit,counter:input.counter,supportTickets,categoryFeatures:categoryFeaturesInput(input.categoryFeatures,vendor.type,orders),voicePrefs};
}
export function countryInput(value){try{return normalizeCountry(value)}catch(e){fail(400,e.message)}}
export function plansInput(list){
 const rows=array(list,100,'category plans');
 const seen=new Set();
 return rows.map(p=>{
  if(!plain(p))fail(400,'Invalid category plan');
  const name=string(p.name,80);if(!name||seen.has(name.toLowerCase())||(!int(p.fee,0,1e10)&&p.fee!==null))fail(400,'Invalid or duplicate category plan');seen.add(name.toLowerCase());
  const trialDays=p.trialDays??15;if(!int(trialDays,0,365))fail(400,'Invalid trial days');
  if(p.currency!==undefined&&p.currency!=='INR')fail(400,'Base plan uses INR. Set other currencies in country plans.');
  const markets={};if(p.markets!==undefined){
   if(!plain(p.markets)||Object.keys(p.markets).length>249)fail(400,'Invalid country plans');
   for(const [key,entry] of Object.entries(p.markets)){
    const code=countryInput(key);
    if(code!==key||code==='IN'||!plain(entry)||!validMarketCurrency(entry.currency)||(!int(entry.fee,0,1e10)&&entry.fee!==null)||entry.trialDays!==undefined&&entry.trialDays!==15||entry.enabled!==undefined&&typeof entry.enabled!=='boolean')fail(400,'Invalid country price, currency or trial.');
    markets[code]={currency:entry.currency,fee:entry.fee,trialDays:15,enabled:entry.enabled!==false};
   }
  }
  const regions={};if(p.regions!==undefined){
   if(!plain(p.regions)||Object.keys(p.regions).length>MARKET_REGIONS.length)fail(400,'Invalid regional plans');
   for(const [key,entry] of Object.entries(p.regions)){
    const region=MARKET_REGIONS.find(r=>r.code===key);
    if(!region||!plain(entry)||!validMarketCurrency(entry.currency)||key==='EUROPE'&&entry.currency!=='EUR'||(!int(entry.fee,0,1e10)&&entry.fee!==null)||entry.trialDays!==undefined&&entry.trialDays!==15||entry.enabled!==undefined&&typeof entry.enabled!=='boolean')fail(400,'Invalid regional price, currency or trial.');
    regions[key]={currency:entry.currency,fee:entry.fee,trialDays:15,enabled:entry.enabled!==false};
   }
  }
  return {name,fee:p.fee,enabled:p.enabled!==false,trialDays,note:string(p.note,500),updatedAt:new Date().toISOString(),markets,regions};
 });
}
export function metaInput(v,previous){
 const country=countryInput(previous.country);
 if(v.country!==undefined&&countryInput(v.country)!==country)fail(409,'Vendor country cannot be changed after account creation.');
 const status=['Trial','Active','Inactive'].includes(v.accountStatus)?v.accountStatus:previous.accountStatus||'Trial';
 const trialEnd=country==='IN'?Number(v.trialEnd):previous.trialEnd;if(!Number.isSafeInteger(trialEnd)||trialEnd<0||trialEnd>Date.now()+400*86400000)fail(400,'Invalid trial expiry');
 const prior=previous.monthlyAdmin||{},submitted=v.monthlyAdmin||{},monthly={};
 if(!plain(submitted))fail(400,'Invalid monthly records');
 for(const [month,entry] of Object.entries(submitted)){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!plain(entry)||entry.fee!==null&&!int(entry.fee,0,1e12)||entry.costs!==null&&entry.costs!==undefined&&!int(entry.costs,0,1e12))fail(400,'Invalid monthly record');
  const historical=prior[month],issued=historical?.fee!==undefined&&historical?.fee!==null;
  const currency=issued?historical.currencyAtIssue||historical.currency||'INR':entry.currencyAtIssue||entry.currency||(country==='IN'?'INR':null);
  if(currency!==null&&!validMarketCurrency(currency)||entry.fee!==null&&!currency)fail(400,'Specify the monthly fee currency.');
  if(issued&&(entry.fee!==historical.fee||entry.currencyAtIssue!==undefined&&entry.currencyAtIssue!==currency))fail(409,'Issued monthly fee amount and currency cannot be changed.');
  monthly[month]={fee:entry.fee,paymentStatus:['Pending','Received','Failed','Waived'].includes(entry.paymentStatus)?entry.paymentStatus:'Pending',reason:string(entry.reason,300),costs:entry.costs??null,categoryAtIssue:issued?historical.categoryAtIssue||previous.type:previous.type,currencyAtIssue:currency,countryAtIssue:issued?historical.countryAtIssue||'IN':country};
 }
 for(const [month,entry] of Object.entries(prior))if(!(month in monthly))monthly[month]=entry;
 return {country,referralAffiliateId:previous.referralAffiliateId||null,referralCode:previous.referralCode||null,trialEnd,archived:v.archived===true,accountStatus:status,monthlyAdmin:monthly};
}
