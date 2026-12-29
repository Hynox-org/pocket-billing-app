import {approvedPlans,PRICING_VERSION,quote} from '../apps/portal/src/shared/approvedPricing.js';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync, chmodSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {defaultProfile,vendorStatus} from '../apps/portal/src/shared/model.js';
import {normalizeCountry,countryLabel,resolveMarketCategories,resolveMarketPlan,marketVendorMonth} from '../apps/portal/src/shared/marketPlans.js';

export const dbPath=resolve(process.env.DATABASE_PATH||'data/pocket-billing.sqlite');
mkdirSync(dirname(dbPath),{recursive:true,mode:0o700});
export const db=new DatabaseSync(dbPath);
try{chmodSync(dbPath,0o600)}catch{}
db.exec(`
 PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS vendors(id TEXT PRIMARY KEY,name TEXT NOT NULL,type TEXT NOT NULL,created_at TEXT NOT NULL,meta TEXT NOT NULL,data TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,login TEXT NOT NULL UNIQUE,display_name TEXT NOT NULL,email TEXT,role TEXT NOT NULL CHECK(role IN ('vendor','admin')),vendor_id TEXT REFERENCES vendors(id),password_hash TEXT NOT NULL,must_change INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL,CHECK((role='admin' AND vendor_id IS NULL) OR (role='vendor' AND vendor_id IS NOT NULL)));
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS platform(id INTEGER PRIMARY KEY CHECK(id=1),plans TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0);
 INSERT OR IGNORE INTO platform(id,plans,revision) VALUES(1,'[]',0);
 CREATE TABLE IF NOT EXISTS enquiries(id TEXT PRIMARY KEY,name TEXT NOT NULL,business_name TEXT NOT NULL,mobile TEXT NOT NULL,business_type TEXT NOT NULL,email TEXT,contact_method TEXT,created_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'New');
 CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
`);
if(!db.prepare('PRAGMA table_info(users)').all().some(c=>c.name==='staff_role'))db.exec('ALTER TABLE users ADD COLUMN staff_role TEXT; ALTER TABLE users ADD COLUMN staff_active INTEGER NOT NULL DEFAULT 1');
db.exec('CREATE TABLE IF NOT EXISTS pricing_release(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL);');
if((db.prepare('SELECT version FROM pricing_release WHERE id=1').get()?.version||0)<PRICING_VERSION){
 db.exec('BEGIN IMMEDIATE');
 try{
  const old=JSON.parse(db.prepare('SELECT plans FROM platform WHERE id=1').get().plans);
  db.prepare('UPDATE platform SET plans=?,revision=revision+1 WHERE id=1').run(JSON.stringify(approvedPlans(old)));
  db.prepare('INSERT INTO pricing_release(id,version) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version').run(PRICING_VERSION);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
}

export const transact=fn=>{db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}};
export const json=val=>JSON.stringify(val);
export const parse=val=>JSON.parse(val);
export const platform=()=>{const p=db.prepare('SELECT plans,revision FROM platform WHERE id=1').get();return {categoryPlans:parse(p.plans),revision:p.revision}};
export const publicCategories=(country='IN')=>resolveMarketCategories(platform().categoryPlans,country).map(({name,enabled,fee,trialDays,currency,country:code,marketConfigured,pricingScope})=>({name,enabled,fee,trialDays,currency,country:code,marketConfigured,pricingScope,quote:quote({name,fee,currency,country:code})}));
export function vendorRow(row){
 if(!row)return null;
 const meta=parse(row.meta),country=normalizeCountry(meta.country),data=parse(row.data);
 return {id:row.id,name:row.name,type:row.type,createdAt:row.created_at,...meta,country,data:{...data,profile:{...data.profile,country:countryLabel(country),countryCode:country,currency:'INR'}},revision:row.revision}
}
export const getVendor=id=>vendorRow(db.prepare('SELECT * FROM vendors WHERE id=?').get(id));
export const allVendors=()=>db.prepare('SELECT * FROM vendors ORDER BY created_at').all().map(vendorRow);
export function blankData(name,type,owner='',country='IN'){
 return {profile:{...defaultProfile(),name,type,country:countryLabel(country),countryCode:country,currency:'INR',cashier:owner||'Counter 01'},products:[],categories:type==='Game centers'?['Gaming stations']:[],orders:[],audit:[],counter:1001,sessions:[],tables:[],kitchenTickets:[],categoryFeatures:{},rewards:[],supportTickets:[],voicePrefs:{language:'en-IN',style:'natural',speed:1.15,voiceURI:''}};
}
export function createVendor({id,name,type,days,owner='',country='IN',referralAffiliateId=null,referralCode=null}){
 country=normalizeCountry(country);const plan=resolveMarketPlan(platform().categoryPlans,type,country);days=country==='IN'?(days??plan.trialDays):15;
 const createdAt=new Date().toISOString(),meta={country,referralAffiliateId,referralCode,trialEnd:Date.now()+days*86400000,archived:false,accountStatus:'Trial',monthlyAdmin:{}};
 db.prepare('INSERT INTO vendors(id,name,type,created_at,meta,data) VALUES(?,?,?,?,?,?)').run(id,name,type,createdAt,json(meta),json(blankData(name,type,owner,country)));
 return getVendor(id)
}
export function restaurantSeatCounts(v){
 const rows=v.type==='Restaurants'?db.prepare("SELECT staff_role AS role,COUNT(*) AS count FROM users WHERE vendor_id=? AND staff_active=1 AND staff_role IN ('waiter','chef') GROUP BY staff_role").all(v.id):[];
 return {staffCount:rows.find(r=>r.role==='waiter')?.count||0,chefCount:rows.find(r=>r.role==='chef')?.count||0};
}
export function vendorResponse(v){
 const plan=resolveMarketPlan(platform().categoryPlans,v.type,v.country),counts=restaurantSeatCounts(v);
 return {vendor:v,subscription:{plan,status:vendorStatus(v),quote:quote(plan,counts.staffCount,counts.chefCount),monthly:marketVendorMonth(v,new Date().toISOString().slice(0,7))}};
}
export function registry(){
 const p=platform();return {...p,vendors:allVendors().map(v=>({...v,...restaurantSeatCounts(v)}))};
}
