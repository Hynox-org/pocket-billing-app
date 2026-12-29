import {normalizePhone} from '../apps/portal/src/shared/countryPhone.js';
import {randomUUID,randomBytes} from 'node:crypto';
import {db,getVendor,json} from './db.mjs';
import {hashPassword,addUser} from './auth.mjs';
import {fail,string,validateWorkspace} from './validation.mjs';
import {vendorStatus,prepareTableBill,completePendingTableBill,tablePending} from '../apps/portal/src/shared/model.js';
export const staffRoles=['waiter','chef'];
export function restaurantFor(u){const v=getVendor(u.vendor_id);if(!v||v.archived||v.type!=='Restaurants')fail(403,'Restaurant access required.');return v}
const active=v=>{if(!['Active','Trial'].includes(vendorStatus(v)))fail(403,'Restaurant account is inactive.');};
export function staffList(v){return db.prepare("SELECT id,login,display_name AS name,staff_role AS role,staff_active AS active,must_change AS mustChange FROM users WHERE vendor_id=? AND staff_role IS NOT NULL ORDER BY created_at").all(v.id)}
export async function createRestaurantStaff(v,b){active(v);const name=string(b.name,80),role=b.role;if(!name||!staffRoles.includes(role))fail(400,'Enter staff name and choose waiter or chef.');
 if(staffList(v).filter(s=>s.active).length>=100)fail(400,'Active staff limit reached.');
 const login='PB-'+randomBytes(7).toString('hex').toUpperCase(),password=randomBytes(12).toString('base64url'),passwordHash=await hashPassword(password);
 const id=addUser({login,displayName:name,vendorId:v.id,passwordHash,temporary:true});db.prepare('UPDATE users SET staff_role=? WHERE id=?').run(role,id);db.prepare('UPDATE vendors SET revision=revision+1 WHERE id=?').run(v.id);
 return {id,login,name,role,password,link:'/staff/login'};
}
export function disableStaff(v,id){const r=db.prepare("UPDATE users SET staff_active=0 WHERE vendor_id=? AND id=? AND staff_role IS NOT NULL").run(v.id,id);if(!r.changes)fail(404,'Staff account not found');db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);db.prepare('UPDATE vendors SET revision=revision+1 WHERE id=?').run(v.id)}
const kitchenItems=(items,details)=>items.map(({id,name,qty,lastStaff})=>({id,name,qty,...(lastStaff?{lastStaff}:{}),...(details?.lineNotes?.[id]?{note:details.lineNotes[id].note||'',modifiers:details.lineNotes[id].modifiers||[]}: {})}));
export function syncKitchen(data,tableId,items,actor){
 const table=data.tables.find(t=>t.id===tableId),tickets=data.kitchenTickets||[],cycle=table.cycleId||randomUUID(),sent=table.kitchenSent||{};
 const lines=items.map(i=>({...i,qty:Math.max(0,i.qty-(sent[i.id]||0))})).filter(i=>i.qty>0);
 const current=tickets.find(t=>t.tableId===tableId&&t.cycleId===cycle&&t.status==='New'),details=data.categoryFeatures?.restaurant?.tableDetails?.[tableId];
 const next={...data,tables:data.tables.map(t=>t.id===tableId?{...t,cycleId:cycle}:t)};
 if(current)return {...next,kitchenTickets:lines.length?tickets.map(t=>t.id===current.id?{...t,items:kitchenItems(lines,details),allergies:details?.allergies||'',staffHandlers:table.staffHandlers||[actor],updatedAt:new Date().toISOString()}:t):tickets.filter(t=>t.id!==current.id)};
 if(!lines.length)return next;
 return {...next,kitchenTickets:[...tickets,{id:randomUUID(),tableId,cycleId:cycle,tableName:table.name,items:kitchenItems(lines,details),allergies:details?.allergies||'',status:'New',staff:actor,staffHandlers:table.staffHandlers||[actor],createdAt:new Date().toISOString()}]};
}
export function syncOwnerKitchen(data,v,actor){
 if(v.type!=='Restaurants')return data;
 const old=v.data.tables||[],before=new Map(old.map(t=>[t.id,t]));
 data={...data,kitchenTickets:v.data.kitchenTickets||[],tables:data.tables.map(t=>{const prev=before.get(t.id);
  return {...t,cycleId:prev?.cycleId||null,kitchenSent:prev?.kitchenSent||{}};
 })};
 for(const t of data.tables){
  const prev=before.get(t.id),changed=json(t.items)!==json(prev?.items||[]);
  if(!changed){const nowDetails=data.categoryFeatures?.restaurant?.tableDetails?.[t.id],oldDetails=v.data.categoryFeatures?.restaurant?.tableDetails?.[t.id];if(t.items.length&&json(nowDetails)!==json(oldDetails)&&data.kitchenTickets.some(k=>k.tableId===t.id&&k.cycleId===t.cycleId&&k.status==='New'))data=syncKitchen(data,t.id,t.items,actor);continue}
  if(tablePending(data,t.id)&&!t.items.length){data={...data,tables:data.tables.map(x=>x.id===t.id?{...x,cycleId:null,kitchenSent:{}}:x)};continue}
  if(t.items.some(i=>i.qty<(t.kitchenSent[i.id]||0))||Object.keys(t.kitchenSent).some(id=>(t.items.find(i=>i.id===id)?.qty||0)<t.kitchenSent[id]))fail(409,'Items already sent to kitchen cannot be removed.');
  data=syncKitchen(data,t.id,t.items,actor);
 }
 return data;
}
export function staffView(v,u){const d=v.data;
 if(u.role==='chef')return {name:u.display_name,role:u.role,business:v.name,revision:v.revision,tickets:(d.kitchenTickets||[]).slice(-200)};
 return {name:u.display_name,role:u.role,business:v.name,revision:v.revision,profile:{name:d.profile.name,countryCode:v.country||'IN',upiQRImage:d.profile.upiQRImage||'',taxEnabled:d.profile.taxEnabled,taxRate:d.profile.taxRate,taxMode:d.profile.taxMode},products:d.products.filter(p=>p.available).map(({id,name,category,price,stock,tracking,available})=>({id,name,category,price,stock,tracking,available})),tables:d.tables||[],orders:d.orders.filter(o=>o.tableId&&o.status==='Pending').map(({id,tableId,reference,items,total,tax,subtotal,rate,taxMode,status,staffHandlers,preparedBy})=>({id,tableId,reference,items,total,tax,subtotal,rate,taxMode,status,staffHandlers,preparedBy})),tickets:(d.kitchenTickets||[]).filter(t=>d.tables.some(x=>x.id===t.tableId&&x.cycleId===t.cycleId)||t.status!=='Delivered').slice(-200)};
}
export function staffAction(v,u,b){
 active(v);let data=v.data,receiptId=null;const action=b.action;
 if(u.role==='chef'){
  if(action!=='kitchen-status')fail(403,'Chef can only update kitchen ticket status.');
  const ticket=(data.kitchenTickets||[]).find(t=>t.id===b.ticketId);if(!ticket)fail(404,'Kitchen ticket not found.');
  const transitions={New:['Preparing','Ready','Delivered'],Preparing:['Ready','Delivered'],Ready:['Delivered'],Delivered:[]};if(!transitions[ticket.status]?.includes(b.status))fail(409,'Invalid kitchen status transition.');
  const table=data.tables.find(t=>t.id===ticket.tableId),sent={...(table?.kitchenSent||{})};
  if(ticket.status==='New'&&table?.cycleId===ticket.cycleId)for(const line of ticket.items)sent[line.id]=(sent[line.id]||0)+line.qty;
  data={...data,tables:data.tables.map(t=>t.id===ticket.tableId&&t.cycleId===ticket.cycleId?{...t,kitchenSent:sent}:t),kitchenTickets:data.kitchenTickets.map(t=>t.id===ticket.id?{...t,status:b.status,updatedBy:u.display_name,updatedAt:new Date().toISOString()}:t)};
 }else if(u.role==='waiter'){if(!['item','prepare','payment'].includes(action))fail(403,'Waiter can only take table orders and record payment.');
  const table=(data.tables||[]).find(t=>t.id===b.tableId);if(!table)fail(404,'Table not found.');
  if(action==='item'){
   if(tablePending(data,table.id))fail(409,'Finish the pending bill before adding orders.');
   const p=data.products.find(x=>x.id===b.productId);if(!p||!p.available)fail(400,'Menu item unavailable.');
   if(![1,-1].includes(b.delta))fail(400,'Invalid quantity change.');
   const prior=table.items.find(i=>i.id===p.id),qty=(prior?.qty||0)+b.delta;
   if(qty<0||qty<(table.kitchenSent?.[p.id]||0)||qty>999||(p.tracking&&qty>p.stock))fail(409,'Invalid quantity or already sent to kitchen.');
   const items=table.items.filter(i=>i.id!==p.id);if(qty)items.push({id:p.id,name:p.name,category:p.category,price:p.price,qty,lastStaff:u.display_name,lastStaffId:u.id});
   data={...data,tables:data.tables.map(t=>t.id===table.id?{...t,items,lastStaff:u.display_name,lastStaffId:u.id,staffHandlers:[...new Set([...(t.staffHandlers||[]),u.display_name])]}:t),audit:[{date:new Date().toISOString(),action:'Staff table item '+(b.delta>0?'added':'removed'),detail:table.name+' · '+p.name+' · '+u.display_name},...(data.audit||[])].slice(0,100000)};data=syncKitchen(data,table.id,items,u.display_name);
  }else if(action==='prepare'){
   if(tablePending(data,table.id))return staffView(v,u);
   const result=prepareTableBill(data,table.id);data=result.state;data={...data,orders:data.orders.map(o=>o.id===result.order.id?{...o,staffHandlers:table.staffHandlers||[u.display_name],preparedBy:u.display_name,preparedById:u.id}:o),tables:data.tables.map(t=>t.id===table.id?{...t,kitchenSent:{},cycleId:null}:t)};
  }else if(action==='payment'){
   const order=tablePending(data,table.id);
   if(!order||order.id!==b.orderId)fail(409,'Bill is no longer pending.');
   if(!['Cash','Card','UPI / QR'].includes(b.method)||b.confirmed!==true)fail(400,'Confirm payment received and choose a payment method.');
   const phone=string(b.phone,20);if(phone&&!normalizePhone(phone,v.country||'IN'))fail(400,'Enter a valid customer phone.');const result=completePendingTableBill(data,{items:order.items,pendingOrderId:order.id,customer:string(b.customer,100),phone,discountMode:'flat',discount:order.discount/100,taxEnabled:order.rate>0,taxRate:order.rate,taxMode:order.taxMode,method:b.method,confirmed:true});
   receiptId=order.id;data={...result.state,orders:result.state.orders.map(o=>o.id===order.id?{...o,staffHandlers:order.staffHandlers||[],preparedBy:order.preparedBy,preparedById:order.preparedById,paidBy:u.display_name,paidById:u.id}:o),tables:result.state.tables.map(t=>t.id===table.id?{...t,lastStaff:null,lastStaffId:null,staffHandlers:[]}:t)};
  }else fail(403,'Waiter can only take table orders and record payment.');
 }else fail(403,'Staff role required.');
 const checked=validateWorkspace(data,v);
 const changed=db.prepare('UPDATE vendors SET data=?,revision=revision+1 WHERE id=? AND revision=?').run(json(checked),v.id,v.revision);if(!changed.changes)fail(409,'Order updated elsewhere. Refresh and try again.');
 const fresh=getVendor(v.id);return {...staffView(fresh,u),...(receiptId?{receipt:fresh.data.orders.find(o=>o.id===receiptId)}:{})}
}
