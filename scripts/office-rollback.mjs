// Local rehearsal only. Point the preview server at the loopback settings stub.
import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const beta = process.argv.includes('--beta');
let lookups = 0;
let percent = 100;
const stub = createServer((req, res) => {
  if (req.method !== 'GET' || !req.url.startsWith('/rest/v1/app_settings?') ||
      !req.url.includes('key=eq.office_percent')) return res.writeHead(404).end();
  lookups++;
  if (percent === null) return res.writeHead(503).end();
  res.writeHead(200, {'content-type':'application/json','cache-control':'no-store'});
  res.end(JSON.stringify([{value: percent}]));
});
stub.listen(48330,'127.0.0.1');
await once(stub,'listening');
const base = 'http://127.0.0.1:48329';
const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
  async function entry(slot, expected, path = beta ? '/play?beta=office' : '/play') {
    const page = await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
    await page.addInitScript(value => localStorage.setItem('tt.office.bucket',String(value)),slot);
    const assets = [];
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname.startsWith('/api/')) return route.fulfill({json:{},status:401});
      if (url.pathname.startsWith('/office/')) assets.push(url.pathname);
      return route.continue();
    });
    if (slot === 4) {
      await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{effectiveType:'3g'}}));
      const session = await page.context().newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions', {
        offline:false, latency:150, downloadThroughput:375000, uploadThroughput:125000,
      });
    }
    const started = Date.now();
    await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});
    const root = page.locator('main[data-office-percent]');
    await expect(root).toHaveAttribute('data-office-percent',String(beta && !path.includes('?beta=office') ? 0 : percent ?? 0));
    if(expected && beta){
      const accept = page.getByRole('button',{name:'Try the 3D Office Beta'});
      await expect(accept).toBeVisible({timeout:30000});
      await expect(page.getByRole('link',{name:'Continue in Classic'})).toHaveAttribute('href','/play?room=0');
      assert.deepEqual(assets,[]);
      await accept.click();
    }
    if(expected){
      await page.frameLocator('iframe[data-office-room]').locator('#screen[data-access-ready]').waitFor({state:'attached',timeout:60000});
      console.log(slot===4?'3 Mbps login ms':'Login ready ms',Date.now()-started);
      await expect(page.locator('iframe[data-office-room]')).toHaveCount(1);
      assert.equal(assets.some(path=>path.endsWith('.hdr')),slot!==4);
      assert(assets.some(path=>path.includes('dirty_carpet')||path.includes('brown_leather')));
    }else{
      await page.locator('main button').first().waitFor({state:'attached'});
      await expect(page.getByText("Try the 3D Office Beta")).toHaveCount(0);
      assert.deepEqual(assets,[]);
    }
    console.log('PASS',percent,slot,expected?'office':'classic');
    return page;
  }
  if(beta){
    for(const path of ['/play','/play?room=1&office=1','/play?room=0&beta=office']){
      await (await entry(0,false,path)).close();
    }
    assert.equal(lookups,0);
  }
  const active=await entry(42,true);
  percent=5;
  await (await entry(5,false)).close();
  percent=0;
  await (await entry(0,false)).close();
  await expect(active.locator('iframe[data-office-room]')).toHaveCount(1);
  await active.reload();
  await expect(active.locator('main[data-office-percent]')).toHaveAttribute('data-office-percent','0');
  await expect(active.locator('iframe[data-office-room]')).toHaveCount(0);
  percent=null;
  await (await entry(0,false)).close();
  percent=5;
  await (await entry(4,true)).close();
} finally {
  await browser.close();
  stub.close();
}
