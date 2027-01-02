import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:4180/";
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const landscape={width:640,height:360};
const context=await browser.newContext({viewport:landscape,hasTouch:true,isMobile:true,serviceWorkers:"block"});
const errors=[];
context.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
context.setDefaultTimeout(15000);
const p=await context.newPage();
const click=name=>p.getByRole("button",{name,exact:true}).tap();
const see=text=>p.waitForFunction(t=>document.querySelector("main").ariaLabel?.includes(t),text);
const base={won:true,level:15,tail:true,awake:true,done:[0,1,2,5,6,7,8],boosts:8,village:{intro:true,x:888,y:312,xp:930}};
async function seed(data) {
  await p.goto(url);
  await p.locator("#screen button").first().waitFor();
  await p.evaluate(d=>localStorage.setItem("bobruto-v1",JSON.stringify(d)),data);
  await p.reload();
  await click("В деревню");
  await see(data.village.room ? "Лапшичная":"Скрытая Плотина");
}
async function rotate(ms) {
  await p.setViewportSize({width:360,height:640});
  await p.waitForFunction(()=>document.querySelector("main").inert);
  await p.waitForTimeout(200);
  const snapshot=()=>p.evaluate(()=>[document.querySelector("canvas").toDataURL(),
    document.querySelector(".timer,.pond b")?.getAnimations()[0]?.currentTime]);
  const before=await snapshot();
  await p.waitForTimeout(ms);
  const after=await snapshot();
  assert.ok(after[0]===before[0] && after[1]===before[1],"simulation moved in portrait");
  await p.setViewportSize(landscape);
  await p.locator("#gate button").tap();
}
async function pause() {
  await seed({...base,examStep:5,examFirst:1});
  await p.keyboard.press("j");
  for(const name of ["Экзамен на тюнина","Продолжить экзамен","Бой с Ивао"]) await click(name);
  await see("Ивао I");
  for(let i=0;i<3;i++) {
    await rotate(30000);
    await see("Ивао I");
    console.log("Ивао, поворот",i+1);
  }
  await p.evaluate(()=>window.dispatchEvent(new Event("blur")));
  await p.locator("#gate button").tap();
  for(const active of [3,4]) {
    await seed({...base,active,village:{...base.village,...(active===3?{room:3,x:650,y:460}:{x:172,y:864})}});
    await p.keyboard.press("e");
    await click("Начать");
    if(active===3) {
      const order=(await p.locator("#screen b").innerText()).split(" → ");
      await click("Готовить");
      await click(order.shift());
      await rotate(16000);
      for(const v of order) await click(v);
      await click("Готовить");
    } else {
      await p.locator(".pond").waitFor();
      await rotate(2000);
      await click("Подсечь");
    }
    console.log("Пауза поручения",active);
  }
}
async function storage() {
  await p.route("**/barsunuki.webp",r=>r.abort());
  await p.goto(url);
  await p.locator("#boot.failed").waitFor();
  await p.unroute("**/barsunuki.webp");
  await click("Повторить загрузку");
  await p.locator("#screen button").first().waitFor();
  console.log("Повтор загрузки ✓");
  await click("Звук вкл.");
  await p.reload();
  await click("Звук выкл.");
  assert.equal(await p.evaluate(()=>localStorage["bobruto-muted"]),"0");
  console.log("Выключение звука, перезагрузка, включение ✓");
  const upgrade=async()=>{
    await p.keyboard.press("i");
    await click("Сила +20%");
  };
  const saved=()=>p.waitForFunction(()=>localStorage["bobruto-v1"]!=="{" && JSON.parse(localStorage["bobruto-v1"]).boosts===9);
  await seed({...base,stowed:null,skills:[1,2],loot:null});
  const old=await context.newPage();
  await old.goto(url);
  await old.getByRole("button",{name:"В деревню"}).click();
  await p.bringToFront();
  if(await p.locator("#gate button").isVisible()) await p.locator("#gate button").tap();
  await upgrade();
  await saved();
  await old.bringToFront();
  await old.getByRole("button",{name:"Загрузить профиль"}).click();
  await old.locator("#screen button").first().waitFor();
  await old.close();
  await saved();
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage["bobruto-v1"]).skills),[1,2]);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage["bobruto-v1-damaged"]).stowed),null);
  console.log("Конфликт и неполный профиль ✓");
  await seed(base);
  await p.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==="bobruto-v1") throw new DOMException("full","QuotaExceededError");
      return write.call(this,k,v);
    };
    window.restore=()=>Storage.prototype.setItem=write;
  });
  await upgrade();
  await p.locator("#storage button").waitFor();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage["bobruto-v1"]).boosts),8);
  await p.evaluate(()=>window.restore());
  await click("Повторить запись");
  await saved();
  await p.evaluate(()=>localStorage["bobruto-v1"]="{");
  await p.reload();
  await click("В деревню");
  await see("Скрытая Плотина");
  await upgrade();
  await saved();
  assert.equal(await p.evaluate(()=>localStorage["bobruto-v1-damaged"]),"{");
  const raw=await p.evaluate(()=>localStorage["bobruto-v1"]);
  await p.addInitScript(()=>{
    window.AudioContext=undefined;
    Storage.prototype.getItem=()=>{throw new DOMException("blocked","SecurityError")};
  });
  await p.reload();
  await p.locator("#screen button").first().waitFor();
  assert.match(await p.locator("#storage").innerText(),/без сохранения/);
  await p.getByRole("button",{name:/Начать обучение/}).tap();
  await click("Пропустить");
  await see("Удар");
  assert.equal(await p.evaluate(()=>localStorage["bobruto-v1"]),raw);
  console.log("Квота, резервная копия и запрет чтения ✓");
}
try {
  if(!process.env.STORAGE_ONLY) await pause();
  await storage();
  assert.deepEqual(errors,[]);
} catch(e) {
  console.error(await p.locator("body").innerText());
  throw e;
} finally { await browser.close(); }
