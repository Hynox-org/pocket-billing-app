// @ts-nocheck
'use client';
import {CountryPhoneInput} from '@/components/shared/CountryPhoneInput';
import React,{useState,useEffect} from 'react';
import {CalendarDays,Grid3X3,Utensils,NotebookPen,ArrowLeftRight,Plus,Check,CalendarCheck,Users,Search} from 'lucide-react';
import {money,uid} from '@/lib/shared/model';
import {restaurantFeatures,tableOpsDetails,tableStatus,pendingTable,saveRestaurantArea,saveRestaurantTable,saveGuestDetails,clearGuestDetails,saveLineNotes,saveRestaurantReservation,changeReservationStatus,moveRestaurantOrder} from '@/lib/shared/RestaurantOperationsModel';

const grid={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:12};
const stack={display:'flex',flexDirection:'column',gap:12,minWidth:0};
const row={display:'flex',alignItems:'center',flexWrap:'wrap',gap:8};
const panel={padding:16,minWidth:0};
const muted={color:'var(--muted,#64748b)',fontSize:13,lineHeight:1.5};
const dateLabel=raw=>new Date(raw).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
function localDate(time){const d=new Date(time);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
const bookingDraft=()=>({id:'',tableId:'',name:'',phone:'',covers:'1',start:localDate(Date.now()+30*60000),end:localDate(Date.now()+90*60000),notes:'',allergies:''});
const total=items=>(items||[]).reduce((v,l)=>v+l.price*l.qty,0);
const input=(label,props)=> <label className="field"><span>{label}</span><input {...props}/></label>;
const areaOptions=areas=>areas.map(a=><option key={a.id} value={a.id}>{a.name}</option>);
const tableOptions=tables=>tables.map(t=><option key={t.id} value={t.id}>{t.name}</option>);
function Section({title,desc,children}){return <section className="panel" style={{...panel,...stack}}><div><h2>{title}</h2>{desc&&<p style={muted}>{desc}</p>}</div>{children}</section>}
function FieldSelect({label,children,...props}){return <label className="field"><span>{label}</span><select {...props}>{children}</select></label>}
function FieldText({label,children,...props}){return <label className="field"><span>{label}</span><textarea {...props} rows={3}>{children}</textarea></label>}
function Action({children,onClick,disabled,type='button',secondary=false}){return <button type={type} className={'btn '+(secondary?'secondary':'primary')} disabled={disabled} onClick={onClick}>{children}</button>}

export function RestaurantOperations({data,setData,notify=()=>{},blocked=false}){
 const [tab,setTab]=useState('floor'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const f=restaurantFeatures(data),tables=data.tables||[];
 const [area,setArea]=useState({id:'',name:''}),[table,setTable]=useState({id:'',name:'',areaId:f.areas[0]?.id||'main',capacity:'4'});
 const [booking,setBooking]=useState(bookingDraft),[statusFilter,setStatusFilter]=useState('Active'),[bookingQuery,setBookingQuery]=useState('');
 const [guestTable,setGuestTable]=useState(''),[guest,setGuest]=useState({covers:'0',guestName:'',guestPhone:'',notes:'',allergies:''}),[noteProduct,setNoteProduct]=useState(''),[lineNote,setLineNote]=useState({note:'',modifiers:''});
 const [move,setMove]=useState({mode:'transfer',sourceId:'',targetId:'',quantities:{}});
 const disabled=blocked||busy;
 useEffect(()=>{if(!tables.some(t=>t.id===guestTable)&&guestTable){setGuestTable('');setNoteProduct('')}},[tables,guestTable]);
 if(data.profile?.type!=='Restaurants')return <Section title="Restaurant operations" desc="Available only in a restaurant workspace." />;
 async function commit(fn,success,onSuccess){
  if(disabled)return;setError('');setBusy(true);
  try{const cid=await setData(current=>fn(current));if(cid===false){setError('The operation was not saved. Reload the workspace before trying again.');return}notify(success);onSuccess?.()}
  catch(e){const message=e instanceof Error?e.message:String(e);setError(message);notify(message)}
  finally{setBusy(false)}
 }
 const pickTable=t=>{const m=tableOpsDetails(data,t.id);setTable({id:t.id,name:t.name,areaId:m.areaId,capacity:String(m.capacity)});setTab('floor')};
 const selectGuest=id=>{setGuestTable(id);const d=tableOpsDetails(data,id);setGuest({covers:String(d.covers||0),guestName:d.guestName||'',guestPhone:d.guestPhone||'',notes:d.notes||'',allergies:d.allergies||''});setNoteProduct('');setLineNote({note:'',modifiers:''})};
 const selectProduct=id=>{setNoteProduct(id);const note=tableOpsDetails(data,guestTable).lineNotes?.[id]||{};setLineNote({note:note.note||'',modifiers:(note.modifiers||[]).join(', ')})};
 const guestRow=tables.find(t=>t.id===guestTable),guestMeta=guestRow?tableOpsDetails(data,guestTable):null;
 const source=tables.find(t=>t.id===move.sourceId),target=tables.find(t=>t.id===move.targetId);
 const moveTotal=source?(move.mode==='split'?source.items.reduce((acc,l)=>acc+l.price*(Number(move.quantities[l.id])||0),0):total(source.items)):0;
 const displayed=f.reservations.filter(r=>(statusFilter==='All'||statusFilter==='Active'&&['Booked','Seated'].includes(r.status)||r.status===statusFilter)&&[r.name,r.phone,tables.find(t=>t.id===r.tableId)?.name].some(x=>String(x||'').toLowerCase().includes(bookingQuery.toLowerCase()))).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 const tabs=[['floor','Dining floor',Grid3X3],['bookings','Reservations',CalendarDays],['guest','Guest & item notes',NotebookPen],['moves','Move or split orders',ArrowLeftRight]];
 return <div className="restaurant-operations" style={stack}>
  <header style={{...row,justifyContent:'space-between'}}><div style={{minWidth:0}}><div className="eyebrow">RESTAURANT / OPERATIONS</div><h1>Restaurant operations</h1><p style={muted}>Manage floor areas, table bookings, covers and active orders. Changes save through your restaurant workspace.</p></div><span className="pill">{tables.length} tables</span></header>
  <div style={{...row,marginBottom:6}} role="tablist" aria-label="Restaurant operations">{tabs.map(([value,label,Icon])=><button type="button" key={value} role="tab" aria-selected={value===tab} onClick={()=>{setError('');setTab(value)}} className={'btn '+(value===tab?'primary':'secondary')} style={{minHeight:44}}><Icon size={17}/>{label}</button>)}</div>
  {blocked&&<p className="notice">This workspace is read-only. You can review existing restaurant operations.</p>}
  {error&&<p role="alert" className="error" style={{padding:10}}>{error}</p>}
  {tab==='floor'&&<>
   <div style={grid}>
    <Section title="Dining areas" desc="Create named sections for your restaurant.">
     <form style={stack} onSubmit={e=>{e.preventDefault();const draft={...area,newId:uid()};commit(d=>saveRestaurantArea(d,draft),'Dining area saved.',()=>setArea({id:'',name:''}))}}>
      {input(area.id?'Rename area':'Area name',{required:true,maxLength:60,placeholder:'Terrace',value:area.name,onChange:e=>setArea(a=>({...a,name:e.target.value})),disabled})}
      <div style={row}><Action type="submit" disabled={disabled}><Check size={17}/>{area.id?'Save area':'Add area'}</Action>{area.id&&<Action secondary onClick={()=>setArea({id:'',name:''})} disabled={disabled}>Cancel</Action>}</div>
     </form>
     {f.areas.map(a=><div className="table-order-line" style={{...row,justifyContent:'space-between'}} key={a.id}><div><b>{a.name}</b><p style={muted}>{tables.filter(t=>tableOpsDetails(data,t.id).areaId===a.id).length} tables</p></div><Action secondary onClick={()=>setArea({id:a.id,name:a.name})} disabled={disabled}>Rename</Action></div>)}
    </Section>
    <Section title={table.id?'Configure table':'Add table'} desc="Set a table name, area and maximum covers. Historical bills stay intact.">
     <form style={stack} onSubmit={e=>{e.preventDefault();const draft={...table,newId:uid()};commit(d=>saveRestaurantTable(d,draft),'Table configuration saved.',()=>setTable({id:'',name:'',areaId:f.areas[0].id,capacity:'4'}))}}>
      {input('Table name',{required:true,maxLength:60,placeholder:'T-01',value:table.name,onChange:e=>setTable(t=>({...t,name:e.target.value})),disabled})}
      <FieldSelect label="Dining area" value={table.areaId} onChange={e=>setTable(t=>({...t,areaId:e.target.value}))} disabled={disabled}>{areaOptions(f.areas)}</FieldSelect>
      {input('Seat capacity',{required:true,type:'number',min:1,max:100,value:table.capacity,onChange:e=>setTable(t=>({...t,capacity:e.target.value})),disabled})}
      <div style={row}><Action type="submit" disabled={disabled}><Check size={17}/>{table.id?'Save table':'Add table'}</Action>{table.id&&<Action secondary onClick={()=>setTable({id:'',name:'',areaId:f.areas[0].id,capacity:'4'})} disabled={disabled}>Cancel</Action>}</div>
     </form>
    </Section>
   </div>
   {f.areas.map(a=><Section key={a.id} title={a.name} desc="Live table states and current guest covers.">
    <div style={grid}>{tables.filter(t=>tableOpsDetails(data,t.id).areaId===a.id).map(t=>{const m=tableOpsDetails(data,t.id),status=tableStatus(data,t);return <article key={t.id} className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={{...row,justifyContent:'space-between'}}><b><Utensils size={16}/> {t.name}</b><span className="pill">{status}</span></div><span><Users size={15}/> {m.covers||0} / {m.capacity} covers</span><strong>{money(total(t.items))}</strong><div style={row}><Action secondary disabled={disabled||pendingTable(data,t.id)} onClick={()=>pickTable(t)}>Configure</Action><Action secondary onClick={()=>{selectGuest(t.id);setTab('guest')}}>Guest details</Action></div></article>})}</div>
    {!tables.some(t=>tableOpsDetails(data,t.id).areaId===a.id)&&<p style={muted}>No tables assigned to this area.</p>}
   </Section>)}
  </>}
  {tab==='bookings'&&<>
   <Section title={booking.id?'Edit reservation':'Book a table'} desc="Reserve a named table for a time range and guest party. Overlapping reservations and capacity conflicts are checked.">
    <form style={stack} onSubmit={e=>{e.preventDefault();const draft={...booking,newId:uid()};commit(d=>saveRestaurantReservation(d,draft),'Reservation saved.',()=>setBooking(bookingDraft()))}}>
     <div style={grid}>
      <FieldSelect label="Table" required value={booking.tableId} onChange={e=>setBooking(b=>({...b,tableId:e.target.value}))} disabled={disabled}><option value="">Choose table</option>{tables.map(t=><option value={t.id} key={t.id}>{t.name} · {tableOpsDetails(data,t.id).capacity} seats</option>)}</FieldSelect>
      {input('Guest covers',{required:true,type:'number',min:1,max:booking.tableId?tableOpsDetails(data,booking.tableId).capacity:100,value:booking.covers,disabled,onChange:e=>setBooking(b=>({...b,covers:e.target.value}))})}
      {input('Guest name',{required:true,maxLength:100,value:booking.name,disabled,onChange:e=>setBooking(b=>({...b,name:e.target.value}))})}
      <CountryPhoneInput label="Guest phone (optional)" country={data.profile.countryCode||'IN'} value={booking.phone} disabled={disabled} onChange={value=>setBooking(b=>({...b,phone:value}))}/>
      {input('Reservation start',{required:true,type:'datetime-local',value:booking.start,disabled,onChange:e=>setBooking(b=>({...b,start:e.target.value}))})}
      {input('Reservation end',{required:true,type:'datetime-local',value:booking.end,disabled,onChange:e=>setBooking(b=>({...b,end:e.target.value}))})}
     </div>
     <FieldText label="Booking notes" maxLength={500} value={booking.notes} disabled={disabled} onChange={e=>setBooking(b=>({...b,notes:e.target.value}))}/>
     <FieldText label="Allergies / dietary needs" maxLength={500} value={booking.allergies} disabled={disabled} onChange={e=>setBooking(b=>({...b,allergies:e.target.value}))}/>
     <div style={row}><Action type="submit" disabled={disabled||!tables.length}><CalendarCheck size={17}/>{booking.id?'Save reservation':'Book reservation'}</Action>{booking.id&&<Action secondary disabled={disabled} onClick={()=>setBooking(bookingDraft())}>Cancel edit</Action>}</div>
    </form>
   </Section>
   <Section title="Reservations" desc="Seat a booked party when their assigned table is available; complete after their bill is paid.">
    <div style={grid}>
     <FieldSelect label="Status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{['Active','All','Booked','Seated','Completed','Cancelled'].map(s=><option key={s}>{s}</option>)}</FieldSelect>
     {input('Find reservation',{value:bookingQuery,onChange:e=>setBookingQuery(e.target.value),placeholder:'Name, phone or table'})}
    </div>
    {!displayed.length&&<p style={muted}>No reservations match this view.</p>}
    {displayed.map(r=>{const t=tables.find(x=>x.id===r.tableId);return <article key={r.id} className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={{...row,justifyContent:'space-between'}}><b>{r.name} · {t?.name||'Table'}</b><span className="pill">{r.status}</span></div><span>{dateLabel(r.start)} – {dateLabel(r.end)}</span><span>{r.covers} covers {r.phone?'· '+r.phone:''}</span>{r.allergies&&<p style={{color:'#b45309',overflowWrap:'anywhere'}}><b>Allergies:</b> {r.allergies}</p>}{r.notes&&<p style={muted}>{r.notes}</p>}
    {r.status==='Booked'&&<div style={row}><Action disabled={disabled||!t||tableStatus(data,t)!=='Available'} onClick={()=>commit(d=>changeReservationStatus(d,r.id,'Seated'),'Guests seated.')}>Seat guests</Action><Action secondary disabled={disabled} onClick={()=>{setBooking({...r,start:localDate(Date.parse(r.start)),end:localDate(Date.parse(r.end)),covers:String(r.covers)});window.scrollTo({top:0,behavior:'smooth'})}}>Edit booking</Action><Action secondary disabled={disabled} onClick={()=>commit(d=>changeReservationStatus(d,r.id,'Cancelled'),'Reservation cancelled.')}>Cancel booking</Action></div>}
    {r.status==='Seated'&&<Action secondary disabled={disabled||!(t&&tableStatus(data,t)==='Seated')} onClick={()=>commit(d=>changeReservationStatus(d,r.id,'Completed'),'Reservation completed.')}>Complete visit</Action>}</article>})}
   </Section>
  </>}
  {tab==='guest'&&<>
   <Section title="Guest covers and preparation instructions" desc="Keep party details and dietary notes with the table. These notes do not change prices or ingredient quantities.">
    <FieldSelect label="Choose table" value={guestTable} onChange={e=>selectGuest(e.target.value)}><option value="">Select a table</option>{tableOptions(tables)}</FieldSelect>
    {guestRow&&<><p><b>{guestRow.name}</b> · {tableStatus(data,guestRow)}</p>
     {pendingTable(data,guestTable)&&<p className="notice">This table already has a pending invoice. Finish checkout before editing service details.</p>}
     <form style={stack} onSubmit={e=>{e.preventDefault();const draft={...guest};commit(d=>saveGuestDetails(d,guestTable,draft),'Guest notes saved.')}}>
      <div style={grid}>
       {input('Covers',{type:'number',min:0,max:guestMeta.capacity,value:guest.covers,disabled:disabled||pendingTable(data,guestTable),onChange:e=>setGuest(g=>({...g,covers:e.target.value}))})}
       {input('Guest name',{maxLength:100,value:guest.guestName,disabled:disabled||pendingTable(data,guestTable),onChange:e=>setGuest(g=>({...g,guestName:e.target.value}))})}
       <CountryPhoneInput label="Guest phone" country={data.profile.countryCode||'IN'} value={guest.guestPhone} disabled={disabled||pendingTable(data,guestTable)} onChange={value=>setGuest(g=>({...g,guestPhone:value}))}/>
      </div>
      <FieldText label="Allergies / dietary needs" placeholder="e.g. peanut allergy — confirm with kitchen" maxLength={500} value={guest.allergies} disabled={disabled||pendingTable(data,guestTable)} onChange={e=>setGuest(g=>({...g,allergies:e.target.value}))}/>
      <FieldText label="Service notes" placeholder="e.g. birthday party; starter first" maxLength={500} value={guest.notes} disabled={disabled||pendingTable(data,guestTable)} onChange={e=>setGuest(g=>({...g,notes:e.target.value}))}/>
      <div style={row}><Action type="submit" disabled={disabled||pendingTable(data,guestTable)}><Check size={17}/> Save guest details</Action><Action secondary disabled={disabled||pendingTable(data,guestTable)||!!guestRow.items?.length} onClick={()=>commit(d=>clearGuestDetails(d,guestTable),'Guest details cleared.',()=>setGuest({covers:'0',guestName:'',guestPhone:'',notes:'',allergies:''}))}>Reset service details</Action></div>
     </form>
    </>}
   </Section>
   {guestRow&&<Section title="Menu item modifiers & notes" desc="Record no-cost preparation modifiers such as less spice, without onion or extra-crisp. For priced extras, add a separate menu item in the normal order. Staff should explicitly confirm allergy safety.">
    {!guestRow.items?.length?<p style={muted}>Add menu items through Tables first to record per-item notes.</p>:<>
     <FieldSelect label="Menu item" value={noteProduct} onChange={e=>selectProduct(e.target.value)}><option value="">Choose item</option>{guestRow.items.map(i=><option key={i.id} value={i.id}>{i.name} × {i.qty}</option>)}</FieldSelect>
     {noteProduct&&<form style={stack} onSubmit={e=>{e.preventDefault();const draft={...lineNote};commit(d=>saveLineNotes(d,guestTable,noteProduct,draft),'Item modifiers saved.')}}>
      {input('Modifiers (comma-separated)',{placeholder:'Less spicy, no onion',maxLength:850,value:lineNote.modifiers,disabled:disabled||pendingTable(data,guestTable),onChange:e=>setLineNote(n=>({...n,modifiers:e.target.value}))})}
      <FieldText label="Item instructions" maxLength={500} value={lineNote.note} disabled={disabled||pendingTable(data,guestTable)} onChange={e=>setLineNote(n=>({...n,note:e.target.value}))}/>
      <Action type="submit" disabled={disabled||pendingTable(data,guestTable)}><Check size={17}/> Save item instructions</Action>
     </form>}
     <div style={stack}>{guestRow.items.filter(i=>guestMeta.lineNotes?.[i.id]).map(i=>{const n=guestMeta.lineNotes[i.id];return <div key={i.id} className="panel" style={panel}><b>{i.name}</b>{n.modifiers?.length>0&&<p style={muted}>{n.modifiers.join(' · ')}</p>}{n.note&&<p>{n.note}</p>}</div>})}</div>
    </>}
   </Section>}
  </>}
  {tab==='moves'&&<Section title="Transfer, merge or split an open order" desc="Move active order items between configured tables. Separately bill split tables in the existing checkout. Accepted kitchen items, pending invoices and paid invoices are protected.">
   <div style={grid}>
    <FieldSelect label="Operation" value={move.mode} onChange={e=>setMove(m=>({...m,mode:e.target.value,targetId:'',quantities:{}}))} disabled={disabled}><option value="transfer">Transfer entire order to empty table</option><option value="merge">Merge open orders</option><option value="split">Split by item quantity</option></FieldSelect>
    <FieldSelect label="Source table" value={move.sourceId} onChange={e=>setMove(m=>({...m,sourceId:e.target.value,targetId:'',quantities:{}}))} disabled={disabled}><option value="">Choose source</option>{tables.filter(t=>t.items?.length&&!pendingTable(data,t.id)).map(t=><option key={t.id} value={t.id}>{t.name} · {money(total(t.items))}</option>)}</FieldSelect>
    <FieldSelect label="Destination table" value={move.targetId} onChange={e=>setMove(m=>({...m,targetId:e.target.value}))} disabled={disabled}><option value="">Choose destination</option>{tables.filter(t=>t.id!==move.sourceId&&!pendingTable(data,t.id)&&(move.mode==='merge'?t.items?.length:!t.items?.length)&&tableStatus(data,t)!=='Seated').map(t=><option key={t.id} value={t.id}>{t.name} · {money(total(t.items))}</option>)}</FieldSelect>
   </div>
   {source&&<><p><b>{source.name}</b> · {money(total(source.items))} open subtotal</p>{move.mode==='split'?source.items.map(i=>{const max=Math.max(0,i.qty-(source.kitchenSent?.[i.id]||0));return <div key={i.id} className="table-order-line" style={{...row,justifyContent:'space-between'}}><div><b>{i.name}</b><small style={muted}> {i.qty} ordered · {max} movable</small></div><label className="field"><span>Move quantity</span><input type="number" min={0} max={max} step="1" aria-label={'Move '+i.name+' quantity'} value={move.quantities[i.id]||0} disabled={disabled||max===0} onChange={e=>setMove(m=>({...m,quantities:{...m.quantities,[i.id]:e.target.value}}))} style={{maxWidth:100}}/></label></div>}):<p style={muted}>Only orders not accepted into kitchen preparation can be transferred or merged.</p>}
   <div className="panel" style={{...panel,...row,justifyContent:'space-between'}}><span>Move subtotal (before discount/GST): <b>{money(moveTotal)}</b></span><span>Destination: {target?.name||'Not selected'}</span></div></>}
   <Action disabled={disabled||!source||!target||(move.mode==='split'&&!Object.values(move.quantities).some(q=>Number(q)>0))} onClick={()=>{const op={...move,quantities:{...move.quantities}};commit(d=>moveRestaurantOrder(d,op),'Open order '+op.mode+' saved.',()=>setMove({mode:op.mode,sourceId:'',targetId:'',quantities:{}}))}}><ArrowLeftRight size={17}/>{move.mode==='split'?'Split order by quantities':move.mode==='merge'?'Merge open orders':'Transfer order'}</Action>
   <p style={muted}>No invoice is automatically issued or paid by this operation. Use Tables to prepare and settle each resulting order.</p>
  </Section>}
 </div>
}
export default RestaurantOperations;
