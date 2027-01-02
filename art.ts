export const ground = document.createElement("canvas");
ground.width = 1280;
ground.height = 720;
export let c = ground.getContext("2d")!;
export function use(ctx: CanvasRenderingContext2D) {
  c = ctx;
}
const ink = "#362431";
export function box(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 5,
  line = 0,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  fill(color, line);
}
function fill(color: string, line: number) {
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = ink;
    c.stroke();
  }
}
export function dot(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  line = 0,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 7);
  fill(color, line);
}
export function label(
  s: string,
  x: number,
  y: number,
  size = 22,
  color = "#fff9de",
) {
  c.fillStyle = color;
  c.font = "900 " + size + "px Arial";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y);
}
const combat = new Image(),
  atlas = new Image(),
  arena = new Image();
export const ready = Promise.all(
  [atlas, arena, combat].map((image, i) => {
    image.src = ["./actors.png", "./arena.png", "./combat.png"][i];
    return image.decode();
  }),
).then(() => ground.getContext("2d")!.drawImage(arena, 0, 0, 1280, 720));
// Bounds and foot anchors in the original sprite sheet.
const frames = [
  [32, 64, 350, 312, 217, 370],
  [442, 65, 363, 292, 614, 347],
  [850, 66, 388, 310, 1044, 364],
  [24, 445, 350, 345, 204, 779],
  [422, 473, 408, 308, 575, 769],
  [832, 484, 420, 310, 971, 777],
  [80, 873, 281, 342, 216, 1202],
  [478, 873, 283, 342, 616, 1202],
  [836, 820, 414, 392, 1039, 1202],
];
function sprite(i: number, s: number) {
  const [x, y, w, h, ax, ay] = frames[i];
  c.drawImage(atlas, x, y, w, h, (x - ax) * s, (y - ay) * s, w * s, h * s);
}
// The arena fills the viewport. Keep sprite proportions independent of its aspect ratio.
export let aspect = 1;
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (width && height) aspect = (height * 1280) / (width * 720);
}).observe(document.querySelector("main")!);

// Torso outlines follow the shirt between the muzzle, sleeves and rope belt.
// The last six are the turn atlas. Anchors set the seam and belt angle.
const vestFrames = ([
  ["M-11 -59 Q-6 -59 3 -49 L6 -48 L8 -55 L10 -55 L11 -39 Q4 -38 -4 -39 Q-3 -45 -9 -46 Q-3 -53 -11 -59Z", 5, -39, 0],
  ["M4 -57 L12 -52 L15 -50 Q12 -42 7 -36 L-8 -42 L-4 -47 Q3 -45 4 -57Z", 4, -38, .38],
  ["M-1 -58 Q5 -61 17 -54 Q9 -50 10 -40 L-13 -46 Q-6 -50 -1 -58Z", 6, -42, .28],
  ["M-7 -59 L1 -47 L5 -47 L10 -53 L13 -53 L13 -36 L-13 -39 L-13 -44 Q-4 -49 -7 -59Z", 4, -37, .13],
  ["M-10 -54 Q-6 -51 0 -54 L8 -53 Q-2 -46 10 -39 L13 -39 L13 -35 L-11 -39Z", 7, -36, .19],
  ["M-10 -45 Q-4 -50 -4 -61 L4 -61 L8 -60 Q1 -48 12 -47 L10 -41Z", 5, -42, .19],
  ["M0 -53 L8 -48 L11 -44 L16 -43 L21 -43 L16 -31 L-10 -39 Q-1 -47 0 -53Z", 13, -33, .31],
  ["M-11 -45 Q-5 -53 -4 -59 Q6 -65 17 -58 Q7 -51 16 -40 Q4 -43 -11 -41Z", 1, -42, 0],
  ["M-16 -58 L0 -61 Q4 -47 9 -42 L-15 -36 L-16 -40 Q-6 -44 -16 -58Z", -10, -38, -.25],
  ["M-5 -40 Q1 -43 6 -51 L11 -43 Q12 -35 -5 -31 Q-3 -37 -5 -40Z", -2, -32, -.44],
  ["M-7 -55 L-1 -44 L2 -44 L11 -54 L13 -52 L9 -42 L-16 -40 L-16 -44 Q-8 -44 -7 -55Z", 1, -42, -.09],
  ["M5 -51 L11 -46 L15 -41 L22 -40 L19 -30 Q8 -31 -4 -40 L1 -44 Q5 -46 5 -51Z", 13, -32, .42],
] as const).map(([outline, x, y, angle]) => ({ path: new Path2D(outline), x, y, angle }));

