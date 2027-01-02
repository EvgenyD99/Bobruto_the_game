import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { ramHit, guardianWarning, volley } from "./guardian.ts";

for(const a of [0, Math.PI/4]) {
  const x = Math.cos(a), y = Math.sin(a);
  const point = (t,gap)=>({x:420 + t*x - gap*y, y:290 + t*y + gap*x});
  const from = point(0,0), target = point(300,0);
  const canvas = {save(){}, restore(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}};
  guardianWarning(canvas,{...from,target,kind:2});
  assert.equal(canvas.lineCap,"round");
  assert.equal(canvas.lineWidth,128);
  for(const gap of [54,60,65]) {
    const expected = gap < canvas.lineWidth/2;
    for(const p of [point(150,gap), point(-gap,0), point(300+gap,0)])
      assert.equal(ramHit(from,target,p),expected);
  }
  assert.equal(ramHit(from,from,point(0,60)),true);
}
assert.equal(volley.length,16);
console.log("Страж · прямая, диагональ и концы тарана ✓");

const url = process.argv[2] || "http://127.0.0.1:4180/";
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const page = await browser.newPage();
const errors=[];
page.on("pageerror", e=>errors.push(e.message));
const see=text=>page.waitForFunction(t=>document.querySelector("main").ariaLabel?.includes(t),text);
const click=name=>page.getByRole("button",{name}).click();
const hold=async keys=>{for(const k of keys) await page.keyboard.down(k)};
const release=async keys=>{for(const k of keys) await page.keyboard.up(k)};
try {
  await page.goto(url+"#balance");
  await page.selectOption("#foe",{label:"Ивао"});
  await page.selectOption("#level",{index:14});
  // Throw once during the guard. The shuriken must vanish without damaging Ivao.
  await click("Начать бой");
  await see("Вертушка");
  await hold("k");
  await page.waitForTimeout(220);
  await release("k");
  await see("Следи за жестом");
  await see("2600 ОЗ");
  await page.keyboard.press("Escape");
  await click("Настройки боя");
  await page.selectOption("#start",{label:"Фаза II"});
  await click("Начать бой");
  await see("Встань в круг");
  await page.keyboard.press("e");
  await see("Шаг наставника");
  await hold("s");
  await see("Веер");
  await release("s");
  await page.keyboard.press("Escape");
  assert.match(await page.locator("section").innerText(),/Пропущено ударов 0/);
  await click("Настройки боя");
  await page.selectOption("#start",{label:"С начала"});
  console.log("Ивао · блок снаряда и уход из сектора шага ✓");
  for(const weapon of ["Палка","Дубинка","Катана"]) {
    if(weapon!=="Палка") await page.getByLabel(weapon).check();
    await click("Начать бой");
    for(const reply of ["Приказ","Круг","Промах"]) {
      await see("Ивао I");
      await hold("kjqr");
      await see("Проба без таймера");
      await release("kjqr");
      await page.keyboard.press("e");
      await hold("kjqr");
      await see("Встань в круг");
      if(reply==="Приказ") await page.keyboard.press("e");
      if(reply==="Круг") {
        await hold("w");
        await page.waitForTimeout(300);
        await release("w");
      }
      await see(reply==="Промах"?"Промах":"Перехват");
      await page.getByText("Победа",{exact:true}).waitFor();
      await release("kjqr");
      console.log("Ивао ·", weapon, reply, "✓");
      await click(reply==="Промах"?"Настройки боя":"Повторить");
    }
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
