// @ts-nocheck
'use client';
import {formatPrice,taxLabel} from '@/lib/shared/approvedPricing';
import {marketMoney} from '@/lib/shared/marketPlans';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {LayoutDashboard,ShoppingCart,Layers3,ReceiptText,ChartNoAxesCombined,Settings,Plus,Minus,Search,ArrowUpRight,ChevronDown,ChevronRight,Menu,X,Check,CheckCircle2,AlertCircle,Coffee,CupSoda,Croissant,Cookie,Sandwich,Utensils,Package,ShoppingBasket,Milk,Scissors,Shirt,Smartphone,Wrench,Wallet,IndianRupee,Users,TrendingUp,Download,Printer,MessageCircle,Copy,QrCode,CreditCard,Clock,Boxes,SquarePen,Trash2,RefreshCw,Info,ArrowLeft,Phone,ShieldCheck,CalendarDays,Banknote,ListFilter,Tag,Store,FileText,Mic,Sparkles,Send,Volume2,Bot,MessageSquare,StopCircle,Gamepad2,Monitor,Timer,KeyRound,Mail} from 'lucide-react';
import {api,STORAGE_MODE} from '@/lib/api';
import {BUSINESS_TYPES,PAYMENTS,money,cents,day,uid,sampleProducts,initialState,calculate,recordOrder,aggregate,filterOrders,receiptText,saveCSV,whatsappLink,receiptShareMessage,upiPaymentURI,vendorStatus,vendorMonth,sessionCharge,categoryList,categoryPlan,prepareMonthlyFees,loyaltyPhone,rewardProgress,rewardQuote,rewardBillTotals,rewardPendingOrder,adminCustomerRows,voicePrefs,normalizeAssistantCommand,assistantCatalogItems,wholesaleUnit,validateWholesaleQuantity,MAX_WHOLESALE_QUANTITY,completePendingGroupBill,orderCustomerEntries} from '@/lib/shared/model';
import {NAV,ICONS,NICHE,orderTypes,defaultOrderType,CATALOG_WORDS,catalogWords,PAY_ICONS,periods} from '@/lib/shared/config';
import {Brand,Btn,Empty,Status,SectionHeader,Metric,DateFilter,useDialogLock,Modal} from '@/components/shared/ui';
import {UPIImageField} from './receipt';
import {VoicePreferences} from './voice';
import {orderRows} from './records';

const validVpa=s=>/^[A-Za-z0-9][A-Za-z0-9._-]{1,255}@[A-Za-z0-9][A-Za-z0-9.-]{1,63}$/.test(s.trim());

