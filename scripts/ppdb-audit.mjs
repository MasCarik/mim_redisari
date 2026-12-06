// Read-only infrastructure audit. Never log credentials or applicant records.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { sessions } from './supabase-session.mjs';

export function profileToken() {
  if (process.platform !== 'win32') throw Error('Audit ini memerlukan profil Windows yang telah disetujui.');
  if (process.env.SUPABASE_ACCESS_TOKEN || process.env.SUPABASE_PROFILE) throw Error('Override profil tidak diizinkan.');
  const ps = `Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class PpdbCredential {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct CREDENTIAL {
 public uint Flags; public uint Type; public string TargetName; public string Comment; public long LastWritten; public uint CredentialBlobSize; public IntPtr CredentialBlob; public uint Persist; public uint AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
 }
 [DllImport("advapi32.dll", EntryPoint="CredReadW", CharSet=CharSet.Unicode, SetLastError=true)] public static extern bool Read(string target,uint type,uint flags,out IntPtr ptr);
 [DllImport("advapi32.dll")] public static extern void CredFree(IntPtr ptr);
 public static string Token() { IntPtr p; if(!Read("Supabase CLI:mim-redisari",1,0,out p)) throw new Exception("Profil tidak tersedia"); try { var c=(CREDENTIAL)Marshal.PtrToStructure(p,typeof(CREDENTIAL)); byte[] b=new byte[c.CredentialBlobSize]; Marshal.Copy(c.CredentialBlob,b,0,b.Length); return Convert.ToBase64String(b); } finally { CredFree(p); } }
}
'@
[PpdbCredential]::Token()`;
  const r = spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{encoding:'utf8',windowsHide:true});
  if (r.status !== 0) throw Error('Tidak dapat membaca kredensial profil MIM.');
  const bytes = Buffer.from(r.stdout.trim(),'base64');
  const token = bytes.toString('utf8').replace(/\0/g,'');
  if (!/^sbp_[a-f0-9]+$/.test(token)) throw Error('Format kredensial profil tidak dikenali.');
  return token;
}
export async function management(route, { method = 'GET', body } = {}) {
  const response = await fetch('https://api.supabase.com/v1/' + route,{
    method, headers:{Authorization:'Bearer ' + profileToken(),'Content-Type':'application/json'},
    ...(body ? {body:JSON.stringify(body)} : {})
  });
  if (!response.ok) throw Error(`Management API gagal (${response.status}); isi respons disembunyikan untuk melindungi kredensial.`);
  return response.json();
}
export async function readonlyQuery(query) {
  if (!/^\s*select\b/i.test(query) || /;|\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|execute|pg_sleep|set_config)\b/i.test(query)) throw Error('Hanya satu SELECT metadata diizinkan.');
  return management(`projects/${sessions.mim.project}/database/query`,{method:'POST',body:{query,read_only:true}});
}
async function audit() {
  const projects = await management('projects');
  const p = projects.find(p => p.id === sessions.mim.project);
  if (!p || p.organization_id !== sessions.mim.organization) throw Error('Identitas proyek tidak cocok.');
  console.log(JSON.stringify({project:p.id,status:p.status,organization:p.organization_id}));
  const tables = await readonlyQuery("select schemaname, tablename, rowsecurity from pg_tables where schemaname in ('public','ppdb_test','ppdb_live') order by schemaname, tablename");
  console.log('TABLE_METADATA', JSON.stringify(tables));
  const policies = await readonlyQuery("select schemaname, tablename, policyname, roles, cmd from pg_policies where schemaname = 'public' order by tablename, policyname");
  console.log('POLICY_METADATA', JSON.stringify(policies));
  const auth = await management(`projects/${p.id}/config/auth`);
  console.log('AUTH_READINESS',JSON.stringify({site_url:auth.site_url,uri_allow_list:auth.uri_allow_list,disable_signup:auth.disable_signup,mailer_autoconfirm:auth.mailer_autoconfirm,smtp_configured:!!auth.smtp_host,smtp_sender_configured:!!auth.smtp_admin_email,password_min_length:auth.password_min_length,rate_limit_email_sent:auth.rate_limit_email_sent,external_email_enabled:auth.external_email_enabled}));
  const branches = await management(`projects/${p.id}/branches`);
  console.log('BRANCHES',JSON.stringify(branches.map(b => ({name:b.name,is_default:b.is_default,status:b.status}))));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) audit().catch(e => {console.error(e.message);process.exitCode=1;});
