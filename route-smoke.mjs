import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

const server = await createServer({server:{host:"127.0.0.1", port:5212, hmr:false}, logLevel:"error"});
await server.listen();
const browser = await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
try {
  const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,serviceWorkers:"block"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const tap = name => page.getByRole("button",{name,exact:true}).tap();
  const shot = async name => {
    if(process.env.UI_SHOTS) await page.screenshot({path:"/tmp/route-"+name+".jpg"});
  };
  // Advance only the combat clock. All damage, movement and rewards use the game rules.
  await page.route("**/game.ts*", async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text())+`
      window.playRound=()=>{
        for(let i=0;i<6000 && stage>=0 && !screen.childElementCount;i++) {
          keys.clear();
          const t=enemies.slice().sort((a,b)=>dist(player,a)-dist(player,b))[0];
          if(stage===2) {
            if(dashWindow()) keys.add("Space");
          } else {
            for(const k of stage===6?"Q":"JKQR")keys.add("Key"+k);
            if(t && dist(player,t)>65) {
              if(Math.abs(t.x-player.x)>8) keys.add(t.x>player.x?"KeyD":"KeyA");
              if(Math.abs(t.y-player.y)>8) keys.add(t.y>player.y?"KeyS":"KeyW");
            }
          }
          tick(.04);
        }
        keys.clear();
        return [stage,pack,hp,screen.innerText];
      };
      window.fanTest=()=>{
        data.skills=[2,3];
        data.done=[0];
        start(3);
        const losses=[];
        for(const group of [false,true]){
          enemies=(group?[-49,0,49]:[0]).map(dy=>new Doll(player.x+(group?200:50),player.y+dy,"dummy",100));
          cooldown.fill(0);
          keys.add("KeyK");
          tick(.01);
          keys.clear();
          for(let i=0;i<35;i++) tick(.01);
          losses.push(enemies.map(e=>100-e.hp));
        }
        return losses;
      };
    `});
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByRole("button",{name:/Начать обучение/}).tap();
  await tap("Пропустить");
  const play = () => page.evaluate(()=>window.playRound());
  const first = await play();
  assert.equal(first[0],-2,JSON.stringify(first));
  await tap("Показать карту");
  await shot("map");
  await tap("★ Полигон");
  const arrive = () => page.waitForFunction(()=>document.querySelector("main").ariaLabel?.endsWith(" · Полигон"),null,{timeout:45000});
  await arrive();
  await page.evaluate(() => navigator.locks.request("bobruto-v1", () => {
    const {x,y} = JSON.parse(localStorage["bobruto-v1"]).village;
    if (Math.hypot(x-1084,y-704) >= 58) throw Error("Gate position not saved");
  }));
  await shot("gate");
  await page.reload();
  await tap("К полигону");
  await tap("Сам найду!");
  await arrive();
  await page.keyboard.press("e");
  await tap("Начать экзамен");
  await page.waitForFunction(()=>document.querySelector("main").ariaLabel?.includes("Волна 1"));
  await shot("arena");
  for(let i=0;i<15;i++){
    const state=await play();
    console.log(state);
    if(state[3].includes("Ты генин")) break;
    assert.match(state[3],/Уровень|Зверь|Повторить|Реванш/);
    await page.locator("#screen button").first().tap();
  }
  await page.getByText(/Ты генин/).waitFor();
  await shot("win");
  await tap("Путь ниндзя");
  await page.getByText(/Повязка получена/).waitFor();
  await shot("path");
  await tap("В деревню");
  await tap("Сам найду!");
  await page.reload();
  await tap("Повторить выпускной экзамен");
  assert.deepEqual(await page.evaluate(()=>window.fanTest()),[[24],[24,24,24]]);
  assert.deepEqual(errors,[]);
  console.log("Выпуск, возврат на маршрут и веер ✓");
} finally { await browser.close(); await server.close(); }
