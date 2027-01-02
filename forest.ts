import { aspect, c, dot, label } from "./art";

// Лес Тысячи Пней: three glades joined by a trail. Combat itself lives in game.ts.
type Point = { x: number; y: number };
export type Loot = { wood: number; resin: number; mushroom: number };
export type Item = Point & { kind: keyof Loot };
export type ForestFoe = Point & {
  type: string;
  hp: number;
  max: number;
  kind: number; // log: 0 asleep, 1 awake. bird: volleys since the last flight
  wait: number;
  warn: number;
  strike: number; // log: time left in the roll. bird: time left in the flight
  hit: number;
  target: Point;
  from: Point;
};
export const noLoot = (): Loot => ({ wood: 0, resin: 0, mushroom: 0 });
export const lootNames: Record<keyof Loot, string> = { wood: "Древесина", resin: "Смола", mushroom: "Гриб" };
export const beasts = {
  log: {
    name: "Бревнобу",
    text: "Бревно, которое забыли после техники подмены. Обиделось. Спит на тропе и катится на обидчика. Уходи вбок. Оставляет древесину.",
  },
  bird: {
    name: "Шишкамару",
    text: "Клёст, которому мешают обедать. Бросает веер из трёх шишек, после двух бросков перелетает на другой пень. Оставляет смолу.",
  },
};
export type Beast = keyof typeof beasts;
export const isBeast = (type: string): type is Beast => type === "log" || type === "bird";

const perches: Point[][] = [
  [],
  [{ x: 900, y: 300 }, { x: 560, y: 285 }, { x: 830, y: 575 }],
  [{ x: 960, y: 300 }, { x: 540, y: 290 }, { x: 790, y: 585 }, { x: 500, y: 590 }],
];
const plan: { foes: [Beast, number, number][]; items: [keyof Loot, number, number][] }[] = [
  { foes: [["log", 760, 400]], items: [["mushroom", 420, 560], ["wood", 560, 300], ["mushroom", 960, 280]] },
  { foes: [["bird", 900, 300], ["log", 690, 480]], items: [["resin", 980, 410], ["wood", 430, 560], ["mushroom", 640, 260]] },
  {
    foes: [["log", 620, 430], ["log", 850, 430], ["bird", 960, 300], ["bird", 500, 590]],
    items: [["resin", 1040, 395], ["mushroom", 740, 270], ["mushroom", 640, 560], ["wood", 380, 300]],
  },
];
// A full walk gives 21, about the same as repeating a village contract.
export const beastXP = 3;
export const gladeCount = plan.length;
export const foeHP: Record<Beast, number> = { log: 130, bird: 75 };
export const gladePlan = (i: number) => plan[i];
export const makeItems = (i: number): Item[] => plan[i].items.map(([kind, x, y]) => ({ kind, x, y }));
export const asleep = (d: ForestFoe) => d.type === "log" && !d.kind;

const span = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const rollRadius = 56, rollTime = 0.55, rollSpeed = 620, flight = 0.6, wakeRange = 150;
const coneAngles = [-0.24, 0, 0.24];
export const cones = (d: ForestFoe) => {
  const a = Math.atan2(d.target.y - d.y, d.target.x - d.x);
  return coneAngles.map((k) => ({ x: Math.cos(a + k), y: Math.sin(a + k) }));
};

// Updates one beast. The game owns movement limits, damage and shots.
export function beastTick(
  d: ForestFoe,
  all: ForestFoe[],
  player: Point,
  glade: number,
  dt: number,
  act: { move: (v: Point, n: number) => void; hurt: (n: number) => void; shoot: (v: Point) => void },
) {
  const near = span(d, player);
  const toward = { x: (player.x - d.x) / (near || 1), y: (player.y - d.y) / (near || 1) };
  if (d.type === "log") {
    if (!d.kind) {
      if (near > wakeRange && d.hp === d.max) return;
      d.kind = 1;
      d.wait = 0;
    }
    if (d.strike > 0) {
      const n = span(d.from, d.target) || 1;
      act.move({ x: (d.target.x - d.from.x) / n, y: (d.target.y - d.from.y) / n }, rollSpeed * dt);
      if (span(d, player) < rollRadius) act.hurt(14);
      return;
    }
    if (d.warn > 0) {
      d.warn -= dt;
      if (d.warn <= 0) {
        d.strike = rollTime;
        d.wait = 1.2;
      }
      return;
    }
    d.wait -= dt;
    if (near > 90) act.move(toward, 62 * dt);
    if (d.wait <= 0) {
      d.target = { ...player };
      d.from = { x: d.x, y: d.y };
      d.warn = 0.75;
    }
    return;
  }
  if (d.strike > 0) {
    const t = 1 - d.strike / flight;
    d.x = d.from.x + (d.target.x - d.from.x) * t;
    d.y = d.from.y + (d.target.y - d.from.y) * t;
    if (d.strike <= dt) Object.assign(d, { x: d.target.x, y: d.target.y });
    return;
  }
  if (d.warn > 0) {
    d.warn -= dt;
    if (d.warn > 0) return;
    for (const v of cones(d)) act.shoot(v);
    d.kind++;
    d.wait = 1.5;
    return;
  }
  d.wait -= dt;
  if (d.wait > 0) return;
  if (d.kind >= 2) {
    d.kind = 0;
    d.wait = 1;
    const claimed = (p: Point) =>
      all.some((o) => o !== d && o.type === "bird" && (span(o, p) < 40 || (o.strike > 0 && span(o.target, p) < 40)));
    const free = perches[glade].filter((p) => span(p, d) > 40 && !claimed(p));
    if (free.length) {
      d.target = { ...free[Math.floor(Math.random() * free.length)] };
      d.from = { x: d.x, y: d.y };
      d.strike = flight;
      return;
    }
  }
  d.target = { ...player };
  d.warn = 0.8;
}

