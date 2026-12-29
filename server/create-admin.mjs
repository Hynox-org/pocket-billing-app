import {db} from './db.mjs';
import {loginName,strongPassword,hashPassword,addUser} from './auth.mjs';
const email=loginName(process.env.ADMIN_EMAIL,'admin'),password=process.env.ADMIN_PASSWORD;
if(!email||!strongPassword(password,'admin')){console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) securely, then run npm run create-admin.');process.exit(1)}
if(db.prepare('SELECT 1 FROM users WHERE role=?').get('admin')){console.error('An admin is already configured. No change made.');process.exit(1)}
addUser({login:email,displayName:'HYNOX Admin',email,role:'admin',passwordHash:await hashPassword(password)});
console.log('Administrator created. Sign in at /admin/login. Do not share credentials.');