function SettingsPage({data,setData,notify,tab,setTab,subscription,readOnly=false}){const [profile,setProfile]=useState(data.profile),[saving,setSaving]=useState(false),dirty=useRef(false);useEffect(()=>{if(!dirty.current)setProfile(data.profile)},[data.profile]);const set=(key,value)=>{dirty.current=true;setProfile(p=>({...p,[key]:value}))};const save=async e=>{e?.preventDefault();if(saving)return;if(!profile.name.trim()){notify('Business name is required.');return}setSaving(true);try{const ok=await setData(d=>({...d,profile:{...profile,taxRate:Math.min(100,Math.max(0,Number(profile.taxRate)||0))},audit:[{date:new Date().toISOString(),action:'Settings updated',detail:tab},...d.audit]}));if(ok!==false){dirty.current=false;notify('Settings saved.')}}finally{setSaving(false)}};return <><SectionHeader tag="STORE CONFIGURATION" title="Settings" description="Customize your business profile, taxes, receipts and UPI collection setup."/><div className="settings-grid"><nav className="panel settings-nav">{[['profile',Store,'Business profile'],['tax',FileText,'GST & receipts'],['upi',QrCode,'UPI payment setup'],['subscription',Wallet,'Subscription & plan'],['security',KeyRound,'Password & security'],['voice',Mic,'Voice assistant settings'],['support',MessageCircle,'Customer support'],['demo',ShieldCheck,'Workspace information']].map(([k,Icon,label])=><button key={k} onClick={()=>setTab(k)} className={tab===k?'active':''}><Icon size={19}/>{label}<ChevronRight size={17}/></button>)}</nav><form className="panel form settings-form" onSubmit={save}>{tab==='profile'&&<><h2>Business details</h2><p>These appear on your customer receipts.</p><div className="form-grid">{[['name','Business name'],['branch','Branch name'],['cashier','Cashier name'],['terminal','Terminal ID'],['address','Street address'],['city','City'],['state','State'],['stateCode','State code'],['postal','Postal code']].map(([k,l])=><label className="field" key={k}><span>{l}</span><input value={profile[k]} onChange={e=>set(k,e.target.value)}/></label>)}<label className="field"><span>Business type</span><input readOnly value={profile.type}/><small>Business category is controlled by Super Admin.</small></label><label className="field"><span>Default order type</span><select aria-label="Default order type" value={defaultOrderType(profile)} onChange={e=>set('defaultOrderType',e.target.value)}>{orderTypes(profile).map(x=><option key={x}>{x}</option>)}</select><small>Automatically selected for each new bill. Cashier can change it per order.</small></label><label className="field"><span>Business WhatsApp (optional)</span><input inputMode="tel" value={profile.whatsapp} onChange={e=>set('whatsapp',e.target.value)}/></label><label className="field"><span>Country / currency</span><input readOnly value={`${data.profile.country||'India'} • INR (₹)`}/></label></div></>}{tab==='tax'&&<><h2>GST & receipt configuration</h2><label className="field"><span>Optional connected printer receipt width</span><select aria-label="Printer paper size" value={profile.printWidth||"a4"} onChange={e=>set("printWidth",e.target.value)}><option value="a4">A4 / standard printer</option><option value="80">80 mm thermal</option><option value="58">58 mm thermal</option></select><small>Connect a supported printer through your operating system. PDF sharing remains the default.</small></label><p>Set the default tax display and rate. Confirm the applicable rate with your accountant.</p><div className="form-grid"><label className="field"><span>GSTIN / Tax number</span><input value={profile.gstin} placeholder="Enter registered tax number" onChange={e=>set('gstin',e.target.value)}/></label><label className="field"><span>Tax label</span><input value={profile.taxLabel} onChange={e=>set('taxLabel',e.target.value)}/></label><label className="field"><span>Default tax rate (%)</span><input aria-label="Default tax rate (%)" type="number" min="0" max="100" step="0.01" value={profile.taxRate} onChange={e=>set('taxRate',e.target.value)}/></label><label className="field"><span>GST price calculation</span><select aria-label="GST price calculation" value={profile.taxMode||'exclusive'} onChange={e=>set('taxMode',e.target.value)}><option value="exclusive">Tax excluded (add GST to price)</option><option value="inclusive">Tax included (GST included in listed price)</option></select><small>Applies when GST is enabled.</small></label><label className="field"><span>Google review URL</span><input value={profile.reviewURL} onChange={e=>set('reviewURL',e.target.value)}/></label></div><label className="check-label"><input type="checkbox" checked={profile.taxEnabled} onChange={e=>set('taxEnabled',e.target.checked)}/> Enable GST at new checkout</label><label className="check-label"><input type="checkbox" checked={profile.showGST} onChange={e=>set('showGST',e.target.checked)}/> Show GSTIN on receipts</label><label className="field"><span>Vendor website / customer link</span><input value={profile.vendorLink||''} onChange={e=>set('vendorLink',e.target.value)} placeholder="https://…"/></label><label className="check-label"><input type="checkbox" checked={!!profile.showVendorLink} onChange={e=>set('showVendorLink',e.target.checked)}/> Include vendor link in thank-you message</label><label className="check-label"><input type="checkbox" checked={profile.showReview} onChange={e=>set('showReview',e.target.checked)}/> Include Google review link in receipts</label></>}{tab==='upi'&&<><h2>UPI QR setup</h2><p>Upload your own reusable payment QR once. Customers scan it and enter the amount displayed on their bill.</p><UPIImageField profile={profile} set={set} notify={notify}/><div className="notice"><ShieldCheck size={22}/><div><b>Manual payment recording</b><p>Check the received amount in your bank or UPI app before recording it as paid. Dynamic merchant QR and gateway integrations are deferred.</p></div></div></>}{tab==='security'&&<AccountSecurityTab notify={notify} readOnly={readOnly}/>}{tab==='voice'&&<><h2>Voice assistant settings</h2><p>HYNOX Voice AI is not integrated yet. Once available, you will be able to configure language, voice style, and speaking pace here.</p><VoicePreferences/></>}{tab==='subscription'&&<><h2>Subscription & plan</h2><p>HYNOX platform subscription, separate from payments collected from your customers.</p><div className="metrics three"><Metric label="Business category" value={data.profile.type} icon={Store} detail="Managed by Super Admin"/><Metric label="Monthly plan" value={subscription.plan.fee===null?'Not configured':marketMoney(subscription.plan.fee,subscription.plan.currency||'INR')} icon={Wallet} detail={taxLabel(subscription.plan.country)+" · base price"}/><Metric label="Account status" value={subscription.status} icon={ShieldCheck} detail="Managed by Super Admin"/></div><div className="notice"><CalendarDays size={20}/><div><b>Monthly subscription estimate</b><p>{formatPrice(subscription.quote?.subtotal??subscription.plan.fee,subscription.plan.currency)} / month {taxLabel(subscription.plan.country)}</p>{subscription.quote?.seatFee>0&&<p>{subscription.quote.staffCount} staff + {subscription.quote.chefCount} chefs × {formatPrice(subscription.quote.seatFee,subscription.plan.currency)} each = {formatPrice(subscription.quote.addOns,subscription.plan.currency)} add-ons.</p>}{subscription.quote?.total!=null&&<p>Estimated total including GST: {formatPrice(subscription.quote.total,subscription.plan.currency)}</p>}<b>Current month subscription record</b><p>{subscription.monthly.fee===null?'No monthly payment record created yet.':marketMoney(subscription.monthly.fee,subscription.monthly.currency||'INR')+' · '+subscription.monthly.status}</p><p>Contact customer support if you need help with your plan.</p></div></div><div className="notice"><CreditCard size={20}/><div><b>PhonePe payments planned</b><p>Online payment and automatic renewal are not connected. No online subscription payment is collected here yet.</p></div></div></>}{tab==='support'&&<SupportTickets data={data} setData={setData} notify={notify}/>}{tab==='demo'&&<><h2>Workspace information</h2><p>Items, orders, settings and customer information are saved to your server. Online bank confirmation and WhatsApp API sending are not connected.</p><p>Billing, customers, invoices and manual payment QR setup are available in this workspace.</p><Btn icon={Download} variant="secondary" onClick={()=>saveCSV(`hynox-bills-backup-${day(new Date())}.csv`,orderRows(data.orders))}>Export bills</Btn></>}{tab!=='demo'&&tab!=='support'&&tab!=='subscription'&&tab!=='security'&&tab!=='voice'&&<div className="modal-footer"><button type="submit" className={`btn primary${saving?' is-loading':''}`} disabled={saving} aria-busy={saving||undefined}>{saving?<span className="btn-spinner" aria-hidden="true"/>:<CheckCircle2 size={18}/>}<span>{saving?'Saving…':'Save settings'}</span></button></div>}</form></div></>}

