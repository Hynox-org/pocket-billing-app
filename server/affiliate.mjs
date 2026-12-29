import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {db,allVendors,transact} from './db.mjs';
import {hashPassword,verifyPassword,strongPassword} from './auth.mjs';
import {fail,string,validId} from './validation.mjs';
import {validMarketCurrency} from '../apps/portal/src/shared/marketPlans.js';

db.exec(`
 CREATE TABLE IF NOT EXISTS affiliates(
  id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,
  referral_code TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL
 );
 CREATE TABLE IF NOT EXISTS affiliate_sessions(
  token_hash TEXT PRIMARY KEY,affiliate_id TEXT NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS affiliate_sessions_expiry ON affiliate_sessions(expires_at);
 CREATE TABLE IF NOT EXISTS affiliate_payouts(
  affiliate_id TEXT NOT NULL REFERENCES affiliates(id),vendor_id TEXT NOT NULL REFERENCES vendors(id),
  month TEXT NOT NULL,fee INTEGER NOT NULL,currency TEXT NOT NULL,commission INTEGER NOT NULL,
  reference TEXT NOT NULL,paid_at TEXT NOT NULL,admin_id TEXT NOT NULL,
  PRIMARY KEY(vendor_id,month)
 );
`);
const ttl=7*86400000,rate=15;
const emailValue=value=>{const email=string(value,160).toLowerCase();return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:''};
const hashToken=t=>createHash('sha256').update(t).digest('hex');
const cookieToken=req=>String(req.headers.cookie||'').match(/(?:^|;\s*)pb_affiliate_session=([A-Za-z0-9_-]{30,100})(?:;|$)/)?.[1]||'';
const secure=()=>process.env.NODE_ENV==='production'?'; Secure':'';
const publicAccount=r=>r?{id:r.id,name:r.name,email:r.email,referralCode:r.referral_code,referralLink:'/?ref='+encodeURIComponent(r.referral_code)+'#contact',createdAt:r.created_at}:null;
const getAffiliate=id=>db.prepare('SELECT id,name,email,referral_code,created_at FROM affiliates WHERE id=?').get(id);
const dummyHash=await hashPassword(randomBytes(24).toString('hex'));

function removeSession(req){const token=cookieToken(req);if(token)db.prepare('DELETE FROM affiliate_sessions WHERE token_hash=?').run(hashToken(token))}
function issueSession(req,res,id){
 removeSession(req);const token=randomBytes(32).toString('base64url');
 db.prepare('DELETE FROM affiliate_sessions WHERE expires_at<?').run(Date.now());
 db.prepare('INSERT INTO affiliate_sessions(token_hash,affiliate_id,expires_at) VALUES(?,?,?)').run(hashToken(token),id,Date.now()+ttl);
 res.setHeader('Set-Cookie',`pb_affiliate_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ttl/1000}${secure()}`);
}
export async function registerAffiliate(req,res,b){
 const name=string(b.name,100),email=emailValue(b.email);
 if(name.length<2||!email)fail(400,'Enter a name and valid email.');
 if(!strongPassword(b.password))fail(400,'Use a password between 10 and 128 characters.');
 const passwordHash=await hashPassword(b.password),id=randomUUID(),code='PB-'+randomBytes(12).toString('hex').toUpperCase();
 try{db.prepare('INSERT INTO affiliates(id,name,email,password_hash,referral_code,created_at) VALUES(?,?,?,?,?,?)').run(id,name,email,passwordHash,code,new Date().toISOString())}
 catch(e){if(String(e.message).includes('UNIQUE'))fail(409,'An affiliate account already exists. Sign in instead.');throw e}
 issueSession(req,res,id);return {affiliate:publicAccount(getAffiliate(id)),redirect:'/affiliate/dashboard'};
}
export async function loginAffiliate(req,res,b){
 const email=emailValue(b.email||b.login),r=email?db.prepare('SELECT * FROM affiliates WHERE email=?').get(email):null;
 const valid=await verifyPassword(b.password,r?.password_hash||dummyHash);
 if(!r||!valid)fail(401,'Incorrect email or password.');
 issueSession(req,res,r.id);return {affiliate:publicAccount(r),redirect:'/affiliate/dashboard'};
}
export function logoutAffiliate(req,res){
 removeSession(req);res.setHeader('Set-Cookie',`pb_affiliate_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure()}`);return {ok:true};
}
export function currentAffiliate(req){
 const token=cookieToken(req);if(!token)return null;
 const row=db.prepare('SELECT a.id,a.name,a.email,a.referral_code,a.created_at FROM affiliate_sessions s JOIN affiliates a ON a.id=s.affiliate_id WHERE s.token_hash=? AND s.expires_at>?').get(hashToken(token),Date.now());
 return publicAccount(row);
}
export function validateReferral(code){
 const raw=String(code||'').trim().toUpperCase();if(!/^PB-[A-F0-9]{24}$/.test(raw))return null;
 const row=db.prepare('SELECT id,referral_code FROM affiliates WHERE referral_code=?').get(raw);
 return row?{affiliateId:row.id,code:row.referral_code}:null;
}
const monthPattern=/^\d{4}-(0[1-9]|1[0-2])$/;
const monthIndex=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7))-1;
const positiveFee=fee=>Number.isSafeInteger(fee)&&fee>0&&fee<=1e12;
const commissionAmount=fee=>Number((BigInt(fee)*15n+50n)/100n);
const payoutRows=affiliateId=>db.prepare('SELECT * FROM affiliate_payouts WHERE affiliate_id=? ORDER BY month,vendor_id').all(affiliateId);

