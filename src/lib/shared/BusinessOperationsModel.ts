// @ts-nocheck
import {commercialSections,expenseCategories} from '@/lib/shared/FinanceModel';
import {calculate,day,uid,wholesaleUnit,validateWholesaleQuantity} from '@/lib/shared/model';

export const businessFeatures = data => {
 const b=data.categoryFeatures?.business||{};
 return {quotes:b.quotes||[],suppliers:b.suppliers||[],expenses:b.expenses||[],returns:b.returns||[]};
};
const required=(value,label,limit=180)=>{
 const s=String(value??'').trim();
 if(!s||s.length>limit)throw new Error(label+' is required (maximum '+limit+' characters).');
 return s;
};
const amount=value=>{
 const s=String(value??'').trim();
 if(!/^\d{1,10}(\.\d{1,2})?$/.test(s))throw new Error('Enter a positive amount in INR with at most two decimals.');
 const [whole,dec='']=s.split('.'),n=Number(whole)*100+Number(dec.padEnd(2,'0'));
 if(!Number.isSafeInteger(n)||n<=0||n>1e12)throw new Error('Enter an amount between ₹0.01 and ₹10,000,000,000.');
 return n;
};
const date=(value)=>{
 const s=String(value??'');
 if(!/^\d{4}-\d\d-\d\d$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw new Error('Enter a valid date.');
 return s;
};
export function quoteDetails(data,lines) {
 if(!lines.length||lines.length>100)throw new Error('Select one or more catalog items (maximum 100).');
 const seen=new Set();
 const items=lines.map(line=>{
  const p=data.products.find(p=>p.id===line.productId),qty=Number(line.qty);
  if(!p?.available||seen.has(p.id)||!Number.isSafeInteger(qty)||qty<1||qty>1000000)throw new Error('Use available, unique items and positive whole quantities.');
  if(data.profile.type==='Wholesale businesses'){const check=validateWholesaleQuantity(p,qty);if(!check.ok)throw new Error(check.reason);}
  if(p.tracking&&qty>p.stock)throw new Error('Requested quantity exceeds current stock.');
  if(!Number.isSafeInteger(p.price*qty)||p.price<0)throw new Error('Invalid quote value.');
  seen.add(p.id);
  return {id:p.id,name:p.name,category:p.category,price:p.price,qty,...(data.profile.type==='Wholesale businesses'?{unit:wholesaleUnit(p)}:{})};
 });
 const t=calculate(items,'percent',0,data.profile.taxEnabled,data.profile.taxRate,data.profile.taxMode);
 if(!Number.isSafeInteger(t.total)||t.total>1e12||t.total<0)throw new Error('Quote value is too large or invalid.');
 return {items,...t};
}
export function requestRemaining(data,invoiceId) {
 const invoice=(data.orders||[]).find(o=>o.id===invoiceId&&o.status==='Paid');
 if(!invoice)return 0;
 return Math.max(0,invoice.total-businessFeatures(data).returns.filter(r=>r.invoiceId===invoiceId).reduce((s,r)=>s+r.amount,0));
}
export function pendingReceivables(data) {
 return (data.orders||[]).filter(o=>o.status==='Pending');
}
export function appendBusinessRecord(data,kind,draft) {
 const b=businessFeatures(data);
 if(!Object.hasOwn(b,kind))throw new Error('Invalid operation.');
 if(kind!=='expenses'&&!commercialSections(data.profile.type).includes(kind))throw new Error('This operation is not used in this business category.');
 if(b[kind].length>=5000)throw new Error('Record limit reached.');
 const prefix={quotes:'QT',suppliers:'SUP',expenses:'EXP',returns:'RET'}[kind];
 const createdAt=new Date().toISOString(),id=prefix+'-'+uid(),base={id,createdAt};
 let row,action;
 if(kind==='quotes'){
  if(data.profile.type==='Game centers')throw new Error('Quotes are not used for timed gaming sessions.');
  const customer=required(draft.customer,'Customer'),validUntil=date(draft.validUntil),totals=quoteDetails(data,draft.lines||[]);
  if(validUntil<day(createdAt))throw new Error('Quotation validity cannot end before today.');
  row={...base,customer,validUntil,notes:String(draft.notes||'').trim().slice(0,500),...totals};action='Quotation recorded';
 }else if(kind==='suppliers'){
  const name=required(draft.name,'Supplier name'),contact=required(draft.contact,'Supplier contact');
  if(b.suppliers.some(s=>s.name.toLowerCase()===name.toLowerCase()))throw new Error('Supplier already exists.');
  row={...base,name,contact};action='Supplier recorded';
 }else if(kind==='expenses'){
  const supplierId=String(draft.supplierId||'');
  if(supplierId&&!b.suppliers.some(s=>s.id===supplierId))throw new Error('Select an existing supplier.');
  const occurredOn=date(draft.occurredOn);
  if(occurredOn>day(createdAt))throw new Error('Expense date cannot be in the future.');
  row={...base,supplierId,occurredOn,category:expenseCategories.includes(draft.expenseCategory)?draft.expenseCategory:'Other',amount:amount(draft.amount),description:required(draft.description,'Expense description'),reference:String(draft.reference||'').trim().slice(0,180)};action='Expense documented';
 }else{
  const invoice=(data.orders||[]).find(o=>o.id===draft.invoiceId&&o.status==='Paid');
  if(!invoice)throw new Error('Select an existing paid invoice.');
  const n=amount(draft.amount);
  if(n>requestRemaining(data,invoice.id))throw new Error('Requests exceed the original paid invoice value.');
  row={...base,invoiceId:invoice.id,amount:n,reason:required(draft.reason,'Request reason',500)};action='Return / refund requested (not refunded)';
 }
 return {...data,categoryFeatures:{...data.categoryFeatures,business:{...b,[kind]:[row,...b[kind]]}},audit:[{date:createdAt,action,detail:row.id},...(data.audit||[])]};
}
