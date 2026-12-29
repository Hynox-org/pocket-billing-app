import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

test('isolated affiliate auth, referral scope, six subscription months and manual payout snapshots',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'pocket-affiliate-test-'));process.env.DATABASE_PATH=join(tmp,'db.sqlite');
 const {db,json,createVendor}=await import('../server/db.mjs');
 const {registerAffiliate,loginAffiliate,currentAffiliate,logoutAffiliate,validateReferral,affiliateSummary,adminAffiliateSummary,markAffiliateCommissionPaid}=await import('../server/affiliate.mjs');
 const req=cookie=>({headers:{cookie:cookie||''}}),response=()=>({headers:{},setHeader(k,v){this.headers[k]=v}}),cookie=res=>res.headers['Set-Cookie'].split(';')[0];
 const password='Affiliate-QA-123!';const firstRes=response(),secondRes=response();
 try{
  const first=(await registerAffiliate(req(),firstRes,{name:'First Partner',email:'PARTNER@example.test',password})).affiliate;
  const second=(await registerAffiliate(req(),secondRes,{name:'Second Partner',email:'other@example.test',password})).affiliate;
  assert.notEqual(first.referralCode,second.referralCode);assert.equal(first.referralLink,'/?ref='+first.referralCode+'#contact');
  assert.equal(first.email,'partner@example.test');assert.ok(!Object.hasOwn(first,'password_hash'));
  assert.ok(firstRes.headers['Set-Cookie'].startsWith('pb_affiliate_session='));
  assert.match(firstRes.headers['Set-Cookie'],/HttpOnly; SameSite=Lax/);
  assert.equal(currentAffiliate(req(cookie(firstRes))).id,first.id);
  assert.equal(currentAffiliate(req('pb_session='+cookie(firstRes).split('=')[1])),null);
  assert.deepEqual(validateReferral(first.referralCode.toLowerCase()),{affiliateId:first.id,code:first.referralCode});
  assert.equal(validateReferral('PB-INVALID'),null);
  await assert.rejects(registerAffiliate(req(),response(),{name:'Another',email:'partner@example.test',password}),e=>e.status===409);
  await assert.rejects(loginAffiliate(req(),response(),{email:first.email,password:'bad'}),e=>e.status===401);
  const rotated=response();await loginAffiliate(req(cookie(firstRes)),rotated,{email:first.email,password});assert.equal(currentAffiliate(req(cookie(firstRes))),null);
  assert.equal(currentAffiliate(req(cookie(rotated))).id,first.id);
  const end=new Date(),months=Array.from({length:8},(_,i)=>new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-7+i,1)).toISOString().slice(0,7));
  const mkVendor=(affiliate,monthlyAdmin,accountStatus='Active',country='US')=>{
   const id=randomUUID(),v=createVendor({id,name:'Referred Shop',type:'Retail shops',country});
   const meta={country,trialEnd:v.trialEnd,accountStatus,archived:false,monthlyAdmin,referralAffiliateId:affiliate?.id,referralCode:affiliate?.referralCode};
   // The test uses explicit previous-month fixtures, all already issued in the past.
   const privateData={...v.data,orders:[{id:'private-customer-invoice',customer:'Private Customer',total:50000000,status:'Paid'}]};
   db.prepare('UPDATE vendors SET created_at=?,meta=?,data=? WHERE id=?').run(months[0]+'-01T00:00:00Z',json(meta),json(privateData),id);return id;
  };
  const fee=(n,paymentStatus,currency='USD')=>({fee:n,paymentStatus,currencyAtIssue:currency});
  const vendorId=mkVendor(first,{[months[0]]:fee(1000,'Pending'),[months[1]]:fee(2000,'Received'),[months[2]]:fee(1000,'Failed'),[months[3]]:fee(1000,'Waived'),[months[4]]:fee(1000,'Received','EUR'),[months[5]]:fee(1001,'Received'),[months[6]]:fee(1000,'Received'),[months[7]]:fee(1000,'Received')});
  mkVendor(first,{[months[1]]:fee(1000,'Received')},'Trial');
  mkVendor(second,{[months[1]]:fee(2000,'Received')});
  mkVendor(null,{[months[1]]:fee(2000,'Received')});
  let s=affiliateSummary(first.id);assert.equal(s.referralCount,2);assert.equal(s.commissions.length,3);
  assert.equal(s.referrals.find(r=>r.vendorId===vendorId).firstSubscriptionMonth,months[0]);
  assert.equal(s.referrals.find(r=>r.vendorId===vendorId).lastCommissionMonth,months[5]);
  assert.equal(s.totals.find(t=>t.currency==='USD').subscriptionSales,3001);assert.equal(s.totals.find(t=>t.currency==='USD').unpaid,450);assert.equal(s.totals.find(t=>t.currency==='EUR').unpaid,150);
  assert.ok(!JSON.stringify(s).includes('Private Customer'));assert.ok(!JSON.stringify(s).includes('private-customer-invoice'));
  assert.equal(affiliateSummary(second.id).commissions.length,1);
  assert.equal(adminAffiliateSummary().affiliates.length,2);
  assert.throws(()=>markAffiliateCommissionPaid(first.id,vendorId,months[0],'reference','admin-id'),e=>e.status===409);
  assert.throws(()=>markAffiliateCommissionPaid(second.id,vendorId,months[1],'reference','admin-id'),e=>e.status===409);
  assert.throws(()=>markAffiliateCommissionPaid(first.id,vendorId,months[1],'','admin-id'),e=>e.status===400);
  s=markAffiliateCommissionPaid(first.id,vendorId,months[1],'manual transfer reference','admin-id');
  const paid=s.commissions.find(c=>c.month===months[1]);assert.equal(paid.status,'Paid');assert.equal(paid.commission,300);assert.equal(paid.payoutReference,'manual transfer reference');
  assert.equal(s.totals.find(t=>t.currency==='USD').unpaid,150);assert.equal(s.totals.find(t=>t.currency==='USD').paid,300);
  assert.throws(()=>markAffiliateCommissionPaid(first.id,vendorId,months[1],'duplicate','admin-id'),e=>e.status===409);
  const row=JSON.parse(db.prepare('SELECT meta FROM vendors WHERE id=?').get(vendorId).meta);row.monthlyAdmin[months[1]].paymentStatus='Failed';db.prepare('UPDATE vendors SET meta=? WHERE id=?').run(json(row),vendorId);
  assert.equal(affiliateSummary(first.id).commissions.find(c=>c.month===months[1]).status,'Paid');
  const logoutRes=response();logoutAffiliate(req(cookie(rotated)),logoutRes);assert.match(logoutRes.headers['Set-Cookie'],/Max-Age=0/);assert.equal(currentAffiliate(req(cookie(rotated))),null);
 }finally{db.close();await rm(tmp,{recursive:true,force:true})}
});
