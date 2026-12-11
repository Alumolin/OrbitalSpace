import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const out=resolve(process.argv[2]??'OrbitalSpace-v1.0.0.html');
const html=await readFile('dist/index.html','utf8');
const scripts=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
const stylesheet=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
const js=await readFile(resolve('dist',scripts[1]),'utf8');
const css=await readFile(resolve('dist',stylesheet[1]),'utf8');
const toData=(type,buffer)=>`data:image/${type};base64,${buffer.toString('base64')}`;
const jpgs=await readdir('dist/textures');
const files=Object.fromEntries(await Promise.all(jpgs.filter(name=>name.endsWith('.jpg')).map(async name=>
  [name.slice(0,-4),toData('jpeg',await readFile(resolve('dist/textures',name)))])));
const asset=files['milky-way'];
delete files['milky-way'];
const favicon=toData('png',await readFile('dist/orbit.png'));
const styles=css.replace(/url\([^)]*milky-way\.jpg[^)]*\)/g,`url(${asset})`);
const notices=await readFile('dist/THIRD-PARTY-NOTICES.txt','utf8');
const result=html.replace('</head>',()=>`<!--\n${notices}-->\n</head>`).replace(stylesheet[0],()=>`<style>${styles}</style>`)
  .replace(/href="[^"]*orbit\.png"/,()=>`href="${favicon}"`)
  .replace(scripts[0],()=>`<script>window.orbitalTextures=${JSON.stringify(files)};</script>\n<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>`);
await writeFile(out,result);
console.log(out);
