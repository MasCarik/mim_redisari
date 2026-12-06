// Trusted backend tooling only. Credentials are read at runtime and never printed.
import {profileToken,readonlyQuery,management} from './ppdb-audit.mjs';
export const project='tlouagpcnbqatvliwhwb';
export const migrationPath='supabase/migrations/202612060002_edu_hub.sql';
export async function checkProject(){
 const projects=await management('projects');
 if(!projects.some(p=>p.id===project&&p.organization_id==='kwvtdopejvrweqexgbhj'&&p.status==='ACTIVE_HEALTHY'))throw Error('Identitas/status proyek tidak cocok.');
}
export async function querySQL(query){
 const r=await fetch(`https://api.supabase.com/v1/projects/${project}/database/query`,{method:'POST',headers:{Authorization:'Bearer '+profileToken(),'Content-Type':'application/json'},body:JSON.stringify({query})});
 if(!r.ok){
  const body=await r.json().catch(()=>({}));
  const text=String(body.message||body.error||'');
  // Only controlled error labels and PostgreSQL SQLSTATE are surfaced, never API body/SQL/credentials.
  const label=text.match(/(?:EDU_[A-Z_]+|TEST_FAILED_[A-Z0-9_]+|ERROR:\s+[0-9A-Z]{5})/g)?.join(' ')||'detail disembunyikan';
  throw Error(`Edu database gagal (${r.status}): ${label}`);
 }
 return r.json();
}
export {readonlyQuery};
