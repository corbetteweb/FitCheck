#!/usr/bin/env node
// Web-export-only optimization: convert the two oversized decorative PNGs to
// WebP, and rewrite emitted JS/CSS references. Native app assets stay intact.
// Requires a pinned sharp-cli downloaded into npm's ephemeral exec cache.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { extname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../apps/mobile/dist',import.meta.url));
async function enumerate(dir) {
  const found=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=join(dir,entry.name);
    if(entry.isDirectory()) found.push(...await enumerate(path));
    else if(entry.isFile()) found.push(path);
  }
  return found;
}
const files=await enumerate(root);
const targets=[
  {prefix:'header-bg.',width:1200},
  {prefix:'wearence-app-icon.',width:192},
];
const changes=[];
for(const target of targets){
  const matches=files.filter(path=>basename(path).startsWith(target.prefix)&&extname(path)==='.png');
  assert.equal(matches.length,1,`Expected one emitted ${target.prefix} PNG, found ${matches.length}`);
  const source=matches[0];
  const output=source.slice(0,-4)+'.webp';
  // npm exec uses only this pinned, temporary tool. No app dependency/lock
  // changes; a failed conversion must fail the build rather than ship large PNGs.
  const command=['exec','--yes','--package=sharp-cli@5.2.0','--',
    'sharp','-i',source,'-o',output,'-f','webp','resize',String(target.width)];
  const run=spawnSync('npm',command,{stdio:'inherit',timeout:180000});
  assert.equal(run.status,0,`WebP conversion failed for ${basename(source)}`);
  const bytes=await readFile(output);
  assert.equal(bytes.subarray(0,4).toString(),'RIFF','WebP RIFF container missing');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP','Wrong optimized image format');
  const oldBytes=(await stat(source)).size;
  assert.ok(bytes.length<oldBytes*0.45,`Image optimization insufficient: ${basename(source)}`);
  changes.push({source,output,oldName:basename(source),newName:basename(output),oldBytes,newBytes:bytes.length});
}
const textAssets=files.filter(path=>['.js','.css','.html','.json'].includes(extname(path)));
for(const change of changes){
  let matches=0;
  for(const path of textAssets){
    const body=await readFile(path,'utf8');
    if(!body.includes(change.oldName))continue;
    matches+=body.split(change.oldName).length-1;
    await writeFile(path,body.replaceAll(change.oldName,change.newName));
  }
  assert.ok(matches>0,`No emitted references to ${change.oldName}; refusing to delete PNG`);
  await unlink(change.source);
  console.log(`Optimized ${change.oldName}: ${change.oldBytes} -> ${change.newBytes} bytes; rewritten ${matches} references`);
}
