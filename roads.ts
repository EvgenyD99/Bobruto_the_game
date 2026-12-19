// Coordinates are in the original 1448 × 1086 painting. The walk mask also
// drives routes, so a marked path cannot cut across water or a building.
export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const width = 362,
  height = 272,
  grid = new Uint8Array(width * height);
const index = ({ x, y }: Point) =>
  Math.round(y / 4) * width + Math.round(x / 4);
const point = (i: number) => ({
  x: (i % width) * 4,
  y: Math.floor(i / width) * 4,
});
const mask = document.createElement("canvas");
mask.width = width;
mask.height = height;
const ctx = mask.getContext("2d")!;
ctx.scale(0.25, 0.25);
ctx.lineCap = ctx.lineJoin = "round";
function road(radius: number, ...points: number[]) {
  ctx.lineWidth = radius * 2;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2)
    ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}
road(
  17,
  186,
  202,
  186,
  266,
  220,
  300,
  355,
  326,
  495,
  293,
  569,
  293,
  680,
  316,
  717,
  298,
  858,
  325,
  935,
  312,
  1040,
  329,
  1135,
  302,
  1320,
  318,
  1360,
  344,
  1378,
  411,
  1428,
  465,
  1422,
  537,
  1373,
  576,
  1295,
  582,
  1221,
  608,
  1142,
  580,
  1030,
  599,
  953,
  650,
  836,
  665,
  779,
  713,
  713,
  734,
  676,
  778,
  666,
  846,
  584,
  901,
  455,
  943,
  397,
  969,
  357,
  945,
  356,
  883,
  303,
  831,
  324,
  794,
  301,
  754,
  320,
  691,
  253,
  644,
  275,
  601,
  320,
  556,
  335,
  490,
  300,
  385,
  221,
  361,
  220,
  300,
);
road(18, 514, 290, 514, 232);
road(19, 920, 315, 920, 276);
road(16, 1290, 318, 1285, 261);
road(18, 1296, 582, 1286, 535);
road(22, 1028, 598, 1017, 544);
road(18, 862, 322, 862, 421, 836, 490, 864, 563, 827, 632, 836, 665);
road(18, 258, 644, 139, 661, 91, 704);
road(16, 307, 828, 170, 850, 85, 859);
road(20, 157, 853, 173, 896, 255, 953);
road(18, 411, 962, 444, 1048);
road(18, 676, 780, 617, 747, 554, 758);
road(14, 707, 742, 1047, 750, 1085, 702, 1168, 714, 1219, 614);
road(15, 1168, 714, 1138, 802, 1197, 906, 1277, 932, 1347, 884);
road(17, 1269, 930, 1330, 1008);
road(21, 716, 737, 701, 688, 666, 640);
road(18, 320, 691, 392, 689, 476, 634);
road(16, 273, 605, 196, 560);
road(
  27,
  327,
  513,
  411,
  528,
  437,
  473,
  496,
  444,
  665,
  444,
  737,
  491,
  780,
  564,
  846,
  574,
);
road(
  37,
  404,
  511,
  394,
  554,
  447,
  596,
  543,
  620,
  649,
  620,
  700,
  597,
  758,
  550,
  719,
  504,
);
road(22, 437, 536, 475, 575, 659, 583, 702, 528, 680, 481);
road(15, 798, 576, 710, 616);
const pixels = ctx.getImageData(0, 0, width, height).data;
for (let i = 0; i < grid.length; i++) grid[i] = Number(pixels[i * 4 + 3] > 100);
export const walkable = (p: Point) => !!grid[index(p)];
export function route(from: Point, to: Point) {
  const start = index(from),
    goal = index(to),
    prev = new Int32Array(grid.length);
  const queue = [start];
  prev[start] = -1;
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n];
    if (i === goal) {
      const path: Point[] = [];
      for (let j = i; j !== start; j = prev[j]) path.push(point(j));
      return path.reverse();
    }
    for (const d of [
      1,
      -1,
      width,
      -width,
      width + 1,
      width - 1,
      1 - width,
      -width - 1,
    ]) {
      const j = i + d;
      if (grid[j] && !prev[j]) {
        prev[j] = i;
        queue.push(j);
      }
    }
  }
  return [];
}