function drawVest(frame: number, commander: boolean) {
  const { path, x, y, angle } = vestFrames[frame];
  c.save();
  c.shadowBlur = 0;
  c.lineJoin = "round";
  c.lineWidth = 1.65;
  c.strokeStyle = ink;
  c.stroke(path);
  c.clip(path);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const wood = c.createLinearGradient(0, -17, 0, 0);
  wood.addColorStop(0, "#ae783d");
  wood.addColorStop(.6, "#906031");
  wood.addColorStop(1, "#633623");
  c.fillStyle = wood;
  c.fillRect(-40, -32, 80, 40);
  // Short grain lines, binding and the metal catches on the front.
  box(-16, -9, 9, .8, "#65351b77");
  box(-11, -12, 8, .7, "#ffcd8666");
  box(-30, -5, 60, 4, "#747533", 0, .85);
  if (frame !== 7) {
    box(-2, -26, 4, 29, "#686729", 0, .85);
    for (const h of [-4, -10]) dot(0, h, 1.45, 1.45, "#e4eee1", .75);
  }
  if (commander) {
    // The sleeve hides the badge during a swing. On the back it sits centrally.
    const badgeX = frame === 7 ? 0 : frame === 4 ? -12 : -7;
    box(badgeX - 3.5, -12, 7, 7, "#13394a", 2, .8);
    label("◆", badgeX, -8, 5, "#ffdb72");
  }
  c.restore();
  c.strokeStyle = "#f6d182";
  c.lineWidth = 1.9;
  c.stroke(path);
  c.restore();
}

