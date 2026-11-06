#!/usr/bin/env node
// Lighthouse performance lab for locally exported Wearence public web root.
// Does not sign in, contact production APIs or retrieve private wardrobe content.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root=resolve('apps/mobile/dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}
  catch{res.writeHead(400);res.end();return;}
  if(pathname.startsWith('/api/')){res.writeHead(403);res.end('API access disabled in local performance audit');return;}
  const file=resolve(root,'.'+pathname);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  try{
    const actual=file===root?resolve(root,'index.html'):file;
    const bytes=await readFile(actual);
    res.writeHead(200,{'content-type':types[extname(actual)]||'application/octet-stream'});
    res.end(bytes);
  }catch{
    try{
      const html=await readFile(resolve(root,'index.html'));
      res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);
    }catch{res.writeHead(404);res.end();}
  }
});
let running=false;
try{
  await new Promise((ok,fail)=>server.listen(0,'127.0.0.1',e=>e?fail(e):ok()));
  running=true;
  const origin='http://127.0.0.1:'+server.address().port;
  // Verify that the SPA rendered something real before allowing Lighthouse to pass.
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort('blockedbyclient'));
    await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(1800);
    assert.ok((await page.locator('body').innerText()).trim().length>=40,'Empty public Wearence page');
    assert.ok(await page.locator('a, button, [role="tab"], [role="button"]').count()>0,'Public page has no interactive controls');
  }finally{await browser.close();}
  const dir='performance-reports/lighthouse';
  await mkdir(dir,{recursive:true});
  const measurements=[];
  for(const profile of ['mobile','desktop']){
    for(let sample=1;sample<=3;sample++){
      const output=`${dir}/wearence-web-${profile}-${sample}.json`;
      const args=[
        'node_modules/lighthouse/cli/index.js',origin,
        '--quiet','--only-categories=performance',
        '--output=json','--output-path='+output,
        '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage --host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--max-wait-for-load=25000'
      ];
      if(profile==='desktop')args.push('--preset=desktop');
      console.log(`Wearence web ${profile} sample ${sample}`);
      const exit=await new Promise((ok,fail)=>{
        const child=spawn(process.execPath,args,{stdio:'inherit'});
        child.on('error',fail);child.on('close',ok);
      });
      assert.equal(exit,0,`Lighthouse failed: ${profile} #${sample}`);
      const report=JSON.parse(await readFile(output,'utf8'));
      const score=report.categories?.performance?.score;
      assert.ok(typeof score==='number','Missing performance score');
      const value=id=>report.audits?.[id]?.numericValue??null;
      // Lighthouse versions expose the LCP node and phases through different optional
      // audits. Record only public, non-text selector and numeric timing details.
      // Missing insights must never fail the existing baseline or invent values.
      const element=report.audits?.['largest-contentful-paint-element']?.details?.items?.[0]?.node;
      const lcpInsight=report.audits?.['lcp-breakdown-insight'];
      const discoveryInsight=report.audits?.['lcp-discovery-insight'];
      const numericFields=(item)=>Object.fromEntries(
        Object.entries(item ?? {})
          .filter(([key,val])=>typeof val==='number' && Number.isFinite(val))
          .map(([key,val])=>[key,val])
      );
      const phases=(lcpInsight?.details?.items ?? [])
        .filter(item=>item && typeof item==='object')
        .slice(0,8)
        .map(item=>({phase:typeof item.phase==='string'?item.phase:null,...numericFields(item)}));
      const lcpDiagnosis={
        elementSelector:typeof element?.selector==='string'?element.selector.slice(0,200):null,
        breakdownAvailable:Boolean(lcpInsight),
        discoveryAvailable:Boolean(discoveryInsight),
        phases,
      };
      measurements.push({profile,sample,score:Math.round(score*100),
        lcpMs:value('largest-contentful-paint'),
        fcpMs:value('first-contentful-paint'),
        cls:value('cumulative-layout-shift'),
        tbtMs:value('total-blocking-time'),
        lcpDiagnosis,
        lighthouseVersion:report.lighthouseVersion});
    }
  }
  const median=(items)=>{
    const nums=items.filter(Number.isFinite).sort((a,b)=>a-b);
    assert.equal(nums.length,3,'Each Lighthouse metric must have three valid samples');
    return nums[1];
  };
  const medians=['mobile','desktop'].map(profile=>{
    const rows=measurements.filter(x=>x.profile===profile);
    const item={profile,samples:rows.length};
    for(const key of ['score','lcpMs','fcpMs','cls','tbtMs'])item[key]=median(rows.map(x=>x[key]));
    return item;
  });
  await writeFile(`${dir}/summary.json`,JSON.stringify({type:'synthetic-public-web',measurements,medians,advisory:true},null,2)+'\n');
  const summary=[
    '## Wearence — public web Lighthouse lab baseline (advisory)','',
    'Three Lighthouse runs per device. Only local exported web assets; production, private data and external network disabled.',
    '',
    '| Profile | Score | LCP | FCP | CLS | TBT |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...medians.map(x=>`| ${x.profile} | ${x.score} | ${(x.lcpMs/1000).toFixed(2)}s | ${(x.fcpMs/1000).toFixed(2)}s | ${x.cls.toFixed(3)} | ${Math.round(x.tbtMs)}ms |`),
    '',
    'LCP element/phase diagnostics (when supplied by Lighthouse) are retained in summary.json; missing fields are null, not inferred.',
    '',
    'No release gate yet; select tolerances after observing runner variance. No native app performance or field INP measured.',''
  ].join('\n');
  await writeFile(`${dir}/summary.md`,summary);
  if(process.env.GITHUB_STEP_SUMMARY){
    const {appendFile}=await import('node:fs/promises');
    await appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
  }
  console.log(summary);
}finally{
  if(running)await new Promise(ok=>server.close(()=>ok()));
}
