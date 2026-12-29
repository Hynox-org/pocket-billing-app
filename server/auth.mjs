import {normalizePhone} from '../apps/portal/src/shared/countryPhone.js';
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {db} from './db.mjs';
const derive=promisify(scrypt),ttl=7*86400000;
export function loginName(value,role='vendor',country='IN'){
 const v=String(value||'').trim();
 if(role==='staff'){return /^PB-[A-F0-9]{14}$/i.test(v)?v.toUpperCase():''}
 if(role==='admin'){const email=v.toLowerCase();return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=160?email:''}
 return normalizePhone(v,country);
}
export const strongPassword=(password,role='vendor')=>typeof password==='string'&&password.length>=(role==='admin'?12:10)&&password.length<=128;
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,64);return 'scrypt:'+salt+':'+key.toString('hex')}
export async function verifyPassword(password,encoded){try{const [scheme,salt,hex]=encoded.split(':');if(scheme!=='scrypt'||typeof password!=='string'||password.length>128)return false;const key=await derive(password,salt,64),expected=Buffer.from(hex,'hex');return expected.length===key.length&&timingSafeEqual(expected,key)}catch{return false}}
const tokenHash=t=>createHash('sha256').update(t).digest('hex');
export function cookieToken(req){const match=String(req.headers.cookie||'').match(/(?:^|;\s*)pb_session=([A-Za-z0-9_-]{30,100})(?:;|$)/);return match?.[1]||''}
export function clearSession(req,res){const token=cookieToken(req);if(token)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(token));res.setHeader('Set-Cookie',`pb_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV==='production'?'; Secure':''}`)}
export function setSession(res,userId){const token=randomBytes(32).toString('base64url');db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(tokenHash(token),userId,Date.now()+ttl);res.setHeader('Set-Cookie',`pb_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ttl/1000}${process.env.NODE_ENV==='production'?'; Secure':''}`)}
export function currentUser(req){const token=cookieToken(req);if(!token)return null;return db.prepare('SELECT u.id,u.login,u.display_name,u.email,COALESCE(u.staff_role,u.role) AS role,u.vendor_id,u.must_change FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>? AND u.staff_active=1').get(tokenHash(token),Date.now())||null}
export function addUser({login,displayName,email=null,role='vendor',vendorId=null,passwordHash,temporary=false}){const id=randomUUID();db.prepare('INSERT INTO users(id,login,display_name,email,role,vendor_id,password_hash,must_change,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(id,login,displayName,email,role,vendorId,passwordHash,temporary?1:0,new Date().toISOString());return id}