export function hero(
  x: number,
  y: number,
  scale: number,
  step: number,
  attack: number,
  genin: boolean,
  power: boolean,
  throwing = false,
  turn = 0,
  clock = 0,
  katana = false,
  commander = false,
  vest = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale * Math.min(aspect, 1), Math.abs(scale) / Math.max(aspect, 1));
  dot(0, -2, 47, 10, "#48233566");
  const i =
    attack > 0.68
      ? 3
      : attack > 0.22
        ? 4
        : throwing
          ? 5
          : step === 0
            ? 0
            : step > 0
              ? 1
              : 2;
  if (power) {
    beastTail(clock, turn);
    c.shadowColor = "#ff3400";
    c.shadowBlur = 28;
    dot(-14, -42, 54, 51, "#ff440077");
  }
  c.translate(0, -Math.sin(performance.now() / 190) * 1.3);
  if (turn > 0) {
    const frame = Math.min(5, Math.floor(turn * 6));
    pose(frame, 0.36);
    if (vest) drawVest(frame + 6, commander);
    if (genin) {
      const [x, y, a] = [
        [24, -71, 0.32],
        [10, -80, 0.2],
        [-16, -78, -0.22],
        [-19, -71, -0.42],
        [0, -78, 0],
        [24, -70, 0.3],
      ][frame];
      c.translate(x, y);
      c.rotate(a);
      box(-21, -4, 43, 8, "#132234", 2, 1);
      if (frame !== 1)
        box(
          frame === 4 ? -8 : frame === 2 || frame === 3 ? -21 : 6,
          -4,
          16,
          8,
          "#dfebee",
          2,
          1,
        );
    }
    c.restore();
    return;
  }
  sprite(i, 0.326);
  if (vest) drawVest(i, commander);
  else if (commander) {
    box(-18,-45,15,16,"#13394a",4,1);
    label("◆",-10,-36,13,"#ffdb72");
  }
  if (katana) {
    // Anchor the guard just beyond the paw in each atlas pose.
    const [gx,gy,angle] = [
      [32,-46,-.84],[41,-42,-.75],[38,-46,-.77],
      [-23,-85,-.83],[36,-46,-.36],[-27,-53,-1.02],
    ][i];
    c.save();
    c.translate(gx,gy);
    c.rotate(angle);
    c.shadowBlur = 0;
    c.beginPath();
    c.moveTo(0,-4);
    c.quadraticCurveTo(35,-3,66,-12);
    c.quadraticCurveTo(62,-1,42,1);
    c.lineTo(0,5);
    c.closePath();
    fill("#80b6d2",2);
    c.beginPath();
    c.moveTo(0,1);
    c.quadraticCurveTo(35,0,62,-9);
    c.lineTo(56,-4);
    c.quadraticCurveTo(27,3,0,4);
    fill("#f5ffff",0);
    box(-3,-10,6,20,"#ffc34f",2,1.8);
    c.restore();
  }
  if (genin) {
    const [a, b, angle] = [
      [3, -86, 0.13],
      [15, -76, 0.4],
      [14, -82, 0.28],
      [8, -83, 0.18],
      [6, -75, 0.26],
      [9, -79, 0.25],
    ][i];
    c.translate(a, b);
    c.rotate(angle);
    box(-23, -4, 45, 8, "#132234", 2, 1);
    box(4, -4, 16, 8, "#d7e5df", 2, 1);
    dot(12, -1, 2.4, 2.4, ink);
    label("∿", 12, 2, 10, ink);
  }
  c.restore();
}
// Combat atlas uses separate foot pivots to keep the actor planted during a turn.
const poses = [
  [31, 115, 348, 266, 222, 366],
  [452, 86, 320, 290, 626, 362],
  [855, 82, 360, 300, 1015, 363],
  [35, 498, 382, 284, 184, 752],
  [486, 478, 298, 305, 632, 764],
  [841, 503, 369, 280, 1032, 761],
  [55, 816, 317, 391, 212, 1187],
  [435, 886, 365, 314, 620, 1181],
  [804, 846, 435, 361, 1070, 1185],
];
function pose(i: number, size: number) {
  const [x, y, w, h, ax, ay] = poses[i];
  c.drawImage(
    combat,
    x,
    y,
    w,
    h,
    (x - ax) * size,
    (y - ay) * size,
    w * size,
    h * size,
  );
}

function arc(
  radius: number,
  angle: number,
  length: number,
  width: number,
  color: string,
) {
  c.beginPath();
  c.ellipse(0, 0, radius, radius * 0.64, 0, angle - length, angle);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function sweep(
  x: number,
  y: number,
  t: number,
  dir: number,
  fire: boolean,
) {
  c.save();
  c.translate(x, y - 20);
  c.scale(dir, 1);
  c.lineCap = "round";
  c.globalAlpha = Math.sin(Math.PI * t);
  const angle = t * 7.7 - 3.4;
  for (let j = 0; j < 3; j++) {
    const r = 115 + j * 31;
    arc(r, angle + j * 0.3, 3.8, 20 - j * 4, fire ? "#ff3e1dda" : "#00bcdece");
    arc(r + 6, angle + j * 0.3, 2.7, 4, "#fffde4");
    for (let k = 0; k < 6; k++) {
      const a = angle + j * 0.3 - k * 0.44;
      dot(
        Math.cos(a) * (r + 14),
        Math.sin(a) * (r + 14) * 0.64,
        4,
        3,
        "#ffffff",
      );
    }
  }
  c.restore();
}

// One luminous paddle follows the hips and curls upward behind the hero.
function beastTail(clock: number, turn: number) {
  c.save();
  c.translate(-9, -32);
  c.rotate(0.52 + Math.sin(clock * 6) * 0.17 + Math.pow(turn,1.35) * Math.PI * 2);
  c.shadowColor = "#ff1800";
  c.shadowBlur = 15;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-55, 18, -84, 45, -112, -6);
    c.bezierCurveTo(-83, 2, -100, -42, -51, -25);
    c.quadraticCurveTo(-26, -13, 0, 0);
    fill(["#b3091b", "#ff3113", "#ffa62c"][i], 0);
    c.scale(0.91, 0.68);
  }
  c.restore();
}

