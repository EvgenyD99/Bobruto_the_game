import { box, c, dot, label } from "./art";
import { bosses } from "./balance";
import { drawForest, log } from "./forest";
import { ally, badge } from "./team";

type Point = { x: number; y: number };
type Enemy = Point & { hp: number; hit: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
const ivao = bosses.ivao;
const scroll = { x: 360, y: 310 };
const coverRadius = 80;
const delivery = { x: 915, y: 390 };
const lanes = [270,410,550];
const safe = [0,2,1];
const hints = ["Ищи следы лап. Берегись верёвок!", "На перекрёстке следуй за золотыми лапами.", "Обойди соню и верёвку по следам."];
const opening = ["spin","staff","fan"] as const;
const finale = ["scroll","step","fan","scroll","spin","staff"] as const;
const fan = [-1,0,1].map(n => n*Math.PI/9);
function line(x:number,y:number,u:number,v:number,color:string,w:number) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
  c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function parchment(x:number,y:number) {
  box(x-21,y-14,42,28,"#ffeda7",4,3);
  for(const a of [-20,20]) box(x+a-4,y-18,8,36,"#ea9634",3,2);
  dot(x,y,8,8,"#bf3924");
}
function ring(p:Point,r:number,lit:boolean) {
  dot(p.x,p.y,r,r,lit?"#fed03966":"#51ffe04a");
  c.strokeStyle=lit?"#ffdb54":"#bcfff0"; c.lineWidth=5; c.stroke();
}
export class Exam {
  trail: boolean;
  duel: boolean;
  carry: boolean;
  errors=0;
  inspect=false;
  guide=false;
  called=false;
  cover=0;
  cooldown=0;
  work=0;
  blocked=false;
  phase2=false;
  lesson=false;
  action=0;
  wind=0;
  angle=Math.PI;
  landing={x:0,y:0};
  rest=.8;
  stun=0;
  flash=0;
  miss=0;
  constructor(public step:number, first:number) {
    this.trail=step<3;
    this.duel=step===5;
    this.carry=step===3 ? first===1 : step===4 && first===2;
  }
  startSecondPhase(lesson:boolean) {
    this.phase2=true;
    this.lesson=lesson;
    this.action=0; // The first live throw follows the practice signal.
  }
  get healthFloor() {
    // Let even the fastest builds play out the first timed response.
    if(!this.phase2) return ivao.hp/2;
    return this.action===0 ? ivao.hp/4 : 0;
  }
  get stretcher() { return {x:480+this.work*140,y:410}; }
  get threat() { return this.lesson || (this.wind>0 && this.kind==="scroll"); }
  get kind() {
    const cycle=this.phase2 ? finale : opening;
    return cycle[this.action%cycle.length];
  }
  get blocksShot() { return this.duel && this.wind>0 && this.kind==="spin"; }
  get button() {
    if(this.trail) return this.errors>=2 ? "Покажи путь" : "Осмотреть";
    if(this.duel) return this.threat ? "Прикрой!" : "";
    if(this.carry) return this.cover>0 ? "Беги! "+this.cover.toFixed(1) : this.cooldown>0 ? "Сэйро · "+Math.ceil(this.cooldown)+" с" : "Прикрой!";
    return this.called ? (this.blocked?"Помеха!":"Выношу!") : "Выноси!";
  }
  signal() {
    if(this.trail) {
      this.inspect=true;
      if(this.errors>=2) this.guide=true;
    } else if(this.duel) {
      if(!this.threat) return false;
      this.intercept();
    } else {
      if(this.carry) {
        if(this.cover>0 || this.cooldown>0) return false;
        this.cover=3;
      }
      this.called=true;
    }
    return true;
  }
  fork(p:Point) {
    if(p.x<705) return false;
    const lane=lanes.findIndex(y=>Math.abs(p.y-y)<=65);
    if(lane!==safe[this.step]) {
      this.errors++;
      this.inspect=true;
      Object.assign(p,{x:330,y:410});
    }
    return p.x>=895;
  }
  wave(dt:number,p:Point,enemies:Point[]) {
    if(this.cover>0) {
      this.cover-=dt;
      if(this.cover<=0) this.cooldown=9;
    } else this.cooldown-=dt;
    if(this.carry) return this.called && distance(p,delivery)<=coverRadius;
    this.blocked=enemies.some(d=>distance(d,this.stretcher)<135);
    if(this.called && !this.blocked) this.work+=dt;
    return this.work>=3;
  }
  intercept() {
    if(!this.lesson) this.action++;
    this.stun=this.lesson ? .8 : 2;
    this.lesson=false;
    this.wind=0;
    this.rest=0;
  }
  tick(dt:number,d:Enemy,p:Point,hurt:(n:number)=>void,shoot:(v:Point)=>void,beep:(f:number)=>void) {
    this.flash-=dt;
    this.miss-=dt;
    if(!this.phase2 && d.hp<=ivao.hp/2 && this.wind<=0) {
      this.startSecondPhase(true);
      beep(810);
      return;
    }
    if(this.stun>0) { this.stun-=dt; return; }
    if(this.wind>0) {
      if(this.kind==="step" && this.wind<=ivao.step) {
        const fraction=Math.min(1,dt/this.wind);
        d.x+=(this.landing.x-d.x)*fraction;
        d.y+=(this.landing.y-d.y)*fraction;
      }
      this.wind-=dt;
      if(this.wind>0) return;
      if(this.kind==="scroll") {
        if(distance(p,scroll)<=coverRadius) { this.intercept(); beep(810); return; }
        d.x=p.x<640?970:310; d.y=445;
        this.miss=1.6;
      } else if(this.kind==="staff" || this.kind==="step") {
        const angle=Math.atan2(p.y-d.y,p.x-d.x);
        if(distance(d,p)<=ivao.radius && Math.cos(angle-this.angle)>=.5) hurt(ivao.staff);
      } else if(this.kind==="fan") {
        for(const a of fan) shoot({x:Math.cos(this.angle+a),y:Math.sin(this.angle+a)});
      }
      this.flash=.28;
      this.action++;
      this.rest=this.phase2?ivao.fastRest:ivao.rest;
      return;
    }
    if(this.rest>0) { this.rest-=dt; return; }
    this.angle=Math.atan2(p.y-d.y,p.x-d.x);
    if(this.kind==="staff" && distance(p,d)>150) {
      d.x+=Math.cos(this.angle)*dt*245;
      d.y+=Math.sin(this.angle)*dt*245;
      return;
    }
    if(this.kind==="step") {
      // Commit to one side of the hero at the warning, never follow a dodge.
      const side=p.x<295 ? 1 : p.x>1025 ? -1 : d.x<p.x ? 1 : -1;
      this.landing={x:p.x+90*side,y:p.y};
      if(distance(d,this.landing)<65) {
        // At the edge there may be no space behind the hero. Step to a flank.
        const y=p.y+(p.y<420 ? 90 : -90);
        this.landing={x:Math.max(p.x,430-y),y};
      }
      this.angle=Math.atan2(p.y-this.landing.y,p.x-this.landing.x);
      this.wind=ivao.fastWindup+ivao.step;
      beep(540);
    } else if(this.kind==="spin") this.wind=ivao.spin;
    else if(this.kind==="scroll") { this.wind=ivao.signal; beep(980); }
    else this.wind=this.phase2?ivao.fastWindup:ivao.windup;
  }
  task() {
    if(this.trail) return "Следопыт · "+(this.step+1)+"/3 · "+(this.guide?"Иди к светлому флагу":this.inspect?hints[this.step]:"Доберись до флага по следам");
    if(!this.duel) return (this.step===3?"1/2":"2/2")+" · "+(this.carry?
      (this.called?"Неси свиток в круг справа":"Позови Сэйро и доставь свиток"):
      (!this.called?"Дай Кедрику приказ":"Защити носилки · "+Math.min(100,Math.floor(this.work*100/3))+"%"));
    return (this.phase2?"Ивао II":"Ивао I")+" · "+this.duelCue();
  }
  duelCue() {
    if(this.lesson) return "Проба без таймера · прикажи Сэйро";
    if(this.threat) return "Свиток! Встань в круг или зови Сэйро";
    if(this.stun>0) return this.action===0?"Перехват! Теперь на время":"Перехват! Атакуй";
    if(this.wind<=0) return this.miss>0?"Промах! Ивао сменил позицию":"Следи за жестом";
    if(this.kind==="spin") return "Вертушка · бей вблизи!";
    if(this.kind==="step") return "Шаг наставника · уйди из сектора!";
    return this.kind==="fan"?"Веер":"Посох";
  }
  drawTrail(t:number) {
    drawForest(this.step,[],false,t,true);
    for(const [i,y] of lanes.entries()) {
      const good=i===safe[this.step];
      const lit=this.guide && good;
      c.save();
      c.lineCap="round";
      c.beginPath();
      c.moveTo(330,410);
      c.bezierCurveTo(442,410,591,y,700,y);
      c.lineTo(925,y);
      c.lineWidth=84;
      c.strokeStyle=lit?"#54ede3cc":"#b26a367d";
      c.stroke();
      c.setLineDash([9,15]);
      c.lineWidth=3;
      c.strokeStyle=lit?"#0b695e":"#ffefb6";
      c.stroke();
      c.restore();
      dot(925,y,44,13,"#643d2666");
      box(920,y-79,9,80,"#b37944",4,2);
      dot(924,y-82,8,8,"#ffcc5e",2);
      const wave=5*Math.sin(t*4+i);
      c.beginPath();
      c.moveTo(929,y-74);
      c.quadraticCurveTo(959,y-81,1000,y-71+wave);
      c.lineTo(986,y-49+wave);
      c.lineTo(1000,y-28+wave);
      c.quadraticCurveTo(955,y-37,929,y-30);
      c.closePath();
      c.fillStyle=lit?"#007e71":"#bd3222";
      c.fill();
      c.strokeStyle="#51242a";
      c.lineWidth=3;
      c.stroke();
      label("✦",956,y-53,30);
      if(!good) {
        if(this.step===2 && i===0) {
          log(744,y,"sleep",0,t); badge("Z z",746,y-72);
        } else {
          for(const j of [-44,44]) box(733,y+j-26,12,43,"#87482a",4,3);
          line(739,y-59,739,y+32,"#552828",8);
          line(739,y-59,739,y+32,this.inspect?"#ff3e37":"#ffc071",4);
        }
        if(this.inspect) badge("!",793,y-28,"#ff9b80");
      }
    }
    for(let i=0;i<10;i++) {
      const x=385+i*49, f=Math.min(1,(x-330)/370);
      const paw=(y:number,color:string)=>{
        dot(x,y,9,11,color,2);
        for(const j of [-1,0,1]) dot(x+16-Math.abs(j)*3,y+j*10,4,4,color,1);
      };
      if(this.step===1) paw(550-f*280,"#a38364");
      paw(410+(lanes[safe[this.step]]-410)*f+(i%2?10:-10),"#ffe07d");
    }
    if(this.errors) badge(this.guide?"Светлая тропа ведёт к флагу":"Смотри под лапы! Попробуй ещё раз",610,157);
  }
  floor(t:number,p:Point,d?:Enemy) {
    if(this.trail) return this.drawTrail(t);
    if(this.duel) {
      if(!d) return;
      if(this.phase2) {
        ring(scroll,coverRadius,this.threat);
        parchment(scroll.x,scroll.y-8);
        if(this.threat) {
          line(d.x,d.y-38,scroll.x,scroll.y,"#ffbd39",6);
          badge(this.lesson?"E · Прикрой!":this.wind.toFixed(1)+" с",scroll.x,210);
        }
        if(this.stun>0) ally(3,302,325,118);
      }
      if(this.blocksShot) {
        ring(d,84,false);
      } else if(this.wind>0 && this.kind!=="scroll") {
        const from=this.kind==="step"?this.landing:d;
        if(this.kind==="step") {
          line(d.x,d.y,from.x,from.y,"#ffe9a5",10);
          dot(from.x,from.y,13,13,"#ffbe36",3);
        }
        c.save(); c.translate(from.x,from.y); c.rotate(this.angle);
        if(this.kind==="staff" || this.kind==="step") {
          c.beginPath(); c.moveTo(0,0); c.arc(0,0,ivao.radius,-Math.PI/3,Math.PI/3); c.closePath();
          c.fillStyle="#ef163d66"; c.fill(); c.lineWidth=4; c.strokeStyle="#d31a2b"; c.stroke();
        } else for(const a of fan) line(0,0,1250*Math.cos(a),1250*Math.sin(a),"#ed202ba8",9);
        c.restore();
      }
    } else if(this.carry) {
      ring(delivery,coverRadius,this.called);
      badge("Свиток",delivery.x,delivery.y-105);
      ally(3,this.cover>0?680:300,304,126);
      ally(2,340,585,110);
      parchment(p.x,p.y-126);
    } else {
      ally(3,320,290,116); parchment(340,250);
      const {x,y}=this.stretcher;
      ring(this.stretcher,135,this.blocked);
      ally(2,x-65,y,114);
      box(x-65,y-22,140,24,"#558774",8,3);
      box(x-35,y-45,89,29,"#d6924c",12,3);
      dot(x-34,y-35,19,19,"#ffc885",3);
      label("+",x+16,y-30,30,"#ae2419");
      badge(this.blocked?"Отгони кукол!":"Носилки",x,y+53);
    }
  }
  drawCover(p:Point) {
    if(!this.threat || this.lesson) return;
    c.save();
    c.beginPath();
    c.arc(scroll.x,scroll.y,coverRadius,0,Math.PI*2);
    c.lineWidth=8; c.strokeStyle="#202438"; c.stroke();
    c.lineWidth=4; c.strokeStyle="#ffdf54"; c.stroke();
    if(distance(p,scroll)<=coverRadius) {
      dot(p.x,p.y,21,21,"#142338",2);
      label("✓",p.x,p.y,32,"#fff");
    }
    c.restore();
  }
  mentor(d:Enemy,t:number) {
    dot(d.x,d.y,58,14,"#43282766");
    c.save(); c.translate(d.x,d.y+8+Math.sin(t*5)*3);
    c.scale(this.angle>Math.PI/2 || this.angle< -Math.PI/2?1:-1,1);
    if(d.hit>0) c.filter="brightness(1.7)";
    ally(0,0,0,168);
    c.translate(-43,-69);
    if(this.blocksShot) {
      dot(0,0,82,82,"#70fff756");
      c.rotate(this.wind*13);
      c.translate(0,21);
    } else c.rotate(this.flash>0?-1.35:this.wind>0 ? .52 : 0);
    line(0,61,0,-103,"#472333",13); line(0,61,0,-103,"#d99949",7);
    box(-6,-94,12,18,"#ffe789",3);
    c.restore();
    if(this.blocksShot) badge("Блок · "+this.wind.toFixed(1),d.x,d.y-171);
    else if(this.stun>0) badge("✦ "+this.stun.toFixed(1),d.x,d.y-171);
    else if(this.threat) {
      parchment(d.x,d.y-174);
      if(d.hp===this.healthFloor) badge("Щит",d.x,d.y-125);
    }
  }
  drawButton() {
    if(!this.button) return;
    box(975,105,282,84,"#142338ed",19);
    if(this.threat) { c.strokeStyle="#ffcf54"; c.lineWidth=5; c.stroke(); }
    if(!this.trail) ally(this.duel||this.carry?3:2,1016,186,78);
    const touchTrail = this.trail && navigator.maxTouchPoints > 0;
    label((touchTrail ? "" : "E · ")+this.button,this.trail?1116:1153,147,touchTrail?28:23,"#ffe478");
  }
}
