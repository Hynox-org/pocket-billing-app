import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {approvedPlans,approvedPrice,quote,PRICE_MATRIX,APPROVED_CATEGORIES} from '../apps/portal/src/shared/approvedPricing.js';
import {resolveMarketPlan,prepareMarketMonthlyFees} from '../apps/portal/src/shared/marketPlans.js';
import {plansInput} from '../server/validation.mjs';

test('14 approved price schedules, correct minor units, trial defaults and restaurant quote',()=>{
 const plans=approvedPlans([{name:'Retail shops',fee:1,trialDays:5,enabled:true}]);
 assert.equal(plans.length,13);
 assert.equal(Object.keys(PRICE_MATRIX).length,14);
 for(const [market,[currency,amounts]] of Object.entries(PRICE_MATRIX)){
  const country=market==='EUROPE'?'DE':market;
  for(const [i,name] of APPROVED_CATEGORIES.entries()){
   const plan=resolveMarketPlan(plans,name,country),expected=approvedPrice(name,country);
   assert.equal(plan.currency,currency);
   assert.equal(plan.fee,expected.fee);
   assert.equal(plan.trialDays,country==='IN'&&name==='Retail shops'?5:15);
  }
 }
 assert.equal(resolveMarketPlan(plans,'Retail shops','JP').fee,null);
 assert.equal(resolveMarketPlan(plans,'Retail shops','NO').fee,null);
 assert.doesNotThrow(()=>plansInput(plans));
 const plan=resolveMarketPlan(plans,'Restaurants','IN'),q=quote(plan,2,1);
 assert.deepEqual([q.base,q.seatFee,q.addOns,q.subtotal,q.tax,q.total],[79900,15000,45000,124900,22482,147382]);
 const uk=quote(resolveMarketPlan(plans,'Restaurants','GB'),2,1);
 assert.equal(uk.subtotal,3696);assert.equal(uk.tax,null);
 const kw=quote(resolveMarketPlan(plans,'Restaurants','KW'),2,1);
 assert.equal(kw.subtotal,13000);
 const v={id:'r',type:'Restaurants',country:'IN',accountStatus:'Active',staffCount:2,chefCount:1,monthlyAdmin:{},data:{orders:[]}};
 const out=prepareMarketMonthlyFees({categoryPlans:plans,vendors:[v]},'2027-01');
 assert.equal(out.registry.vendors[0].monthlyAdmin['2027-01'].fee,124900);
 assert.equal(prepareMarketMonthlyFees(out.registry,'2027-01').added,0);
});
test('fresh database seeds approved rates and actual restaurant staff accounts calculate server quote',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pricing-v20-'));process.env.DATABASE_PATH=join(dir,'db.sqlite');
 const {db,publicCategories,platform,createVendor,vendorResponse,registry}=await import('../server/db.mjs');
 try {
  const prices=publicCategories('BT');assert.equal(prices.length,13);assert.equal(prices.find(x=>x.name==='Retail shops').fee,49900);
  const v=createVendor({id:'qa-r',name:'QA restaurant',type:'Restaurants',country:'IN'});
  for(let i=0;i<3;i++){db.prepare("INSERT INTO users(id,login,display_name,role,vendor_id,password_hash,created_at,staff_role,staff_active) VALUES(?,?,?,'vendor',?,'hash',?,?,1)").run('qa'+i,'qa'+i,'QA '+i,v.id,new Date().toISOString(),i===2?'chef':'waiter')}
  const response=vendorResponse(v);assert.equal(response.subscription.quote.subtotal,124900);
  assert.equal(registry().vendors[0].staffCount,2);
  db.prepare("UPDATE users SET staff_active=0 WHERE id='qa2'").run();
  assert.equal(vendorResponse(v).subscription.quote.subtotal,109900);
 }finally{db.close();await rm(dir,{recursive:true,force:true})}
});
