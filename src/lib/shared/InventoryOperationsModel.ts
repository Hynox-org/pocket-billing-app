// @ts-nocheck
import {uid} from '@/lib/shared/model';
export const inventoryCapabilities = type => ({
  supported:['Retail shops','Grocery stores','Boutiques & clothing','Electronics & mobile','Wholesale businesses'].includes(type),
  batches:['Grocery stores','Retail shops','Wholesale businesses'].includes(type),
  variants:['Retail shops','Boutiques & clothing','Electronics & mobile'].includes(type),
  serials:type==='Electronics & mobile',
  wholesale:type==='Wholesale businesses'
});
const list = x=>Array.isArray(x)?x:[];
export const inventoryState=data=>{const i=data.categoryFeatures?.inventory||{};return {...i,suppliers:list(i.suppliers),receipts:list(i.receipts),godowns:list(i.godowns),prices:list(i.prices)}};
const clean=(v,n=120)=>String(v??'').trim().slice(0,n);
const fail=msg=>{throw new Error(msg)};
const number=(v,min,max,label)=>{if(String(v).trim()===''||!Number.isSafeInteger(Number(v))||Number(v)<min||Number(v)>max)fail('Enter valid '+label+'.');return Number(v)};
const required=(v,label)=>clean(v)||fail(label+' is required.');
const find=(rows,id,label)=>rows.find(x=>x.id===id)||fail('Select a valid '+label+'.');
const amount=(v)=>number(v,0,1e12,'price in minor units');
const dateOk=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function applyInventoryOperation(data,action){
 const caps=inventoryCapabilities(data.profile.type),i=inventoryState(data);if(!caps.supported)fail('Not available in this category.');
 const actionDate=new Date().toISOString(),id=action.id||uid();
 let products=data.products,description='';
 const addNamed=(rows,label)=>{const name=required(action.name,label);if(rows.some(x=>x.name.toLowerCase()===name.toLowerCase()))fail(label+' already exists.');description=name;return [{id,name,contact:clean(action.contact)},...rows]};
 switch(action.kind){
 case 'supplier': i.suppliers=addNamed(i.suppliers,'Supplier name');break;
 case 'godown': if(!caps.wholesale)fail('Godowns are available for wholesale.');i.godowns=addNamed(i.godowns,'Godown name');break;
 case 'receipt': {
   const p=find(products,action.productId,'product'),s=find(i.suppliers,action.supplierId,'supplier'),quantity=number(action.quantity,1,1000000,'whole quantity'),cost=amount(action.costMinor),ref=required(action.reference,'Invoice / receipt reference');
   if(!p.tracking)fail('Enable stock tracking in the catalog first.');
   if(i.receipts.some(r=>r.supplierId===s.id&&r.productId===p.id&&r.reference.toLowerCase()===ref.toLowerCase()&&r.batch===clean(action.batch)))fail('This supplier, reference, product and batch already has a receipt.');
   if(!Number.isSafeInteger(p.stock+quantity)||p.stock+quantity>100000000)fail('Stock limit exceeded.');
   if((!Number.isSafeInteger(quantity*cost)||quantity*cost>1e15))fail('Receipt total exceeds the supported amount.');
   const batch=caps.batches?clean(action.batch):'',expiry=caps.batches?clean(action.expiry):'',serials=caps.serials?String(action.serials||'').split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean):[];
   if(expiry&&(!batch||!dateOk(expiry)))fail('Expiry requires a batch number and valid date.');
   if(serials.length&&(serials.length>20000||serials.length!==quantity||serials.some(x=>x.length>120)||new Set(serials.map(x=>x.toUpperCase())).size!==serials.length||i.receipts.some(r=>list(r.serials).some(x=>serials.some(v=>v.toUpperCase()===x.toUpperCase())))))fail('Enter one unique serial or IMEI per received unit; previous serials cannot be reused.');
   const godown=caps.wholesale&&action.godownId?find(i.godowns,action.godownId,'godown'):null;
   i.receipts=[{id,createdAt:actionDate,productId:p.id,productName:p.name,supplierId:s.id,supplierName:s.name,reference:ref,quantity,costMinor:cost,totalMinor:cost*quantity,batch,expiry,serials,godownId:godown?.id||'',godownName:godown?.name||''},...i.receipts];
   products=products.map(x=>x.id===p.id?{...x,stock:x.stock+quantity}:x);
   description=p.name+' +'+quantity;break;
 }
 case 'variant': {
   if(!caps.variants)fail('Variants are not available in this category.');
   const p=find(products,action.productId,'base product'),sku=required(action.sku,'Unique SKU'),name=required(action.name,'Variant name'),price=amount(action.priceMinor);
   if(products.some(x=>String(x.sku||'').toLowerCase()===sku.toLowerCase()))fail('SKU already exists.');
   if(products.length>=10000)fail('Catalog limit reached.');
   products=[{...p,id,name,sku,price,tracking:true,stock:0,available:true,description:clean(action.description,500),details:{...p.details,...(clean(action.size)?{Size:clean(action.size)}:{}),...(clean(action.color)?{Color:clean(action.color)}:{})}},...products];description=name;break;
 }
 case 'price': {
   if(!caps.wholesale)fail('Pricing references are available for wholesale.');
   const p=find(products,action.productId,'product'),customer=required(action.name,'Tier / customer name'),minimum=number(action.quantity,1,1000000,'minimum quantity'),priceMinor=amount(action.priceMinor);
   if(i.prices.some(x=>x.productId===p.id&&x.customer.toLowerCase()===customer.toLowerCase()&&x.minimum===minimum))fail('This pricing tier already exists.');
   i.prices=[{id,productId:p.id,productName:p.name,customer,minimum,priceMinor},...i.prices];description=p.name+' / '+customer;break;
 }
 case 'unit': {
   if(!caps.wholesale)fail('Unit configuration is available for wholesale.');
   const p=find(products,action.productId,'product'),unit=clean(action.name,28)||fail('Unit required.'),minOrderQty=number(action.quantity,1,1000000,'minimum order quantity');
   if(p.tracking&&p.stock>0&&String(p.details?.Unit||p.unit||'piece').trim()!==unit)fail('Cannot change the unit while tracked stock remains. Create a separate SKU for a new unit.');
   products=products.map(x=>x.id===p.id?{...x,details:{...x.details,Unit:unit},minOrderQty}:x);description=p.name+' / '+unit;break;
 }
 default: fail('Unknown inventory operation.');
 }
 if(Object.values(i).some(v=>Array.isArray(v)&&v.length>20000)||JSON.stringify({...data.categoryFeatures,inventory:i}).length>2500000)fail('Category record limit reached.');
 return {...data,products,categoryFeatures:{...data.categoryFeatures,inventory:i},audit:[{date:actionDate,action:'Inventory: '+action.kind,detail:description},...list(data.audit)]};
}
