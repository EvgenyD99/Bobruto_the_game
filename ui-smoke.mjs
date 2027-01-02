import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url = process.argv[2] || "http://127.0.0.1:4180/";
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const page = await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true,serviceWorkers:"block"});
page.setDefaultTimeout(20000);
const key = k => page.keyboard.press(k);
const button = name => page.getByRole("button",{name});
const tap = name => button(name).tap();
const focus = () => page.evaluate(() => document.activeElement.ariaLabel || document.activeElement.textContent);

async function check(name) {
  const issues = await page.locator("#screen > *").evaluate(el => {
    const issues = [];
    if (el.scrollHeight > el.clientHeight + 1) issues.push("height "+el.scrollHeight+" / "+el.clientHeight);
    for(const node of el.querySelectorAll("button")) {
      const r=node.getBoundingClientRect();
      const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!node.contains(target) || r.height < 24 || r.width < 24 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || parseFloat(getComputedStyle(node).fontSize)<12)
        issues.push(node.ariaLabel || node.textContent);
    }
    for (const label of el.querySelectorAll(".slots span:not([hidden])")) {
      if(label.scrollHeight > label.clientHeight + 1 || label.scrollWidth > label.clientWidth + 1)
        issues.push("label "+label.textContent);
    }
    return issues;
  });
  if(process.env.UI_SHOTS) await page.screenshot({path:"/tmp/ui-"+name+".jpg"});
  assert.deepEqual(issues,[],name);
}
try {
  await page.goto(url);
  await button("Инвентарь").waitFor();
  await page.evaluate(()=>localStorage.setItem("bobruto-v1",JSON.stringify({
    level:15,won:true,done:[0,1,2,4,5,6,7,8],village:{intro:true,x:888,y:312,xp:930,ramen:2},loot:{wood:17,resin:3,mushroom:1}
  })));
  await page.reload();
  for(const [width,height] of [[568,320],[844,390],[1280,720]]) {
    await page.setViewportSize({width,height});
    await button("Инвентарь").waitFor();
    await check("menu"+width);
    await tap("Инвентарь");
    await check("pack"+width);
    await tap("Катана");
    assert.equal(await focus(),"Катана");
    for(let i=0;i<6;i++) await key("Tab");
    assert.equal(await focus(),"Взять");
    await key("Enter");
    assert.equal(await focus(),"Катана");
    assert.ok(await button("Катана").evaluate(el=>
      el.ariaDescribedByElements.some(e=>e.textContent==="Надето")
    ));
    await check("katana"+width);
    await tap("Снять");
    await tap("Закрыть");
    assert.equal(await focus(),"Инвентарь");
    await tap("В деревню");
    await page.waitForFunction(()=>document.querySelector("main").ariaLabel?.includes("Скрытая Плотина"));
    await key("j");
    await check("journal"+width);
    await tap("Доска заданий");
    await check("board"+width);
    await tap("Назад");
    await tap("Путь ниндзя");
    await check("path"+width);
    await tap("Достижения");
    await check("medals"+width);
    await tap("В журнал");
    await tap("Карта");
    await check("map"+width);
    await page.reload();
    console.log("Инвентарь, фокус, журнал, доска, достижения и карта",width,height);
  }
} finally { await browser.close(); }
