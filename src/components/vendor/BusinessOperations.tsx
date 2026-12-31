// @ts-nocheck
'use client';
import React,{useState} from 'react';
import {ClipboardList,Wallet,ReceiptText,Plus,ShieldCheck,Download} from 'lucide-react';
import {SectionHeader,Metric,Btn,Empty,Status} from '@/components/shared/ui';
import {money,day,saveCSV} from '@/lib/shared/model';
import {commercialSections,expenseCategories} from '@/lib/shared/FinanceModel';
import {businessFeatures,appendBusinessRecord,pendingReceivables,quoteDetails,requestRemaining} from '@/lib/shared/BusinessOperationsModel';

const today=()=>day(new Date());
const blank=()=>({customer:'',validUntil:today(),notes:'',lines:[],name:'',contact:'',amount:'',expenseCategory:'Other',supplierId:'',occurredOn:today(),description:'',reference:'',invoiceId:'',reason:''});
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Records({heads,rows}){return rows.length?<div className="table-scroll"><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(([id,...cells])=><tr key={id}>{cells.map((v,i)=><td key={i} style={{whiteSpace:'normal',overflowWrap:'anywhere'}}>{v}</td>)}</tr>)}</tbody></table></div>:<Empty icon={ClipboardList} title="No records yet" detail="New records appear here after saving."/>}
export function BusinessOperations({data,setData,notify,blocked=false,sections= commercialSections(data.profile.type),compact=false}){
 const labels={quotes:'Quotations',suppliers:'Suppliers',expenses:'Expenses',receivables:'Receivables',returns:'Return requests',audit:'Activity log'};const allTabs=sections.map(k=>[k,labels[k]]);
 const [tab,setTab]=useState(allTabs[0]?.[0]||''),[draft,change]=useState(blank),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const b=businessFeatures(data),pending=pendingReceivables(data),set=(k,v)=>change(d=>({...d,[k]:v}));
 const updateLine=(idx,k,value)=>change(d=>({...d,lines:d.lines.map((l,i)=>idx===i?{...l,[k]:value}:l)}));
 const selectTab=k=>{setTab(k);change(blank());setError('')};
 const save=async e=>{
  e.preventDefault();if(blocked||busy)return;setError('');setBusy(true);
  try{const ok=await setData(current=>appendBusinessRecord(current,tab,draft));
   if(ok===false){setError('Record was not saved. Reload saved data before retrying.');return;}
   change(blank());notify('Record saved. No payment or stock change made.');
  }catch(e){setError(e.message)}finally{setBusy(false)}
 };
 let preview=null;try{if(tab==='quotes'&&draft.lines.length)preview=quoteDetails(data,draft.lines)}catch{}
 const qsum=b.quotes.reduce((n,r)=>n+r.total,0),esum=b.expenses.reduce((n,r)=>n+r.amount,0),psum=pending.reduce((n,r)=>n+r.total,0);
 const textInput=(key,props={})=><input value={draft[key]} onChange={e=>set(key,e.target.value)} required {...props}/>;
 const amountInput=<input type="number" min="0.01" max="10000000000" step="0.01" required value={draft.amount} onChange={e=>set('amount',e.target.value)}/>;
 const storeDate=t=>day(t.createdAt);
 const supplierName=id=>b.suppliers.find(s=>s.id===id)?.name||'—';
 const forms=['quotes','suppliers','expenses','returns'].includes(tab);
 const audit=data.audit||[];
 if(!allTabs.length)return null;
 return <>
  {!compact&&<SectionHeader tag="STOCK / SALES RECORDS" title="Supplier & return records" description="Manage only the records relevant to this business category."/>}
  <div className="panel" style={{padding:16}}>
   <div className="tabs" style={{display:allTabs.length===1?"none":undefined,flexWrap:'wrap',gap:4}} role="tablist">{allTabs.map(([k,label])=><button type="button" role="tab" aria-selected={k===tab} className={tab===k?'active':''} key={k} disabled={busy} onClick={()=>selectTab(k)}>{label}</button>)}</div>
   {blocked&&<div className="notice"><ShieldCheck size={20}/> Read-only workspace. Records cannot be changed.</div>}
   {forms&&!blocked&&<form className="form" style={{paddingBlock:16}} onSubmit={save}>
    <fieldset disabled={busy} style={{border:0,margin:0,padding:0,minWidth:0,display:'grid',gap:12}}>
    {tab==='quotes'&&<>
     <div className="form-grid"><Field label="Customer / business">{textInput('customer',{maxLength:180})}</Field><Field label="Valid until">{textInput('validUntil',{type:'date',min:today()})}</Field></div>
     {draft.lines.map((line,i)=><div className="form-grid" key={i}><Field label={'Catalog item '+(i+1)}><select required value={line.productId} onChange={e=>updateLine(i,'productId',e.target.value)}><option value="">Select item</option>{data.products.filter(p=>p.available).map(p=><option key={p.id} value={p.id}>{p.name} · {money(p.price)}</option>)}</select></Field><Field label="Quantity"><input type="number" required min="1" max="1000000" step="1" value={line.qty} onChange={e=>updateLine(i,'qty',e.target.value)}/></Field><Btn variant="secondary" onClick={()=>change(d=>({...d,lines:d.lines.filter((_,idx)=>idx!==i)}))}>Remove item</Btn></div>)}
     <Btn icon={Plus} variant="secondary" disabled={draft.lines.length>=100} onClick={()=>change(d=>({...d,lines:[...d.lines,{productId:'',qty:1}]}))}>Add quote item</Btn>
     <Field label="Notes (optional)">{textInput('notes',{required:false,maxLength:500})}</Field>
     <p className="tiny-note">{preview?'Estimated value: '+money(preview.total)+' (tax '+money(preview.tax)+')':'Select valid catalog items to calculate an estimate.'} A quote does not reserve stock or create an invoice.</p>
    </>}
    {tab==='suppliers'&&<div className="form-grid"><Field label="Supplier name">{textInput('name',{maxLength:180})}</Field><Field label="Business contact / reference">{textInput('contact',{maxLength:180})}</Field></div>}
    {tab==='expenses'&&<><div className="form-grid"><Field label="Expense date">{textInput('occurredOn',{type:'date',max:today()})}</Field><Field label="Amount (INR)">{amountInput}</Field><Field label="Cost category"><select value={draft.expenseCategory} onChange={e=>set("expenseCategory",e.target.value)}>{expenseCategories.map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Invoice / document reference">{textInput('reference',{required:false,maxLength:180})}</Field></div><Field label="Expense description">{textInput('description',{maxLength:180})}</Field><p className="tiny-note">Record an actual documented cost. Does not initiate or verify a payment.</p></>}
    {tab==='returns'&&<><Field label="Original paid invoice"><select required value={draft.invoiceId} onChange={e=>set('invoiceId',e.target.value)}><option value="">Select paid invoice</option>{data.orders.filter(o=>o.status==='Paid').map(o=><option key={o.id} value={o.id} disabled={requestRemaining(data,o.id)<=0}>{o.id} · {o.customer} · {money(o.total)}</option>)}</select></Field><Field label="Requested return / refund value (INR)">{amountInput}</Field>{draft.invoiceId&&<p className="tiny-note">Remaining unrequested invoice value: {money(requestRemaining(data,draft.invoiceId))}</p>}<Field label="Reason"><textarea required maxLength={500} value={draft.reason} onChange={e=>set('reason',e.target.value)}/></Field><p className="tiny-note">Request only. No refund, credit note, restocking, or invoice modification is performed.</p></>}
    </fieldset>
    {error&&<p role="alert" style={{color:'#a32424'}}>{error}</p>}
    <button type="submit" className={`btn primary${busy?' is-loading':''}`} disabled={busy||(tab==='quotes'&&!preview)} aria-busy={busy||undefined}>{busy&&<span className="btn-spinner" aria-hidden="true"/>}<span>{busy?'Saving…':{quotes:'Save quotation',suppliers:'Save supplier',expenses:'Record expense',returns:'Record return request'}[tab]}</span></button>
   </form>}
   {tab==='quotes'&&<Records heads={['Reference','Customer','Items','Validity','Estimate','Type']} rows={b.quotes.map(r=>[r.id,r.id,r.customer,r.items.map(i=>i.name+' × '+i.qty).join(', '),r.validUntil,money(r.total),'Quotation only'])}/>}
   {tab==='suppliers'&&<Records heads={['Created','Supplier','Contact']} rows={b.suppliers.map(s=>[s.id,storeDate(s),s.name,s.contact])}/>}
   {tab==='expenses'&&<Records heads={['Date','Cost category','Description','Reference','Amount']} rows={b.expenses.map(r=>[r.id,r.occurredOn,r.category||'Other',r.description,r.reference,money(r.amount)])}/>}
   {tab==='receivables'&&<><p className="tiny-note">Derived from original pending invoices. To record verified payment, use Orders / Invoices.</p><Records heads={['Invoice','Customer','Date','Pending amount','Status']} rows={pending.map(r=>[r.id,r.id,r.customer,storeDate(r),money(r.total),<Status v="Pending"/>])}/></>}
   {tab==='returns'&&<Records heads={['Date','Original invoice','Requested amount','Reason','Status']} rows={b.returns.map(r=>[r.id,storeDate(r),r.invoiceId,money(r.amount),r.reason,'Requested · Not refunded'])}/>}
   {tab==='audit'&&<><p className="tiny-note">Workspace activity history; not a tamper-proof regulatory audit record.</p><Btn variant="secondary" icon={Download} onClick={()=>saveCSV('workspace-activity.csv',[['Date','Action','Reference'],...audit.map(a=>[a.date,a.action,a.detail])])}>Export activity</Btn><Records heads={['Date / time','Action','Reference']} rows={audit.slice(0,200).map((r,i)=>[i,r.date,r.action,r.detail])}/></>}
  </div>
 </>;
}
export default BusinessOperations;
