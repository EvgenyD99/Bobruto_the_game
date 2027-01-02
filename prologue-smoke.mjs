import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const browser=await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
try {
  const p=await browser.newPage({viewport:{width:Number(process.env.WIDTH)||568,height:Number(process.env.HEIGHT)||320},hasTouch:true,isMobile:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const button=name=>p.getByRole("button",{name,exact:true});
  const tap=name=>button(name).tap();
  const start=()=>p.getByRole("button",{name:/Начать обучение/}).tap();
  const read=()=>p.evaluate(()=>navigator.locks.request("bobruto-v1",()=>localStorage["bobruto-v1"]));
  const lesson=()=>p.waitForFunction(()=>document.querySelector("main").ariaLabel?.includes("Удар"));
  await p.goto(process.argv[2] || "http://127.0.0.1:4180/");
  await start();
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await p.context().setOffline(true);
  await p.reload();
  await start();
  for(let i=1;i<=12;i++){
    await p.locator(".picture img").evaluate(img=>img.decode());
    assert.equal(await p.locator(".count").innerText(),i+" / 12");
    if(i===2){
      await tap("Предыдущий кадр");
      await p.keyboard.press("ArrowRight");
      assert.equal(await p.locator(".count").innerText(),"2 / 12");
    }
    if(process.env.UI_SHOTS) await p.waitForTimeout(250);
    if(process.env.UI_SHOTS) await p.screenshot({path:"/tmp/p80-"+p.viewportSize().width+"-"+i+".jpg",animations:"disabled"});
    const fits=await p.locator(".lines").evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1);
    assert.ok(fits,"frame "+i);
    if(i===12)await tap("К уроку ▶");
    else await p.locator(".picture").tap();
  }
  await lesson();
  const saved=await read();
  assert.ok(JSON.parse(saved).prologueSeen);
  await p.reload();
  await tap("Пролог");
  await p.keyboard.press("Escape");
  assert.equal(await read(),saved);
  await start();
  await lesson();
  await p.evaluate(()=>localStorage.setItem("bobruto-v1",JSON.stringify({won:true,level:6,village:{intro:true,x:888,y:312}})));
  await p.reload();
  await tap("В деревню");
  await p.keyboard.press("j");
  await tap("Путь ниндзя");
  const old=await read();
  await tap("Пролог");
  await tap("Закрыть");
  await button("Достижения").waitFor();
  assert.equal(await read(),old);
  assert.deepEqual(errors,[]);
  console.log("12 кадров офлайн, возврат, обучение, повтор из меню и журнала без изменения профиля ✓");
}finally{await browser.close()}
