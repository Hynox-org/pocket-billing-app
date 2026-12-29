import test from 'node:test';
import assert from 'node:assert/strict';
import {foodApply,foodState,availableBatchQty} from './FoodOperationsModel.js';
const at='2026-12-29T12:00:00.000Z';
let seq=0; const mk=()=>String(++seq);
const initial=(type='Bakeries')=>({profile:{type},products:[{id:'p',name:'Cake',price:10000,available:true,tracking:true,stock:20}],orders:[{id:'bill',items:[{id:'p',name:'Cake',price:10000,qty:1}],status:'Pending',total:10000}],categoryFeatures:{other:{keep:true}}});
const apply=(d,type,payload)=>foodApply(d,{type,payload},at,mk);
test('queue links saved POS bill; one token per bill; status transitions are ordered and preserve financial/stock state',()=>{
 const d=initial(),q=apply(d,'queue',{orderId:'bill',note:'No sprinkles'}),t=foodState(q).tickets[0];
 assert.equal(t.token,1);assert.equal(t.status,'Queued');assert.deepEqual(q.orders,d.orders);assert.deepEqual(q.products,d.products);assert.deepEqual(q.categoryFeatures.other,d.categoryFeatures.other);
 assert.throws(()=>apply(q,'queue',{orderId:'bill'}),/already/);
 assert.throws(()=>apply(q,'advance',{id:t.id,status:'Ready'}),/next/);
 const q2=apply(q,'advance',{id:t.id,status:'Preparing'}),q3=apply(q2,'advance',{id:t.id,status:'Ready'}),q4=apply(q3,'advance',{id:t.id,status:'Collected'});
 assert.equal(foodState(q4).tickets[0].status,'Collected');assert.equal(q4.orders[0].status,'Pending');
});
test('preorder deposit requires manual confirmation, caps estimate and never changes POS payment',()=>{
 const d=initial(),a=apply(d,'preorder',{productId:'p',customer:'Alex',quantity:2,due:'2026-12-30',depositExpected:25});
 const p=foodState(a).preorders[0];assert.equal(p.depositExpected,2500);assert.equal(p.depositReceived,0);assert.equal(p.estimate,20000);
 assert.throws(()=>apply(a,'deposit',{id:p.id,amount:25,confirmed:false}),/Confirm/);
 assert.throws(()=>apply(a,'deposit',{id:p.id,amount:201,confirmed:true}),/exceeds/);
 const b=apply(a,'deposit',{id:p.id,amount:25,confirmed:true});
 assert.equal(foodState(b).preorders[0].depositReceived,2500);assert.deepEqual(b.orders,d.orders);assert.deepEqual(b.products,d.products);
 assert.throws(()=>apply(initial('Tea shops'),'preorder',{productId:'p',customer:'Alex',quantity:2,due:'2026-12-30',depositExpected:25}),/bakeries/);
});
test('metadata note is operational only and costs, expiry, waste enforce bounds',()=>{
  const d=initial(),n=apply(d,'note',{productId:'p',modifiers:'No sugar',combo:'Tea + cake'});assert.equal(foodState(n).menuNotes.p.combo,'Tea + cake');assert.deepEqual(n.products,d.products);
  const r=apply(n,'recipe',{productId:'p',ingredient:'Flour',quantity:100,unit:'g',unitCost:0.05});assert.equal(foodState(r).recipes[0].cost,500);
  assert.throws(()=>apply(r,'batch',{productId:'p',quantity:4,produced:'2026-12-29',expiry:'2026-12-28',batchCost:200}),/Expiry/);
  const a=apply(r,'batch',{productId:'p',quantity:4,produced:'2026-12-29',expiry:'2026-12-30',batchCost:200});
  const batch=foodState(a).batches[0];const w=apply(a,'waste',{batchId:batch.id,quantity:1,reason:'Damaged'});
  assert.equal(foodState(w).waste[0].cost,5000);assert.equal(availableBatchQty(batch,foodState(w).waste),3);
  assert.throws(()=>apply(w,'waste',{batchId:batch.id,quantity:4,reason:'Damaged'}),/exceeds/);
  assert.deepEqual(w.products,d.products);assert.deepEqual(w.orders,d.orders);
});
test('reject unsupported categories and invalid quantities',()=>{
 assert.throws(()=>apply(initial('Retail shops'),'queue',{orderId:'bill'}),/category/);
 assert.throws(()=>apply(initial(),'recipe',{productId:'p',ingredient:'Flour',quantity:0,unit:'g',unitCost:1}),/valid/);
});
