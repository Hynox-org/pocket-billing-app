// @ts-nocheck
/* Restaurant reservation, floor, guest detail and open-order operations.
 * Pure functions: each result is a full new workspace or throws before any mutation.
 * No payment, messaging or external reservation service is connected.
 */
const clean=(value,max=160)=>String(value??'').trim().slice(0,max);
const requireText=(value,label,max=160)=>{const x=clean(value,max);if(!x)throw new Error(label+' is required.');return x};
const number=(value,label,min,max)=>{const n=Number(value);if(!Number.isInteger(n)||n<min||n>max)throw new Error(label+' must be between '+min+' and '+max+'.');return n};
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
const distinct=(values)=>[...new Set(values)];
const booked=r=>['Booked','Seated'].includes(r.status);
const serviceDefaults=()=>({covers:0,guestName:'',guestPhone:'',notes:'',allergies:'',lineNotes:{},reservationId:null,cycleId:null});
export function restaurantFeatures(data){
 const source=plain(data?.categoryFeatures?.restaurant)?data.categoryFeatures.restaurant:{};
 const areas=Array.isArray(source.areas)&&source.areas.length?source.areas:[{id:'main',name:'Main dining'}];
 return {...source,areas,tableDetails:plain(source.tableDetails)?source.tableDetails:{},reservations:Array.isArray(source.reservations)?source.reservations:[]};
}
export function tableOpsDetails(data,id){
 const f=restaurantFeatures(data),meta=f.tableDetails[id]||{},table=data.tables?.find(t=>t.id===id),validArea=f.areas.some(a=>a.id===meta.areaId);
 const pending=(data.orders||[]).some(o=>o.tableId===id&&o.status==='Pending');
 const stale=!!(meta.cycleId&&meta.cycleId!==table?.cycleId&&!pending);
 return {capacity:Number.isInteger(meta.capacity)?meta.capacity:4,...serviceDefaults(),...(stale?{}:meta),areaId:validArea?meta.areaId:f.areas[0].id};
}
export const pendingTable=(data,id)=>(data.orders||[]).some(o=>o.tableId===id&&o.status==='Pending');
export function tableStatus(data,t){
 const reservation=restaurantFeatures(data).reservations.find(r=>r.tableId===t.id&&r.status==='Seated');
 if(pendingTable(data,t.id))return 'Pending payment';
 if((t.items||[]).length)return 'Order open';
 if(reservation)return 'Seated';
 return 'Available';
}
const getTable=(data,id)=>{const table=(data.tables||[]).find(t=>t.id===id);if(!table)throw new Error('Table not found.');return table};
const noPending=(data,id)=>{if(pendingTable(data,id))throw new Error('Finish the pending bill before changing this table.');};
const withFeatures=(data,restaurant)=>({...data,categoryFeatures:{...(data.categoryFeatures||{}),restaurant}});
const audit=(data,action,detail)=>({...data,audit:[{date:new Date().toISOString(),action,detail},...(data.audit||[])]});
const requireRestaurant=data=>{if(data.profile?.type!=='Restaurants')throw new Error('Restaurant operations are only available for restaurants.');};
const normalizePhone=value=>{const p=clean(value,30);if(p&&!/^\+?[0-9 ()-]{7,22}$/.test(p))throw new Error('Enter a valid guest phone or leave blank.');return p};
const updateMeta=(f,id,value)=>({...f,tableDetails:{...f.tableDetails,[id]:value}});
const ensureArea=(f,id)=>{if(!f.areas.some(a=>a.id===id))throw new Error('Choose an existing dining area.');};
const detailsWithoutService=(detail)=>({areaId:detail.areaId,capacity:detail.capacity,...serviceDefaults()});
function clearDetails(f,data,id){return updateMeta(f,id,detailsWithoutService(tableOpsDetails(data,id)))}
function mergeLines(a,b,data){
 const items=(a||[]).map(x=>({...x}));
 for(const line of b||[]){
  const dest=items.find(x=>x.id===line.id);
  if(dest){if(dest.price!==line.price)throw new Error('Different saved prices for '+line.name+'. Review price before moving this order.');dest.qty+=line.qty;dest.lastStaff=line.lastStaff||dest.lastStaff;dest.lastStaffId=line.lastStaffId||dest.lastStaffId}
  else items.push({...line});
 }
 for(const line of items){const product=(data.products||[]).find(p=>p.id===line.id);if(!product||!product.available)throw new Error('Unavailable item: '+line.name+'.');if(!Number.isSafeInteger(line.qty)||line.qty<1||line.qty>999)throw new Error('Invalid combined quantity for '+line.name+'.');if(product.tracking&&line.qty>product.stock)throw new Error('Insufficient available stock for '+line.name+'.');}
 return items;
}
function mergeNotes(a,b){
 const out={...a};
 for(const [id,note] of Object.entries(b||{})){
  if(!out[id])out[id]=note;
  else out[id]={note:distinct([out[id].note,note.note].filter(Boolean)).join(' | ').slice(0,500),modifiers:distinct([...(out[id].modifiers||[]),...(note.modifiers||[])]).slice(0,12)};
 }
 return out;
}
export function saveRestaurantArea(data,{id,name,newId}){
 requireRestaurant(data);const f=restaurantFeatures(data),label=requireText(name,'Area name',60);
 if(f.areas.some(a=>a.id!==id&&a.name.toLowerCase()===label.toLowerCase()))throw new Error('An area with this name already exists.');
 if(id&&!f.areas.some(a=>a.id===id))throw new Error('Area not found.');
 if(!id&&f.areas.length>=100)throw new Error('Dining area limit reached.');
 if(!id&&(!newId||f.areas.some(a=>a.id===newId)))throw new Error('Invalid area identifier.');
 const areas=id?f.areas.map(a=>a.id===id?{...a,name:label}:a):[...f.areas,{id:newId,name:label}];
 return audit(withFeatures(data,{...f,areas}),id?'Dining area updated':'Dining area created',label);
}
export function saveRestaurantTable(data,{id,newId,name,areaId,capacity}){
 requireRestaurant(data);const f=restaurantFeatures(data),label=requireText(name,'Table name',60),seats=number(capacity,'Seats',1,100);
 ensureArea(f,areaId);
 if((data.tables||[]).some(t=>t.id!==id&&t.name.toLowerCase()===label.toLowerCase()))throw new Error('A table with this name already exists.');
 if(id){getTable(data,id);noPending(data,id);}
 else{if((data.tables||[]).length>=500)throw new Error('Table limit reached.');if(!newId||(data.tables||[]).some(t=>t.id===newId))throw new Error('Invalid table identifier.');}
 const key=id||newId,prev=tableOpsDetails(data,key);
 if((prev.covers||0)>seats)throw new Error('Seat capacity cannot be below current guest covers.');
 if(f.reservations.some(r=>r.tableId===key&&booked(r)&&r.covers>seats))throw new Error('Seat capacity is below an active reservation.');
 const tables=id?data.tables.map(t=>t.id===id?{...t,name:label}:t):[...(data.tables||[]),{id:newId,name:label,items:[]}];
 const next=withFeatures({...data,tables},updateMeta(f,key,{...prev,areaId,capacity:seats}));
 return audit(next,id?'Table configuration updated':'Table created',label);
}
export function saveGuestDetails(data,id,{covers,guestName,guestPhone,allergies,notes}){
 requireRestaurant(data);const t=getTable(data,id);noPending(data,id);
 const f=restaurantFeatures(data),d=tableOpsDetails(data,id),count=number(covers,'Guest covers',0,d.capacity);
 return audit(withFeatures(data,updateMeta(f,id,{...d,covers:count,guestName:clean(guestName,100),guestPhone:normalizePhone(guestPhone),allergies:clean(allergies,500),notes:clean(notes,500),cycleId:t.cycleId||null})), 'Guest service details updated',t.name);
}
export function clearGuestDetails(data,id){
 requireRestaurant(data);const t=getTable(data,id);noPending(data,id);
 if((t.items||[]).length)throw new Error('Finish the current order before resetting guest details.');
 const f=restaurantFeatures(data);if(f.reservations.some(r=>r.tableId===id&&r.status==='Seated'))throw new Error('Complete the seated reservation first.');
 return audit(withFeatures(data,clearDetails(f,data,id)),'Guest details cleared',t.name);
}
export function saveLineNotes(data,tableId,productId,{note,modifiers}){
 requireRestaurant(data);const t=getTable(data,tableId);noPending(data,tableId);
 if(!t.items.some(i=>i.id===productId))throw new Error('Item is not in this table order.');
 const f=restaurantFeatures(data),d=tableOpsDetails(data,tableId),lineNotes={...(d.lineNotes||{})};
 const mod=distinct((Array.isArray(modifiers)?modifiers:String(modifiers||'').split(',')).map(x=>clean(x,70)).filter(Boolean)).slice(0,12);
 lineNotes[productId]={note:clean(note,500),modifiers:mod};
 return audit(withFeatures(data,updateMeta(f,tableId,{...d,lineNotes,cycleId:t.cycleId||null})),'Item preparation notes updated',t.name+' · '+t.items.find(i=>i.id===productId).name);
}
export function saveRestaurantReservation(data,input){
 requireRestaurant(data);const f=restaurantFeatures(data),table=getTable(data,input.tableId),d=tableOpsDetails(data,table.id),existing=input.id&&f.reservations.find(r=>r.id===input.id);
 if(input.id&&(!existing||existing.status!=='Booked'))throw new Error('Only unseated bookings can be edited.');
 if(!input.id&&f.reservations.length>=10000)throw new Error('Reservation limit reached.');
 const name=requireText(input.name,'Guest name',100),phone=normalizePhone(input.phone),covers=number(input.covers,'Guest covers',1,d.capacity);
 const start=Date.parse(input.start),end=Date.parse(input.end);
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw new Error('Choose valid start and end times.');
 if(end-start>24*60*60*1000)throw new Error('A booking may last up to 24 hours.');
 if(!existing&&end<=Date.now())throw new Error('Choose a future reservation end time.');
 if(f.reservations.some(r=>r.id!==input.id&&r.tableId===table.id&&booked(r)&&start<Date.parse(r.end)&&end>Date.parse(r.start)))throw new Error('This table already has an overlapping booking.');
 if(!input.id&&(!input.newId||f.reservations.some(r=>r.id===input.newId)))throw new Error('Invalid reservation identifier.');
 const row={id:input.id||input.newId,tableId:table.id,name,phone,covers,start:new Date(start).toISOString(),end:new Date(end).toISOString(),notes:clean(input.notes,500),allergies:clean(input.allergies,500),status:'Booked',createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
 const reservationRows=existing?f.reservations.map(r=>r.id===row.id?row:r):[...f.reservations,row];
 return audit(withFeatures(data,{...f,reservations:reservationRows}),existing?'Reservation updated':'Reservation booked',table.name+' · '+name);
}
export function changeReservationStatus(data,id,status){
 requireRestaurant(data);let f=restaurantFeatures(data);const booking=f.reservations.find(r=>r.id===id);
 if(!booking)throw new Error('Reservation not found.');
 const t=getTable(data,booking.tableId);
 if(status==='Seated'){
  if(booking.status!=='Booked')throw new Error('Only booked reservations can be seated.');
  if(tableStatus(data,t)!=='Available')throw new Error('The table is not available. Finish its current service first.');
  if(booking.covers>tableOpsDetails(data,t.id).capacity)throw new Error('The table has insufficient seats.');
  f=updateMeta(f,t.id,{...detailsWithoutService(tableOpsDetails(data,t.id)),covers:booking.covers,guestName:booking.name,guestPhone:booking.phone,notes:booking.notes,allergies:booking.allergies,reservationId:id,cycleId:t.cycleId||null});
 }else if(status==='Completed'){
  if(booking.status!=='Seated')throw new Error('Only seated reservations can be completed.');
  if(pendingTable(data,t.id)||(t.items||[]).length)throw new Error('Finish the table order and payment before completing the booking.');
  f=clearDetails(f,data,t.id);
 }else if(status==='Cancelled'){
  if(booking.status!=='Booked')throw new Error('Only unseated reservations can be cancelled.');
 }else throw new Error('Invalid reservation status.');
 f={...f,reservations:f.reservations.map(r=>r.id===id?{...r,status,updatedAt:new Date().toISOString()}:r)};
 return audit(withFeatures(data,f),'Reservation '+status.toLowerCase(),t.name+' · '+booking.name);
}
/* Physical order moves (not payment operations). Existing invoices are immutable.
 * Accepted kitchen quantities cannot be removed; only New/unsent lines may move.
 * syncOwnerKitchen regenerates New tickets for affected tables, so no direct ticket edits.
 */
export function moveRestaurantOrder(data,{mode,sourceId,targetId,quantities={}}){
 requireRestaurant(data);
 if(sourceId===targetId)throw new Error('Choose a different destination table.');
 const source=getTable(data,sourceId),target=getTable(data,targetId);noPending(data,sourceId);noPending(data,targetId);
 if(!['transfer','merge','split'].includes(mode))throw new Error('Choose a valid table operation.');
 if(!(source.items||[]).length)throw new Error('The source table has no open order.');
 const f=restaurantFeatures(data),a=tableOpsDetails(data,sourceId),b=tableOpsDetails(data,targetId);
 if(mode!=='merge'&&f.reservations.some(r=>r.tableId===targetId&&r.status==='Seated'))throw new Error('The destination has a seated reservation.');
 if(mode!=='merge'&&(target.items||[]).length)throw new Error('Choose an empty destination table.');
 if(mode==='merge'&&!(target.items||[]).length)throw new Error('Choose an occupied destination table to merge.');
 if(mode!=='split'&&Object.values(source.kitchenSent||{}).some(q=>q>0))throw new Error('Accepted kitchen items cannot be transferred or merged.');
 if(mode==='merge'&&a.reservationId)throw new Error('Complete or transfer the seated booking before merging.');
 if(mode==='transfer'&&a.covers>b.capacity)throw new Error('Destination table cannot seat the current party.');
 if(mode==='merge'&&a.covers+b.covers>b.capacity)throw new Error('Destination table cannot seat the combined party.');
 const moving=[],remaining=[];
 for(const line of source.items){
  const qty=mode==='split'?number(quantities[line.id]||0,'Split quantity',0,line.qty):line.qty;
  const sent=source.kitchenSent?.[line.id]||0;
  if(line.qty-qty<sent)throw new Error('Cannot move quantities already accepted by the kitchen: '+line.name+'.');
  if(qty)moving.push({...line,qty});
  if(line.qty-qty)remaining.push({...line,qty:line.qty-qty});
 }
 if(!moving.length)throw new Error('Choose at least one item quantity to move.');
 if(mode==='split'&&!remaining.length)throw new Error('Leave at least one item on the source table, or use Transfer.');
 const combined=mergeLines(target.items,moving,data);
 let nextF=f;const notesMoved=Object.fromEntries(Object.entries(a.lineNotes||{}).filter(([id])=>moving.some(i=>i.id===id)));
 const notesRemain=Object.fromEntries(Object.entries(a.lineNotes||{}).filter(([id])=>remaining.some(i=>i.id===id)));
 if(mode==='transfer'){
  nextF=updateMeta(nextF,targetId,{...detailsWithoutService(b),covers:a.covers,guestName:a.guestName,guestPhone:a.guestPhone,notes:a.notes,allergies:a.allergies,lineNotes:notesMoved,reservationId:a.reservationId,cycleId:target.cycleId||null});
  if(a.reservationId){
   const booking=f.reservations.find(r=>r.id===a.reservationId);
   if(booking&&f.reservations.some(r=>r.id!==booking.id&&r.tableId===targetId&&booked(r)&&Date.parse(booking.start)<Date.parse(r.end)&&Date.parse(booking.end)>Date.parse(r.start)))throw new Error('The destination has an overlapping booking.');
   nextF={...nextF,reservations:nextF.reservations.map(r=>r.id===a.reservationId?{...r,tableId:targetId,updatedAt:new Date().toISOString()}:r)};
  }
  nextF=clearDetails(nextF,data,sourceId);
 }else if(mode==='merge'){
  nextF=updateMeta(nextF,targetId,{...b,covers:a.covers+b.covers,notes:distinct([b.notes,a.notes].filter(Boolean)).join(' | ').slice(0,500),allergies:distinct([b.allergies,a.allergies].filter(Boolean)).join(' | ').slice(0,500),lineNotes:mergeNotes(b.lineNotes,notesMoved),cycleId:target.cycleId||null});
  nextF=clearDetails(nextF,data,sourceId);
 }else{
  nextF=updateMeta(nextF,sourceId,{...a,lineNotes:notesRemain,cycleId:source.cycleId||null});
  nextF=updateMeta(nextF,targetId,{...detailsWithoutService(b),allergies:a.allergies,notes:a.notes,lineNotes:notesMoved,cycleId:target.cycleId||null});
 }
 const tables=data.tables.map(t=>t.id===sourceId?{...t,items:remaining,...(!remaining.length?{lastStaff:null,lastStaffId:null,staffHandlers:[]}:{} )}:t.id===targetId?{...t,items:combined,staffHandlers:distinct([...(t.staffHandlers||[]),...(source.staffHandlers||[])])}:t);
 return audit(withFeatures({...data,tables},nextF),'Open table order '+mode,source.name+' → '+target.name);
}
