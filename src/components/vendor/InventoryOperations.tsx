// @ts-nocheck
'use client';
import React,{useState} from 'react';
import {money,cents,uid} from '@/lib/shared/model';
import {applyInventoryOperation,inventoryCapabilities,inventoryState} from '@/lib/shared/InventoryOperationsModel';
import {SectionHeader} from '@/components/shared/ui';

const blank=()=>({productId:'',supplierId:'',godownId:'',reference:'',quantity:'',cost:'',price:'',name:'',contact:'',sku:'',description:'',size:'',color:'',batch:'',expiry:'',serials:'',lookup:''});
function Field({label,value,onChange,type='text',required=false,...props}){
 return <label className="field"><span>{label}</span><input {...props} type={type} required={required} value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
function Select({label,value,onChange,rows,required=true,render=x=>x.name}){
 return <label className="field"><span>{label}</span><select required={required} value={value} onChange={e=>onChange(e.target.value)}><option value="">{required?'Select…':'Not specified'}</option>{rows.map(x=><option key={x.id} value={x.id}>{render(x)}</option>)}</select></label>;
}
const productLabel=p=>p.name+(p.sku?' · '+p.sku:'')+(p.tracking?' · '+p.stock+' stock':' · untracked');
const rowStyle={padding:'12px 0',borderBottom:'1px solid var(--line, #e5e7eb)',overflowWrap:'anywhere'};

export function InventoryOperations({data,setData,notify,blocked=false}){
 const caps=inventoryCapabilities(data.profile.type),i=inventoryState(data);
 const [tab,setTab]=useState('receipt'),[f,setF]=useState(blank),[error,setError]=useState(''),[saving,setSaving]=useState(false);
 if(!caps.supported)return null;
 const tabs=[['receipt','Stock receipts'],['supplier','Suppliers'],...(caps.variants?[['variant','SKU variants']]:[]),...(caps.wholesale?[['godown','Godowns'],['price','Tier pricing'],['unit','Units']]:[])];
 const active=tabs.some(x=>x[0]===tab)?tab:'receipt';
 const set=(k,v)=>setF(prev=>({...prev,[k]:v}));
 const field=(k,label,options={})=><Field key={k} label={label} value={f[k]} onChange={v=>set(k,v)} {...options}/>;
 const productSelect=<Select label="Catalog product" value={f.productId} onChange={v=>set('productId',v)} rows={data.products} render={productLabel}/>;
 const product=data.products.find(p=>p.id===f.productId);
 const commit=async e=>{
   e.preventDefault();if(blocked||saving)return;setError('');
   const action={...f,kind:active,id:uid(),costMinor:f.cost.trim()===''?'':cents(f.cost),priceMinor:f.price.trim()===''?'':cents(f.price)};
   try{applyInventoryOperation(data,action);setSaving(true);const saved=await setData(d=>applyInventoryOperation(d,action));if(saved===false){setError('Inventory record was not saved. Reload saved data before retrying.');return;}setF(blank());notify?.('Inventory record saved.')}
   catch(err){setError(err.message);notify?.(err.message);}finally{setSaving(false);}
 };
 return <section aria-label="Advanced inventory operations" style={{marginTop:20,minWidth:0}}>
   <SectionHeader tag="INVENTORY OPERATIONS" title="Stock & purchasing" description="Receive stock into the catalog and maintain sourcing records."/>
   <div className="panel" style={{padding:16}}>
     <div className="filter-row" aria-label="Inventory operations" style={{flexWrap:'wrap'}}>{tabs.map(([key,label])=><button type="button" key={key} className={'chip '+(active===key?'selected':'')} aria-pressed={active===key} disabled={saving} onClick={()=>{setTab(key);setF(blank());setError('')}}>{label}</button>)}</div>
     {blocked&&<p role="status" className="tiny-note">This workspace is read-only. New inventory records cannot be saved.</p>}
     <form className="form" onSubmit={commit} style={{marginTop:16}}>
       <fieldset disabled={blocked||saving} style={{border:0,padding:0,margin:0,minWidth:0}}>
         <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:12}}>
         {active==='supplier'&&<>{field('name','Supplier name',{required:true})}{field('contact','Business contact / reference')}</>}
         {active==='godown'&&<>{field('name','Godown / warehouse name',{required:true})}{field('contact','Location / reference')}</>}
         {active==='receipt'&&<>
           <label className="field"><span>Find product by exact SKU (keyboard input)</span><input value={f.lookup} placeholder="Type SKU and press Enter" onChange={e=>set('lookup',e.target.value)} onKeyDown={e=>{if(e.key!=='Enter')return;e.preventDefault();const matches=data.products.filter(p=>p.sku&&p.sku.toLowerCase()===f.lookup.trim().toLowerCase());if(matches.length!==1){setError('Enter an exact, unique SKU.');return;}set('productId',matches[0].id);setError('');}}/></label>
           {productSelect}<Select label="Supplier" value={f.supplierId} onChange={v=>set('supplierId',v)} rows={i.suppliers}/>
           {field('reference','Invoice / receipt reference',{required:true})}{field('quantity','Received quantity',{type:'number',required:true,min:1,max:1000000,step:1})}{field('cost','Purchase cost per unit (₹)',{type:'number',required:true,min:0,step:'0.01',max:1e10})}
           {caps.batches&&<>{field('batch','Batch / lot number (optional)')}{field('expiry','Expiry date (optional)',{type:'date'})}</>}
           {caps.serials&&<label className="field"><span>Serial numbers or IMEI (optional; one per unit)</span><textarea value={f.serials} onChange={e=>set('serials',e.target.value)} placeholder="One identifier per line" rows={4}/></label>}
           {caps.wholesale&&<Select label="Received at godown (optional)" value={f.godownId} onChange={v=>set('godownId',v)} rows={i.godowns} required={false}/>}
         </>}
         {active==='variant'&&<>{productSelect}{field('name','Variant catalog name',{required:true})}{field('sku','Unique SKU / code',{required:true})}{field('size','Size')}{field('color','Color')}{field('price','Selling price (₹)',{required:true,type:'number',min:0,max:1e10,step:'0.01'})}{field('description','Variant description')}</>}
         {active==='price'&&<>{productSelect}{field('name','Tier / customer name',{required:true})}{field('quantity','Minimum quantity',{required:true,type:'number',min:1,max:1000000,step:1})}{field('price','Quoted price per unit (₹)',{required:true,type:'number',min:0,max:1e10,step:'0.01'})}</>}
         {active==='unit'&&<>{productSelect}{field('name','Selling / stock unit',{required:true,placeholder:'e.g. carton, piece, bag',maxLength:28})}{field('quantity','Minimum order quantity',{required:true,type:'number',min:1,max:1000000,step:1})}</>}
         </div>
         {active==='receipt'&&<><p className="tiny-note">Select a tracked product. Receipt quantities are whole catalog units; receiving increases actual POS stock. Purchase costs are records, not supplier payments or accounting entries.</p>{!i.suppliers.length&&<p className="tiny-note">Add a supplier first in the Suppliers tab.</p>}{product&&!product.tracking&&<p className="error">Enable stock tracking for this product in the catalog first.</p>}{caps.batches&&<p className="tiny-note">Batch and expiry data describe received lots only. Checkout does not choose batches or automatically block expired stock.</p>}{caps.serials&&<p className="tiny-note">Serials / IMEI are received identifiers; checkout does not assign them to sales or track warranties.</p>}{caps.wholesale&&<p className="tiny-note">Godown identifies where goods were received. Current stock is pooled; no per-godown balances or transfers.</p>}</>}
         {active==='variant'&&<p className="tiny-note">Creates a separate sellable SKU in the actual POS catalog with zero opening stock. Receive stock against the new SKU.</p>}
         {active==='price'&&<p className="tiny-note">These saved quote references do not automatically override checkout prices. Use the catalog price when billing.</p>}
         {active==='unit'&&<p className="tiny-note">Updates the actual wholesale catalog unit and minimum used by POS. No automatic stock conversions or fractional quantities.</p>}
         {error&&<p role="alert" className="error">{error}</p>}
         <div style={{marginTop:12}}><button className={`btn primary${saving?' is-loading':''}`} disabled={saving} aria-busy={saving||undefined} type="submit">{saving&&<span className="btn-spinner" aria-hidden="true"/>}<span>{saving?'Saving…':active==='receipt'?'Receive stock':active==='variant'?'Create POS SKU':active==='unit'?'Update catalog unit':'Save record'}</span></button></div>
       </fieldset>
     </form>
   </div>
   <div className="panel" style={{padding:16,marginTop:14}}>
     {active==='receipt'&&<><h2>Received stock history</h2>{i.receipts.length===0&&<p>No purchases recorded.</p>}{i.receipts.map(r=><article key={r.id} style={rowStyle}><b>{r.productName} · +{r.quantity} units · {money(r.totalMinor)}</b><p>{r.supplierName} · {r.reference} · {r.createdAt.slice(0,10)} · {money(r.costMinor)}/unit</p>{r.batch&&<p>Batch {r.batch}{r.expiry&&(' · Expiry '+r.expiry+(r.expiry<new Date().toISOString().slice(0,10)?' (past date)':''))}</p>}{r.godownName&&<p>Received at {r.godownName}</p>}{r.serials?.length>0&&<p>Received serials: {r.serials.join(', ')}</p>}</article>)}</>}
     {active==='supplier'&&<><h2>Suppliers</h2>{!i.suppliers.length&&<p>No suppliers recorded.</p>}{i.suppliers.map(r=><article key={r.id} style={rowStyle}><b>{r.name}</b><p>{r.contact}</p></article>)}</>}
     {active==='godown'&&<><h2>Receiving locations</h2>{!i.godowns.length&&<p>No locations recorded.</p>}{i.godowns.map(r=><article key={r.id} style={rowStyle}><b>{r.name}</b><p>{r.contact} · {i.receipts.filter(x=>x.godownId===r.id).length} receipt records</p></article>)}</>}
     {active==='price'&&<><h2>Saved quote prices</h2>{!i.prices.length&&<p>No pricing references recorded.</p>}{i.prices.map(r=><article key={r.id} style={rowStyle}><b>{r.productName} · {r.customer}</b><p>{r.minimum}+ units · {money(r.priceMinor)} / unit</p></article>)}</>}
     {active==='variant'&&<><h2>Catalog SKUs</h2>{data.products.filter(p=>p.sku).map(p=><article key={p.id} style={rowStyle}><b>{p.name} · {p.sku}</b><p>{money(p.price)} · {p.tracking?p.stock+' units':'Untracked'}</p></article>)}</>}
     {active==='unit'&&<><h2>Catalog units</h2>{data.products.map(p=><article key={p.id} style={rowStyle}><b>{p.name}</b><p>{p.details?.Unit||p.unit||'piece'} · Minimum {p.minOrderQty||1}</p></article>)}</>}
   </div>
 </section>;
}
export default InventoryOperations;
