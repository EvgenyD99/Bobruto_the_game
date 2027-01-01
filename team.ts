import { box, c, dot, label } from "./art";
import { bosses, commander } from "./balance";

type Point = { x: number; y: number };
type Enemy = Point & { type: string; hp: number; hit: number; warn: number; target: Point };
const [deck, badger, team] = ["sluice", "barsunuki", "people"].map(name => {
  const img = new Image();
  img.src = "./" + name + ".webp";
  return img;
});
export const teamReady = Promise.all([deck, badger, team].map(img => img.decode()));
const dist = (a: Point, b: Point) => Math.hypot(a.x-b.x, a.y-b.y);
const seiro = { x: 290, y: 280 };
const locks = [{ x: 245, y: 415 }, { x: 1050, y: 415 }];
const stats = bosses.badger;
const lane = (x: number) => x < 475 ? 0 : x < 805 ? 1 : 2;
const width = 54, reach = 224, arc = Math.PI * .39;
function onPath(p: Point, from: Point, to: Point, radius: number) {
  const dx = to.x-from.x, dy = to.y-from.y;
  const t = Math.max(0, Math.min(1, ((p.x-from.x)*dx+(p.y-from.y)*dy)/(dx*dx+dy*dy || 1)));
  return Math.hypot(from.x+t*dx-p.x, from.y+t*dy-p.y) <= radius;
}
export function ally(i: number, x: number, y: number, h: number) {
  c.drawImage(team, (i%3)*512, Math.floor(i/3)*512,512,512,x-h/2,y-h,h,h);
}
export function badge(text: string, x: number, y: number, color = "#ffda79") {
  const w = text.length*12+28;
  box(x-w/2,y-17,w,34,"#142338ed",13);
  label(text,x,y,20,color);
}