// Read only platform fee records and attribution. Never aggregate vendor retail invoices.
function calculateAffiliate(id,vendors,payouts){
 const account=publicAccount(getAffiliate(id));if(!account)fail(404,'Affiliate account not found.');
 const priorPayouts=new Map(payouts.map(p=>[p.vendor_id+'|'+p.month,p]));
 const referrals=[],commissions=[],all=new Map();
 for(const vendor of vendors){
  if(vendor.referralAffiliateId!==id||vendor.referralCode!==account.referralCode)continue;
  const createdMonth=String(vendor.createdAt||'').slice(0,7),firstEligibleMonth=monthPattern.test(createdMonth)?monthIndex(createdMonth):0,currentMonth=monthIndex(new Date().toISOString().slice(0,7));
  const issued=Object.entries(vendor.monthlyAdmin||{}).filter(([month,entry])=>monthPattern.test(month)&&monthIndex(month)>=firstEligibleMonth&&monthIndex(month)<=currentMonth&&positiveFee(entry?.fee)).sort(([a],[b])=>a.localeCompare(b));
  let first=issued[0]?.[0]||null;
  // A paid ledger snapshot anchors the window even after a source correction.
  const oldForVendor=payouts.filter(p=>p.vendor_id===vendor.id);
  if(oldForVendor.length){const firstPaid=oldForVendor[0].month;if(!first||firstPaid<first)first=firstPaid}
  let end=null;
  if(first){const index=monthIndex(first)+5;end=String(Math.floor(index/12)).padStart(4,'0')+'-'+String(index%12+1).padStart(2,'0')}
  referrals.push({vendorId:vendor.id,vendorName:vendor.name,country:vendor.country||'IN',category:vendor.type,registeredAt:vendor.createdAt,firstSubscriptionMonth:first,lastCommissionMonth:end,accountStatus:vendor.accountStatus||'Trial'});
  if(first&&vendor.accountStatus!=='Trial'){
   for(const [month,entry] of issued){
    if(monthIndex(month)-monthIndex(first)<0||monthIndex(month)-monthIndex(first)>5||entry.paymentStatus!=='Received')continue;
    const currency=entry.currencyAtIssue||entry.currency||'INR';if(!validMarketCurrency(currency))continue;
    const commission=commissionAmount(entry.fee);if(commission<=0)continue;
    const key=vendor.id+'|'+month,payout=priorPayouts.get(key);
    if(!payout)all.set(key,{affiliateId:id,vendorId:vendor.id,vendorName:vendor.name,month,fee:entry.fee,currency,commission,status:'Earned',payoutReference:null,paidAt:null});
   }
  }
 }
 for(const p of payouts){
  const vendor=vendors.find(v=>v.id===p.vendor_id);
  all.set(p.vendor_id+'|'+p.month,{affiliateId:id,vendorId:p.vendor_id,vendorName:vendor?.name||'Referred business',month:p.month,fee:p.fee,currency:p.currency,commission:p.commission,status:'Paid',payoutReference:p.reference,paidAt:p.paid_at});
 }
 commissions.push(...[...all.values()].sort((a,b)=>b.month.localeCompare(a.month)||a.vendorId.localeCompare(b.vendorId)));
 const currencyTotals={};
 for(const c of commissions){const totals=currencyTotals[c.currency]||(currencyTotals[c.currency]={currency:c.currency,subscriptionSales:0,earned:0,paid:0,unpaid:0});totals.subscriptionSales+=c.fee;totals.earned+=c.commission;if(c.status==='Paid')totals.paid+=c.commission;else totals.unpaid+=c.commission}
 return {affiliate:account,commissionRate:rate,commissionMonths:6,referralCount:referrals.length,referrals,commissions,totals:Object.values(currencyTotals)};
}
export const affiliateSummary=id=>calculateAffiliate(id,allVendors(),payoutRows(id));
export function adminAffiliateSummary(){
 const vendors=allVendors(),accounts=db.prepare('SELECT id FROM affiliates ORDER BY created_at DESC').all();
 return {affiliates:accounts.map(a=>calculateAffiliate(a.id,vendors,payoutRows(a.id)))};
}
export function markAffiliateCommissionPaid(affiliateId,vendorId,month,reference,adminId){
 if(!validId(affiliateId)||!validId(vendorId)||!monthPattern.test(String(month))||!validId(adminId))fail(400,'Invalid commission reference.');
 const ref=string(reference,200);if(!ref)fail(400,'Enter the actual payout reference; no payment will be sent.');
 return transact(()=>{
  if(db.prepare('SELECT 1 FROM affiliate_payouts WHERE vendor_id=? AND month=?').get(vendorId,month))fail(409,'Commission already marked paid.');
  const c=affiliateSummary(affiliateId).commissions.find(c=>c.vendorId===vendorId&&c.month===month&&c.status==='Earned');
  if(!c)fail(409,'No unpaid earned commission for this subscription month.');
  db.prepare('INSERT INTO affiliate_payouts(affiliate_id,vendor_id,month,fee,currency,commission,reference,paid_at,admin_id) VALUES(?,?,?,?,?,?,?,?,?)').run(affiliateId,vendorId,month,c.fee,c.currency,c.commission,ref,new Date().toISOString(),adminId);
  return affiliateSummary(affiliateId);
 });
}
