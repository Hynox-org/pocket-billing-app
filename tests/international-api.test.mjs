import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {createServer} from 'node:net';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('international signup, login, regional pricing and fixed trial rules',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pb-global-'));const soc=createServer();await new Promise(r=>soc.listen(0,'127.0.0.1',r));const port=soc.address().port;await new Promise(r=>soc.close(r));const base='http://127.0.0.1:'+port,env={...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:String(port),APP_ORIGIN:base,DATABASE_PATH:join(dir,'test.sqlite'),ADMIN_EMAIL:'qa-admin@example.invalid',ADMIN_PASSWORD:'QA-Admin-Password-123!'};
 execFileSync(process.execPath,['server/create-admin.mjs'],{env,stdio:'pipe'});const server=spawn(process.execPath,['server/index.mjs'],{env,stdio:'pipe'});let err='';server.stderr.on('data',d=>err+=d);
 class Client{cookie='';async call(path,method='GET',data){const res=await fetch(base+path,{method,headers:{Origin:base,...(data===undefined?{}:{'Content-Type':'application/json'}),...(this.cookie?{Cookie:this.cookie}:{})},body:data===undefined?undefined:JSON.stringify(data)});const cookie=res.headers.get('set-cookie');if(cookie)this.cookie=cookie.split(';')[0];return {status:res.status,body:await res.json()}}}
 try{
 for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok)break}catch{}await wait(100)}
 const admin=new Client();assert.equal((await admin.call('/api/auth/login','POST',{role:'admin',login:env.ADMIN_EMAIL,password:env.ADMIN_PASSWORD})).status,200,err);
 const reg=(await admin.call('/api/admin/registry')).body;reg.categoryPlans=[{name:'Retail shops',fee:99900,trialDays:5,enabled:true,regions:{EUROPE:{currency:'EUR',fee:1200},GCC:{currency:'USD',fee:1400}},markets:{US:{currency:'USD',fee:1500},GB:{currency:'GBP',fee:1100},CA:{currency:'CAD',fee:1900},SG:{currency:'SGD',fee:1800},MY:{currency:'MYR',fee:4000},AE:{currency:'AED',fee:5000}}}];let r=await admin.call('/api/admin/registry','PUT',reg);assert.equal(r.status,200,JSON.stringify(r.body));
 const cases=[['IN','INR',99900,5,'9876543210'],['US','USD',1500,15,'+12025550123'],['GB','GBP',1100,15,'+447911123456'],['DE','EUR',1200,15,'+4915123456789'],['AE','AED',5000,15,'+971501234567'],['SG','SGD',1800,15,'+6581234567'],['MY','MYR',4000,15,'+60123456789']];
 for(const [country,currency,fee,days,mobile] of cases){
  const c=new Client(),cat=(await c.call('/api/categories?country='+country)).body.categories.find(x=>x.name==='Retail shops');assert.equal(cat.currency,currency,country);assert.equal(cat.fee,fee);assert.equal(cat.trialDays,days);
  const s=await c.call('/api/auth/register','POST',{name:'QA Owner',business_name:'QA '+country,mobile,country,phone_country:country,business_type:'Retail shops',password:'Secure-Test-0123!'});assert.equal(s.status,201,country+JSON.stringify(s.body));
  let v=(await c.call('/api/vendor/workspace')).body;assert.equal(v.vendor.country,country);assert.equal(v.subscription.plan.currency,currency);assert.ok(Math.abs((v.vendor.trialEnd-Date.now())/86400000-days)<.02);
  assert.equal((await c.call('/api/auth/logout','POST',{})).status,200);assert.equal((await c.call('/api/auth/login','POST',{role:'vendor',login:mobile,phone_country:country,password:'Secure-Test-0123!'})).status,200,country);assert.equal((await c.call('/api/admin/registry')).status,403);
 }
 const noPrice=(await new Client().call('/api/categories?country=JP')).body.categories.find(x=>x.name==='Retail shops');assert.equal(noPrice.fee,null);assert.equal(noPrice.trialDays,15);
 const history=(await admin.call('/api/admin/registry')).body;assert.equal(history.vendors.length,7);let uk=history.vendors.find(v=>v.country==='GB'),before=uk.trialEnd;uk.trialEnd+=86400000;r=await admin.call('/api/admin/registry','PUT',history);assert.equal(r.status,200,JSON.stringify(r.body));assert.equal(r.body.vendors.find(v=>v.country==='GB').trialEnd,before);
 console.log('PASS 7 real signup/logins, regional/local currency, fixed 15-day international trial, India configurable and foreign expiry immutable.');
 }finally{server.kill('SIGTERM');await new Promise(r=>server.once('exit',r));await rm(dir,{recursive:true,force:true})}
});
