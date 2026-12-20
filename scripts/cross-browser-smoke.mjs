import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
const base = (process.env.BASE_URL || "https://kalpshahtester.github.io").replace(/\/$/, "");
const routes = ["/", "/projects/saucedemo.html", "/projects/makemytrip.html"];
for (const [name, engine] of Object.entries({chromium, firefox, webkit})) {
  const browser = await engine.launch({headless:true});
  try {
    for (const size of [{width:1280,height:720},{width:390,height:844},{width:320,height:568}]) {
      const page = await browser.newPage({viewport:size,reducedMotion:"reduce"});
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      for (const route of routes) {
        await page.goto(base+route,{waitUntil:"load"});
        assert.equal(await page.locator("h1").count(),1,name+" "+route);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+route+" "+size.width);
        assert.equal(await page.locator('a[download="Kalp-Shah-Manual-QA-Tester-Resume.pdf"]').count(),1);
        const missing=await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].filter(a=>a.hash&&!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash));
        assert.deepEqual(missing,[]);
        assert.deepEqual(errors,[]);
      }
      await page.goto(base+"/",{waitUntil:"load"});
      await page.locator(".professional-example summary").first().click();
      assert.ok(await page.locator(".professional-example").first().evaluate(e=>e.open));
      await page.locator(".professional-example summary").first().click();
      await page.locator("#qa-value").fill("11");
      await page.locator('#qa-boundary button').click();
      assert.match(await page.locator("#qa-result").innerText(),/rejected/);
      if(size.width<761){
        await page.locator(".nav-toggle").click();
        assert.equal(await page.locator(".nav-toggle").getAttribute("aria-expanded"),"true");
        await page.keyboard.press("Escape");
        assert.equal(await page.locator(".nav-toggle").getAttribute("aria-expanded"),"false");
      }
      console.log(name+" "+size.width+"×"+size.height+" passed three routes and interactions");
      await page.close();
    }
  } finally {await browser.close();}
}
