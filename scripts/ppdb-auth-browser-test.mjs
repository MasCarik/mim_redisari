// Real synthetic browser login. No production passwords/tokens in output or screenshots.
import {randomUUID,randomBytes} from 'node:crypto';
import {management,readonlyQuery} from './ppdb-audit.mjs';
import {chromium} from './ppdb-browser-test.mjs';
const project='tlouagpcnbqatvliwhwb',base=`https://${project}.supabase.co`,run=randomUUID();
const keys=await management(`projects/${project}/api-keys`),key=keys.find(k=>k.name==='service_role')?.api_key;
const sql=query=>management(`projects/${project}/database/query`,{method:'POST',body:{query}});
const users=[];
const browser=await chromium.launch({headless:true,channel:'chrome'});
async function admin(path,method,body){const r=await fetch(base+'/auth/v1/admin/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('Auth fixture gagal '+r.status);return r.status===204?null:r.json();}
try{
 for(const role of ['guardian','operator','admin']){
  const email=`ppdb-browser-${run}-${role}@example.invalid`,password=randomBytes(30).toString('base64url');
  const u=await admin('users','POST',{email,password,email_confirm:true,user_metadata:{ppdb_synthetic_run:run}});users.push(u.id);
  if(role!=='guardian')await sql(`insert into public.admission_roles(user_id,role) values('${u.id}','${role}')`);
  const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.PPDB_BROWSER_URL || 'http://127.0.0.1:8787/portal/ppdb.html',{waitUntil:'networkidle'});
  await page.locator('#auth-form input[name=email]').fill(email);
  await page.locator('#auth-form input[name=password]').fill(password);
  await page.locator('#auth-form button[type=submit]').click();
  await page.waitForFunction(()=>!document.querySelector('#applications-card').hidden,{timeout:20000});
  if(!(await page.locator('#application-card').isHidden()))throw Error('Form data nyata terlihat saat closed');
  const title=await page.locator('#list-title').textContent();
  if(role==='admin'){
   if(!(await page.locator('#period-admin').isVisible())||await page.locator('#period-form button').isEnabled())throw Error('Admin UI/pengunci jadwal gagal');
   if(!title.includes('Administrator'))throw Error('Peran admin tidak terdeteksi');
  }else if(!(await page.locator('#period-admin').isHidden()))throw Error('Dashboard admin bocor');
  if(role==='operator'&&!title.includes('Operator'))throw Error('Peran operator gagal');
  await page.screenshot({path:`.vercel/screenshots/ppdb-auth-${role}.png`,fullPage:true});
  await page.locator('#logout').click();await page.waitForFunction(()=>document.querySelector('#applications-card').hidden);
  const state=await page.evaluate(()=>({stored:localStorage.length+sessionStorage.length,privateRows:document.querySelector('#applications').children.length}));
  if(state.stored||state.privateRows||errors.length)throw Error('Logout/storage/error browser gagal');
  console.log('PASS authenticated browser '+role+': login nyata, role UI, formulir closed, logout/cleanup browser.');
  await page.close();
 }
}finally{
 await browser.close();
 for(const id of users){await sql(`delete from public.admission_roles where user_id='${id}'`);await admin('users/'+id,'DELETE');}
 const rows=await readonlyQuery(`select count(*) as total from auth.users where email like 'ppdb-browser-${run}-%@example.invalid'`);
 if(Number(rows[0].total)!==0)throw Error('Cleanup browser gagal');
 console.log('CLEANUP OK: akun/peran browser sintetis dibersihkan.');
}
