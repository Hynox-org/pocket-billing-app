import {registerAffiliate,loginAffiliate,logoutAffiliate,currentAffiliate,validateReferral,affiliateSummary,adminAffiliateSummary,markAffiliateCommissionPaid} from './affiliate.mjs';
import {createServer} from 'node:http';
import {randomUUID,randomBytes} from 'node:crypto';
import {stat,readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {db,dbPath,transact,json,parse,platform,publicCategories,getVendor,registry,createVendor,vendorResponse} from './db.mjs';
import {loginName,strongPassword,hashPassword,verifyPassword,currentUser,setSession,clearSession,addUser} from './auth.mjs';
import {validateWorkspace,plansInput,metaInput,countryInput,HttpError,fail,string,validId} from './validation.mjs';
import {restaurantFor,staffList,createRestaurantStaff,disableStaff,staffView,staffAction,staffRoles,syncOwnerKitchen} from './restaurant.mjs';
import {vendorStatus} from '../apps/portal/src/shared/model.js';
if(!db.prepare('PRAGMA table_info(enquiries)').all().some(c=>c.name==='country'))db.exec("ALTER TABLE enquiries ADD COLUMN country TEXT NOT NULL DEFAULT 'IN'");
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1',prod=process.env.NODE_ENV==='production';
let configuredOrigin='';
if(process.env.APP_ORIGIN){try{configuredOrigin=new URL(process.env.APP_ORIGIN).origin}catch{throw new Error('APP_ORIGIN must be a URL')}}
if(prod&&(!configuredOrigin||!configuredOrigin.startsWith('https://')))throw new Error('Production requires HTTPS APP_ORIGIN and a TLS reverse proxy.');
const limits=new Map(),windowMs=15*60000;
function clientIp(req){if(process.env.TRUST_PROXY==='1'){const forwarded=String(req.headers['x-forwarded-for']||'').split(',')[0].trim();if(forwarded)return forwarded}return req.socket.remoteAddress}
function limit(req,scope,max){const key=clientIp(req)+'|'+scope,time=Date.now();let item=limits.get(key);if(!item||time-item.time>windowMs)item={time,count:0};if(++item.count>max)fail(429,'Too many requests. Try again later.');limits.set(key,item);if(limits.size>5000)for(const [k,x] of limits)if(time-x.time>windowMs)limits.delete(k)}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
function response(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
const redirect=(res,location)=>{res.writeHead(303,{Location:location,'Cache-Control':'no-store'});res.end()};
function sessionUser(req,role,mustChange=true){
 const u=currentUser(req);if(!u)fail(401,'Sign in required.');if(role&&u.role!==role)fail(403,'You do not have access to this portal.');
 if(mustChange&&u.must_change)fail(403,'Change your temporary password before accessing the workspace.');
 return u;
}
function vendorFor(u){const v=getVendor(u.vendor_id);if(!v||v.archived)fail(403,'This workspace is inactive. Contact HYNOX support.');return v}
function originCheck(req){const expected=configuredOrigin||'http://'+req.headers.host;const origin=req.headers.origin;const sameOriginFetch=origin===undefined&&req.headers['sec-fetch-site']==='same-origin';if(origin!==expected&&!sameOriginFetch)fail(403,'Invalid request origin.');if(!String(req.headers['content-type']||'').startsWith('application/json'))fail(415,'Expected JSON request.')}
async function body(req,limitBytes=12*1024*1024){let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>limitBytes)fail(413,'Request is too large');chunks.push(chunk)}try{const x=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!x||typeof x!=='object'||Array.isArray(x))throw new Error();return x}catch{fail(400,'Invalid JSON')}}
function emailValue(v){const e=string(v,160).toLowerCase();if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))fail(400,'Invalid email.');return e||null}
function businessDetails(b){const name=string(b.name,100),business=string(b.business_name,100),country=countryInput(b.country),mobile=loginName(b.mobile,'vendor',b.phone_country||country),type=string(b.business_type,80);if(name.length<2||business.length<2||!mobile)fail(400,'Enter a name, business name and valid mobile number with country code.');const plan=publicCategories(country).find(p=>p.name===type&&p.enabled);if(!plan)fail(400,'Choose an available business category.');return {name,business,mobile,type,plan,country,email:emailValue(b.email)}}
const dummyHash=await hashPassword(randomBytes(24).toString('hex'));
async function routeApi(req,res,path){
 const method=req.method;
 if(method!=='GET'&&method!=='HEAD')originCheck(req);
 if(path==='/api/health'&&method==='GET')return response(res,200,{ok:true});
 if(path==='/api/categories'&&method==='GET')return response(res,200,{categories:publicCategories(countryInput(new URL(req.url,'http://localhost').searchParams.get('country')))});
 if(path==='/api/auth/register'&&method==='POST'){
  limit(req,'register',8);const b=await body(req,20000),x=businessDetails(b);
  if(!strongPassword(b.password))fail(400,'Use a password between 10 and 128 characters.');
  if(db.prepare('SELECT 1 FROM users WHERE login=?').get(x.mobile))fail(409,'An account already exists. Sign in instead.');
  const code=string(b.referral_code,40);const referral=code?validateReferral(code):null;if(code&&!referral)fail(400,'Invalid affiliate referral code.');
  const passwordHash=await hashPassword(b.password);
  let userId;try{transact(()=>{const vendor=createVendor({id:randomUUID(),name:x.business,type:x.type,days:x.plan.trialDays,owner:x.name,country:x.country,referralAffiliateId:referral?.affiliateId||null,referralCode:referral?.code||null});userId=addUser({login:x.mobile,displayName:x.name,email:x.email,vendorId:vendor.id,passwordHash})})}catch(e){if(String(e.message).includes('UNIQUE'))fail(409,'An account already exists.');throw e}
  clearSession(req,res);setSession(res,userId);return response(res,201,{redirect:'/app?tour=1'});
 }
 if(path==='/api/auth/login'&&method==='POST'){
  limit(req,'login',20);const b=await body(req,12000),role=b.role==='admin'?'admin':b.role==='staff'?'staff':'vendor',login=loginName(b.login,role,b.phone_country||'IN');
  const u=login?(role==='staff'?db.prepare('SELECT * FROM users WHERE login=? AND staff_role IS NOT NULL AND staff_active=1').get(login):db.prepare('SELECT * FROM users WHERE login=? AND role=? AND staff_role IS NULL').get(login,role)):null;
  const valid=await verifyPassword(b.password,u?.password_hash||dummyHash);
  if(!u||!valid)fail(401,'Incorrect login or password.');
  if(role==='vendor'||role==='staff'){const v=getVendor(u.vendor_id);if(!v||v.archived)fail(403,'This workspace is inactive. Contact HYNOX.')}
  clearSession(req,res);setSession(res,u.id);return response(res,200,{redirect:u.must_change?'/change-password':role==='admin'?'/admin':role==='staff'?'/staff':'/app?tour=1'});
 }
 if(path==='/api/auth/me'&&method==='GET'){const u=sessionUser(req,undefined,false);return response(res,200,{id:u.id,role:u.role,name:u.display_name,login:u.login,mustChange:!!u.must_change})}
 if(path==='/api/auth/logout'&&method==='POST'){await body(req,2000);clearSession(req,res);return response(res,200,{ok:true})}
 if(path==='/api/auth/change-password'&&method==='POST'){
  limit(req,'password',12);const u=sessionUser(req,undefined,false),b=await body(req,10000),row=db.prepare('SELECT password_hash FROM users WHERE id=?').get(u.id);
  if(!await verifyPassword(b.current_password,row.password_hash))fail(401,'Current password is incorrect.');
  if(!strongPassword(b.new_password,u.role)||b.current_password===b.new_password)fail(400,'Choose a different, longer password.');
  const hash=await hashPassword(b.new_password);transact(()=>{db.prepare('UPDATE users SET password_hash=?,must_change=0 WHERE id=?').run(hash,u.id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id)});setSession(res,u.id);return response(res,200,{redirect:u.role==='admin'?'/admin':staffRoles.includes(u.role)?'/staff':'/app?tour=1'});
 }
 if(path==='/api/vendor/staff'&&method==='GET'){const u=sessionUser(req,'vendor');return response(res,200,{staff:staffList(restaurantFor(u))})}
 if(path==='/api/vendor/staff'&&method==='POST'){const u=sessionUser(req,'vendor'),b=await body(req,10000),v=restaurantFor(u);if(b.action==='disable'){disableStaff(v,b.id);return response(res,200,{staff:staffList(v)})}return response(res,201,await createRestaurantStaff(v,b))}
 if(path==='/api/staff/workspace'&&method==='GET'){const u=sessionUser(req);if(!staffRoles.includes(u.role))fail(403,'Staff login required.');return response(res,200,staffView(restaurantFor(u),u))}
 if(path==='/api/staff/action'&&method==='POST'){const u=sessionUser(req);if(!staffRoles.includes(u.role))fail(403,'Staff login required.');const b=await body(req,12000);return response(res,200,staffAction(restaurantFor(u),u,b))}
 if(path==='/api/vendor/workspace'&&method==='GET'){const u=sessionUser(req,'vendor');return response(res,200,vendorResponse(vendorFor(u)))}
 if(path==='/api/vendor/workspace'&&method==='PUT'){
  const u=sessionUser(req,'vendor'),b=await body(req),v=vendorFor(u);if(!Number.isSafeInteger(b.revision)||b.revision!==v.revision)fail(409,'Workspace changed in another tab. Reload before continuing.');
  let data=validateWorkspace(b.data,v);data=syncOwnerKitchen(data,v,u.display_name);
  if(vendorStatus(v)!=='Active'&&vendorStatus(v)!=='Trial'){
    const {supportTickets:oldTickets,...old}=v.data,{supportTickets:newTickets,...next}=data;
    if(Object.keys(old).some(k=>json(old[k])!==json(next[k]))||Object.keys(next).some(k=>json(old[k])!==json(next[k])))fail(403,'Trial expired or subscription inactive. Only support tickets are allowed.');
  }
  const result=db.prepare('UPDATE vendors SET name=?,data=?,revision=revision+1 WHERE id=? AND revision=?').run(data.profile.name,json(data),v.id,v.revision);
  if(!result.changes)fail(409,'Workspace changed in another tab. Reload.');
  return response(res,200,vendorResponse(getVendor(v.id)));
 }
 if(path==='/api/affiliate/register'&&method==='POST'){limit(req,'affiliate-register',8);const b=await body(req,12000);return response(res,201,await registerAffiliate(req,res,b))}
 if(path==='/api/affiliate/login'&&method==='POST'){limit(req,'affiliate-login',20);const b=await body(req,12000);return response(res,200,await loginAffiliate(req,res,b))}
 if(path==='/api/affiliate/logout'&&method==='POST'){await body(req,2000);logoutAffiliate(req,res);return response(res,200,{ok:true})}
 if(path==='/api/affiliate/dashboard'&&method==='GET'){const affiliate=currentAffiliate(req);if(!affiliate)fail(401,'Affiliate sign-in required.');return response(res,200,affiliateSummary(affiliate.id))}
 if(path==='/api/admin/affiliates'&&method==='GET'){sessionUser(req,'admin');return response(res,200,adminAffiliateSummary())}
 if(path==='/api/admin/affiliates/payout'&&method==='POST'){const admin=sessionUser(req,'admin'),b=await body(req,10000);return response(res,200,markAffiliateCommissionPaid(b.affiliateId,b.vendorId,b.month,b.reference,admin.id))}
 if(path==='/api/enquiries'&&method==='POST'){
  limit(req,'enquiries',12);const b=await body(req,20000),x=businessDetails(b),method=['whatsapp','phone','email'].includes(b.contact_method)?b.contact_method:'phone';
  db.prepare('INSERT INTO enquiries(id,name,business_name,mobile,business_type,email,contact_method,created_at,country) VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(),x.name,x.business,x.mobile,x.type,x.email,method,new Date().toISOString(),x.country);return response(res,201,{ok:true})
 }
 if(path==='/api/admin/registry'&&method==='GET'){sessionUser(req,'admin');return response(res,200,registry())}
 if(path==='/api/admin/enquiries'&&method==='GET'){sessionUser(req,'admin');return response(res,200,{enquiries:db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 500').all()})}
 if(path==='/api/admin/registry'&&method==='PUT'){
  sessionUser(req,'admin');const b=await body(req),p=platform();if(b.revision!==p.revision)fail(409,'Admin records changed. Reload first.');
  const plans=plansInput(b.categoryPlans||[]),list=b.vendors;if(!Array.isArray(list)||list.length>10000||new Set(list.map(v=>v.id)).size!==list.length)fail(400,'Invalid vendor list');
  const prepared=new Map(),seenLogins=new Set();for(const v of list){
   if(!validId(v.id))fail(400,'Invalid vendor id');
   if(!getVendor(v.id)&&v.newOwnerMobile){
    const login=loginName(v.newOwnerMobile,'vendor',v.phoneCountry||v.country||'IN');if(!login||!strongPassword(v.newOwnerPassword))fail(400,'New vendor login needs a valid international mobile and password of at least 10 characters.');
    if(seenLogins.has(login)||db.prepare('SELECT 1 FROM users WHERE login=?').get(login))fail(409,'This mobile is already registered.');
    seenLogins.add(login);
    prepared.set(v.id,{login,passwordHash:await hashPassword(v.newOwnerPassword),displayName:string(v.newOwnerName,100)||string(v.name,100)})
   }
  }
  transact(()=>{
   const cur=platform();if(cur.revision!==b.revision)fail(409,'Admin records changed. Reload first.');
   db.prepare('UPDATE platform SET plans=?,revision=revision+1 WHERE id=1').run(json(plans));
   for(const newV of list){
    let old=getVendor(newV.id);
    if(!old){
     const country=countryInput(newV.country),plan=publicCategories(country).find(c=>c.name===newV.type&&c.enabled);if(!plan||!string(newV.name,100))fail(400,'Choose a valid business category and name.');
     const days=Math.max(0,Math.min(365,Math.ceil((Number(newV.trialEnd)-Date.now())/86400000)));old=createVendor({id:newV.id,name:string(newV.name,100),type:plan.name,days:country==='IN'&&Number.isFinite(days)?days:plan.trialDays,country});if(country!=='IN')newV.trialEnd=old.trialEnd;
     const creds=prepared.get(newV.id);if(creds)addUser({...creds,email:null,role:'vendor',vendorId:old.id,temporary:true});
    }
    const meta=metaInput(newV,old);let data=old.data;
    const requested=new Map((newV.data?.supportTickets||[]).map(t=>[t.id,t]));
    const tickets=(old.data.supportTickets||[]).map(t=>{const update=requested.get(t.id);if(!update)return t;const status=['Open','In progress','Resolved'].includes(update.status)?update.status:t.status;const entries=Array.isArray(update.replies)?update.replies.slice(0,200):[];const existing=new Map((t.replies||[]).map(r=>[r.id,r]));for(const r of entries){if(validId(r.id)&&!existing.has(r.id)&&string(r.text,2000))existing.set(r.id,{id:r.id,text:string(r.text,2000),date:new Date().toISOString()})}return {...t,status,replies:[...existing.values()]}});
    if(json(tickets)!==json(old.data.supportTickets||[]))data={...data,supportTickets:tickets};
    if(json(meta)!==json({trialEnd:old.trialEnd,archived:old.archived,accountStatus:old.accountStatus,monthlyAdmin:old.monthlyAdmin,country:old.country,referralAffiliateId:old.referralAffiliateId||null,referralCode:old.referralCode||null})||data!==old.data)db.prepare('UPDATE vendors SET meta=?,data=?,revision=revision+1 WHERE id=?').run(json(meta),json(data),old.id);
   }
  });return response(res,200,registry())
 }
 fail(404,'Not found');
}
async function file(res,base,rel,cache=false){
 const target=resolve(base,'.'+rel);if(target!==base&&!target.startsWith(base+sep))fail(404,'Not found');let info;try{info=await stat(target)}catch{fail(404,'Not found')}if(!info.isFile())fail(404,'Not found');
 const bytes=await readFile(target);res.writeHead(200,{'Content-Type':mime[extname(target)]||'application/octet-stream','Cache-Control':cache?'public, max-age=3600':'no-cache'});res.end(bytes)
}
const landing=resolve(root,'apps/landing/dist'),portal=resolve(root,'apps/portal/dist');
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','microphone=(self), camera=(), geolocation=()');
 if(prod)res.setHeader('Strict-Transport-Security','max-age=31536000');
 try{
 const u=new URL(req.url,'http://localhost');let path;try{path=decodeURIComponent(u.pathname)}catch{fail(400,'Invalid URL encoding.')}
 if(path.startsWith('/api/'))return await routeApi(req,res,path);
 if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'Method not allowed.');
 if(path.startsWith('/landing-assets/'))return await file(res,resolve(landing,'landing-assets'),path.slice('/landing-assets'.length),true);
 if(path.startsWith('/portal-assets/'))return await file(res,portal,path.slice('/portal-assets'.length),true);
 if(path==='/affiliate')return redirect(res,currentAffiliate(req)?'/affiliate/dashboard':'/affiliate/join');
 if(path==='/affiliate/login'||path==='/affiliate/register'||path==='/affiliate/join')return await file(res,portal,'/index.html');
 if(path==='/affiliate/dashboard'){if(!currentAffiliate(req))return redirect(res,'/affiliate/login');return await file(res,portal,'/index.html')}
 if(path==='/staff'){const u=currentUser(req);if(!u)return redirect(res,'/staff/login');if(u.must_change)return redirect(res,'/change-password');if(!staffRoles.includes(u.role))return redirect(res,u.role==='admin'?'/admin':'/app');return await file(res,portal,'/index.html')}
 if(path==='/app'||path==='/admin'){
  const user=currentUser(req),role=path==='/admin'?'admin':'vendor';
  if(!user)return redirect(res,role==='admin'?'/admin/login':'/login');if(user.must_change)return redirect(res,'/change-password');
  if(user.role!==role)return redirect(res,user.role==='admin'?'/admin':staffRoles.includes(user.role)?'/staff':'/app');return await file(res,portal,'/index.html')
 }
 if(['/login','/admin/login','/staff/login','/signup','/change-password'].includes(path))return await file(res,portal,'/index.html');
 if(['/','/privacy','/terms','/trial-terms'].includes(path))return await file(res,landing,'/index.html');
 fail(404,'Not found');
 }catch(e){if(!res.headersSent){const status=e instanceof HttpError?e.status:500;if(status===500)console.error('Request failed:',e.code||e.name);response(res,status,{error:status===500?'Server error. Please try again.':e.message})}else res.destroy()}
});
server.requestTimeout=30000;server.headersTimeout=10000;server.listen(port,host,()=>console.log(`Pocket Billing AI listening on http://${host}:${port}`));
