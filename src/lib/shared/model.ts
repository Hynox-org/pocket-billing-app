// @ts-nocheck
import {normalizePhone} from '@/lib/shared/countryPhone';
export const BUSINESS_TYPES=['Retail shops','Grocery stores','Tea shops','Cafés & coffee shops','Restaurants','Bakeries','Food trucks','Salons & beauty','Boutiques & clothing','Electronics & mobile','Wholesale businesses','Small service businesses','Game centers'];
export const PAYMENTS=['Cash','Card','UPI / QR','Pay Later'];
export const money=(n)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format((Number(n)||0)/100);
export const cents=(n)=>Math.round(Number(n||0)*100);
export const day=(s)=>{const d=new Date(s);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const sample=[['Espresso','Coffee',90,'Coffee'],['Cappuccino','Coffee',140,'Coffee'],['Iced Latte','Coffee',165,'Coffee'],['Masala Chai','Tea & drinks',60,'CupSoda'],['Lemon Iced Tea','Tea & drinks',110,'CupSoda'],['Classic Croissant','Bakery',95,'Croissant'],['Chocolate Brownie','Bakery',120,'Cookie'],['Veg Sandwich','Food',160,'Sandwich'],['Cheese Toast','Food',130,'Sandwich'],['Cold Coffee','Tea & drinks',170,'CupSoda'],['Blueberry Muffin','Bakery',110,'Cookie'],['French Fries','Food',125,'Utensils']];
export const templates={ 'Retail shops':[['Everyday essentials','General',100,'Package'],['Reusable bottle','General',199,'Package']], 'Grocery stores':[['Rice 1 kg','Grains',85,'ShoppingBasket'],['Fresh milk','Dairy',60,'Milk']], 'Tea shops':[['Masala Tea','Tea',25,'Coffee'],['Coffee','Tea',35,'Coffee']], 'Cafés & coffee shops':sample,'Restaurants':[['Veg meals','Meals',180,'Utensils'],['Paneer rice','Meals',160,'Utensils']],'Bakeries':[['Butter bun','Bread',35,'Croissant'],['Chocolate cake','Cakes',350,'Cookie']],'Food trucks':[['Veg burger','Food',140,'Sandwich'],['Lemonade','Drinks',70,'CupSoda']],'Salons & beauty':[['Haircut','Services',250,'Scissors'],['Hair spa','Services',799,'Scissors']],'Boutiques & clothing':[['Cotton tee','Clothing',499,'Shirt'],['Lounge pants','Clothing',699,'Shirt']],'Electronics & mobile':[['USB cable','Accessories',199,'Smartphone'],['Phone case','Accessories',299,'Smartphone']],'Wholesale businesses':[['Sample carton','Bulk goods',1500,'Package'],['Sample pack','Bulk goods',500,'Package']],'Small service businesses':[['Consultation','Services',499,'Wrench'],['Service visit','Services',750,'Wrench']],'Game centers':[['PC 01','Gaming stations',120,'Gamepad2'],['PC 02','Gaming stations',120,'Gamepad2'],['PC 03','Gaming stations',150,'Gamepad2'],['PC 04','Gaming stations',150,'Gamepad2']]};
export function sampleProducts(type='Cafés & coffee shops'){return (templates[type]||sample).map(([name,category,price,icon],i)=>({id:uid(),name,category,price:cents(price),sku:'DEMO-'+String(i+1).padStart(3,'0'),description:'',icon,available:true,tracking:false,stock:0}))}
export function defaultProfile(){return {name:'Café Hub',type:'Cafés & coffee shops',branch:'Main Store',cashier:'Counter 01',terminal:'POS-01',address:'',city:'',state:'Tamil Nadu',stateCode:'TN',postal:'',country:'India',currency:'INR',whatsapp:'',gstin:'',taxLabel:'GST',taxRate:5,taxMode:'exclusive',taxEnabled:false,showGST:false,reviewURL:'',showReview:false,vendorLink:'',showVendorLink:false,upiId:'',upiMobile:'',upiPayee:'',upiQRImage:''}}
export function initialState(){let products=sampleProducts();return {profile:defaultProfile(),products,categories:[...new Set(products.map(p=>p.category))],orders:[],audit:[],counter:1042,sessions:[]}}
export function calculate(items,mode='percent',discount=0,taxEnabled=false,taxRate=0,taxMode='exclusive'){
 const subtotal=items.reduce((a,i)=>a+i.price*i.qty,0),dis=Math.min(subtotal,Math.max(0,mode==='percent'?Math.round(subtotal*Math.min(100,Number(discount)||0)/100):cents(discount))),discounted=subtotal-dis,rate=taxEnabled?Math.max(0,Math.min(100,Number(taxRate)||0)):0;
 const inclusive=taxEnabled&&taxMode==='inclusive';
 const taxable=inclusive?Math.round(discounted*100/(100+rate)):discounted,tax=inclusive?discounted-taxable:Math.round(taxable*rate/100);
 return {subtotal,discount:dis,taxable,tax,total:inclusive?discounted:taxable+tax,qty:items.reduce((a,i)=>a+i.qty,0),rate,taxMode:inclusive?'inclusive':'exclusive'};
}
export function recordOrder(state,draft){const items=draft.items;if(!items.length||!items.every(l=>{const p=state.products.find(x=>x.id===l.id);if(l.sessionId){const session=state.sessions?.find(s=>s.id===l.sessionId&&s.end&&s.pc===l.id);const party=session?.players?.length?session.players:[{id:'single'}];if(l.groupSession)return !!session&&party.length>1&&l.qty===party.length&&l.sessionMinutes===session.minutes&&l.price===sessionCharge(session.rate,session.minutes)&&!state.orders.some(o=>o.items.some(i=>i.sessionId===l.sessionId));return !!session&&party.some(x=>x.id===l.playerId)&&l.qty===1&&l.sessionMinutes===session.minutes&&l.price===sessionCharge(session.rate,session.minutes)&&!state.orders.some(o=>o.items.some(i=>i.sessionId===l.sessionId&&i.playerId===l.playerId))}return p&&p.available&&(!p.tracking||items.filter(x=>x.id===l.id&&!x.sessionId).reduce((a,x)=>a+x.qty,0)<=p.stock)&&(state.profile.type!=='Wholesale businesses'||validateWholesaleQuantity(p,l.qty).ok)&&l.qty>0&&Number.isInteger(l.qty)&&(p.price===l.price||(l.sessionMinutes>0&&l.price===Math.round(p.price*l.sessionMinutes/60)))}))throw new Error('Check availability and quantities before saving.');const result=rewardBillTotals(state,draft);if(result.error)throw new Error(result.error);const totals=result.totals;const groupItem=items.find(i=>i.groupSession);const groupPlayers=groupItem?state.sessions.find(s=>s.id===groupItem.sessionId)?.players||[]:null;const order={id:'HB-'+state.counter,createdAt:new Date().toISOString(),items:items.map(i=>({...i,...(state.profile.type==='Wholesale businesses'?{unit:wholesaleUnit(state.products.find(p=>p.id===i.id))}:{})})),...totals,orderType:groupItem?'Gaming group':draft.orderType||state.profile.defaultOrderType||'',...(groupPlayers?{groupPlayers:groupPlayers.map(p=>({id:p.id,name:p.name,phone:p.phone}))}:{}),reference:draft.reference||'',customer:draft.customer.trim()||'Walk-in',phone:draft.phone.trim(),method:draft.method,status:draft.method==='Pay Later'||(draft.method==='UPI / QR'&&!draft.confirmed)?'Pending':'Paid',profile:Object.fromEntries(Object.entries(state.profile).filter(([key])=>key!=='upiQRImage')),...(result.reward?{reward:result.reward}:{}),demo:true};return {order,state:{...state,counter:state.counter+1,orders:[order,...state.orders],products:state.products.map(p=>p.tracking?{...p,stock:p.stock-items.filter(i=>i.id===p.id&&!i.sessionId).reduce((a,i)=>a+i.qty,0)}:p),audit:[{date:order.createdAt,action:'Demo bill created',detail:order.id},...state.audit]}}}
export function orderCustomerEntries(o){
 const players=o.groupPlayers?.length?o.groupPlayers:[{name:o.customer,phone:o.phone}],group=!!o.groupPlayers?.length,map=new Map(),base=group?Math.floor((o.total||0)/players.length):(o.total||0),remainder=group?(o.total||0)-base*players.length:0;
 for(const [i,p] of players.entries()){
 const name=String(p.name||'').trim()||'Walk-in',phone=loyaltyPhone(p.phone),key=phone?'phone:'+phone:p.phone?'raw:'+p.phone:'name:'+name.toLowerCase();
 if(!phone&&!p.phone&&name==='Walk-in')continue;
 const prev=map.get(key)||{key,name,phone:phone?'+'+phone:String(p.phone||''),total:0,groupShare:group};
 prev.total+=base+(i===0?remainder:0);map.set(key,prev)
 }return [...map.values()]
}
export function aggregate(orders){const total=orders.reduce((a,o)=>a+o.total,0),tax=orders.reduce((a,o)=>a+o.tax,0),discount=orders.reduce((a,o)=>a+o.discount,0),sub=orders.reduce((a,o)=>a+o.subtotal,0),paid=orders.filter(o=>o.status==='Paid').reduce((a,o)=>a+o.total,0);let c=new Map,p=new Map;for(const o of orders){for(const e of orderCustomerEntries(o)){let x=c.get(e.key)||{key:e.key,name:e.name,phone:e.phone,count:0,total:0,groupShare:false};x.count++;x.total+=e.total;x.groupShare=x.groupShare||e.groupShare;c.set(e.key,x)}for(const i of o.items||[]){let x=p.get(i.id)||{id:i.id,name:i.name,category:i.category,qty:0,total:0};x.qty+=i.qty;x.total+=i.price*i.qty;p.set(i.id,x)}}return {total,tax,discount,sub,paid,pending:total-paid,count:orders.length,aov:orders.length?Math.round(total/orders.length):0,customers:[...c.values()].sort((a,b)=>b.total-a.total),products:[...p.values()].sort((a,b)=>b.total-a.total),payments:PAYMENTS.map(method=>({method,total:orders.filter(o=>o.method===method).reduce((a,o)=>a+o.total,0),count:orders.filter(o=>o.method===method).length}))}}
export function filterOrders(orders,period='All time',start='',end=''){const now=new Date(),today=day(now);let from='';let until=today;if(period==='Today')from=today;else if(period==='Yesterday'){let d=new Date(now);d.setDate(now.getDate()-1);from=until=day(d)}else if(period==='Last 7 days'||period==='Last 30 days'){let d=new Date(now);d.setDate(now.getDate()-(period==='Last 7 days'?6:29));from=day(d)}else if(period==='This month')from=today.slice(0,7)+'-01';else if(period==='Custom'){from=start;until=end||today}else if(period==='All time')return orders;return orders.filter(o=>{let d=day(o.createdAt);return (!from||d>=from)&&d<=until})}
export function receiptText(o){return `${o.profile.name}\nDEMO RECEIPT — ${o.id}\n${new Date(o.createdAt).toLocaleString('en-IN')}\n${o.customer}\n${o.items.map(i=>`${i.name} × ${i.qty} — ${money(i.price*i.qty)}`).join('\n')}\nSubtotal: ${money(o.subtotal)}\nDiscount: ${money(o.discount)}\n${o.profile.taxLabel} (${o.rate}%): ${money(o.tax)}\nTotal: ${money(o.total)}\n${o.method} • ${o.status}\nThank you for visiting!${o.profile.showReview&&/^https:\/\//i.test(o.profile.reviewURL||'')?'\nReview us on Google: '+o.profile.reviewURL:''}\nPowered by HYNOX`}
export function csv(rows){return rows.map(row=>row.map(v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\n')}
export function saveCSV(name,rows){const blob=new Blob(['\uFEFF'+csv(rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}

// Manual WhatsApp deep link. Opening it does not send a message.
export function whatsappLink(order){
 const digits=normalizePhone(order.phone,order.profile?.countryCode||'IN');
 if(!digits)return '';
 return `https://wa.me/${digits}?text=${encodeURIComponent(receiptShareMessage(order))}`;
}

export function receiptShareMessage(order,receiptUrl=''){
 const p=order.profile||{};const review=p.showReview&&/^https:\/\//i.test(p.reviewURL||'')?`\nReview us on Google: ${p.reviewURL}`:'';const vendor=p.showVendorLink&&/^https:\/\//i.test(p.vendorLink||'')&&p.vendorLink!==p.reviewURL?`\nVisit us: ${p.vendorLink}`:'';const link=receiptUrl?`\nView & download your receipt PDF:\n${receiptUrl}`:'\nYour invoice is attached.';
 return `Thank you for visiting ${p.name||'our store'}${order.customer&&order.customer!=='Walk-in'?', '+order.customer:''}!${link}${review}${vendor}\nPowered by HYNOX`;
}
export function upiPaymentURI(profile,total,reference){
 const pa=String(profile?.upiId||'').trim();
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{1,255}@[A-Za-z0-9][A-Za-z0-9.-]{1,63}$/.test(pa)||!Number.isSafeInteger(total)||total<=0||!reference)return '';
 const params=new URLSearchParams({pa,pn:String(profile.upiPayee||profile.name||'Merchant'),tr:String(reference).replace(/[^a-z0-9]/gi,'').slice(0,35),tn:'Pocket Billing invoice',am:(total/100).toFixed(2),cu:'INR'});
 return `upi://pay?${params.toString().replace(/\+/g,'%20')}`;
}

// Admin preview records: no live subscription mandate, processor or verified receipt.
export function vendorStatus(v,now=Date.now()){
 return v.archived?'Archived':v.accountStatus==='Inactive'?'Inactive':v.accountStatus==='Active'?'Active':Number(v.trialEnd)>now?'Trial':'Inactive';
}
export function vendorMonth(v,month){
 const orders=(v.data?.orders||[]).filter(o=>day(o.createdAt).slice(0,7)===month),a=aggregate(orders);
 const entry=v.monthlyAdmin?.[month]||{},fee=Number.isSafeInteger(entry.fee)&&entry.fee>=0?entry.fee:null;
 const status=fee===null?'Not configured':entry.paymentStatus||'Pending';
 const costs=Number.isSafeInteger(entry.costs)&&entry.costs>=0?entry.costs:null;
 return {...a,fee,status,received:status==='Received'?fee:0,pendingFee:(status==='Pending'||status==='Failed')?fee:0,costs,profit:costs===null?null:a.total-a.tax-costs,reason:entry.reason||''};
}
export function sessionCharge(rate,minutes){return Math.round(rate*Math.max(1,Math.ceil(minutes))/60)}
export function categoryList(reg){
 return [...new Set([...BUSINESS_TYPES,...(reg?.categoryPlans||[]).map(p=>p.name),...(reg?.vendors||[]).map(v=>v.type)])].filter(Boolean).map(name=>{
 const p=(reg?.categoryPlans||[]).find(x=>x.name===name);return {name,fee:Number.isSafeInteger(p?.fee)&&p.fee>=0?p.fee:null,enabled:p?.enabled!==false,trialDays:Number.isInteger(p?.trialDays)&&p.trialDays>=0&&p.trialDays<=365?p.trialDays:15,note:p?.note||'',updatedAt:p?.updatedAt||null}
 });
}
export function categoryPlan(reg,name){return categoryList(reg).find(p=>p.name===name)||{name,fee:null,enabled:true,trialDays:15,note:''}}
export function prepareMonthlyFees(reg,month){
 const plans=categoryList(reg);
 let added=0;
 const vendors=reg.vendors.map(v=>{
 const plan=plans.find(p=>p.name===v.type),old=v.monthlyAdmin?.[month];
 if(vendorStatus(v)!=='Active'||plan?.fee===null||plan?.fee===undefined||old?.fee!==null&&old?.fee!==undefined)return v;
 added++;
 return {...v,monthlyAdmin:{...(v.monthlyAdmin||{}),[month]:{...old,fee:plan.fee,paymentStatus:'Pending',reason:'',costs:old?.costs??null,categoryAtIssue:v.type}}};
 });return {registry:{...reg,vendors},added}
}

// Vendor-scoped loyalty credits, never a cash balance or payment mandate.
export function loyaltyPhone(raw,country='IN'){
 return normalizePhone(raw,country);
}
function paidHistory(state,phone){
 const key=loyaltyPhone(phone);return key?(state.orders||[]).filter(o=>orderCustomerEntries(o).some(e=>loyaltyPhone(e.phone)===key)&&o.status==='Paid'&&o.total>0):[];
}
export function rewardProgress(state,phone,rule){
 const key=loyaltyPhone(phone),target=Number(rule.threshold)||1,paid=paidHistory(state,phone),used=(state.orders||[]).filter(o=>key&&loyaltyPhone(o.phone)===key&&o.reward?.ruleId===rule.id);
 let earned=0,available=0,progress=0;
 if(rule.trigger==='minutes'){
  const sessions=new Map();for(const o of paid){for(const i of o.items||[]){if(i.sessionMinutes>0){const sid=i.sessionId||o.id,credit=o.reward?.minutesUsed||0;const m=Math.max(0,i.sessionMinutes-credit);sessions.set(sid,Math.max(sessions.get(sid)||0,m))}}}
  progress=[...sessions.values()].reduce((a,b)=>a+b,0);earned=Math.floor(progress/target);available=Math.max(0,earned-used.length)
 }else if(rule.trigger==='streak'){
  const last=used.map(o=>o.createdAt).sort().at(-1)||'';const ds=[...new Set(paid.filter(o=>!last||o.createdAt>last).map(o=>day(o.createdAt)))].sort().reverse();
  const today=new Date(),yesterday=new Date(today);yesterday.setDate(today.getDate()-1);
  if(ds[0]===day(today)||ds[0]===day(yesterday)){progress=1;for(let i=1;i<ds.length;i++){let d=new Date(ds[i-1]+'T12:00:00');d.setDate(d.getDate()-1);if(ds[i]!==day(d))break;progress++}}
  earned=progress>=target?1:0;available=earned;
 }else{
  const visits=new Set(paid.map(o=>o.items?.find(i=>i.sessionId)?.sessionId||o.id));progress=visits.size;earned=Math.floor(progress/target);available=Math.max(0,earned-used.length)
 }
 return {progress,target,earned,used:used.length,available};
}
export function rewardQuote(state,draft,ruleId){
 const rule=(state.rewards||[]).find(r=>r.id===ruleId&&r.enabled!==false),items=draft.items||[];
 if(!rule||!loyaltyPhone(draft.phone))return {ok:false,reason:'Enter a customer number and choose an enabled offer.'};
 const progress=rewardProgress(state,draft.phone,rule);
 if(!progress.available)return {ok:false,reason:'Not yet eligible',progress,rule};
 const subtotal=items.reduce((a,i)=>a+i.qty*i.price,0);if(subtotal<=0)return {ok:false,reason:'Add an item to the bill first.',progress,rule};
 let discount=0,minutesUsed=0;
 if(rule.kind==='percent')discount=Math.round(subtotal*Math.min(100,Math.max(0,Number(rule.value)||0))/100);
 else if(rule.kind==='credit')discount=Math.min(subtotal,cents(rule.value));
 else if(rule.kind==='item'){
  const item=items.find(i=>i.id===rule.productId&&!i.sessionMinutes);
  if(!item)return {ok:false,reason:'Add the configured free item to the bill first.',progress,rule};discount=Math.min(subtotal,item.price)
 }else if(rule.kind==='minutes'){
  if(state.profile.type!=='Game centers')return {ok:false,reason:'Free play time is only available for gaming.',progress,rule};
  const item=items.find(i=>i.sessionMinutes>0);if(!item)return {ok:false,reason:'Available on a timed gaming session bill.',progress,rule};
  minutesUsed=Math.min(item.sessionMinutes,Math.floor(Number(rule.value)||0));discount=Math.min(subtotal,Math.round(item.price*minutesUsed/item.sessionMinutes))
 }
 if(!Number.isSafeInteger(discount)||discount<=0)return {ok:false,reason:'No discount applies to these items.',progress,rule};
 return {ok:true,discount,minutesUsed,rule,progress};
}
export function rewardBillTotals(state,draft){
 if(!draft.rewardId)return {totals:calculate(draft.items,draft.discountMode,draft.discount,draft.taxEnabled,draft.taxRate,draft.taxMode||state.profile?.taxMode),reward:null};
 const eligibleState=draft.pendingOrderId?{...state,orders:state.orders.filter(o=>o.id!==draft.pendingOrderId)}:state;const quote=rewardQuote(eligibleState,draft,draft.rewardId);
 if(!quote.ok)return {totals:calculate(draft.items,draft.discountMode,draft.discount,draft.taxEnabled,draft.taxRate,draft.taxMode||state.profile?.taxMode),reward:null,error:quote.reason};
 return {totals:calculate(draft.items,'flat',quote.discount/100,draft.taxEnabled,draft.taxRate,draft.taxMode||state.profile?.taxMode),reward:{ruleId:quote.rule.id,label:quote.rule.name,discountPaise:quote.discount,minutesUsed:quote.minutesUsed}};
}
export function rewardPendingOrder(state,orderId,ruleId){
 const order=state.orders.find(o=>o.id===orderId);
 if(!order||order.status!=='Pending'||order.reward)throw new Error('Only an unpaid invoice without a reward can be updated.');
 const result=rewardBillTotals(state,{items:order.items,phone:order.phone,rewardId:ruleId,taxEnabled:order.rate>0,taxRate:order.rate,taxMode:order.taxMode||order.profile?.taxMode});
 if(result.error||!result.reward)throw new Error(result.error||'Reward is unavailable.');
 return {...state,orders:state.orders.map(o=>o.id===orderId?{...o,...result.totals,reward:result.reward}:o),audit:[{date:new Date().toISOString(),action:'Loyalty reward applied',detail:orderId},...state.audit]};
}

// Owner-only preview aggregations. Phone-less names are scoped to the shop.
export function adminCustomerRows(vendors){
 const shops=new Map(),common=new Map();
 for(const v of vendors){
  for(const o of v.data?.orders||[]){
   for(const entry of orderCustomerEntries(o)){const phone=loyaltyPhone(entry.phone),name=entry.name;
   if(!phone&&(!name||name==='Walk-in'))continue;
   const localKey=phone||'name:'+name.toLowerCase(),shopKey=v.id+'|'+localKey,commonKey=phone||shopKey;
   const add=(m,key)=>{let row=m.get(key);if(!row){row={key,name:name||'Customer',phone,shops:[],orders:0,total:0,paid:0,lastVisit:'',records:[]};m.set(key,row)}if(!row.shops.some(x=>x.id===v.id))row.shops.push({id:v.id,name:v.name,type:v.type});if((o.createdAt||'')>=row.lastVisit){row.lastVisit=o.createdAt||'';row.name=name||row.name}row.orders++;row.total+=entry.total||0;row.paid+=o.status==='Paid'?(entry.total||0):0;row.records.push({shop:v.name,id:o.id,date:o.createdAt,total:entry.total||0,status:o.status,groupShare:entry.groupShare});};
   add(shops,shopKey);add(common,commonKey)}
  }
 }
 const sorted=m=>[...m.values()].sort((a,b)=>b.lastVisit.localeCompare(a.lastVisit));
 return {shop:sorted(shops),common:sorted(common)}
}
export const DEFAULT_VOICE_PREFS={language:'en-IN',style:'natural',speed:1.15,voiceURI:''};
export function voicePrefs(raw={}){
 return {language:['en-IN','ta-IN','en-US'].includes(raw.language)?raw.language:'en-IN',style:['natural','clear','bright'].includes(raw.style)?raw.style:'natural',speed:Math.max(.85,Math.min(1.4,Number(raw.speed)||1.15)),voiceURI:String(raw.voiceURI||'')};
}
export function normalizeAssistantCommand(raw){
 const nums={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,twenty:20,thirty:30,'ஒரு':1,'ஒன்று':1,'இரண்டு':2,'ரெண்டு':2,'மூன்று':3,'மூணு':3,'நான்கு':4,'நாலு':4,'ஐந்து':5,'அஞ்சு':5,'ஆறு':6,'ஏழு':7,'எட்டு':8,'ஒன்பது':9,'பத்து':10,'பன்னிரண்டு':12,'இருபது':20,'முப்பது':30};
 let s=String(raw||'').toLowerCase().replace(/[௦-௯]/g,c=>String(c.charCodeAt(0)-0x0be6));
 s=s.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty)\b/g,w=>String(nums[w])).replace(/(^|\s)(ஒரு|ஒன்று|இரண்டு|ரெண்டு|மூன்று|மூணு|நான்கு|நாலு|ஐந்து|அஞ்சு|ஆறு|ஏழு|எட்டு|ஒன்பது|பத்து|பன்னிரண்டு|இருபது|முப்பது)(?=\s|$)/g,(_,space,w)=>space+nums[w]);
 return s.replace(/(?:கடந்த|போன)\s+(\d+)\s*(?:நாட்கள்|நாட்களில்|நாள்|நாளில்|நாட்களோட)/g,'last $1 days').replace(/நேற்று/g,'yesterday').replace(/இன்று|இன்னைக்கு/g,'today').replace(/விற்பனை|சேல்ஸ்|விற்றது/g,'sales').replace(/பில்|இன்வாய்ஸ்/g,'bill').replace(/உருவாக்கு|தயார் பண்ணு|போடு|பண்ணு/g,'create').replace(/கஸ்டமர்|வாடிக்கையாளர்/g,'customer').replace(/ஸ்டாக்|இருப்பு/g,'stock').replace(/பொருட்கள்|ப்ராடக்ட்/g,'products').replace(/காட்டு|திற/g,'show').replace(/\s+/g,' ').trim();
}
export function assistantCatalogItems(data,normalized){
 const candidates=(data.products||[]).filter(p=>p.available&&!(data.profile.type==='Game centers'&&p.category==='Gaming stations')).sort((a,b)=>b.name.length-a.name.length);
 let found=[],used=[];
 for(const p of candidates){let key=p.name.toLowerCase().replace(/\s+/g,' ').trim(),ix=normalized.indexOf(key);if(ix<0)continue;const end=ix+key.length;if(used.some(([a,b])=>ix<b&&end>a))continue;
 if(/[a-z0-9]/i.test(normalized[ix-1]||'')&&/[a-z0-9]/i.test(key[0]))continue;if(/[a-z0-9]/i.test(normalized[end]||'')&&/[a-z0-9]/i.test(key.at(-1)))continue;
 const before=normalized.slice(Math.max(0,ix-25),ix),after=normalized.slice(end,end+35);const q=Number(before.match(/(?:^|\s)(\d{1,3})\s*(?:x\s*|of\s*)?$/)?.[1]||after.match(/^\s+(?:quantity\s*[:=]?\s*|qty\s*[:=]?\s*)?(\d{1,3})(?=\s|,|$)/)?.[1]||1);
 if(q>0&&q<=999&&(!p.tracking||q<=p.stock)){found.push({id:p.id,name:p.name,price:p.price,category:p.category,qty:q});used.push([ix,end])}
 }return found
}

export const MAX_WHOLESALE_QUANTITY=1000000;
export function wholesaleUnit(product){return String(product?.details?.Unit||product?.unit||'piece').trim().slice(0,28)||'piece'}
export function validateWholesaleQuantity(product,quantity){
 const n=Number(quantity),min=Math.max(1,Number(product?.minOrderQty)||1),max=Math.min(MAX_WHOLESALE_QUANTITY,product?.tracking?Math.max(0,Number(product.stock)||0):MAX_WHOLESALE_QUANTITY);
 if(!product?.available)return {ok:false,reason:'Item unavailable.'};
 if(max<min)return {ok:false,reason:'Available stock is below the minimum order quantity.'};
 if(!Number.isSafeInteger(n)||n<min||n>max)return {ok:false,reason:`Enter a whole quantity between ${min.toLocaleString('en-IN')} and ${max.toLocaleString('en-IN')}.`};
 if(!Number.isSafeInteger(product.price*n)||product.price*n<0)return {ok:false,reason:'Order value is too large.'};
 return {ok:true,quantity:n,unit:wholesaleUnit(product),minimum:min,maximum:max}
}

export function completePendingGroupBill(state,draft){
 const prior=state.orders.find(o=>o.id===draft.pendingOrderId),locked=prior?.items?.find(i=>i.groupSession);
 if(!prior||prior.status!=='Pending'||!locked)throw new Error('This group bill is no longer pending. Open it from Orders.');
 const live=(draft.items||[]).find(i=>i.groupSession);
 if(!live||live.sessionId!==locked.sessionId||live.id!==locked.id||live.qty!==locked.qty||live.price!==locked.price||live.sessionMinutes!==locked.sessionMinutes||(draft.items||[]).filter(i=>i.groupSession).length!==1)throw new Error('The group session quantity and rate are fixed.');
 const temp={...state,orders:state.orders.filter(o=>o.id!==prior.id),products:state.products.map(p=>p.tracking?{...p,stock:p.stock+prior.items.filter(i=>i.id===p.id&&!i.sessionId).reduce((a,i)=>a+i.qty,0)}:p)};
 const result=recordOrder(temp,{...draft,orderType:'Gaming group'});
 const order={...result.order,id:prior.id,createdAt:prior.createdAt};
 return {order,state:{...result.state,counter:state.counter,orders:state.orders.map(o=>o.id===prior.id?order:o),audit:[{date:new Date().toISOString(),action:order.status==='Paid'?'Group payment recorded':'Group bill updated (Pending)',detail:prior.id},...state.audit]}};
}

// Restaurant-only table order lifecycle; table checkout follows the existing invoice flow.
export function tablePending(state,id){return state.orders.find(o=>o.tableId===id&&o.status==='Pending')}
export function prepareTableBill(state,id){
 if(state.profile.type!=='Restaurants')throw new Error('Tables are only available for restaurants.');
 const table=(state.tables||[]).find(t=>t.id===id);if(!table)throw new Error('Table not found.');
 const previous=tablePending(state,id);if(previous)return {state,order:previous};
 const result=recordOrder(state,{items:table.items,customer:'',phone:'',reference:table.name,orderType:'Dine-in',discountMode:'percent',discount:0,taxEnabled:state.profile.taxEnabled,taxRate:state.profile.taxRate,taxMode:state.profile.taxMode||'exclusive',method:'Pay Later',confirmed:false});
 const order={...result.order,tableId:id,staffHandlers:table.staffHandlers||[],preparedBy:table.lastStaff||state.profile.cashier};
 return {order,state:{...result.state,orders:result.state.orders.map(o=>o.id===order.id?order:o),tables:state.tables.map(t=>t.id===id?{...t,items:[]}:t)}};
}
export function completePendingTableBill(state,draft){
 const prior=state.orders.find(o=>o.id===draft.pendingOrderId);
 if(state.profile.type!=='Restaurants'||!prior?.tableId||prior.status!=='Pending')throw new Error('This table bill is no longer pending.');
 const temp={...state,orders:state.orders.filter(o=>o.id!==prior.id),products:state.products.map(p=>p.tracking?{...p,stock:p.stock+prior.items.filter(i=>i.id===p.id).reduce((sum,i)=>sum+i.qty,0)}:p)};
 const result=recordOrder(temp,{...draft,reference:prior.reference,orderType:'Dine-in'});
 const order={...result.order,id:prior.id,createdAt:prior.createdAt,tableId:prior.tableId,staffHandlers:prior.staffHandlers||[],preparedBy:prior.preparedBy,preparedById:prior.preparedById,paidBy:state.profile.cashier};
 return {order,state:{...result.state,counter:state.counter,tables:state.tables.map(t=>t.id===prior.tableId&&order.status==='Paid'?{...t,lastStaff:null,lastStaffId:null,staffHandlers:[]}:t),orders:state.orders.map(o=>o.id===order.id?order:o),audit:[{date:new Date().toISOString(),action:order.status==='Paid'?'Table payment recorded':'Table bill updated (Pending)',detail:prior.id},...state.audit]}};
}
