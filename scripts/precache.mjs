import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const files=fs.readdirSync('dist',{recursive:true}).filter(f=>fs.statSync(path.join('dist',f)).isFile()&&f!=='sw.js');
const hash=createHash('sha256');
for(const f of files.sort())hash.update(fs.readFileSync(path.join('dist',f)));
const script=fs.readFileSync('public/sw.js','utf8').replace('FITTRACK_BUILD_HASH',hash.digest('hex').slice(0,16)).replace('FITTRACK_PRECACHE_FILES',JSON.stringify(['./',...files.map(f=>'./'+f.replaceAll('\\','/'))]));
fs.writeFileSync('dist/sw.js',script);
