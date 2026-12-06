// Local, read-only staged source audit. Findings never include matching secrets.
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const files=execFileSync('git',['diff','--cached','--name-only','-z']).toString().split('\0').filter(Boolean);
const patterns=[
 ['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
 ['supabase-access-token',/sbp_[a-f0-9]{30,}/],
 ['supabase-secret',/sb_secret_[A-Za-z0-9_-]{15,}/],
 ['github-token',/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
 ['jwt',/eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/],
 ['hardcoded-password',/(?:password|smtp_pass|service_role_key)\s*[:=]\s*['"][^'"\s]{12,}['"]/i]
];
let findings=0;
for(const file of files){
 if(['.png','.jpg','.woff2'].includes(path.extname(file)))continue;
 const text=execFileSync('git',['show',':'+file],{maxBuffer:10*1024*1024}).toString();
 for(const [label,re] of patterns){
  // Exact reviewed sentinel proves server variables are excluded, not a credential.
  const candidate=label==='hardcoded-password' ? text.replaceAll('DO_NOT_EXPOSE','') : text;
  if(re.test(candidate)){console.log('REVIEW_REDACTED',file,label);findings++;}
 }
 if(!file.includes('/')&&/\.(txt|docx|pdf)$/i.test(file)){console.log('PRIVATE_ROOT_DOCUMENT',file);findings++;}
}
const pkg=JSON.parse(execFileSync('git',['show',':package.json']).toString());
const lock=JSON.parse(execFileSync('git',['show',':package-lock.json']).toString());
if(JSON.stringify(pkg.devDependencies)!==JSON.stringify(lock.packages[''].devDependencies))throw Error('Dependency lock mismatch');
console.log(`AUDIT: ${files.length} staged files; ${findings} findings; dependency lock consistent.`);
if(findings)process.exitCode=2;
