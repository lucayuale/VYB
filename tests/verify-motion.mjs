import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://vyb.vybstudydesign.workers.dev';
const pages=['/','/en/connect/','/es/connect/','/connect/'];
const read=pathname=>readFile(path.join(root,pathname),'utf8');
function physical(pathname){return pathname.endsWith('/')?pathname+'index.html':pathname;}
for(const page of pages){
 const html=await read(physical(page));
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size,page+' duplicated IDs');
 for(const [,attribute,value] of html.matchAll(/\b(src|href)="([^"]+)"/g)){
  const url=new URL(value,origin+page);
  if(url.origin!==origin)continue;
  const filename=path.join(root,physical(url.pathname));
  const info=await stat(filename);
  assert.ok(info.isFile(),filename);
  if(url.hash && (url.pathname===page || pages.includes(url.pathname))){
   const target=await read(physical(url.pathname));
   assert.ok(target.includes('id="'+decodeURIComponent(url.hash.slice(1))+'"'),page+' broken fragment '+value);
  }
 }
}
const motion=await read('motion.js'), css=await read('motion.css');
assert.match(motion,/prefers-reduced-motion: reduce/);
assert.match(motion,/IntersectionObserver/);
assert.match(motion,/focusin/);
assert.match(motion,/VYBMotion = \{ refresh \}/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.match(css,/animation:none; transition:none/);
console.log('PASS: current site local resources, query and fragment resolution, unique IDs and reduced-motion/focus support.');
