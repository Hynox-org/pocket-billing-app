// @ts-nocheck
export const gamingState=data=>({bookings:[],packages:[],credits:[],rates:[],capacity:{},...(data.categoryFeatures?.gaming||{})});
const fail=message=>{throw new Error(message)};
const label=(v,n=100)=>String(v??'').trim().slice(0,n);
const required=(v,message)=>label(v)||fail(message);
const int=(v,min,max,message)=>{const n=Number(v);if(v===''||!Number.isInteger(n)||n<min||n>max)fail(message);return n};
const timestamp=(v,message)=>{const n=new Date(v).getTime();if(!Number.isFinite(n))fail(message);return n};
const id=()=>globalThis.crypto?.randomUUID?.()||`go-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const gamingStations=data=>(data.products||[]).filter(p=>p.category==='Gaming stations'&&p.available);
export const stationCapacity=(g,pc)=>g.capacity[pc]??16;
export const creditBalance=c=>c.minutes-(c.usage||[]).reduce((n,u)=>n+u.minutes,0);
export const bookingOverlap=(a,b)=>{
 if(a.stationId!==b.stationId)return false;
 if(a.end!=null&&b.end!=null)return a.start<b.end&&b.start<a.end;
 if(a.end==null&&b.end==null)return a.start===b.start;
 if(a.end==null)return a.start>=b.start&&a.start<b.end;
 return b.start>=a.start&&b.start<a.end;
};
export function applyGamingOperation(data,action,now=Date.now()){
 const g=gamingState(data),stations=gamingStations(data);
 const station=pc=>stations.find(p=>p.id===pc)||fail('Select an available catalog gaming station.');
 let detail='';
 switch(action.kind){
 case 'capacity':{
  station(action.stationId);const count=int(action.count,1,16,'Capacity must be 1–16 players.');
  if(g.bookings.some(b=>b.stationId===action.stationId&&b.status==='Planned'&&(b.end==null||b.end>now)&&b.players>count)) fail('Existing planned reservations exceed this capacity.');
  g.capacity={...g.capacity,[action.stationId]:count};detail='Station planning capacity saved';break;
 }
 case 'booking':{
  const pc=station(action.stationId),start=timestamp(action.start,'Choose a valid reservation start.');
  const hasEnd=action.end!==''&&action.end!==null&&action.end!==undefined;
  const end=hasEnd?timestamp(action.end,'Choose a valid reservation end.'):null;
  if(start<now)fail('Choose a future start time.');
  if(end!==null&&end<=start)fail('End time must be after start time.');
  const players=int(action.players,1,stationCapacity(g,pc.id),'Player count exceeds station planning capacity.');
  const b={id:id(),stationId:pc.id,stationName:pc.name,customer:required(action.customer,'Enter customer name.'),start,end,players,status:'Planned',createdAt:now};
  if(g.bookings.some(x=>x.status==='Planned'&&bookingOverlap(x,b)))fail('This station already has an overlapping planned reservation.');
  g.bookings=[b,...g.bookings];detail='Reservation planned';break;
 }
 case 'bookingStatus':{
  const b=g.bookings.find(x=>x.id===action.id);if(!b||b.status!=='Planned')fail('This reservation is no longer planned.');
  if(!['Cancelled','Completed'].includes(action.status))fail('Invalid reservation status.');
  if(action.status==='Completed'&&now<b.start)fail('Cannot mark a future reservation completed.');
  g.bookings=g.bookings.map(x=>x.id===b.id?{...x,status:action.status,updatedAt:now}:x);detail='Reservation '+action.status.toLowerCase();break;
 }
 case 'package':{
  const name=required(action.name,'Enter a package name.'),hours=int(action.hours,1,1000,'Enter 1–1000 whole hours.'),expiryDays=int(action.expiryDays,1,730,'Enter expiry from 1–730 days.');
  if(g.packages.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Package name already exists.');
  g.packages=[{id:id(),name,minutes:hours*60,expiryDays},...g.packages];detail='Hour package configured';break;
 }
 case 'issue':{
  const p=g.packages.find(x=>x.id===action.packageId);if(!p)fail('Choose a package.');
  const c={id:id(),packageId:p.id,packageName:p.name,customer:required(action.customer,'Enter a customer name.'),reference:required(action.reference,'Enter a customer or payment reference.'),minutes:p.minutes,issuedAt:now,expiresAt:now+p.expiryDays*86400000,usage:[]};
  g.credits=[c,...g.credits];detail='Manual hour credit recorded';break;
 }
 case 'useCredit':{
  const c=g.credits.find(x=>x.id===action.id);if(!c)fail('Credit not found.');
  if(now>=c.expiresAt)fail('This credit has expired.');
  const minutes=int(action.minutes,1,creditBalance(c),'Minutes exceed remaining balance or are invalid.');
  const reference=required(action.reference,'Enter a completed session or usage reference.');
  if(g.credits.some(x=>(x.usage||[]).some(u=>u.reference.toLowerCase()===reference.toLowerCase())))fail('This usage reference is already recorded.');
  g.credits=g.credits.map(x=>x.id===c.id?{...x,usage:[...x.usage,{id:id(),minutes,reference,at:now}]}:x);detail='Manual hour credit usage recorded';break;
 }
 case 'rate':{
  const pc=station(action.stationId),name=required(action.name,'Enter promotion name.');
  const start=String(action.start),end=String(action.end),days=Array.isArray(action.days)?[...new Set(action.days)]:[];
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||start>=end||!days.length||days.some(x=>!Number.isInteger(x)||x<0||x>6))fail('Choose days and same-day start/end times.');
  const rupees=Number(action.rate),paise=Math.round(rupees*100);
  if(action.rate===''||!Number.isFinite(rupees)||rupees<0||!Number.isSafeInteger(paise)||paise>100000000)fail('Enter a valid hourly rate.');
  if(g.rates.some(r=>r.stationId===pc.id&&r.enabled&&r.days.some(d=>days.includes(d))&&r.start<end&&start<r.end))fail('An enabled planning rate already overlaps.');
  g.rates=[{id:id(),stationId:pc.id,stationName:pc.name,name,days,start,end,paise,enabled:true},...g.rates];detail='Happy-hours planning rate recorded';break;
 }
 case 'disableRate':{
  if(!g.rates.some(r=>r.id===action.id&&r.enabled))fail('Rate no longer enabled.');
  g.rates=g.rates.map(r=>r.id===action.id?{...r,enabled:false}:r);detail='Planning rate disabled';break;
 }
 default:fail('Unknown gaming operation.');
 }
 return {...data,categoryFeatures:{...data.categoryFeatures,gaming:g},audit:[{date:new Date(now).toISOString(),action:detail,detail:'Gaming operations planning'},...(data.audit||[])]};
}
