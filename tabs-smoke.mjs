import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url=process.argv[2] || "http://127.0.0.1:4180/";
const browser=await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
const click=(p,name)=>p.getByRole("button",{name}).click();
const see=(p,text)=>p.waitForFunction(t=>document.querySelector("main").ariaLabel?.includes(t),text);
try {
  for(const first of ["дуэль","деревня"]) {
    const ctx=await browser.newContext({serviceWorkers:"block"});
    const old=await ctx.newPage();
    await old.goto(url);
    await old.locator("article").waitFor();
    await old.evaluate(()=>localStorage.setItem("bobruto-v1",JSON.stringify({
      won:true,level:15,village:{intro:true,x:888,y:312,xp:930},done:[0,1,2,5,6,7,8],
      boosts:9,str:6,hp:5,awake:true,tail:true,examStep:5,examFirst:1,skills:[0,1,2,3,4,5],katana:true
    })));
    await old.reload();
    await click(old,"В деревню");
    await see(old,"Скрытая Плотина");
    const duel=await ctx.newPage();
    await duel.goto(url);
    await click(duel,"В деревню");
    await see(duel,"Скрытая Плотина");
    await duel.keyboard.press("j");
    for(const name of ["Экзамен на тюнина","Продолжить экзамен","Бой с Ивао"]) await click(duel,name);
    for(const k of "kjqr") await duel.keyboard.down(k);
    await see(duel,"Проба");
    await duel.keyboard.press("e");
    await see(duel,"Встань в круг");
    await duel.keyboard.press("e");
    for(const k of "kjqr") {
      await duel.keyboard.up(k);
      await duel.keyboard.down(k);
    }
    await duel.getByText("Глава 1 завершена",{exact:true}).waitFor();
    await old.getByRole("button",{name:"Загрузить профиль"}).waitFor();
    const [closed,other]=first==="деревня"?[old,duel]:[duel,old];
    await closed.close();
    await other.reload();
    await other.getByText("Глава 1 завершена",{exact:false}).waitFor();
    const data=await other.evaluate(()=>JSON.parse(localStorage["bobruto-v1"]));
    assert.deepEqual([data.chunin,data.level,data.examStep,data.examFirst,data.boosts,data.village.xp],[true,16,0,0,9,930]);
    await ctx.close();
    console.log("Тюнин после перезагрузки, первой закрыта вкладка",first);
  }
} finally { await browser.close(); }
