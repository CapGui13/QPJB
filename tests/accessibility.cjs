const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.argv[2];

async function checkTarget(locator, label) {
  const box = await locator.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44, label + ': target smaller than 44px');
}
async function checkContrast(locator, label) {
  const ratio = await locator.evaluate(e => {
    const rgb = s => s.match(/[\d.]+/g).map(Number);
    const lum = a => a.slice(0,3).map(v => {
      v /= 255;
      return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    }).reduce((sum,v,i) => sum + v*[.2126,.7152,.0722][i],0);
    const fg = rgb(getComputedStyle(e).color);
    let bg;
    for(let n=e;n;n=n.parentElement) {
      const c=rgb(getComputedStyle(n).backgroundColor);
      if(c.length===3 || c[3]===1){bg=c;break;}
      if(c[3]!==0) throw Error('Unsupported translucent background');
    }
    if(!bg) throw Error('No opaque background');
    const a=lum(fg),b=lum(bg);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  assert.ok(ratio >= 4.5, label + ': contrast '+ratio.toFixed(2));
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const colorScheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width:375,height:667},colorScheme});
        await page.goto(base);
        const btn=page.locator('.training-button[data-training-mode="bidding"]');
        await btn.waitFor();
        const viewport=await page.locator('meta[name=viewport]').getAttribute('content');
        assert.ok(!/user-scalable=no|maximum-scale=1(?:\.0)?(?:,|$)/.test(viewport));
        for(const target of await page.locator('.training-button:visible').all()){
          await checkTarget(target,'training entry');
          await checkContrast(target,'training entry');
        }
        await page.keyboard.press('Tab');
        await btn.focus();
        const outline=await btn.evaluate(e=>({width:parseFloat(getComputedStyle(e).outlineWidth),style:getComputedStyle(e).outlineStyle}));
        assert.ok(outline.width>=2&&outline.style!=='none');
        await page.keyboard.press('Enter');
        await page.locator('#vtraining').waitFor({state:'visible'});
        const back=page.locator('.training-return');
        await checkTarget(back,'training return');
        await checkContrast(back,'training return');
        for(const tab of await page.locator('.training-tab:visible').all()){
          await checkTarget(tab,'training tab');
          await checkContrast(tab,'training tab');
        }
        await back.click();
        await btn.waitFor();
        assert.ok(await btn.evaluate(e=>document.activeElement===e));
        console.log(engine.name(),colorScheme,'PASS');
        await page.close();
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
