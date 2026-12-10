// Aktivasi PPDB saja. Tidak mengubah Auth, peran, SMTP atau layanan lain.
import {readFile} from 'node:fs/promises';
import {management,readonlyQuery} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb';
const version='202612100001';
const source=await readFile(`supabase/migrations/${version}_ppdb_year_round.sql`,'utf8');
const quote=value=>"'"+value.replaceAll("'","''")+"'";
try {
  const existing=await readonlyQuery(`select version from supabase_migrations.schema_migrations where version='${version}'`);
  if(process.argv.includes('--apply') && !existing.length){
    const auth=await management(`projects/${project}/config/auth`);
    if(auth.disable_signup || !auth.external_email_enabled || auth.mailer_autoconfirm || !auth.smtp_host || !String(auth.uri_allow_list).split(',').includes('https://mim-redisari.vercel.app/portal/')) throw Error('Verifikasi email, SMTP atau callback belum siap. Tidak ada perubahan.');
    const sql=source.replace(/commit;\s*$/i,`insert into supabase_migrations.schema_migrations(version,name,statements) values('${version}','ppdb_year_round',array[${quote(source)}]::text[]);\ncommit;`);
    await management(`projects/${project}/database/query`,{method:'POST',body:{query:sql}});
    console.log('OK aktivasi PPDB sepanjang tahun dan ledger tersimpan atomik.');
  }
  const status=await readonlyQuery('select registration_enabled, (select count(*) from public.admission_periods where enabled and closes_at is null and opens_at <= now()) as year_round_periods from public.admission_service_settings where id');
  console.log('PPDB_STATUS',JSON.stringify(status));
}catch(error){console.error(error.message);process.exitCode=1;}
