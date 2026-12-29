import {quote as subscriptionQuote,formatPrice,taxLabel} from './shared/approvedPricing.js';
import AffiliatePortal from './affiliate/AffiliatePortal.jsx';
import {resolveMarketPlan,marketVendorMonth} from './shared/marketPlans.js';
import StaffPortal from './vendor/StaffPortal.jsx';
import React,{useState,useRef,useEffect,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {App as VendorPortal} from './vendor/VendorPortal.jsx';
import {SuperAdmin} from './admin/AdminPortal.jsx';
import AuthPage from './auth/AuthPage.jsx';
import {api} from './auth/api.js';
import {vendorStatus,categoryPlan,vendorMonth} from './shared/model.js';
import {Btn,Brand} from './shared/ui.jsx';

const path=location.pathname;
const logout=async()=>{try{await api('/api/auth/logout',{method:'POST',body:{}});location.replace('/login')}catch(e){alert(e.message)}};
/*
 * Serial optimistic persistence. A revision conflict or rejected write stops the
 * queue instead of silently overwriting another device. User can reload saved state.
 * Do not store tenant data or passwords in localStorage.
 */
function useRemoteState(endpoint,unwrap){
 const [value,setValue]=useState(null),[error,setError]=useState(''),[saving,setSaving]=useState(0),[loading,setLoading]=useState(true);
 const ref=useRef(null),committed=useRef(null),rev=useRef(0),queue=useRef(Promise.resolve()),failed=useRef(false),pending=useRef(0);
 const load=useCallback(async()=>{setLoading(true);setError('');try{const r=await api(endpoint);const v=unwrap(r);ref.current=v;committed.current=v;rev.current=v.revision;setValue(v);failed.current=false}catch(e){if(e.status===401)location.replace(path==='/admin'?'/admin/login':'/login');else setError(e.message)}finally{setLoading(false)}},[endpoint,unwrap]);
 useEffect(()=>{load()},[load]);
 useEffect(()=>{const handler=e=>{if(pending.current>0||failed.current){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler)},[]);
 const change=useCallback((fn,bodyFor)=>{if(!ref.current||failed.current){setError('Reload saved data before making more changes.');return Promise.resolve(false)}const next=typeof fn==='function'?fn(ref.current):fn;if(!next)return Promise.resolve(false);ref.current=next;setValue(next);pending.current++;setSaving(pending.current);const operation=queue.current.then(async()=>{if(failed.current)return false;try{const r=await api(endpoint,{method:'PUT',body:bodyFor(next,rev.current)}),fresh=unwrap(r);rev.current=fresh.revision;committed.current=fresh;if(pending.current===1){ref.current=fresh;setValue(fresh)}return true}catch(e){failed.current=true;ref.current=committed.current;setValue(committed.current);setError(e.message+' Unsaved changes were rolled back. Reload saved data before retrying.');return false}}).finally(()=>{pending.current--;setSaving(pending.current)});queue.current=operation.then(()=>undefined);return operation},[endpoint,unwrap]);
 useEffect(()=>{if(endpoint!=='/api/vendor/workspace')return;const timer=setInterval(async()=>{if(pending.current||failed.current||!ref.current||ref.current.type!=='Restaurants')return;try{const r=await api(endpoint),v=unwrap(r);if(!pending.current&&!failed.current&&v.revision>rev.current){ref.current=v;committed.current=v;rev.current=v.revision;setValue(v)}}catch{}},2000);return()=>clearInterval(timer)},[endpoint,unwrap]);
 const recover=()=>{if(pending.current===0){failed.current=false;load()}};
 return {value,loading,error,saving,change,recover};
}
const unwrapVendor=r=>({...r.vendor,subscription:r.subscription});
const unwrapAdmin=r=>r;
const vendorBody=(v,revision)=>({revision,data:v.data});
const adminBody=(v,revision)=>({revision,categoryPlans:v.categoryPlans||[],vendors:v.vendors});
function SyncBanner({error,saving,recover,loading}){return <div className={'sync-banner '+(error?'sync-error':'')} role="status">{error?<><span>{error}</span><Btn variant="secondary" disabled={saving>0} onClick={recover}>Reload saved data</Btn></>:loading?'Loading secure workspace…':saving>0?'Saving changes to server…':'✓ Saved to server'}</div>}
function VendorRoot(){const remote=useRemoteState('/api/vendor/workspace',unwrapVendor),v=remote.value;if(!v)return <main className="auth-shell"><div className="panel auth-card"><Brand/><SyncBanner {...remote}/><Btn variant="secondary" onClick={logout}>Sign out</Btn></div></main>;
 const status=vendorStatus(v),data=v.data;
 return <><SyncBanner {...remote}/>{status==='Inactive'&&<div className="notice">Subscription inactive or trial expired. Renew: {formatPrice(v.subscription.quote?.subtotal??v.subscription.plan.fee,v.subscription.plan.currency)} / month {taxLabel(v.subscription.plan.country)}. Billing edits are disabled; contact support for manual renewal.</div>}<VendorPortal data={data} setData={fn=>remote.change(x=>({...x,data:typeof fn==='function'?fn(x.data):fn}),vendorBody)} storeTrial={Math.max(0,Math.ceil((v.trialEnd-Date.now())/86400000))} subscription={v.subscription} billingBlocked={status==='Inactive'} onLogout={logout}/></>
}
function AdminRoot(){const remote=useRemoteState('/api/admin/registry',unwrapAdmin),r=remote.value,[selected,setSelected]=useState(null),[enquiries,setEnquiries]=useState([]);useEffect(()=>{api('/api/admin/enquiries').then(x=>setEnquiries(x.enquiries)).catch(()=>{})},[]);
 if(!r)return <main className="auth-shell"><div className="panel auth-card"><Brand/><SyncBanner {...remote}/><Btn variant="secondary" onClick={logout}>Sign out</Btn></div></main>;
 const v=r.vendors.find(x=>x.id===selected);if(v)return <VendorPortal key={v.id} data={v.data} setData={()=>alert('Admin inspection is read-only.')} storeTrial={Math.max(0,Math.ceil((v.trialEnd-Date.now())/86400000))} subscription={{plan:resolveMarketPlan(r.categoryPlans,v.type,v.country||'IN'),status:vendorStatus(v),quote:subscriptionQuote(resolveMarketPlan(r.categoryPlans,v.type,v.country||'IN'),v.staffCount||0,v.chefCount||0),monthly:marketVendorMonth(v,new Date().toISOString().slice(0,7))}} onReturnAdmin={()=>setSelected(null)} readOnly={true}/>;
 return <><SyncBanner {...remote}/><SuperAdmin reg={r} setReg={fn=>remote.change(fn,adminBody)} openVendor={setSelected} back={()=>setSelected(r.vendors[0]?.id||null)} onLogout={logout} enquiries={enquiries}/></>
}
createRoot(document.getElementById('root')).render(path.startsWith('/affiliate')?<AffiliatePortal path={path}/>:path==='/app'?<VendorRoot/>:path==='/admin'?<AdminRoot/>:path==='/staff'?<StaffPortal logout={logout}/>:<AuthPage path={path}/>);