export class Squad {
  wheel: Point;
  boss: boolean;
  distracted?: Enemy;
  rest = 0;
  called = false;
  working = false;
  blocked = false;
  work = 0;
  phase2 = false;
  shield = false;
  idle = 1.8;
  stun = 0;
  wind = 0;
  step = 0;
  angle = 0;
  safe = 1;
  end = {x: 0, y: 0};
  origin = {x: 0, y: 0};
  rush = 0;
  impact = false;
  flash = 0;
  constructor(public night: boolean, public index: number) {
    this.boss = night && index === 2;
    this.wheel = {x: 610, y: night ? (index ? 500 : 330) : 410};
  }
  get first() { return !this.night && this.index === 0; }
  get needCall() { return !this.night && this.index !== 1 && !this.called; }
  get attack() { return this.step % (this.phase2 ? 3 : 2); }
  get heading() {
    return this.boss ? commander + (this.phase2 ? " II" : " I") :
      (this.night ? "Затвор " + (this.index+1) + "/2" : "Пост " + (this.index+1) + "/3");
  }
  command(p: Point) {
    if (this.boss) return !this.attack && this.idle > 0 && !this.stun && !this.wind && !this.rush && this.rest <= 0 ? "Отвлеки" : "";
    if (!this.first && !this.needCall && !this.working && dist(p,this.wheel) < 145)
      return this.night ? "Закрой" : "Разбери";
    return this.rest <= 0 && (this.needCall || this.night) ? "Отвлеки" : "";
  }
  signal(p: Point, enemies: Enemy[]) {
    const cmd = this.command(p);
    if (!cmd) return false;
    if (cmd !== "Отвлеки") this.working = true;
    else {
      this.distracted = enemies.find(d => d.type === "bow") ?? enemies[0];
      if (!this.distracted && !this.needCall) return false;
      this.called = true;
      this.rest = 12;
    }
    return true;
  }
  goal(d: Enemy, player: Point) {
    if (this.rest > 9 && d === this.distracted) return seiro;
    return this.working && d.type === "melee" && dist(d,this.wheel)>75 ? this.wheel : player;
  }
  update(dt: number, enemies: Enemy[]) {
    this.rest = Math.max(0,this.rest-dt);
    if (this.boss) return false;
    if (this.first) return this.called && !enemies.some(d => d.type === "dummy");
    this.blocked = this.working && enemies.some(d => d.type === "melee" && dist(d,this.wheel)<105);
    if (this.working && !this.blocked) this.work += dt;
    return this.work >= 3;
  }
  // The target stays fixed after the warning begins. Resolve it before changing phase.
  tickBoss(dt: number, d: Enemy, p: Point, hurt: (n:number)=>void, choose: ()=>void) {
    this.flash = Math.max(0,this.flash-dt);
    if (this.rush > 0) {
      this.rush = Math.max(0,this.rush-dt);
      const old = {x:d.x,y:d.y}, t = 1-this.rush/.42;
      d.x = this.origin.x+(this.end.x-this.origin.x)*t;
      d.y = this.origin.y+(this.end.y-this.origin.y)*t;
      if (onPath(p, old, d, width)) hurt(stats.ram);
      if (!this.rush) {
        if (this.impact) this.stun = 2.5;
        this.finishAttack();
      }
      return;
    }
    if (this.wind > 0) {
      this.wind = Math.max(0,this.wind-dt);
      if (this.wind) return;
      if (this.attack === 0) { this.rush = .42; return; }
      const facing = Math.atan2(p.y-d.y,p.x-d.x);
      if (this.attack === 1 && dist(p,d)<=reach && Math.cos(facing-this.angle)>=Math.cos(arc)) hurt(stats.sweep);
      if (this.attack === 2 && lane(p.x)!==this.safe) hurt(stats.wave);
      this.flash = .25;
      this.finishAttack();
      return;
    }
    if (!this.phase2 && d.hp <= stats.hp/2) {
      this.phase2 = true;
      this.step = 0;
      this.idle = stats.fastRest;
      this.stun = 0;
      this.rest = 0;
      choose();
      return;
    }
    if (this.stun>0) { this.stun = Math.max(0,this.stun-dt); return; }
    this.idle -= dt;
    if (this.attack === 1 && dist(p,d)>110) {
      const speed = dt*175/dist(p,d);
      d.x += (p.x-d.x)*speed;
      d.y += (p.y-d.y)*speed;
    }
    if (this.idle>0) return;
    this.wind = this.phase2 ? stats.fastWindup : stats.windup;
    this.origin = {x:d.x,y:d.y};
    this.angle = Math.atan2(p.y-d.y,p.x-d.x);
    // Pick a neighbouring gap only when the hero can reach it on foot.
    this.safe = Math.abs(p.x-475)<105 ? (p.x<475?1:0) :
      Math.abs(p.x-805)<105 ? (p.x<805?2:1) : lane(p.x);
    if (this.attack !== 0) return;
    const lure = locks[d.x<640 ? 1 : 0];
    const aim = this.rest>9 ? lure : p;
    const angle = Math.atan2(aim.y-d.y,aim.x-d.x);
    const vx = Math.cos(angle), vy = Math.sin(angle);
    const length = Math.min((vx>0 ? 1110-d.x : d.x-200)/(Math.abs(vx)||1e-8),
      (vy>0 ? 600-d.y : d.y-235)/(Math.abs(vy)||1e-8));
    this.end = {x:d.x+vx*length,y:d.y+vy*length};
    const lock = locks.find(g => dist(d,g)>95 && onPath(g,d,this.end,60));
    this.impact = !!lock;
    if (lock) this.end = {...lock};
  }
  finishAttack() {
    this.step++;
    this.idle = this.phase2 ? stats.fastRest : stats.rest;
  }
  task() {
    if (this.boss) {
      if (this.stun) return "Оглушён! Бей · " + this.stun.toFixed(1);
      if (this.wind || this.rush) return ["Таран · уйди с линии","Весло · выйди из сектора","Волна · в проход ✓"][this.attack];
      return this.attack === 0 && !this.rest ? "E · Зови Сэйро до тарана" : "Уклоняйся и бей";
    }
    if (this.needCall) return "E · Сэйро, отвлеки!";
    if (this.first) return "Разбей мишень";
    if (this.blocked) return "Отгони кукол от колеса!";
    if (this.working) return "Прикрой Кедрика";
    return "К колесу и нажми E";
  }
  drawFloor(t: number, d?: Enemy) {
    c.drawImage(deck,0,0,1280,720);
    const bob = Math.sin(5*t)*3;
    if (this.boss && d) {
      for (const g of locks) {
        box(g.x-19,g.y-40,38,65,"#3c2625",7,3);
        for (const y of [-32,4]) box(g.x-23,g.y+y,46,10,"#ffc55d");
      }
      if (this.wind || this.rush) {
        c.save();
        c.fillStyle="#ff304666";
        c.strokeStyle="#ff9d73";
        c.lineWidth=4;
        if (this.attack===0) {
          c.beginPath(); c.moveTo(d.x,d.y); c.lineTo(this.end.x,this.end.y);
          c.lineCap="round"; c.strokeStyle="#ff303080"; c.lineWidth=width*2; c.stroke();
          c.setLineDash([12,10]); c.lineWidth=5; c.strokeStyle="#fff"; c.stroke();
        } else if (this.attack===1) {
          c.beginPath(); c.moveTo(d.x,d.y); c.arc(d.x,d.y,reach,this.angle-arc,this.angle+arc); c.closePath(); c.fill(); c.stroke();
        } else {
          for (let i=0;i<3;i++) {
            const x=145+i*330;
            box(x,213,330,416,i===this.safe?"#31e7ae4d":"#ee244d88");
            for(let y=245;y<630;y+=72) label(i===this.safe?"✓":"≈",x+165,y,42);
          }
          badge("Кедрик · сюда!",310+330*this.safe,193);
        }
        c.restore();
      }
    } else if (!this.first) {
      const {x,y}=this.wheel;
      dot(x,y,54,38,"#ffcf4966");
      c.save(); c.translate(x,y-20); c.rotate(this.work*3);
      dot(0,0,32,32,"#633020",4);
      for(let i=0;i<4;i++){ box(-4,-39,8,78,"#ffca50"); c.rotate(Math.PI/4); }
      dot(0,0,11,11,"#ffecac",3); c.restore();
      for(let i=0;i<3;i++)box(x-52+i*36,y+25,32,10,this.work>=i+1?"#75ffd8":"#271732");
    }
    const lure = this.boss && d && this.rest>9 ? (this.rush || this.wind ? this.end : locks[d.x<640?1:0]) : seiro;
    ally(3,lure.x,lure.y+bob,92);
    if(this.rest>9) badge("Сюда!",lure.x,lure.y-104);
    const k = this.working ? this.wheel : {x:485,y:280};
    ally(2,k.x-65,k.y+8-bob,88);
  }
  drawBoss(d: Enemy, p: Point,t: number) {
    dot(d.x,d.y,76,21,"#100e2788");
    c.save(); c.translate(d.x,d.y);
    c.scale(p.x>d.x?-1:1,1);
    c.rotate(this.stun ? .22 : this.rush ? -.26 : this.wind ? .12 : this.flash ? -.18 : 0);
    if(d.hit>0)c.globalAlpha=.6;
    c.drawImage(badger,-117,-170+Math.sin(5*t)*3,191,178);
    c.restore();
    if(this.stun) label("★ ★ ★",d.x,d.y-175,24,"#ffdc70");
    if (this.flash > 0) {
      c.save();
      c.globalAlpha = this.flash*3;
      c.strokeStyle = "#ffda77";
      c.lineWidth = 12;
      if (this.attack === 2 || !this.phase2) {
        c.beginPath(); c.arc(d.x,d.y,reach-6,this.angle-arc,this.angle+arc); c.stroke();
      } else {
        for(let i=0;i<3;i++) if(i!==this.safe)
          box(145+i*330,213,330,416,"#4bd6ff99");
      }
      c.restore();
    }
    if(this.shield) badge("Щит ×1",367,107);
  }
  buttonHit(p: Point) {
    return p.x>=974 && p.x<=1258 && p.y>=103 && p.y<=191;
  }
  drawButton(p: Point) {
    const cmd=this.command(p);
    const ked=cmd==="Разбери"||cmd==="Закрой";
    box(974,103,284,88,cmd?"#142a42ed":"#172137bf",24);
    ally(ked||this.working?2:3,1016,181,70);
    label(cmd?"E · "+cmd:this.working?"Кедрик":this.rest>0?"Сэйро "+Math.ceil(this.rest)+" с":"Нет команды",1147,148,23,cmd?"#ffdc75":"#c3d2db");
  }
}
