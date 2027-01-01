import { box, c, dot, label, use } from "./art";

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
const rollTime = 0.55, rollSpeed = 620, flight = 0.6, wakeRange = 150;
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
      if (span(d, player) < 56) act.hurt(14);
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

const ink = "#362431";
function shape(color: string, line: number, draw: () => void) {
  c.beginPath();
  draw();
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = ink;
    c.lineJoin = "round";
    c.stroke();
  }
}
function line(x: number, y: number, u: number, v: number, w: number, color: string) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineCap = "round";
  c.stroke();
}
function stump(x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  dot(4, 0, 50, 12, "#1b2c1c66");
  shape("#8a512c", 3, () => {
    c.moveTo(-28, -48);
    c.quadraticCurveTo(-27, -14, -46, 2);
    c.quadraticCurveTo(-20, -2, -12, 7);
    c.quadraticCurveTo(4, -2, 16, 7);
    c.quadraticCurveTo(24, -3, 46, 1);
    c.quadraticCurveTo(28, -14, 28, -48);
  });
  line(-13, -32, -16, -10, 3, "#5f3420");
  line(8, -30, 9, -8, 3, "#5f3420");
  line(18, -33, 22, -15, 2, "#b8753f");
  dot(0, -48, 28, 11, "#eebd76", 3);
  for (const k of [0.66, 0.34]) {
    c.beginPath();
    c.ellipse(0, -48, 28 * k, 11 * k, 0, 0, 7);
    c.lineWidth = 2;
    c.strokeStyle = "#b8753f";
    c.stroke();
  }
  dot(-25, -16, 12, 6, "#6fa83c", 2);
  c.restore();
}
function tree(x: number, y: number, s: number, hue: string, light: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  shape("#6d4028", 4, () => {
    c.moveTo(-19, 0);
    c.lineTo(-13, -130);
    c.lineTo(13, -130);
    c.lineTo(21, 0);
  });
  line(-3, -20, -4, -75, 4, "#975d36");
  for (const [a, b, r] of [[-48, -128, 44], [48, -130, 45], [0, -112, 42], [-27, -174, 45], [30, -178, 43], [0, -212, 37]])
    dot(a, b, r, r * 0.86, hue, 4);
  for (const [a, b, r] of [[-48, -128, 40], [48, -130, 41], [0, -115, 40], [-27, -172, 42], [30, -175, 40]])
    dot(a, b, r, r * 0.84, hue);
  for (const [a, b] of [[-56, -142], [38, -147], [-34, -190], [22, -197], [-3, -222], [-8, -140]])
    dot(a, b, 19, 11, light);
  c.restore();
}

const grounds: HTMLCanvasElement[] = [];
function ground(i: number) {
  if (grounds[i]) return grounds[i];
  const image = document.createElement("canvas");
  image.width = 1280;
  image.height = 720;
  const previous = c;
  use(image.getContext("2d")!);
  let seed = 41 + i * 97;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = c.createLinearGradient(0, 120, 0, 720);
  g.addColorStop(0, "#5d8f3c");
  g.addColorStop(1, "#87b34c");
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 720);
  const last = i === gladeCount - 1;
  // The trail shows where the exits are.
  for (const [w, color] of [[150, "#a97a42"], [134, "#dcae69"]] as const) {
    c.beginPath();
    c.moveTo(-90, 410);
    c.bezierCurveTo(300, 330, 480, 500, 690, 430);
    if (last) c.lineTo(900, 410);
    else c.bezierCurveTo(900, 360, 1040, 430, 1370, 400);
    c.lineWidth = w;
    c.lineCap = "round";
    c.strokeStyle = color;
    c.stroke();
  }
  for (let k = 0; k < 130; k++) {
    const x = rnd() * 1280, y = 215 + rnd() * 500;
    if (Math.abs(y - 410) < 100) dot(x, y, 4 + rnd() * 5, 2, "#bd8b4c88");
    else for (const a of [-5, 0, 5]) line(x + a, y, x + a * 2, y - 9 - rnd() * 6, 2.5, k % 3 ? "#4c7d32" : "#b4d267");
  }
  for (let k = 0; k < 26; k++) {
    c.save();
    c.translate(rnd() * 1280, 230 + rnd() * 470);
    c.rotate(rnd() * 6);
    dot(0, 0, 8, 4, k % 2 ? "#e8752b" : "#c93f2b", 1);
    c.restore();
  }
  const leaves = [["#3e7f3a", "#69a947"], ["#d8482c", "#f5813d"], ["#5c9438", "#a1c64c"], ["#dd8b28", "#f9c04b"]];
  box(-10, -10, 1300, 130, "#2c5632", 0);
  for (let k = 0; k < 13; k++) {
    const [a, b] = leaves[Math.floor(rnd() * 4)];
    tree(k * 108 - 10 + rnd() * 30, 150 + rnd() * 34, 0.85 + rnd() * 0.25, a, b);
  }
  for (let k = 0; k < 9; k++) stump(95 + k * 138 + rnd() * 40, 192 + rnd() * 16, 0.55 + rnd() * 0.25);
  for (const x of [20, 1265]) {
    const [a, b] = leaves[Math.floor(rnd() * 4)];
    if (x < 100 || !last) tree(x, 330, 0.95, a, b);
  }
  if (last)
    for (const [x, y] of [[1190, 330], [1225, 395], [1180, 455], [1240, 510]]) stump(x, y, 1.15);
  use(previous);
  return (grounds[i] = image);
}