let cachedAccountUser=null;

function AccountSecurityTab({notify,readOnly=false}){
 const [account,setAccount]=useState(()=>cachedAccountUser);
 const [loading,setLoading]=useState(()=>!readOnly&&!cachedAccountUser);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [cooldown,setCooldown]=useState(0);

 useEffect(()=>{
  if(readOnly||cachedAccountUser){setLoading(false);return;}
  api('/api/auth/me')
   .then(u=>{cachedAccountUser=u;setAccount(u)})
   .catch(()=>setError('Could not load account details.'))
   .finally(()=>setLoading(false));
 },[readOnly]);

 useEffect(()=>{
  if(cooldown<=0)return;
  const t=setTimeout(()=>setCooldown(c=>Math.max(0,c-1)),1000);
  return ()=>clearTimeout(t);
 },[cooldown]);

 const sendResetLink=async()=>{
  setError('');
  setMessage('');
  setBusy(true);
  try{
   const res=await api('/api/auth/password-reset/request',{method:'POST',body:{}});
   const msg=res.message||`Password reset link sent to ${account?.email||'your email'}.`;
   setMessage(msg);
   setCooldown(30);
   notify('Password reset link sent to your email.');
  }catch(err){
   setError(err?.message||'Could not send password reset link.');
  }finally{
   setBusy(false);
  }
 };

 if(readOnly){
  return <><h2>Password & security</h2><div className="notice"><ShieldCheck size={20}/><div><b>Read-only inspection</b><p>Password management is disabled while inspecting a vendor workspace as Super Admin.</p></div></div></>;
 }

 return <>
  <h2>Password & security</h2>
  <p>Manage your login password securely using a single-use email reset link.</p>
  {loading?<p className="tiny-note">Loading account details…</p>:<>
   <div className="form-grid">
    <label className="field"><span>Login mobile number</span><input readOnly value={account?.login||'—'}/></label>
    <label className="field"><span>Verified email address</span><input readOnly value={account?.email||'No email linked'}/></label>
   </div>
   {STORAGE_MODE==='local'&&<div className="notice"><AlertCircle size={20}/><div><b>Local demo mode</b><p>Sending password reset emails via Brevo requires server API mode (<code>NEXT_PUBLIC_STORAGE_MODE=api</code>).</p></div></div>}
   {!account?.email&&STORAGE_MODE==='api'&&<div className="notice"><AlertCircle size={20}/><div><b>No email address linked</b><p>Add or link an email address through HYNOX support to receive email password reset links.</p></div></div>}
   <div className="notice" style={{alignItems:'flex-start'}}>
    <Mail size={20} style={{flexShrink:0,marginTop:2}}/>
    <div>
     <b>Reset password via email link</b>
     <p>We will send a unique, single-use link to <b>{account?.email||'your registered email'}</b> that expires in 30 minutes. Opening it lets you set a new password and signs out other sessions.</p>
    </div>
   </div>
   {error&&<p role="alert" className="error">{error}</p>}
   {message&&<div className="notice"><CheckCircle2 size={18} color="#087f5b"/><span>{message}</span></div>}
   <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center'}}>
    <button type="button" className={`btn primary${busy?' is-loading':''}`} onClick={sendResetLink} disabled={busy||cooldown>0||!account?.email||STORAGE_MODE==='local'} aria-busy={busy||undefined}>
     {busy?<span className="btn-spinner" aria-hidden="true"/>:<Mail size={17}/>} <span>{busy?'Sending link…':cooldown>0?`Resend link (${cooldown}s)`:'Send password reset link'}</span>
    </button>
    <a className="btn secondary" href="/change-password" style={{textDecoration:'none'}}>
     <KeyRound size={17}/> Change password now
    </a>
   </div>
  </>}
 </>;
}

