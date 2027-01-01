import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url = process.argv[2] || "http://127.0.0.1:4180/";
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const page = await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true,serviceWorkers:"block"});
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
const tap = name=>page.getByRole("button",{name}).tap();
const text = t=>page.waitForFunction(t=>document.querySelector("main").ariaLabel?.includes(t),t);
const state = ()=>page.evaluate(()=>navigator.locks.request("bobruto-v1",()=>JSON.parse(localStorage["bobruto-v1"])));
const key = k=>page.keyboard.press(k);
async function seed(data) {
  await page.evaluate(d=>localStorage.setItem("bobruto-v1",JSON.stringify(d)),data);
  await page.reload();
}
try {
  await page.goto(url);
  await page.locator("article").waitFor();
  await seed({level:3,str:2,academy:{stage:5,pack:0,kills:26,seconds:150}});
  const profile = await state();
  await tap("Тренировка");
  await tap("Рывок");
  await text("Сейчас");
  await page.touchscreen.tap(568*906/1280,320*637/720);
  await page.getByText("Получилось!").waitFor();
  await tap("В меню");
  assert.deepEqual(await state(),profile);
  await tap("Продолжить");
  await text("Смешанный бой");
  await key("Escape");
  await tap("В меню");
  await page.reload();
  await tap("Продолжить");
  await text("Смешанный бой");
  await tap("Повторить группу");
  await text("Смешанный бой");
  assert.equal((await state()).level,3);
  console.log("Тренировка, выход, продолжение и поражение ✓");
  await seed({level:4,str:3,tail:true,academy:{stage:6,pack:0,kills:49,seconds:200,perk:true}});
  await tap("Продолжить");
  await page.getByText("Уровень 5").waitFor();
  await page.locator("#screen button").first().tap();
  await text("Деревянный страж");
  assert.equal((await state()).level,5);
  await page.reload();
  await tap("Реванш со Стражем");
  await text("Деревянный страж");
  for (const k of ["j","k","q"]) await page.keyboard.down(k);
  await page.locator("#awaken").waitFor();
  for (const k of ["j","k","q"]) await page.keyboard.up(k);
  await key("r");
  await page.locator("#awaken").waitFor({state:"detached"});
  const p = await state();
  assert.ok(p.awake);
  assert.equal(p.str+p.hp+p.speed+p.mana,4);
  assert.equal(p.academy.stage,0);
  assert.deepEqual(errors,[]);
  console.log("Повышение один раз, реванш с первого входа, пробуждение ✓");
} catch(e) {
  console.error(await page.locator("main").getAttribute("aria-label"),await page.locator("body").innerText());
  throw e;
} finally { await browser.close(); }
