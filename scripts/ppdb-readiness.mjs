// Read-only checks distinguish safe closed service from admission opening.
import {management,readonlyQuery} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb';
try{
 const auth=await management(`projects/${project}/config/auth`);
 const counts=(await readonlyQuery("select (select count(*) from auth.users where email='jrjoehero@gmail.com' and email_confirmed_at is not null and deleted_at is null) as confirmed_identity, (select count(*) from public.admission_roles r join auth.users u on u.id=r.user_id where r.role='admin' and lower(u.email)='jrjoehero@gmail.com' and u.email_confirmed_at is not null) as confirmed_admin, (select count(*) from public.admission_admin_invites) as pending_invites, (select count(*) from public.admission_periods) as periods, (select count(*) from public.admission_applications) as applications"))[0];
 const settings=(await readonlyQuery('select registration_enabled,privacy_version from public.admission_service_settings'))[0];
 const findings=[
 ['SMTP terkonfigurasi; bukan bukti keterkiriman',!!auth.smtp_host&&!!auth.smtp_admin_email],
 ['Konfirmasi email tetap diwajibkan',auth.mailer_autoconfirm===false],
 ['Callback exact portal HTTPS diizinkan',String(auth.uri_allow_list||'').split(',').includes('https://mim-redisari.vercel.app/portal/')],
 ['Server produksi terkunci dan versi privasi benar',settings.registration_enabled===false&&settings.privacy_version==='ppdb-2026-12-06'],
 ['Tidak ada jadwal rekaan atau data pendaftar',Number(counts.periods)===0&&Number(counts.applications)===0],
 ['Admin confirmed atau undangan aman pending tersedia',Number(counts.confirmed_admin)>0||Number(counts.pending_invites)>0]
 ];
 for(const [label,ready] of findings)console.log((ready?'OK':'BLOCKER CLOSED')+' — '+label);
 console.log('IDENTITAS AUTH',Number(counts.confirmed_identity)>0?'email confirmed':'belum terverifikasi confirmed');
 console.log('PERAN ADMIN PPDB',Number(counts.confirmed_admin)>0?'tersedia pada identitas confirmed':'belum tersedia; undangan/claim legacy terpisah dari status email dan peran Edu');
 console.log('BLOCKER PEMBUKAAN — jadwal resmi sengaja belum diberikan; uji inbox undangan/verifikasi dan recovery nyata belum diselesaikan; retensi manual perlu kalender pelaksanaan.');
 console.log('Tidak ada konfigurasi/data diubah. Layanan tertutup bukan izin menerima pendaftaran nyata.');
 if(findings.some(([,ready])=>!ready))process.exitCode=2;
}catch(e){console.error(e.message);process.exitCode=1;}
