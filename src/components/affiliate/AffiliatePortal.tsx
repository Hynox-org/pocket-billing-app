// @ts-nocheck
'use client';
import React,{useEffect,useState} from 'react';
import {Copy,Link2,Users,Wallet,CheckCircle2,CalendarDays,LogOut,RefreshCw,ArrowUpRight} from 'lucide-react';
import {Brand,Btn,Empty,Status} from '@/components/shared/ui';
import {marketMoney} from '@/lib/shared/marketPlans';
import {api} from '@/lib/api';

const grid={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,220px),1fr))',gap:12};
const row={display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,minWidth:0};
const stack={display:'flex',flexDirection:'column',gap:12,minWidth:0};
const muted={fontSize:13,color:'var(--muted,#64748b)',lineHeight:1.5};
const panel={padding:16,minWidth:0};
const date=x=>{const d=new Date(x);return x&&!Number.isNaN(d.getTime())?d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—'};
const list=x=>Array.isArray(x)?x:[];
const amount=(v,c)=>Number.isSafeInteger(v)&&c?marketMoney(v,c):'—';
const validRedirect=r=>typeof r==='string'&&['/affiliate','/affiliate/dashboard'].includes(r);
const safeReferralLink=(code,provided)=>{if(!code)return '';try{if(provided){const u=new URL(provided,location.origin);if(u.origin===location.origin&&['http:','https:'].includes(u.protocol))return u.href}}catch{}const u=new URL('/',location.origin);u.searchParams.set('ref',String(code));u.hash='contact';return u.href};
function affiliateTerms(){return <div className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={row}><b>Affiliate program</b><span className="pill">15% commission</span></div><p>Earn 15% of qualifying subscription payments from referrals for their first six subscription months. Only actual subscription fees recorded as Received qualify. Trials, pending, failed or waived fees do not earn commission.</p><p style={muted}>Commissions are recorded in the payment currency, not converted or added across currencies. Payouts are handled manually by HYNOX after verification; this portal does not send money.</p></div>}
function AffiliateAuth({register}){
 const [form,setForm]=useState({name:'',email:'',password:''}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const upd=key=>e=>setForm(f=>({...f,[key]:e.target.value}));
 const field=(label,key,type='text',props={})=><label className="field"><span>{label}</span><input type={type} value={form[key]} onChange={upd(key)} {...props}/></label>;
 const submit=async e=>{e.preventDefault();if(busy)return;setError('');setBusy(true);try{
   const email=form.email.trim().toLowerCase();
   if(!email)throw new Error('Enter your email address.');
   if(register&&form.name.trim().length<2)throw new Error('Enter your name.');
   if(register&&form.password.length<10)throw new Error('Use at least 10 characters for your password.');
   const payload=register?{name:form.name.trim(),email,password:form.password}:{email,password:form.password};
   const result=await api(register?'/api/affiliate/register':'/api/affiliate/login',{method:'POST',body:payload});
   // A successful authenticated endpoint sets the server session cookie.
   // Never navigate to an arbitrary external URL from a response.
   location.assign(validRedirect(result.redirect)?result.redirect:'/affiliate/dashboard');
 }catch(e){setError(e.message)}finally{setBusy(false)}};
 return <main className="auth-shell" style={{padding:'20px 12px'}}><div className="panel auth-card" style={{maxWidth:560,width:'100%'}}><a href="/" className="auth-brand"><Brand/></a><h1>{register?'Join the affiliate program':'Affiliate sign in'}</h1><p>{register?'Create your own referral link and track your qualifying commissions.':'Sign in with your affiliate email and password.'}</p>{affiliateTerms()}<form className="form" onSubmit={submit} style={{marginTop:14}}>
   {register&&field('Full name','name','text',{required:true,minLength:2,maxLength:100,autoComplete:'name'})}
   {field('Email address','email','email',{required:true,maxLength:150,autoComplete:'email'})}
   {field(register?'Password (minimum 10 characters)':'Password','password','password',{required:true,minLength:register?10:undefined,maxLength:128,autoComplete:register?'new-password':'current-password'})}
   {error&&<p role="alert" className="error">{error}</p>}
   <button type="submit" className={`btn primary${busy?' is-loading':''}`} disabled={busy} aria-busy={busy||undefined}>{busy&&<span className="btn-spinner" aria-hidden="true"/>}<span>{busy?'Please wait…':register?'Create affiliate account':'Sign in'}</span></button>
 </form><p className="auth-footer">{register?<a href="/affiliate/login">Already an affiliate? Sign in</a>:<a href="/affiliate/join">New affiliate? Join the program</a>}</p><a className="text-btn" href="/">Back to homepage</a></div></main>
}
function TotalsCard({entry}){
 const currency=entry.currency||entry.currencyCode;
 const eligible=entry.subscriptionSales??entry.eligibleFees??entry.receivedFees??entry.eligibleFeeTotal??entry.feeTotal;
 const earned=entry.earned??entry.commissionTotal??entry.totalCommission??entry.commission;
 const unpaid=entry.pending??entry.pendingCommission??entry.pendingPayout??entry.unpaid;
 const paid=entry.paid??entry.paidCommission??entry.paidPayout;
 return <article className="panel" style={{...panel,...stack}}><div style={row}><b>{currency} totals</b><Wallet size={19}/></div>{[['Eligible received fees',eligible],['Commission earned',earned],['Pending manual payout',unpaid],['Recorded paid out',paid]].map(([k,v])=><div style={row} key={k}><span style={muted}>{k}</span><strong>{amount(v,currency)}</strong></div>)}</article>
}
function AffiliateDashboard({initialDashboard=null}){
 const [dashboard,setDashboard]=useState(initialDashboard),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copyStatus,setCopyStatus]=useState('');
 const refresh=async()=>{if(busy)return;setBusy(true);setError('');try{const result=await api('/api/affiliate/dashboard');setDashboard(result)}catch(e){if(e.status===401||e.status===403){location.replace('/affiliate/login');return}setError(e.message)}finally{setBusy(false)}};
 useEffect(()=>{if(!initialDashboard)refresh()},[initialDashboard]);
 const signOut=async()=>{if(busy)return;try{setBusy(true);await api('/api/affiliate/logout',{method:'POST',body:{}});location.assign('/affiliate/login')}catch(e){setError(e.message)}finally{setBusy(false)}};
 async function copy(text,label){if(!text)return;try{await navigator.clipboard.writeText(text);setCopyStatus(label+' copied.')}catch{setCopyStatus('Copy unavailable. Select the field and copy it manually.');}}
 const profile=dashboard?.profile||dashboard?.affiliate||{};
 const code=profile.referralCode||profile.code||dashboard?.referralCode||dashboard?.code||'';
 const referralLink=safeReferralLink(code,profile.referralLink||dashboard?.referralLink);
 const referralRows=list(dashboard?.referrals||dashboard?.referralRows||dashboard?.vendors);
 const commissionRows=list(dashboard?.commissions||dashboard?.commissionRows||dashboard?.records);
 const totals=Array.isArray(dashboard?.totalsByCurrency)?dashboard.totalsByCurrency:Array.isArray(dashboard?.totals)?dashboard.totals:Object.entries(dashboard?.totalsByCurrency||dashboard?.totals||{}).filter(([,value])=>value&&typeof value==='object').map(([currency,value])=>({currency,...value}));
 const count=dashboard?.referralCount??dashboard?.referralsCount??dashboard?.counts?.referrals??referralRows.length;
 return <main className="affiliate-workspace" style={{width:'100%',maxWidth:1120,margin:'0 auto',padding:'20px 14px 44px',...stack}}>
  <header style={{...row,paddingBottom:8}}><a href="/" style={{textDecoration:'none'}}><Brand/></a><div style={{display:'flex',gap:6,flexWrap:'wrap'}}><Btn variant="secondary" icon={RefreshCw} onClick={refresh} loading={busy} loadingText="Refreshing…">Refresh</Btn><Btn variant="secondary" icon={LogOut} onClick={signOut} loading={busy} loadingText="Signing out…">Sign out</Btn></div></header>
  {error&&<p role="alert" className="error">{error}</p>}
  {!dashboard?<section className="panel" style={panel}>{busy?'Loading affiliate dashboard…':'Could not load affiliate data. Use Refresh to retry.'}</section>:<>
  <section className="panel" style={{...panel,...stack,background:'#e8f5ef'}}><div style={row}><div><div className="eyebrow">HYNOX AFFILIATE PARTNER</div><h1>Welcome, {profile.name||'partner'}</h1><p>Share your referral link and monitor your eligible earnings.</p></div><span className="pill">15% · first 6 subscription months</span></div></section>
  {affiliateTerms()}
  <section className="panel" style={{...panel,...stack}}><h2>Your referral link</h2>{code?<><label className="field"><span>Unique referral code</span><div style={{display:'flex',gap:7,flexWrap:'wrap'}}><input readOnly value={code} aria-label="Referral code" style={{flex:'1 1 160px',minWidth:0}}/><Btn icon={Copy} variant="secondary" onClick={()=>copy(code,'Code')}>Copy code</Btn></div></label><label className="field"><span>Shareable signup link</span><div style={{display:'flex',gap:7,flexWrap:'wrap'}}><input readOnly value={referralLink} aria-label="Referral link" style={{flex:'1 1 210px',minWidth:0}}/><Btn icon={Copy} onClick={()=>copy(referralLink,'Link')}>Copy link</Btn></div></label>{copyStatus&&<p role="status">{copyStatus}</p>}</>:<p className="notice">Your referral code is not available yet. Refresh or contact the HYNOX team.</p>}</section>
  <div style={grid}><article className="panel" style={{...panel,...stack}}><div style={row}><b>Total referred registrations</b><Users size={20}/></div><h2>{Number.isInteger(count)?count:'—'}</h2><p style={muted}>Registrations are not paid sales.</p></article>{totals.map((t,i)=><TotalsCard key={(t.currency||t.currencyCode||'unknown')+i} entry={t}/>)}</div>
  {!totals.length&&<p style={muted}>No eligible received subscription fees recorded yet. Commission totals appear by currency when qualifying fees are received.</p>}
  <section className="panel" style={{...panel,...stack}}><div style={row}><h2>Referral activity</h2><span className="pill">{referralRows.length} records</span></div>{!referralRows.length?<Empty icon={Link2} title="No referrals yet" detail="Use your unique referral link when referring a business."/>:referralRows.map((v,i)=><div key={v.vendorId||v.id||v.referralId||i} className="panel" style={{...panel,...row,border:'1px solid var(--border,#e2e8f0)'}}><div style={{minWidth:0}}><b>{v.vendorName||v.category||v.businessType||'Referred business'}</b><p style={muted}>{v.category||''} · {v.country||v.market||''} · Joined {date(v.registeredAt||v.joinedAt||v.createdAt||v.referredAt)}</p></div><Status v={v.status||v.subscriptionStatus||v.accountStatus||'Registered'}/></div>)}<p style={muted}>For privacy, affiliate records show referred businesses and referral progress, not end-customer contacts, inventory or vendor transactions.</p></section>
  <section className="panel" style={{...panel,...stack}}><h2>Commission history</h2>{!commissionRows.length?<Empty icon={Wallet} title="No commission records yet" detail="Commission is earned only against eligible actual received subscription payments."/>:commissionRows.map((r,i)=>{const currency=r.currency||r.currencyAtIssue,status=r.status||r.payoutStatus||'Unspecified';return <article key={r.id||r.commissionId||(r.vendorId+'|'+r.month)||i} className="panel" style={{...panel,...stack,border:'1px solid var(--border,#e2e8f0)'}}><div style={row}><b>{r.month||r.period||'Subscription payment'}{r.vendorName?' · '+r.vendorName:''}</b><Status v={status}/></div><div style={row}><span>Eligible fee received</span><strong>{amount(r.fee??r.receivedFee??r.eligibleFee,currency)}</strong></div><div style={row}><span>Your commission</span><strong>{amount(r.amount??r.commissionAmount??r.commission,currency)}</strong></div>{r.receivedAt&&<small style={muted}>Received {date(r.receivedAt)}</small>}{r.paidAt&&<small style={muted}>Payout recorded {date(r.paidAt)}</small>}</article>})}</section>
  </>}
 </main>
}
/** Entry points /affiliate/join, /affiliate/login, /affiliate/dashboard. /affiliate
 * opens the signed-in dashboard; unauthorized users are redirected to sign in. */
export function AffiliatePortal({path='/affiliate/dashboard',initialDashboard=null}){
 if(path==='/affiliate/join'||path==='/affiliate/register')return <AffiliateAuth register={true}/>;
 if(path==='/affiliate/login')return <AffiliateAuth register={false}/>;
 return <AffiliateDashboard initialDashboard={initialDashboard}/>;
}
export default AffiliatePortal;
