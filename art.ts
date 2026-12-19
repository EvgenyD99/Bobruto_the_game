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
const atlas = new Image(),
  arena = new Image();
export const ready = Promise.all(
  [atlas, arena].map((image, i) => {
    image.src = i ? "./arena.png" : "./actors.png";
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
let aspect = 1;
new ResizeObserver(([entry]) => {
  const {width, height} = entry.contentRect;
  if (width && height) aspect = (height * 1280) / (width * 720);
}).observe(document.querySelector("main")!);

export function hero(
  x: number,
  y: number,
  scale: number,
  step: number,
  attack: number,
  genin: boolean,
  power: boolean,
  throwing = false,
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
    c.shadowColor = "#ff3400";
    c.shadowBlur = 28;
    dot(-14, -42, 54, 51, "#ff440077");
  }
  c.translate(0, -Math.sin(performance.now() / 190) * 1.3);
  sprite(i, 0.326);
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
export function puppet(
  x: number,
  y: number,
  boss: boolean,
  ranged: boolean,
  hit: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(Math.min(aspect, 1), 1 / Math.max(aspect, 1));
  dot(0, 0, boss ? 75 : 33, boss ? 17 : 8, "#50203066");
  c.rotate(Math.sin(performance.now() / 210 + x * 0.01) * 0.04);
  if (hit) c.filter = "brightness(1.7)";
  sprite(boss ? 8 : ranged ? 7 : 6, boss ? 0.45 : 0.254);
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
