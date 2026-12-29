import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {marketMoney,currencyMinorDigits,normalizeCountry,resolveMarketPlan,prepareMarketMonthlyFees,marketVendorMonth} from '../apps/portal/src/shared/marketPlans.js';
import {plansInput,metaInput,validateWorkspace} from '../server/validation.mjs';

const type='Retail shops';
const input={name:type,fee:99900,trialDays:5,markets:{US:{currency:'USD',fee:1999},GB:{currency:'GBP',fee:1999},AE:{currency:'AED',fee:7500},BH:{currency:'BHD',fee:7500}},regions:{EUROPE:{currency:'EUR',fee:1899},GCC:{currency:'USD',fee:2499},ARAB:{currency:'USD',fee:1999}}};
const plans=plansInput([input]);
test('India configurable; fixed 15-day international trials and explicit market fees',()=>{
 const inPlan=resolveMarketPlan(plans,type,'IN');assert.equal(inPlan.fee,99900);assert.equal(inPlan.trialDays,5);assert.equal(inPlan.currency,'INR');
 const us=resolveMarketPlan(plans,type,'US');assert.equal(us.fee,1999);assert.equal(us.currency,'USD');assert.equal(us.trialDays,15);
 assert.deepEqual([resolveMarketPlan(plans,type,'MY').fee,resolveMarketPlan(plans,type,'MY').trialDays],[null,15]);
 assert.deepEqual([resolveMarketPlan(plans,type,'FR').currency,resolveMarketPlan(plans,type,'FR').pricingScope],['EUR','EUROPE']);
 assert.equal(resolveMarketPlan(plans,type,'GB').pricingScope,'GB');
 assert.deepEqual([resolveMarketPlan(plans,type,'AE').currency,resolveMarketPlan(plans,type,'AE').pricingScope],['AED','AE']);
 assert.equal(resolveMarketPlan(plans,type,'QA').pricingScope,'GCC');assert.equal(resolveMarketPlan(plans,type,'EG').pricingScope,'ARAB');
 assert.equal(resolveMarketPlan(plans,type,'CA').fee,null);
});
test('strict ISO values, currency scale, malformed and regional pricing rejected',()=>{
 assert.equal(normalizeCountry('India'),'IN');assert.throws(()=>normalizeCountry('ZZ'));
 assert.equal(currencyMinorDigits('JPY'),0);assert.equal(currencyMinorDigits('USD'),2);assert.equal(currencyMinorDigits('BHD'),3);
 assert.match(marketMoney(1999,'USD'),/19.99/);assert.match(marketMoney(1999,'BHD'),/1.999/);
 for(const markets of [{ZZ:{currency:'USD',fee:123}},{US:{currency:'BOGUS',fee:12}},{US:{currency:'USD',fee:1.2}},{US:{currency:'USD',fee:123,trialDays:3}},{IN:{currency:'INR',fee:12}}]){
  assert.throws(()=>plansInput([{...input,markets}]));
 }
 assert.throws(()=>plansInput([{...input,regions:{EUROPE:{currency:'USD',fee:123}}}]));
});
test('issuance snapshots do not relabel old fees, do not mix currencies',()=>{
 const vendor={id:'test',country:'US',type,accountStatus:'Active',trialEnd:0,monthlyAdmin:{'2026-12':{fee:1500,paymentStatus:'Received',costs:null}},data:{orders:[]}};
 const out=prepareMarketMonthlyFees({categoryPlans:plans,vendors:[vendor]},'2027-01');assert.equal(out.added,1);
 const v=out.registry.vendors[0];assert.equal(v.monthlyAdmin['2027-01'].fee,1999);assert.equal(marketVendorMonth(v,'2027-01').currency,'USD');assert.equal(marketVendorMonth(v,'2026-12').currency,'INR');
 assert.equal(prepareMarketMonthlyFees({categoryPlans:plansInput([{...input,markets:{US:{currency:'USD',fee:9999}}}]),vendors:[v]},'2027-01').added,0);
 assert.throws(()=>metaInput({...v,country:'GB'},v));assert.throws(()=>metaInput({...v,monthlyAdmin:{...v.monthlyAdmin,'2027-01':{...v.monthlyAdmin['2027-01'],fee:2}}},v));
 const meta=metaInput({...v,monthlyAdmin:{'2027-01':{...v.monthlyAdmin['2027-01'],paymentStatus:'Received'}}},v);
 assert.equal(meta.monthlyAdmin['2027-01'].currencyAtIssue,'USD');assert.equal(meta.monthlyAdmin['2026-12'].fee,1500);
});
test('SQLite new market account and legacy vendor/default persistent currency separation',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'pocket-market-test-'));process.env.DATABASE_PATH=join(tmp,'db.sqlite');
 const {db,json,createVendor,vendorResponse,publicCategories,getVendor,blankData}=await import('../server/db.mjs');
 try{
  db.prepare('UPDATE platform SET plans=? WHERE id=1').run(json(plans));
  const v=createVendor({id:'international',name:'US Vendor',type,days:5,country:'US'});
  assert.equal(v.country,'US');assert.equal(v.data.profile.country,'United States');assert.equal(v.data.profile.currency,'INR');assert.ok(Math.abs((v.trialEnd-Date.now())/86400000-15)<.01);
  const resp=vendorResponse(v);assert.equal(resp.subscription.plan.currency,'USD');assert.equal(resp.subscription.plan.fee,1999);assert.equal(publicCategories('US').find(p=>p.name===type).trialDays,15);
  db.prepare('INSERT INTO vendors(id,name,type,created_at,meta,data) VALUES(?,?,?,?,?,?)').run('legacy','Legacy',type,new Date().toISOString(),json({trialEnd:123,accountStatus:'Trial',monthlyAdmin:{}}),json(blankData('Legacy',type)));
  const old=getVendor('legacy');assert.equal(old.country,'IN');assert.equal(old.trialEnd,123);assert.equal(vendorResponse(old).subscription.plan.currency,'INR');
  db.prepare('UPDATE platform SET plans=? WHERE id=1').run(json(plansInput([{...input,trialDays:9}])));
  assert.equal(getVendor('international').trialEnd,v.trialEnd);assert.equal(getVendor('legacy').trialEnd,123);
  const tampered={...v.data,profile:{...v.data.profile,country:'UK',currency:'GBP'}};
  const safe=validateWorkspace(tampered,v);assert.equal(safe.profile.country,'United States');assert.equal(safe.profile.currency,'INR');
 }finally{db.close();await rm(tmp,{recursive:true,force:true})}
});