type Fighter = {
  x: number;
  y: number;
  boss: boolean;
  bow: boolean;
  hit: number;
  warn: number;
  kind: number;
  strike: number;
  target: { x: number; y: number };
  from: { x: number; y: number };
};
export function puppet(d: Fighter, clock: number) {
  const { x, y, boss, bow, kind, target, from } = d;
  const wind = Math.max(0, Math.min(1, d.warn / 0.16));
  const recoil = Math.max(0, d.strike / 0.32);
  const blow = d.warn > 0 ? Math.pow(1 - wind, 3) : recoil * recoil;
  const side = target.x >= from.x ? 1 : -1;
  const charge = boss && kind === 2;
  const dx = target.x - from.x,
    dy = target.y - from.y;
  const reach = Math.min(1, (boss ? 49 : 57) / Math.max(1, Math.hypot(dx, dy)));
  c.save();
  if (recoil > 0) {
    c.translate(
      kind === 0 && !bow ? target.x : x,
      kind === 0 && !bow ? target.y : y,
    );
    c.globalAlpha = recoil;
    if (charge) {
      c.beginPath();
      c.moveTo(from.x - x, from.y - y);
      c.lineTo(0, 0);
      c.strokeStyle = "#ffad3d99";
      c.lineWidth = 53;
      c.stroke();
    }
    arc(
      14 + (1 - recoil) * (bow ? 28 : boss && kind === 1 ? 184 : 86),
      7,
      6.28,
      7,
      "#ffecac",
    );
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      box(12 + 48 * (1 - recoil), 0, 17 * recoil, 4, "#fff7ce");
    }
  }
  c.restore();
  c.save();
  c.translate(x, y);
  if (kind === 0 && !bow) c.translate(dx * reach * blow, dy * reach * blow);
  if (charge && recoil > 0)
    c.translate((from.x - x) * recoil ** 6, (from.y - y) * recoil ** 6);
  c.scale(Math.min(aspect, 1), 1 / Math.max(aspect, 1));
  dot(0, 0, boss ? 75 : 33, boss ? 17 : 8, "#50203066");
  if (d.hit > 0) c.filter = "brightness(1.7)";
  if (boss) {
    if (kind === 1 && recoil > 0) {
      arc(170, 8 * (1 - recoil), 4.8, 11, "#ffba47");
      c.scale(recoil > 0.5 ? 1 : -1, 1);
    }
    if (blow > 0.12) {
      if (kind === 3 || kind === 0) pose(7, 0.46);
      else {
        c.scale(-side, 1);
        pose(8, 0.46);
      }
    } else if (d.warn > 0) pose(6, 0.46);
    else sprite(8, 0.45);
  } else {
    c.rotate(
      Math.sin(clock * 5 + x * 0.01) * 0.04 +
        side * (blow * (bow ? -0.43 : 0.48) - wind * 0.27),
    );
    sprite(bow ? 7 : 6, 0.254);
    if (d.warn > 0 || recoil > 0) {
      c.translate(0, -51);
      c.scale(side, 1);
      c.rotate(bow ? -0.75 * wind : wind * -1.35 + blow * 0.05);
      if (bow) {
        dot(36, 0, 11, 11, "#f84219", 2);
        label("✦", 36, 0, 20);
      } else {
        box(14, -4, 52, 9, "#ae5620", 4, 2);
        box(45, -10, 31, 20, "#ffbf57", 6, 3);
        box(48, -10, 6, 20, "#ce3120");
      }
    }
  }
  c.restore();
}
export function water(x: number, y: number, dx: number, dy: number) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(dy, dx));
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(6, 0);
    c.quadraticCurveTo(-75, -50 + i * 12, -165 - i * 6, 10 + i * 2);
    c.quadraticCurveTo(-90, -30 + i * 12, 6, 0);
    fill(["#ffffffd9", "#11cbe9be", "#0788bfbd"][i % 3], 0);
  }
  for (let i = 0; i < 18; i++)
    dot(
      -15 - ((i * 41 + performance.now() / 3) % 170),
      Math.sin(i * 17) * 32,
      7,
      2,
      i % 2 ? "white" : "#11cbe9",
    );
  c.restore();
}