function SupportTickets({data,setData,notify}){
 const [issue,setIssue]=useState(''),[subject,setSubject]=useState(''),[raising,setRaising]=useState(false);const tickets=data.supportTickets||[];
 const raise=async()=>{if(raising)return;const body=issue.trim();if(!body){notify('Describe the issue before raising a ticket.');return}setRaising(true);try{const ticket={id:'SUP-'+uid().slice(0,8).toUpperCase(),subject:subject.trim()||'Support request',issue:body,createdAt:new Date().toISOString(),status:'Open',replies:[]};const ok=await setData(d=>({...d,supportTickets:[ticket,...(d.supportTickets||[])]}));if(ok!==false){setSubject('');setIssue('');notify(`Ticket ${ticket.id} raised.`)}}finally{setRaising(false)}};
 return <><h2>Customer support</h2><p>Tell HYNOX about a problem. Track your ticket and admin replies here.</p><label className="field"><span>Subject (optional)</span><input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Invoice issue" maxLength={100}/></label><label className="field"><span>Describe your issue</span><textarea aria-label="Describe your issue" rows={5} value={issue} onChange={e=>setIssue(e.target.value)} placeholder="What happened?" maxLength={3000}/></label><Btn icon={MessageCircle} loading={raising} loadingText="Submitting…" onClick={raise} disabled={!issue.trim()}>Raise ticket</Btn><p className="tiny-note">Tickets are saved to the server for HYNOX support; no external message is sent.</p><h3>Your tickets</h3>{!tickets.length&&<Empty icon={MessageCircle} title="No tickets yet" detail="Raise a ticket if you need help."/>}{tickets.map(t=><article className="panel support-card" key={t.id}><div className="admin-section-heading"><div><b>{t.subject}</b><p className="tiny-note">{t.id} · {new Date(t.createdAt).toLocaleDateString('en-IN')}</p></div><Status v={t.status}/></div><p className="ticket-body">{t.issue}</p>{(t.replies||[]).map(r=><div className="support-reply" key={r.id}><small>HYNOX support · {new Date(r.date).toLocaleDateString('en-IN')}</small><p className="ticket-body">{r.text}</p></div>)}</article>)}</>
}

export {validVpa,SettingsPage,SupportTickets};
