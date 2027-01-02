import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";

// Introspection is injected into this browser only. Production exposes no hooks.
const server=await createServer({server:{host:"127.0.0.1",port:5197,hmr:false},logLevel:"error"});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROME || "/usr/bin/google-chrome"});
try {
  const page=await browser.newPage({serviceWorkers:"block"});
  await page.route("**/game.ts*",async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+`
      window.checkForest=()=>{
        const counts=()=>glades.map(g=>g.foes.length);
        const runs=[];
        for(const stop of [1,2,0]) {
          start(forestStage);
          runs.push(counts());
          if (forestTarget({x:1,y:0}) === enemies[0]) throw Error("sleeping log targeted");
          enemies=[];
          enterGlade(1,250);
          enterGlade(0,250);
          if(enemies.length) throw Error("respawn");
          enterGlade(stop,250);
          visit();
        }
        start(forestStage);
        Object.assign(player,glades[0].items.find(item=>item.kind==="wood"));
        exploreForest({x:0,y:0});
        inv=0;
        hurt(1000);
        return runs;
      };
    `});
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator("#screen button").first().waitFor();
  const result=await page.evaluate(async()=>{
    const {missions,newProgress,reward}=await import("/missions.ts");
    const player={...newProgress(),level:6,won:true,village:{xp:0,ramen:0}};
    let text="";
    const progress=missions(player,()=>{},(_,body)=>{
      text=body;
      document.querySelector("#screen").innerHTML="<section></section>";
    });
    const results=[];
    for(const replay of [false,true]) {
      for(const id of [5,6,7,8,0,1,2,3,4]) {
        player.active=id;
        const before=player.village.xp;
        progress.finish(id);
        const {xp}=reward(id,replay);
        results.push([xp,player.village.xp-before,text.includes("+"+xp+" опыта")]);
        if(!replay && id===8 && (!text.includes("360") || player.level!==11)) throw Error(text);
      }
    }
    return {results,player,runs:window.checkForest()};
  });
  assert.deepEqual(result.results,[90,110,150,190,125,140,125,80,70,...Array(9).fill(20)].map(n=>[n,n,true]));
  assert.equal(result.player.village.ramen,2);
  assert.equal(result.player.done.length,9);
  assert.equal(result.player.level,15);
  assert.deepEqual(result.runs,Array(3).fill([1,2,4]));
  const saved=await page.evaluate(()=>navigator.locks.request("bobruto-v1",()=>JSON.parse(localStorage["bobruto-v1"])));
  assert.equal(saved.loot.wood,1);
  console.log("Спящий Бревнобу вне автоприцела, древесина после поражения ✓");
  console.log("9 выплат, 9 повторов, остаток 360, три входа в лес и возврат на поляну ✓");
} finally {
  await browser.close();
  await server.close();
}
