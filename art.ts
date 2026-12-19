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
function poly(p: number[], color: string, line = 0) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  fill(color, line);
}
const rand = Math.random;
box(0, 0, 1280, 720, "#49b6bd");
for (let i = 0; i < 800; i++)
  dot(rand() * 1280, rand() * 720, rand() * 37, 2, "#e1fff950");
for (let i = 0; i < 30; i++) {
  const x = i * 47;
  box(x, 0, 46, 117, "#945436", 1, 3);
  box(x + 6, 0, 5, 109, "#d58b51");
  if (i % 5 === 1) {
    box(x - 12, 31, 86, 106, "#a5efff");
    box(x, 34, 10, 95, "white");
    dot(x + 34, 137, 70, 10, "#edffff");
  }
}
for (let x of [234, 640, 1046]) {
  c.save();
  c.translate(x, 0);
  box(-136, 45, 272, 99, "#ffdea2", 0, 4);
  for (let i = -124; i <= 124; i += 31) box(i, 39, 9, 105, "#903e24", 0, 2);
  box(-39, 63, 78, 82, "#452733", 0, 4);
  for (let i of [-93, 93]) {
    box(i - 14, 70, 28, 44, "#ec4925", 12, 3);
    box(i - 12, 86, 24, 9, "#ffcd71");
  }
  poly(
    [
      -178, 55, -126, 24, -95, -20, 95, -20, 126, 24, 178, 55, 110, 66, -110,
      66,
    ],
    "#21485a",
    5,
  );
  for (let i = -120; i <= 120; i += 15)
    poly([i, 57, i * 0.71, 0, i + 6, 56], "#468299");
  box(-159, 140, 318, 12, "#70362b", 0, 3);
  c.restore();
}
box(34, 158, 1212, 540, "#884c33", 74, 5);
box(41, 151, 1198, 530, "#c28756", 68, 5);
box(52, 151, 1176, 516, "#f3ca87", 60);
for (let i = 0; i < 3200; i++)
  dot(
    66 + rand() * 1144,
    168 + rand() * 474,
    rand() * 6,
    rand() * 2,
    i % 2 ? "#b176362b" : "#fff4cb65",
  );
c.strokeStyle = "#fff3be8a";
c.lineWidth = 7;
for (const r of [78, 300, 314]) {
  c.beginPath();
  c.ellipse(640, 395, r, r * 0.68, 0, 0, 7);
  c.stroke();
}
for (const x of [32, 386, 896, 1240, 0, 1280]) {
  const y = x % 1280 === 0 ? 690 : 97;
  for (let i = 0; i < 110; i++) {
    let a = rand() * 6.28,
      d = rand() * 95,
      X = x + Math.sin(a) * d,
      Y = y + Math.cos(a) * d * 0.65;
    dot(X, Y, 23, 19, "#9b3024");
    dot(X, Y - 9, 24, 19, i % 3 ? "#eb4a1f" : "#ff9220");
    dot(X - 6, Y - 19, 12, 6, "#ffd246");
  }
}
export const face = new Image();
face.src = "./face.svg";
export function hero(
  x: number,
  y: number,
  scale: number,
  step: number,
  attack: number,
  genin: boolean,
  power: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, Math.abs(scale));
  dot(0, 0, 34, 8, "#56273255");
  if (power) {
    c.shadowColor = "#ff3500";
    c.shadowBlur = 22;
    dot(0, -35, 48, 62, "#ff550088");
  }
  c.save();
  c.translate(-14, -17);
  c.rotate(0.55 + step * 0.1);
  dot(-26, 0, 33, 14, "#713c35", 3);
  for (let i = -42; i < -10; i += 9) {
    poly([i, -11, i - 6, 9, i - 4, 9, i + 2, -11], "#402238");
    poly([i, 10, i - 9, -10, i - 7, -10, i + 2, 10], "#402238");
  }
  c.restore();
  for (let i of [-1, 1])
    box(i * (10 + step * 5) - 9, -17, 18, 17, "#203142", 6, 3);
  c.translate(0, -Math.abs(step) * 4);
  box(-19, -42, 38, 28, "#049492", 9, 3);
  box(-21, -22, 42, 7, "#ffb631", 3, 2);
  box(-25, -26, 15, 16, "#a86031", 4, 2);
  c.save();
  c.translate(20, -26);
  c.rotate(0.5 + attack * 1.6);
  box(-4, -53, 8, 66, "#da913a", 4, 3);
  dot(0, 0, 8, 8, "#a75329", 2);
  c.restore();
  if (face.naturalWidth) c.drawImage(face, -35, -98, 78, 78);
  if (genin) {
    box(-24, -78, 57, 12, "#1b334d", 3, 2);
    box(-8, -78, 25, 12, "#dfeced", 2, 1);
    dot(4, -74, 3, 3, ink);
    label("∿", 5, -69, 12, ink);
  }
  if (power) for (let i of [-1, 1]) dot(4 + i * 12, -58, 3, 3, "red");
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
  if (boss) c.scale(1.8, 1.8);
  dot(0, 0, 37, 8, "#56273255");
  const wood = hit ? "white" : "#bb6934";
  for (let i of [-1, 1]) {
    box(i * 12 - 9, -21, 18, 21, wood, 5, 3);
    box(i * 31 - 11, -52, 22, 39, wood, 7, 3);
    dot(i * 31, -23, 12, 11, "#ffbf6a", 3);
  }
  box(-23, -58, 46, 42, wood, 6, 3);
  dot(0, -35, 14, 14, "#ffd080", 3);
  dot(0, -35, 7, 7, "#963e28", 2);
  box(-23, -86, 46, 36, wood, 8, 3);
  box(-22, -75, 44, 13, ink);
  for (let i of [-1, 1]) dot(i * 10, -69, 5, 4, boss ? "#ff4924" : "#ffdd61");
  box(-26, -55, 52, 9, ranged ? "#386dd0" : "#be2225", 3, 2);
  c.restore();
}
