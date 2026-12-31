import { box, c, dot, label } from "./art";

export const ropes = [{x: 490, y: 295}, {x: 915, y: 400}, {x: 520, y: 565}];
export const cart = {x: 630, y: 435};
export const chaseTime = 18;

export function thief(t: number) {
  // A winding route leaves room to cut across corners.
  const a = 0.94 * t;
  return {x: 690 + 295 * Math.sin(a), y: 405 + 138 * Math.sin(2*a - .45)};
}

const brown = "#422738", gold = "#ffc356", cream = "#fff1bd";
function stroke(x: number, y: number, u: number, v: number, w: number, color: string) {
  c.beginPath();
  c.moveTo(x, y); c.lineTo(u, v);
  c.lineWidth = w; c.strokeStyle = color; c.stroke();
}

export function drawRopes(cut: number, time: number) {
  ropes.forEach(({x, y}, i) => {
    c.save();
    c.translate(x,y);
    const active = i === cut, done = i < cut;
    dot(0,0,66,15,"#4c261c55");
    if (active) {
      dot(0,0,78 + 5*Math.sin(time*6),28,"#ffcf4555");
      c.strokeStyle=cream; c.lineWidth=4; c.stroke();
    }
    for (const sign of [-1,1]) {
      box(sign*48-8,-76,16,76,"#98522a",4,3);
      dot(sign*48,-75,9,5,"#ffd386",2);
      for (let h=0;h<3;h++) box(sign*48-11,-57+7*h,22,6,"#efb759",3,1);
      const end = done ? sign*27 : 0;
      stroke(sign*40,-46,end,done?-8:-40,13,brown);
      stroke(sign*40,-46,end,done?-8:-40,8,active?gold:cream);
    }
    if (!done) {
      for (let k=-1;k<=1;k++) box(k*10-6,-56,12,31,active?"#fa4825":"#a25f39",5,2);
    }
    dot(0,-95,23,23,done?"#26765b":active?gold:"#1b3555",3);
    label(done?"✓":String(i+1),0,-94,29,active?brown:cream);
    c.restore();
  });
}

export function drawThief(t: number) {
  const {x,y}=thief(t), step=Math.sin(t*21);
  c.save();
  c.translate(x,y);
  c.scale(Math.cos(t*.94)<0?-1:1,1);
  dot(0,0,52,10,"#41242670");
  c.translate(0,-Math.abs(step)*6);
  c.lineCap="round";
  for(const s of [-1,1]) stroke(0,-26,s*step*26,-6,15,brown);
  dot(-3,-44,23,28,"#474065",3);
  stroke(-8,-57,-60,-73,10,"#cf382f");
  dot(-32,-46,24,24,"#ce8747",3);
  box(-45,-76,27,9,gold,3,2);
  box(-46,-51,28,12,cream,3,2); box(-35,-53,7,16,"#ae3124",2);
  for(const s of [-1,1]) dot(11+s*17,-91,10,11,"#79645e",3);
  dot(11,-71,30,26,"#978379",3);
  dot(21,-72,23,11,"#242036");
  dot(16,-73,4,5,cream); dot(33,-73,4,5,cream);
  dot(28,-58,13,7,cream); dot(35,-63,6,4,brown);
  label("▼",8,-124,32,"#b62225");
  c.restore();
}

export function drawCart(health: number) {
  c.save();
  c.translate(cart.x,cart.y);
  dot(0,0,93,15,"#41242666");
  for (const x of [-43,0,43]) {
    dot(x,-66,24,28,"#e3a35b",3);
    box(x-12,-95,24,9,"#a7432a",3,2);
  }
  for(let i=0;i<3;i++) box(-77,-66+i*16,154,17,"#b96735",4,3);
  for(const x of [-51,51]) {
    box(x-6,-70,12,46,"#5a3940",2,2);
    dot(x,-14,19,19,gold,5); dot(x,-14,7,7,brown);
  }
  box(-76,-122,152,19,brown);
  box(-73,-119,146*health/100,13,health>36?"#6ded9b":"#ff5746");
  c.restore();
}
