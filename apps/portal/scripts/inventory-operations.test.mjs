import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyInventoryOperation as apply,inventoryCapabilities,inventoryState} from '../src/vendor/InventoryOperationsModel.js';
import {validateWholesaleQuantity,wholesaleUnit,recordOrder} from '../src/shared/model.js';
const create=type=>({profile:{type,name:'Test'},categories:['Stock'],orders:[],counter:1,audit:[],categoryFeatures:{other:{safe:true}},products:[{id:'p1',name:'Item',sku:'FIRST',category:'Stock',stock:2,tracking:true,available:true,price:1200,details:{Unit:'piece'}}]});
const setup=type=>apply(create(type),{kind:'supplier',id:'supplier',name:'Supplier'});
const receive={kind:'receipt',productId:'p1',supplierId:'supplier',reference:'invoice 1',quantity:3,costMinor:999};
test('stock receipts update the real product stock and exact cost; preserve state',()=>{
 const s=setup('Grocery stores'),n=apply(s,{...receive,batch:'B01',expiry:'2030-03-01'});
 assert.equal(n.products[0].stock,5);assert.equal(s.products[0].stock,2);assert.deepEqual(n.categoryFeatures.other,{safe:true});assert.equal(inventoryState(n).receipts[0].totalMinor,2997);
 assert.throws(()=>apply(n,{...receive,batch:'B01'}),/already has a receipt/);
 assert.throws(()=>apply(s,{...receive,quantity:1.5}),/valid whole quantity/);
 assert.throws(()=>apply(s,{...receive,expiry:'2030-02-30',batch:'B01'}),/valid date/);
});
test('serial duplicate and count validation',()=>{
 const s=setup('Electronics & mobile');assert.throws(()=>apply(s,{...receive,serials:'1,2'}),/unique serial/);
 const n=apply(s,{...receive,serials:'1,2,3'});assert.equal(n.products[0].stock,5);
 assert.throws(()=>apply(n,{...receive,reference:'invoice2',serials:'4,5,1'}),/cannot be reused/);
});
test('new boutique variants are POS stock SKUs and do not change base stock',()=>{
 const s=setup('Boutiques & clothing'),n=apply(s,{kind:'variant',id:'new',productId:'p1',name:'Item red M',sku:'RED-M',priceMinor:2399,size:'M',color:'Red'});
 assert.equal(n.products[0].stock,0);assert.equal(n.products[0].price,2399);assert.equal(n.products[1].stock,2);
 const r=apply(n,{...receive,productId:'new'});assert.equal(r.products[0].stock,3);
 const sale=recordOrder(r,{items:[{id:'new',name:'Item red M',qty:1,price:2399}],customer:'',phone:'',method:'Cash'});assert.equal(sale.state.products[0].stock,2);
 assert.throws(()=>apply(n,{kind:'variant',productId:'p1',name:'dup',sku:'red-m',priceMinor:20}),/SKU already exists/);
});
test('wholesale godown receipt and unit constraints',()=>{
 let s=setup('Wholesale businesses');s=apply(s,{kind:'godown',id:'g1',name:'Main warehouse'});let n=apply(s,{...receive,godownId:'g1'});
 assert.equal(inventoryState(n).receipts[0].godownName,'Main warehouse');
 assert.throws(()=>apply(n,{kind:'unit',productId:'p1',name:'carton',quantity:2}),/Cannot change/);
 n={...n,products:n.products.map(p=>({...p,stock:0}))};n=apply(n,{kind:'unit',productId:'p1',name:'carton',quantity:2});
 assert.equal(wholesaleUnit(n.products[0]),'carton');assert.equal(n.products[0].minOrderQty,2);
 n=apply(n,{kind:'price',productId:'p1',name:'Retail clients',quantity:5,priceMinor:1000});assert.equal(inventoryState(n).prices[0].priceMinor,1000);assert.equal(n.products[0].price,1200);
});
test('category gates and limits',()=>{assert.equal(inventoryCapabilities('Restaurants').supported,false);assert.throws(()=>setup('Restaurants'),/Not available/);assert.throws(()=>apply(setup('Retail shops'),{kind:'godown',name:'location'}),/wholesale/);assert.throws(()=>apply(setup('Retail shops'),{...receive,costMinor:1e12,quantity:1000000}),/total exceeds/);});
