import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTRIES,PHONE_COUNTRIES,getCountry,getCountryCurrency,normalizePhone,formatPhone,isValidPhone,phoneCountry,nationalPhone,composePhoneInput} from './countryPhone.js';
test('ISO/CLDR worldwide coverage, region/calling code/currency are independent',()=>{
 assert.equal(COUNTRIES.length,252);
 assert.equal(PHONE_COUNTRIES.length,245);
 assert.equal(new Set(COUNTRIES.map(c=>c.iso2)).size,252);
 for(const [iso,code,currency] of [
 ['IN','91','INR'],['US','1','USD'],['CA','1','CAD'],['GB','44','GBP'],['DE','49','EUR'],['FR','33','EUR'],['IT','39','EUR'],
 ['AE','971','AED'],['SA','966','SAR'],['QA','974','QAR'],['OM','968','OMR'],['KW','965','KWD'],['BH','973','BHD'],['SG','65','SGD'],
 ['MY','60','MYR'],['AU','61','AUD'],['LK','94','LKR'],['BT','975','BTN'],['BG','359','EUR'],['XK','383','EUR']]){
   const r=getCountry(iso);assert.equal(r.callingCode,code,iso);assert.equal(r.currency,currency,iso);assert.equal(getCountryCurrency(iso),currency,iso)
 }
 assert.equal(getCountry('AQ').callingCode,null);assert.equal(getCountry('AQ').currency,null);assert.equal(getCountry('PN').callingCode,null);
 assert.ok(COUNTRIES.every(c=>c.name&&c.flag&&Array.isArray(c.currencies)));
});
test('India legacy and canonical dialing forms normalize equivalently',()=>{
 for(const raw of ['9876543210','09876543210','+919876543210','919876543210','0091 98765 43210','+91 (98765) 43210','९८७६५४३२१०']){
   assert.equal(normalizePhone(raw,'IN'),'919876543210');assert.equal(formatPhone(raw,'IN'),'+919876543210');
 }
 assert.equal(isValidPhone('123','IN'),false);assert.equal(isValidPhone('','IN'),false);assert.equal(isValidPhone('call me','IN'),false);
});
test('international markets and national trunk prefixes are correctly normalized',()=>{
 for(const [raw,c,expected] of [
 ['202-555-0123','US','12025550123'],['+1 416 555 0123','IN','14165550123'],
 ['020 7123 4567','GB','442071234567'],['+44 (0)20 7123 4567','IN','442071234567'],
 ['0171 2345678','DE','491712345678'],['06 1234 5678','IT','390612345678'],
 ['0501234567','AE','971501234567'],['٠٥٠١٢٣٤٥٦٧','AE','971501234567'],
 ['0501234567','SA','966501234567'],['33123456','QA','97433123456'],
 ['81234567','SG','6581234567'],['0123456789','MY','60123456789'],
 ['+65 8123 4567','IN','6581234567'],['00966 501234567','IN','966501234567'],
 ['011 44 20 7123 4567','US','442071234567'],['+91 98765 43210','DE','919876543210']
 ])assert.equal(normalizePhone(raw,c),expected,raw+' '+c);
 assert.equal(phoneCountry('+1 416 555 0123','IN'),'CA');
 assert.equal(phoneCountry('+1 202 555 0123','IN'),'US');
 assert.equal(phoneCountry('+65 8123 4567','IN'),'SG');
 assert.equal(phoneCountry('+974 33123456','IN'),'QA');
 assert.equal(phoneCountry('+971 50 123 4567','IN'),'AE');
 assert.equal(normalizePhone('+99912345','IN'),'');
 assert.equal(normalizePhone('+91 98765 43210 x 2','IN'),'');
 assert.equal(normalizePhone('+12025550123456789','US'),'');
});
test('partial controlled input stays editable; no silent default conversion of explicit country',()=>{
 assert.equal(composePhoneInput('','GB'),'');
 assert.equal(composePhoneInput('+','IN'),'+');
 assert.equal(composePhoneInput('020','GB'),'+44020');
 assert.equal(composePhoneInput('020 7123 4567','GB'),'+442071234567');
 assert.equal(composePhoneInput('+65 8123','IN'),'+658123');
 assert.equal(nationalPhone('+442071234567','GB'),'2071234567');
 assert.equal(nationalPhone('+390612345678','IT'),'0612345678');
 assert.equal(nationalPhone('+91 98765 43210','IN'),'9876543210');
 assert.equal(normalizePhone('6581234567','SG'),'6581234567');
 // Bare digits are national in the selected region first: explicit '+' resolves ambiguity.
 assert.equal(normalizePhone('6581234567','IN'),'916581234567');
 assert.equal(normalizePhone('+6581234567','IN'),'6581234567');
});