// The three backdrops share the same world coordinates and trail exits.
const images = ["bridge", "falls", "cedar", "atlas"].map(name => {
  const image = new Image();
  image.src = "./forest/" + name + ".webp";
  return image;
});
export const forestReady = Promise.all(images.map(image => image.decode()));
const atlas = images[3];
const frames = {
  wood: [4, 90, 399, 260],
  angry: [406, 90, 421, 260],
  stump: [832, 52, 422, 301],
  bird: [12, 449, 395, 362],
  flying: [422, 423, 414, 370],
  cone: [868, 426, 378, 372],
  mushroom: [2, 835, 413, 391],
  resin: [490, 840, 272, 387],
  sign: [834, 829, 420, 399],
};
function sprite(id: keyof typeof frames, width: number, height: number) {
  const [x,y,w,h] = frames[id];
  c.drawImage(atlas,x,y,w,h,-width/2,-height,width,height);
}
function place(x: number, y: number, side = 1) {
  c.save();
  c.translate(x,y);
  c.scale(side * Math.min(1,aspect), 1 / Math.max(1,aspect));
}
const shadow = (width: number) => dot(0,0,width,width*.21,"#42291c55");
const ink = "#361e1a";

export function log(x: number, y: number, face: "" | "sleep" | "angry", spin: number, t: number) {
  place(x,y);
  shadow(54);
  if (face === "angry") {
    const bounce = spin ? Math.abs(Math.sin(spin * 19)) * 12 : Math.abs(Math.sin(t * 9)) * 5;
    c.translate(0,-bounce-28);
    c.rotate(spin ? -2*Math.PI*spin/rollTime : 0);
    c.translate(0,28);
    sprite("angry",104,58);
  } else {
    sprite("wood",102,55);
    if (face === "sleep" && (t + x * .01) % 3.4 < .28) {
      for (const eye of [-19,4]) {
        dot(eye,-23,7,5,"#fff6d8",2);
        dot(eye,-23,2,4,ink);
      }
    }
  }
  c.restore();
}

export function drawCone(p: Point) {
  place(p.x,p.y-25);
  c.rotate(p.x*.04);
  c.translate(0,19);
  sprite("cone",39,38);
  c.restore();
}

function birdLift(d: ForestFoe) {
  return d.strike > 0 ? 55 * Math.sin(Math.PI * d.strike / flight) : 0;
}

export function beastBarY(d: ForestFoe) {
  if (d.type === "bird") return d.y - 150 - birdLift(d);
  return d.y - (d.strike > 0 ? 112 : 84);
}

function bird(d: ForestFoe, side: number, t: number) {
  const flying = d.strike > 0;
  place(d.x,d.y,side);
  c.translate(0,-48-birdLift(d));
  if (d.warn > 0) c.rotate(-.15);
  const flap = flying && Math.sin(t*34)>0;
  sprite(flap ? "flying" : "bird",flap ? 99 : 91,flap ? 88 : 80 + Math.sin(t*5)*2);
  if (d.warn > 0) {
    c.translate(37,-9);
    sprite("cone",32,32);
  }
  c.restore();
}

function sign(x: number, text: string, sway = 0) {
  place(x,320);
  shadow(34);
  c.rotate(sway);
  sprite("sign",180,108);
  c.shadowColor = "#fff3bf";
  c.shadowBlur = 4;
  label(text,0,-63,26,ink);
  c.restore();
}

