import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:4180/";
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
const errors=[];
page.on("pageerror", e=>{errors.push(e.message); console.error(e.message)});
page.setDefaultTimeout(20000);
const key=k=>page.keyboard.press(k);
const click=name=>page.getByRole("button",{name}).tap();
const see=text=>page.waitForFunction(t=>document.querySelector("main").ariaLabel?.includes(t),text);
const state=()=>page.evaluate(()=>navigator.locks.request("bobruto-v1",()=>JSON.parse(localStorage.getItem("bobruto-v1"))));
const signal=()=>page.touchscreen.tap(844*1110/1280,390*147/720);
const shot=async n=>{if(process.env.EXAM_SHOTS) await page.screenshot({path:"/tmp/"+n+".jpg"})};
const seed=async data=>{await page.reload(); await page.evaluate(p=>localStorage.setItem("bobruto-v1",JSON.stringify(p)),data);};
async function desk() {
  await page.reload();
  await click("В деревню");
  await see("Скрытая Плотина");
  await key("j");
  await click("Экзамен на тюнина");
}
async function resume() {
  await desk();
  await click("Продолжить экзамен");
}
async function hold(k,until) {
  await page.keyboard.down(k);
  try { await until(); } finally { await page.keyboard.up(k); }
}
async function flag(i) {
  await see("Следопыт · "+i);
  if(i<3) await hold(i===1?"w":"s",()=>page.waitForTimeout(1400));
  await hold("d",()=>page.waitForFunction(n=>JSON.parse(localStorage.getItem("bobruto-v1")).examStep===n,i));
}
async function carry() {
  await click("Сэйро, прикрой");
  await see("Позови Сэйро");
  await signal();
  await shot("carry");
  await hold("d",()=>page.getByRole("button",{name:/Кедрик|Бой с Ивао/}).waitFor());
}
async function rescue() {
  await click("Кедрик, выноси");
  await see("Дай Кедрику");
  await key("e");
  await shot("medic");
  await hold("k",()=>page.getByRole("button",{name:/Сэйро|Бой с Ивао/}).waitFor());
}
async function duel() {
  await click("Бой с Ивао");
  await see("Ивао I");
  await shot("mentor");
  async function attack(until) {
    await hold("k",()=>hold("j",()=>hold("q",()=>hold("r",until))));
  }
  await attack(()=>see("Проба без таймера"));
  await shot("practice");
  await signal();
  await see("Перехват");
  await see("Встань в круг");
  await shot("warning");
  await key("e");
  await see("Перехват");
  await attack(()=>page.getByText("Глава 1 завершена",{exact:true}).waitFor());
  await shot("passed");
}
try {
  await page.goto(url);
  await page.getByText("Начать обучение",{exact:false}).waitFor();
  const base={level:15,won:true,tail:true,awake:true,str:3,hp:4,speed:3,mana:3,boosts:9,
    katana:true,done:[0,1,2,5,6,7,8],skills:[0,1,2,3,4,5],village:{intro:true,x:888,y:312,xp:1130,ramen:2}};
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await page.context().setOffline(true);
  await seed({...base,level:14,village:{...base.village,xp:899}});
  await desk();
  await page.getByText(/осталось опыта · 1/).waitFor();
  await seed({...base,done:[5,6,7]});
  await desk();
  await click("К заданию · Ночная смена");
  await seed({...base,village:{...base.village,xp:900}});
  await desk();
  await click("К испытаниям");
  await click("К флагу");
  await see("Следопыт");
  await signal();
  await shot("trail");
  await hold("d",async()=>{ for(let i=0;i<15;i++) { await page.waitForTimeout(500); await signal(); if((await page.locator("main").getAttribute("aria-label")).includes("светлому")) return; } });
  await see("светлому флагу");
  await flag(1);
  await resume();
  await click("К флагу 2");
  await flag(2);
  await shot("sleeper");
  await flag(3);
  console.log("Допуск, флаги, восстановление ✓");
  await resume();
  await carry();
  await resume();
  await rescue();
  await resume();
  await duel();
  let p=await state();
  assert.equal(p.level,16);
  assert.equal(p.chunin,true);
  assert.equal(p.examStep,0);
  assert.equal(p.village.xp,900);
  await click("Персонаж");
  await click("Здоровье");
  assert.equal((await state()).boosts,10);
  console.log("Повышение и улучшение ✓");
  await desk();
  await click("Повторить экзамен");
  await click("К флагу");
  for(const n of [1,2,3]) await flag(n);
  await rescue();
  await carry();
  await duel();
  p=await state();
  assert.equal(p.level,16);
  assert.equal(p.boosts,10);
  assert.equal(p.hp,5);
  assert.equal(p.village.xp,900);
  assert.deepEqual(p.done,base.done);
  assert.deepEqual(errors,[]);
  console.log("Обратный порядок, повтор без награды ✓");
} catch(e) {
  console.error(await page.locator("main").getAttribute("aria-label"),await page.locator("#screen").innerText());
  await page.screenshot({path:"/tmp/failed.jpg"});
  throw e;
} finally { await browser.close(); }
