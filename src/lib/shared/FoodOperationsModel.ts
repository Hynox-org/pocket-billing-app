// @ts-nocheck
import {uid,cents,day} from '@/lib/shared/model';
export const FOOD_TYPES=['Tea shops','Cafés & coffee shops','Bakeries','Food trucks'];
export const FOOD_STATUS=['Queued','Preparing','Ready','Collected'];
export const foodState=d=>({tickets:[],preorders:[],recipes:[],batches:[],waste:[],menuNotes:{},nextToken:1,...(d.categoryFeatures?.food||{})});
const bad=msg=>{throw new Error(msg)};
const num=(v,label,{integer=false,zero=false}={})=>{if(v===''||v==null)bad('Enter '+label+'.');const n=Number(v);if(!Number.isFinite(n)||n>(integer?100000:10000000)||(zero?n<0:n<=0)||(integer&&!Number.isInteger(n)))bad('Enter a valid '+label+'.');return n};
const label=(v,n,max=120)=>{const s=String(v||'').trim();if(!s||s.length>max)bad('Enter '+n+' (max '+max+' characters).');return s};
const date=(v,n)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)bad('Select '+n+'.');return v};
const product=(d,id)=>d.products?.find(p=>p.id===id)||bad('Select an existing product.');
const ticket=(d,orderId)=>d.orders?.find(o=>o.id===orderId)||bad('Select a saved bill.');
const round=n=>Math.round(n*1000)/1000;
export function availableBatchQty(batch,waste){return round(batch.quantity-waste.filter(x=>x.batchId===batch.id).reduce((a,x)=>a+x.quantity,0))}
export function foodApply(d,action,now=new Date().toISOString(),makeId=uid){
 if(!FOOD_TYPES.includes(d.profile?.type))bad('Food operations are not available in this category.');
 const f=foodState(d),p=action.payload||{},id=makeId();
 let next;
 switch(action.type){
 case 'queue':{
  const o=ticket(d,p.orderId);if((o.items||[]).length===0)bad('This bill has no items.');if(f.tickets.some(t=>t.orderId===o.id))bad('This bill already has a kitchen token.');
  const token=Number.isSafeInteger(f.nextToken)&&f.nextToken>0?f.nextToken:1;
  next={...f,nextToken:token+1,tickets:[...f.tickets,{id,token,orderId:o.id,status:'Queued',createdAt:now,updatedAt:now,note:String(p.note||'').trim().slice(0,200)}]};break;}
 case 'advance':{
  const t=f.tickets.find(x=>x.id===p.id);if(!t)bad('Token not found.');
  const current=FOOD_STATUS.indexOf(t.status);if(current<0||current===FOOD_STATUS.length-1||p.status!==FOOD_STATUS[current+1])bad('Advance the token to its next stage only.');
  next={...f,tickets:f.tickets.map(x=>x.id===p.id?{...x,status:p.status,updatedAt:now}:x)};break;}
 case 'note':{
  const item=product(d,p.productId),modifiers=String(p.modifiers||'').trim().slice(0,300),combo=String(p.combo||'').trim().slice(0,300);
  next={...f,menuNotes:{...f.menuNotes,[item.id]:{modifiers,combo,updatedAt:now}}};break;}
 case 'preorder':{
  if(d.profile.type!=='Bakeries')bad('Preorders are available for bakeries.');
  const item=product(d,p.productId);if(!item.available)bad('Select an available product.');
  const qty=num(p.quantity,'quantity',{integer:true}),due=date(p.due,'pickup date'),customer=label(p.customer,'customer name'),value=item.price*qty;
  if(due<day(now))bad('Pickup date cannot be in the past.');
  const deposit=cents(num(p.depositExpected??0,'expected deposit',{zero:true}));if(deposit>value)bad('Deposit cannot be larger than the catalogue subtotal.');
  next={...f,preorders:[...f.preorders,{id,productId:item.id,name:item.name,customer,quantity:qty,due,estimate:value,depositExpected:deposit,depositReceived:0,depositVerifiedAt:null,status:'Requested',createdAt:now,note:String(p.note||'').trim().slice(0,200)}]};break;}
 case 'deposit':{
  if(d.profile.type!=='Bakeries')bad('Preorders are available for bakeries.');
  const pre=f.preorders.find(x=>x.id===p.id);if(!pre||pre.status==='Cancelled'||pre.status==='Collected')bad('Preorder is not active.');
  if(!p.confirmed)bad('Confirm the actual deposit received manually.');
  const amount=cents(num(p.amount,'deposit amount'));if(pre.depositReceived+amount>pre.estimate)bad('Deposit exceeds the catalogue subtotal.');
  next={...f,preorders:f.preorders.map(x=>x.id===p.id?{...x,depositReceived:x.depositReceived+amount,depositVerifiedAt:now}:x)};break;}
 case 'preorderStatus':{
  const pre=f.preorders.find(x=>x.id===p.id);if(!pre)bad('Preorder not found.');
  const transitions={Requested:['Accepted','Cancelled'],Accepted:['Ready','Cancelled'],Ready:['Collected','Cancelled']};
  if(!transitions[pre.status]?.includes(p.status))bad('Invalid preorder status transition.');
  next={...f,preorders:f.preorders.map(x=>x.id===p.id?{...x,status:p.status,updatedAt:now}:x)};break;}
 case 'recipe':{
  const item=product(d,p.productId),ingredient=label(p.ingredient,'ingredient'),quantity=num(p.quantity,'quantity'),unit=label(p.unit,'unit',30),unitCost=cents(num(p.unitCost,'unit cost',{zero:true})),cost=Math.round(quantity*unitCost);
  next={...f,recipes:[...f.recipes,{id,productId:item.id,ingredient,quantity,unit,unitCost,cost,createdAt:now}]};break;}
 case 'removeRecipe':next={...f,recipes:f.recipes.filter(x=>x.id!==p.id)};break;
 case 'batch':{
  const item=product(d,p.productId),quantity=num(p.quantity,'batch quantity'),produced=date(p.produced,'production date'),expiry=date(p.expiry,'expiry date');
  if(expiry<produced)bad('Expiry cannot precede production.');
  if(produced>day(now))bad('Production date cannot be in the future.');
  const batchCost=cents(num(p.batchCost,'total batch cost',{zero:true}));
  next={...f,batches:[...f.batches,{id,productId:item.id,name:item.name,quantity,produced,expiry,batchCost,createdAt:now}]};break;}
 case 'waste':{
  const batch=f.batches.find(x=>x.id===p.batchId);if(!batch)bad('Select a batch.');
  const quantity=num(p.quantity,'waste quantity'),reason=label(p.reason,'reason');
  if(quantity>availableBatchQty(batch,f.waste))bad('Waste quantity exceeds remaining batch quantity.');
  next={...f,waste:[...f.waste,{id,batchId:batch.id,name:batch.name,quantity,reason,cost:Math.round(batch.batchCost*quantity/batch.quantity),createdAt:now}]};break;}
 default:bad('Unknown food operation.');
 }
 return {...d,categoryFeatures:{...(d.categoryFeatures||{}),food:next}};
}
