#!/usr/bin/env node
// Browser accessibility smoke test of the uncredentialed Expo web export.
// No real user sign-in, live backend access, or private user data.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { checkProfileLayout } from './check-profile-layout.mjs';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
const root = resolve('apps/mobile/dist');
const media = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
const server = createServer(async(req,res)=>{
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const candidate = resolve(root,'.'+pathname);
  if(candidate!==root && !candidate.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  try {
    const file = await readFile(candidate.endsWith('/')?resolve(candidate,'index.html'):candidate);
    res.writeHead(200,{'content-type':media[extname(candidate)]||'application/octet-stream'});res.end(file);
  } catch {
    try{const fallback=await readFile(resolve(root,'index.html'));res.writeHead(200,{'content-type':'text/html'});res.end(fallback);}
    catch{res.writeHead(404);res.end('Missing web export');}
  }
});
let browser;
try {
  await new Promise((ok,fail)=>server.listen(0,'127.0.0.1',err=>err?fail(err):ok()));
  const origin=`http://127.0.0.1:${server.address().port}`;
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.route('**/*',route=>{
    if(route.request().url().startsWith(origin))return route.continue();
    return route.abort('blockedbyclient'); // Explicitly no external services or user data.
  });
  await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('body').waitFor();
  await page.waitForTimeout(1800);
  const visible = await page.locator('body').innerText();
  assert.ok(visible.trim().length >= 40, 'Empty or incomplete public web screen');
  assert.ok((await page.locator('button, a, [role="button"], [role="tab"]').count()) > 0,
    'No actionable controls rendered; audit would give a misleading clean result');
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const result=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
  const report={route:'public-web-root',viewport:'390x844',passes:result.passes.length,
    violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.slice(0,12).map(n=>({target:n.target,summary:n.failureSummary}))}))};
  await mkdir('accessibility-reports',{recursive:true});
  await writeFile('accessibility-reports/wearence-web-axe.json',JSON.stringify(report,null,2)+'\n');
  console.log(`Rendered Wearence axe: ${report.violations.length} violations, ${report.passes} passing rules`);
  for(const v of report.violations)console.error(`FAIL ${v.id} [${v.impact}] ${v.nodes.map(n=>n.target.join(' ')).join(', ')}`);
  assert.equal(report.violations.length,0,'Wearence public web-root accessibility findings');
  await checkProfileLayout(browser, origin);
} finally {
  if(browser)await browser.close();
  await new Promise(ok=>server.close(()=>ok()));
}
