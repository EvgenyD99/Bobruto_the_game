// Each warning and its impact use the same local axes and dimensions.
type Point = { x: number; y: number };
type Strike = Point & { kind: number; target: Point };
const reach = 205, halfAngle = Math.PI / 3;
const inner = 95, outer = 235, arm = 210, halfWidth = 36;
const spread = Math.PI / 12;
const direction = (d: Strike) => Math.atan2(d.target.y - d.y, d.target.x - d.x);

export function rivalHit(d: Strike, p: Point) {
  const x = p.x - d.x, y = p.y - d.y, r = Math.hypot(x, y);
  if (d.kind === 1) {
    const a = direction(d);
    return r < reach && x * Math.cos(a) + y * Math.sin(a) >= r * Math.cos(halfAngle) - 1e-8;
  }
  if (d.kind === 3) {
    const u = Math.abs(p.x - d.target.x), v = Math.abs(p.y - d.target.y);
    return Math.max(u, v) < arm && Math.min(u, v) < halfWidth;
  }
  return d.kind === 0 && r > inner && r < outer;
}

export function fan(d: Strike) {
  return [-2,-1,0,1,2].map(i => {
    const a = direction(d) + i * spread;
    return { x: Math.cos(a), y: Math.sin(a) };
  });
}

export function rivalZone(c: CanvasRenderingContext2D, d: Strike, flash: number) {
  c.save();
  const center = d.kind === 3 ? d.target : d;
  c.translate(center.x, center.y);
  c.fillStyle = flash ? "#71faff88" : "#fc36624d";
  c.strokeStyle = flash ? "#efffff" : "#c81546";
  c.lineWidth = flash ? 7 : 4;
  if (flash) c.globalAlpha = Math.min(1, flash * 5);
  c.beginPath();
  if (d.kind === 2) {
    if (!flash) {
      c.setLineDash([17, 8]);
      for (const v of fan(d)) {
        c.moveTo(0,0);
        c.lineTo(v.x * 1500, v.y * 1500);
      }
    }
  } else if (d.kind === 1) {
    c.moveTo(0,0);
    c.arc(0,0,reach,direction(d)-halfAngle,direction(d)+halfAngle);
    c.closePath();
  } else if (d.kind === 3) {
    for (let i=0;i<4;i++) {
      if (!i) c.moveTo(-halfWidth,-arm);
      c.lineTo(halfWidth,-arm);
      c.lineTo(halfWidth,-halfWidth);
      c.lineTo(arm,-halfWidth);
      c.rotate(Math.PI / 2);
    }
    c.closePath();
  } else {
    c.arc(0,0,outer,0,2*Math.PI);
    c.moveTo(inner,0);
    c.arc(0,0,inner,0,2*Math.PI,true);
  }
  if (d.kind !== 2) c.fill();
  c.stroke();
  c.restore();
}
