type Point = { x: number; y: number };
const ramRadius = 64;
export const volley = Array.from({length:16}, (_,i) => ({
  x: Math.cos(i*Math.PI/8), y: Math.sin(i*Math.PI/8),
}));

// Distance from the hero's feet to the whole path, including the round caps.
export function ramHit(from:Point, to:Point, p:Point) {
  const x = to.x - from.x, y = to.y - from.y;
  const u = p.x - from.x, v = p.y - from.y;
  const t = Math.max(0, Math.min(1, (u*x + v*y) / (x*x + y*y || 1)));
  return Math.hypot(u - t*x, v - t*y) < ramRadius;
}

export function guardianWarning(c:CanvasRenderingContext2D, d:Point & {target:Point; kind:number}) {
  c.save();
  c.beginPath();
  if (d.kind === 2) {
    c.lineCap = "round";
    c.lineWidth = ramRadius*2;
    c.strokeStyle = "#dc102d80";
    c.moveTo(d.x, d.y);
    c.lineTo(d.target.x, d.target.y);
  } else {
    c.setLineDash([21,12]);
    c.lineWidth = 6;
    c.strokeStyle = "#c81546ce";
    for (const v of volley) {
      c.moveTo(d.x, d.y);
      c.lineTo(d.x + v.x*1500, d.y + v.y*1500);
    }
  }
  c.stroke();
  c.restore();
}
