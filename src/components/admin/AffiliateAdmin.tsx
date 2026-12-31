// @ts-nocheck
'use client';
import React,{useEffect,useState} from 'react';
import {Wallet,Users,RefreshCw,CheckCircle2,Search} from 'lucide-react';
import {Btn,Empty,Status} from '@/components/shared/ui';
import {api} from '@/lib/api';
import {marketMoney} from '@/lib/shared/marketPlans';

const grid={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:12};
const row={display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,minWidth:0};
const stack={display:'flex',flexDirection:'column',gap:12,minWidth:0};
const panel={padding:16,minWidth:0};
const muted={fontSize:13,color:'var(--muted,#64748b)',lineHeight:1.5};
const date=x=>{const d=new Date(x);return x&&!Number.isNaN(d.getTime())?d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—'};
const list=x=>Array.isArray(x)?x:[];
const amount=(v,c)=>Number.isSafeInteger(v)&&c?marketMoney(v,c):'—';
const pending=v=>['earned','pending','unpaid','pending payout'].includes(String(v||'').toLowerCase());
const commissionKey=c=>JSON.stringify([c.affiliateId,c.vendorId,c.month]);
/**
 * Admin-only affiliate records. Recording payout is an accounting action, not
 * payment initiation. Amount/status are obtained from the server, never fabricated.
 */
export function AffiliateAdmin({blocked=false}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[query,setQuery]=useState(''),[status,setStatus]=useState('All'),[selected,setSelected]=useState(null),[reference,setReference]=useState(''),[confirmed,setConfirmed]=useState(false);
 async function refresh(){setError('');setBusy(true);try{setData(await api('/api/admin/affiliates'))}catch(e){setError(e.message)}finally{setBusy(false)}}
 useEffect(()=>{refresh()},[]);
 useEffect(()=>{if(selected)requestAnimationFrame(()=>document.getElementById('affiliate-payout-form')?.scrollIntoView({block:'start',behavior:'smooth'}))},[selected]);
 const summaries=list(data?.affiliates);
 const affiliates=summaries.map(summary=>({...summary.affiliate,referralCount:summary.referralCount,referrals:summary.referrals,totals:summary.totals}));
 const commissions=summaries.flatMap(summary=>list(summary.commissions).map(record=>({...record,affiliateId:record.affiliateId||summary.affiliate?.id,affiliateName:summary.affiliate?.name})));
 const referrals=summaries.flatMap(summary=>list(summary.referrals).map(record=>({...record,affiliateId:summary.affiliate?.id,affiliateName:summary.affiliate?.name})));
 const totalMap=new Map();
 for(const summary of summaries)for(const item of list(summary.totals)){
  if(typeof item.currency!=='string')continue;
  const current=totalMap.get(item.currency)||{currency:item.currency,subscriptionSales:0,earned:0,paid:0,unpaid:0};
  for(const key of ['subscriptionSales','earned','paid','unpaid'])if(Number.isSafeInteger(item[key]))current[key]+=item[key];
  totalMap.set(item.currency,current);
 }
 const totals=[...totalMap.values()];
 const match=(...values)=>values.some(v=>String(v||'').toLowerCase().includes(query.toLowerCase()));
 const byAffiliate=id=>affiliates.find(a=>(a.id||a.affiliateId)===id);
 const rows=commissions.filter(c=>(status==='All'||(status==='Pending'?pending(c.status||c.payoutStatus):String(c.status||c.payoutStatus).toLowerCase()===status.toLowerCase()))&&match(c.id,c.month,c.currency,c.affiliateName,c.vendorName,c.category,byAffiliate(c.affiliateId)?.name,byAffiliate(c.affiliateId)?.email));
 const display=affiliates.filter(a=>match(a.name,a.email,a.country,a.referralCode,a.code));
 const selectedRow=commissions.find(c=>commissionKey(c)===selected);
 async function recordPayout(e){
  e.preventDefault();
  if(blocked||busy||!selectedRow||!pending(selectedRow.status||selectedRow.payoutStatus))return;
  if(!confirmed||reference.trim().length<3){setError('Confirm that payment was already sent and enter its reference.');return;}
  setBusy(true);setError('');setMessage('');
  try{
   const updatedSummary=await api('/api/admin/affiliates/payout',{method:'POST',body:{affiliateId:selectedRow.affiliateId,vendorId:selectedRow.vendorId,month:selectedRow.month,reference:reference.trim()}});
   setMessage('Manual payout record saved. No payment was sent by this application.');
   setSelected(null);setReference('');setConfirmed(false);
   if(updatedSummary?.affiliate?.id){
    setData(prev=>prev?{...prev,affiliates:list(prev.affiliates).map(a=>a?.affiliate?.id===updatedSummary.affiliate.id?updatedSummary:a)}:prev);
   }else{
    setData(await api('/api/admin/affiliates'));
   }
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="affiliate-admin" style={stack}>
  <header style={row}><div><div className="eyebrow">SUPER ADMIN / AFFILIATES</div><h1>Affiliate partners</h1><p style={muted}>Referral registrations, actual received subscription fees, and manual commission payouts.</p></div><Btn variant="secondary" icon={RefreshCw} onClick={refresh} loading={busy} loadingText="Refreshing…">Refresh records</Btn></header>
  <div className="notice"><b>Program terms:</b> 15% commission on qualifying actual Received fees for the first six subscription months. No commission on trial, waived, pending or failed fees. Currency amounts remain separate. Payouts recorded here are manual and do not initiate any transfer.</div>
  {error&&<p role="alert" className="error">{error}</p>}{message&&<p role="status" className="notice">{message}</p>}
  {!data?<div className="panel" style={panel}>{busy?'Loading affiliate records…':'No data loaded. Refresh to retry.'}</div>:<>
  <div style={grid}>
    <article className="panel" style={{...panel,...stack}}><div style={row}><b>Affiliate partners</b><Users size={20}/></div><h2>{data.affiliateCount??affiliates.length}</h2></article>
    <article className="panel" style={{...panel,...stack}}><div style={row}><b>Referred registrations</b><Users size={20}/></div><h2>{data.referralCount??data.counts?.referrals??referrals.length}</h2><p style={muted}>Registrations do not equal paid sales.</p></article>
    {totals.map((t,i)=>{const currency=t.currency||t.currencyCode;return <article className="panel" style={{...panel,...stack}} key={currency+i}><div style={row}><b>{currency} totals</b><Wallet size={19}/></div>{[['Eligible received fees',t.subscriptionSales??t.eligibleFees??t.receivedFees??t.eligibleFeeTotal??t.feeTotal],['Commission accrued',t.earned??t.commissionTotal??t.totalCommission??t.commission],['Pending payout',t.pending??t.pendingCommission??t.pendingPayout??t.unpaid],['Paid out (recorded)',t.paid??t.paidCommission??t.paidPayout]].map(([k,v])=><div key={k} style={row}><span style={muted}>{k}</span><strong>{amount(v,currency)}</strong></div>)}</article>})}
  </div>
  <section className="panel" style={{...panel,...stack}}><h2>Search and filter</h2><div style={grid}><label className="field"><span>Search partners / commission records</span><input aria-label="Search affiliates" placeholder="Name, email, code, month or ID" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="field"><span>Commission status</span><select value={status} onChange={e=>setStatus(e.target.value)}><option>All</option><option>Pending</option><option>Paid</option></select></label></div></section>
  <section className="panel" style={{...panel,...stack}}><h2>Affiliate directory</h2>{!display.length?<Empty icon={Users} title="No matching partners" detail="Affiliate registrations appear here."/>:display.map(a=><article key={a.id||a.affiliateId||a.email} className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={row}><div><b>{a.name||'Affiliate'}</b><p style={muted}>{a.email||'—'} · {a.country||'—'}</p></div><Status v={a.status||'Registered'}/></div><div style={grid}><div><small style={muted}>Code</small><p>{a.referralCode||a.code||'—'}</p></div><div><small style={muted}>Referred registrations</small><p>{a.referralCount??a.referralsCount??(Array.isArray(a.referrals)?a.referrals.length:'—')}</p></div><div><small style={muted}>Joined</small><p>{date(a.createdAt||a.joinedAt)}</p></div></div></article>)}</section>
  {referrals.length>0&&<section className="panel" style={{...panel,...stack}}><h2>Referred subscription accounts</h2>{referrals.filter(r=>match(r.businessName,r.vendorName,r.category,r.country,byAffiliate(r.affiliateId)?.name,r.affiliateName)).map((r,i)=><article key={r.vendorId||r.id||r.referralId||i} style={{...row,borderBottom:'1px solid var(--border,#e2e8f0)',padding:'10px 0'}}><div><b>{r.businessName||r.vendorName||r.category||'Referred business'}</b><p style={muted}>{r.category||r.businessType||''} · {r.country||''} · {byAffiliate(r.affiliateId)?.name||r.affiliateName||'Affiliate'}</p></div><Status v={r.status||r.accountStatus||r.subscriptionStatus||'Registered'}/></article>)}</section>}
  <section className="panel" style={{...panel,...stack}}><h2>Commission and payout records</h2>{!rows.length?<Empty icon={Wallet} title="No matching commission records" detail="Qualifying received fees create commission records."/>:rows.map((c,i)=>{const id=commissionKey(c),currency=c.currency||c.currencyAtIssue,current=c.status||c.payoutStatus;return <article key={id||i} className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={row}><div style={{minWidth:0}}><b>{c.affiliateName||byAffiliate(c.affiliateId)?.name||'Affiliate'}</b><p style={muted}>{c.month||c.period||'Subscription fee'} · {c.vendorName||c.businessName||c.category||'Referred account'}</p></div><Status v={current||'Unspecified'}/></div><div style={grid}><div><small style={muted}>Eligible fee received</small><p><b>{amount(c.fee??c.receivedFee??c.eligibleFee,currency)}</b></p></div><div><small style={muted}>Commission</small><p><b>{amount(c.amount??c.commissionAmount??c.commission,currency)}</b></p></div><div><small style={muted}>Received / paid</small><p>{date(c.receivedAt)} / {date(c.paidAt)}</p></div></div>{(c.reference||c.payoutReference)&&<p style={muted}>Payout reference: {c.reference||c.payoutReference}</p>}{c.affiliateId&&c.vendorId&&c.month&&pending(current)&&<Btn icon={CheckCircle2} variant="secondary" disabled={blocked||busy} onClick={()=>{setSelected(id);setReference('');setConfirmed(false);setError('');setMessage('')}}>Record already-paid payout</Btn>}</article>})}</section>
  {selectedRow&&<section id="affiliate-payout-form" role="region" aria-label="Record manual affiliate payout" className="panel" style={{...panel,...stack,border:'2px solid #087f5b'}}><div style={row}><h2>Record external payout</h2><Btn variant="secondary" onClick={()=>{setSelected(null);setReference('');setConfirmed(false)}} disabled={busy}>Cancel</Btn></div><p>Record {amount(selectedRow.amount??selectedRow.commissionAmount??selectedRow.commission,selectedRow.currency||selectedRow.currencyAtIssue)} as paid only after HYNOX has actually paid this affiliate outside the application.</p><form className="form" onSubmit={recordPayout}><label className="field"><span>Bank / payment reference</span><input required aria-label="Payout payment reference" maxLength={160} minLength={3} value={reference} onChange={e=>setReference(e.target.value)} placeholder="UTR or manual settlement reference"/></label><label className="check-label"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} required/> I confirm the money has already been paid externally.</label><button type="submit" className={`btn primary${busy?' is-loading':''}`} disabled={blocked||busy||!confirmed||reference.trim().length<3} aria-busy={busy||undefined}>{busy&&<span className="btn-spinner" aria-hidden="true"/>}<span>{busy?'Saving…':'Save manual payout record'}</span></button></form></section>}
  </>}
 </div>
}
export default AffiliateAdmin;