// Remap the painted edges of each road to the same 410 ± 95 gate.
// In the tracking exam keep the field grassy behind the three forked trails.
const roads = [[389,519],[379,465],[366,481]];
// Cache only the current field. The exam blends grass from the two banks
// so the normal east-west track cannot suggest a fourth route.
const field = document.createElement("canvas");
field.width = 1280;
field.height = 720;
let painted = -1;
function landscape(i: number, exam: boolean) {
  const key = i + (exam ? gladeCount : 0);
  if (key !== painted) {
    const ctx = field.getContext("2d")!;
    const [top,bottom] = roads[i];
    const strip = (a:number,b:number,y:number,end:number) =>
      ctx.drawImage(images[i],0,a,1280,b-a,0,y,1280,end-y);
    ctx.save();
    if (i === 0) {
      // Keep the bridge clear of the player's gauges.
      ctx.translate(1280,0);
      ctx.scale(-1,1);
    }
    if (exam) {
      ctx.clearRect(0,0,1280,720);
      strip(0,top-16,0,445);
      const fade = ctx.createLinearGradient(0,370,0,445);
      fade.addColorStop(0,"white");
      fade.addColorStop(1,"transparent");
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = fade;
      ctx.fillRect(0,0,1280,445);
      ctx.globalCompositeOperation = "destination-over";
      strip(bottom+16,720,370,720);
    } else {
      strip(0,200,0,200);
      strip(200,top,200,315);
      strip(top,bottom,315,505);
      strip(bottom,720,505,720);
    }
    ctx.restore();
    painted = key;
  }
  c.drawImage(field,0,0);
}

// A few windblown maple leaves. Their positions follow simulation time, including pause.
const maple = new Path2D("M0 7 L-2 3 -10 1 -7 -1 -9 -6 -3 -4 0 -11 3 -4 9 -6 7 -1 10 1 2 3 Z");
function breeze(glade: number,t: number) {
  for(let k=0;k<9;k++) {
    const age = (t*(.09+.012*(k%3)) + k*.37) % 1;
    const x = ((k*317+glade*163+age*187)%1380)-50+Math.sin(age*15+k)*25;
    c.save();
    c.translate(x,age*725);
    c.globalAlpha = .88*Math.min(1,(1-age)*6);
    c.rotate(age*8+k);
    c.scale(.72, .76*Math.cos(age*17+k));
    c.fillStyle = k%2 ? "#c93618" : "#ed861b";
    c.fill(maple);
    c.restore();
  }
}

export function drawForest(glade: number, items: Item[], clear: boolean, t: number, exam = false) {
  landscape(glade,exam);
  if (exam) return;
  breeze(glade,t);
  for (const p of perches[glade]) {
    place(p.x,p.y);
    shadow(48);
    sprite("stump",106,61);
    c.restore();
  }
  for (const { kind, x, y } of items) {
    if (kind === "wood") log(x,y,"",0,t);
    else {
      place(x,y);
      shadow(26);
      if (kind === "resin") {
        c.shadowBlur = 5;
        c.shadowColor = "#451b0e";
      }
      sprite(kind,kind === "resin" ? 41 : 55,54);
      c.restore();
    }
    place(x+25,y-53+Math.sin(t*4+x)*3);
    c.textBaseline = "middle";
    c.strokeStyle = "#814221";
    c.lineWidth = 4;
    c.font = "bold 25px Arial";
    c.textAlign = "center";
    c.strokeText("✦",0,0);
    c.fillStyle = "#fff6a9";
    c.fillText("✦",0,0);
    c.restore();
  }
  sign(124, glade ? "← Назад" : "← Деревня");
  if (clear && glade < gladeCount-1) sign(1156,"Дальше →",.04*Math.sin(t*4));
}

export function drawBeast(d: ForestFoe, player: Point, t: number) {
  if (d.hit > 0) c.filter = "brightness(1.6)";
  if (d.type === "log") log(d.x,d.y,d.kind ? "angry" : "sleep",Math.max(0,d.strike),t);
  else bird(d,(d.strike > 0 ? d.target.x : player.x) < d.x ? -1 : 1,t);
  if (d.hit > 0) c.filter = "none";
}

export function drawWarning(d: ForestFoe) {
  if (d.warn <= 0) return;
  c.save();
  c.lineCap = "round";
  const rolling = d.type === "log";
  const n = span(d.from,d.target) || 1;
  const rays = rolling ? [{x:(d.target.x-d.from.x)/n,y:(d.target.y-d.from.y)/n}] : cones(d);
  for (const v of rays) {
    const far = rolling ? rollTime*rollSpeed : 420;
    const width = rolling ? rollRadius*2 : 9;
    c.beginPath();
    c.moveTo(d.x,d.y);
    c.lineTo(d.x+v.x*far,d.y+v.y*far);
    c.strokeStyle = rolling ? "#dc103c72" : "#9b1032df";
    c.lineWidth = width;
    c.stroke();
    c.setLineDash([16,10]);
    c.strokeStyle = rolling ? "#8f0a24" : "#fff2be";
    c.lineWidth = rolling ? 5 : 3;
    c.stroke();
    c.setLineDash([]);
  }
  c.restore();
}