export function log(x: number, y: number, face: "" | "sleep" | "angry", spin: number, t: number) {
  c.save();
  c.translate(x, y);
  dot(0, 0, 56, 11, "#1b2c1c66");
  c.translate(0, face === "angry" && !spin ? -Math.abs(Math.sin(t * 9)) * 7 : 0);
  box(-50, -42, 96, 42, "#9a5b31", 19, 3.5);
  for (let k = 0; k < 3; k++) {
    const y = -36 + ((k * 13 + spin * 90) % 34);
    line(-36, y, 20, y, 3, k % 2 ? "#6d3d24" : "#c98649");
  }
  dot(38, -21, 14, 20, "#efc07b", 3.5);
  c.beginPath();
  c.ellipse(38, -21, 7, 11, 0, 0, 7);
  c.lineWidth = 2;
  c.strokeStyle = "#b8753f";
  c.stroke();
  dot(-28, -42, 13, 5, "#6fa83c", 2);
  // A sleeping log peeks now and then. That is the only hint before the ambush.
  if (face === "sleep" && (t + x * 0.01) % 3.4 < 0.28) {
    dot(-14, -24, 5, 4, "#fff6d8", 2);
    dot(8, -24, 5, 4, "#fff6d8", 2);
  }
  if (face === "angry") {
    for (const s of [-1, 1]) {
      dot(-4 + s * 13, -25, 9, 9, "#fff6d8", 2.5);
      dot(-3 + s * 13, -23, 3.5, 4.5, ink);
      line(-4 + s * 22, -39, -4 + s * 6, -33, 5, ink);
    }
    shape("#762531", 2, () => c.ellipse(-4, -9, 11, 5, 0, 0, 7));
    box(-48, -49, 88, 9, "#152b46", 3, 2);
    box(-16, -51, 24, 12, "#d7e5df", 3, 2);
  }
  c.restore();
}
function cone(x: number, y: number, a: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  dot(0, 0, 15, 10, "#9c5a2c", 2.5);
  for (const k of [-7, 0, 7]) line(k, -6, k + 4, 6, 2.5, "#e2a45a");
  c.restore();
}
export const drawCone = (p: Point) => cone(p.x, p.y - 25, p.x * 0.04);

