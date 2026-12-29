import test from 'node:test';
import assert from 'node:assert/strict';
import {appendBusinessRecord,businessFeatures,pendingReceivables,quoteDetails,requestRemaining} from './BusinessOperationsModel.js';
const d=()=>({profile:{type:'Retail shops',taxEnabled:true,taxRate:5,taxMode:'exclusive'},products:[{id:'p1',name:'Tee',price:10000,category:'Clothing',available:true,tracking:true,stock:5}],orders:[{id:'I1',total:15000,status:'Paid',items:[]},{id:'I2',total:25000,status:'Pending',items:[]}],audit:[],categoryFeatures:{another:{record:true}}});
const today=new Date().toISOString().slice(0,10);
test('catalog quote retains price and tax snapshot, leaves invoice and stock unchanged',()=>{
 const before=d();before.profile.type='Electronics & mobile';const after=appendBusinessRecord(before,'quotes',{customer:'A',validUntil:today,lines:[{productId:'p1',qty:2}]});
 const [q]=businessFeatures(after).quotes;
 assert.equal(q.total,21000);assert.equal(q.tax,1000);assert.equal(q.items[0].price,10000);assert.equal(after.products,before.products);assert.equal(after.orders,before.orders);assert.deepEqual(after.categoryFeatures.another,before.categoryFeatures.another);assert.equal(after.audit[0].detail,q.id);
 assert.throws(()=>quoteDetails(before,[{productId:'p1',qty:6}]),/stock/);
 assert.throws(()=>quoteDetails(before,[{productId:'p1',qty:1},{productId:'p1',qty:2}]),/unique/);
});
test('supplier and expense references, no payment state',()=>{
 const first=appendBusinessRecord(d(),'suppliers',{name:'Supplier A',contact:'supplier contact'}),sid=businessFeatures(first).suppliers[0].id;
 assert.throws(()=>appendBusinessRecord(first,'suppliers',{name:'SUPPLIER A',contact:'a'}),/already exists/);
 assert.throws(()=>appendBusinessRecord(first,'expenses',{amount:'1.001',reference:'A',description:'Test',occurredOn:today}),/two decimals/);
 assert.throws(()=>appendBusinessRecord(first,'expenses',{amount:'100',reference:'A',description:'Test',occurredOn:today,supplierId:'bad'}),/existing supplier/);
 const next=appendBusinessRecord(first,'expenses',{amount:'100.25',reference:'INV-1',description:'Paper',occurredOn:today,supplierId:sid}),[expense]=businessFeatures(next).expenses;
 assert.equal(expense.amount,10025);assert.equal(expense.supplierId,sid);assert.equal(next.orders,first.orders);assert.equal('paid' in expense,false);
});
test('return request caps cumulative value, paid invoice immutable, pending invoice rejected',()=>{
 const before=d();
 assert.throws(()=>appendBusinessRecord(before,'returns',{invoiceId:'I2',reason:'Wrong size',amount:'100'}),/paid invoice/);
 const after=appendBusinessRecord(before,'returns',{invoiceId:'I1',reason:'Wrong size',amount:'100'});
 assert.equal(requestRemaining(after,'I1'),5000);assert.equal(requestRemaining(after,'I2'),0);assert.equal(after.orders,before.orders);assert.equal(after.products,before.products);
 assert.throws(()=>appendBusinessRecord(after,'returns',{invoiceId:'I1',reason:'Duplicate',amount:'50.01'}),/exceed/);
 const final=appendBusinessRecord(after,'returns',{invoiceId:'I1',reason:'Other item',amount:'50.00'});assert.equal(requestRemaining(final,'I1'),0);
 assert.deepEqual(pendingReceivables(final).map(o=>o.id),['I2']);
});
test('gaming quotations gated and wholesale minimum respected',()=>{
 const before=d();before.profile.type='Game centers';
 assert.throws(()=>appendBusinessRecord(before,'quotes',{customer:'A',validUntil:today,lines:[{productId:'p1',qty:2}]}),/not used in this business/);
 before.profile.type='Wholesale businesses';before.products[0].minOrderQty=3;
 assert.throws(()=>quoteDetails(before,[{productId:'p1',qty:2}]),/between/);
});
