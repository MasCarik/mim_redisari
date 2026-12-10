import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({stdin:{contents:"export {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,outfile:'portal/asesmen/vendor/fflate.js'});
await copyFile('node_modules/fflate/LICENSE','portal/asesmen/vendor/fflate-LICENSE.txt');
console.log('Vendor ZIP lokal dan lisensi untuk impor dan template Excel dibuat.');