function bird(d: ForestFoe, side: number, t: number) {
  const flying = d.strike > 0;
  const lift = flying ? 55 * Math.sin(Math.PI * Math.min(1, d.strike / flight)) : 0;
  c.save();
  c.translate(d.x, d.y - 52 - lift + Math.sin(t * 5 + d.max) * 2);
  c.scale(side, 1);
  if (d.warn > 0) c.rotate(-0.22);
  shape("#8e2f2a", 3, () => {
    c.moveTo(-18, -20);
    c.lineTo(-58, -8);
    c.lineTo(-50, 4);
    c.lineTo(-14, -6);
  });
  line(-5, -4, -7, 4, 4, "#e9a13d");
  line(7, -4, 6, 4, 4, "#e9a13d");
  dot(0, -25, 27, 24, "#d9512f", 3.5);
  dot(6, -18, 16, 14, "#f6a35a");
  const flap = flying ? Math.sin(t * 38) * 24 : 0;
  shape("#7a3430", 3, () => {
    c.moveTo(4, -32);
    c.quadraticCurveTo(-18, -40 - flap, -38, -18 - flap * 1.4);
    c.quadraticCurveTo(-14, -6, 4, -32);
  });
  dot(13, -52, 21, 19, "#e25f36", 3.5);
  // The crossed bill is what gives a crossbill its name.
  shape("#f0b64a", 2.5, () => {
    c.moveTo(30, -57);
    c.quadraticCurveTo(52, -56, 49, -40);
    c.quadraticCurveTo(42, -47, 30, -47);
  });
  shape("#cf8b2f", 2.5, () => {
    c.moveTo(29, -50);
    c.quadraticCurveTo(42, -46, 52, -56);
    c.quadraticCurveTo(46, -38, 28, -42);
  });
  dot(19, -55, 6.5, 7, "#fff6d8", 2);
  dot(21, -54, 2.8, 3.5, ink);
  line(10, -66, 26, -61, 5, ink);
  box(-7, -69, 38, 7, "#152b46", 3, 2);
  line(-7, -66, -25, -74, 5, "#152b46");
  if (d.warn > 0) cone(34, -18, 0.4);
  c.restore();
}

export function drawForest(glade: number, items: Item[], clear: boolean, t: number, exam = false) {
  c.drawImage(ground(glade), 0, 0);
  for (const p of perches[glade]) stump(p.x, p.y, 1);
  for (const { kind, x, y } of items) {
    if (kind === "wood") log(x, y, "", 0, t);
    else if (kind === "resin") {
      dot(x, y, 24, 7, "#1b2c1c55");
      shape("#f5a623", 3, () => {
        c.moveTo(x, y - 46);
        c.bezierCurveTo(x + 8, y - 28, x + 22, y - 20, x + 17, y - 7);
        c.bezierCurveTo(x + 10, y + 6, x - 10, y + 6, x - 17, y - 7);
        c.bezierCurveTo(x - 22, y - 20, x - 8, y - 28, x, y - 46);
      });
      dot(x - 6, y - 15, 4, 7, "#fff0b0");
    } else {
      dot(x, y, 24, 7, "#1b2c1c55");
      box(x - 8, y - 24, 16, 25, "#fff0d2", 7, 3);
      shape("#c8402f", 3, () => {
        c.moveTo(x - 26, y - 20);
        c.quadraticCurveTo(x - 22, y - 48, x, y - 48);
        c.quadraticCurveTo(x + 22, y - 48, x + 26, y - 20);
      });
      for (const [a, b] of [[-11, -29], [3, -38], [13, -28]]) dot(x + a, y + b, 4, 3.5, "#fff0d2");
    }
    dot(x + 20, y - 46 + Math.sin(t * 4 + x) * 3, 4, 4, "#fffbd2");
  }
  const sway = Math.sin(t * 5) * 6;
  if (!exam) sign(118, 330, glade ? "← Назад" : "← Деревня", 0);
  if (clear && glade < gladeCount - 1) sign(1165, 330, "Дальше →", sway);
}
function sign(x: number, y: number, text: string, shift: number) {
  box(x - 6, y - 60, 12, 62, "#7b482a", 2, 3);
  box(x - 74 + shift, y - 84, 148, 38, "#e9b56b", 6, 3);
  label(text, x + shift, y - 64, 21, ink);
}
export function drawBeast(d: ForestFoe, player: Point, t: number) {
  const fade = d.hit > 0;
  if (fade) c.filter = "brightness(1.6)";
  if (d.type === "log") log(d.x, d.y, d.kind ? "angry" : "sleep", Math.max(0, d.strike), t);
  else bird(d, (d.strike > 0 ? d.target.x : player.x) < d.x ? -1 : 1, t);
  if (fade) c.filter = "none";
}
export function drawWarning(d: ForestFoe) {
  if (d.warn <= 0) return;
  c.save();
  c.lineCap = "round";
  const rays = d.type === "bird" ? cones(d) : [];
  const n = span(d.from, d.target) || 1;
  if (d.type === "log") rays.push({ x: (d.target.x - d.from.x) / n, y: (d.target.y - d.from.y) / n });
  for (const v of rays) {
    const far = d.type === "log" ? rollTime * rollSpeed : 420;
    line(d.x, d.y, d.x + v.x * far, d.y + v.y * far, d.type === "log" ? 92 : 12, d.type === "log" ? "#f11b3055" : "#e9232888");
  }
  c.restore();
}
