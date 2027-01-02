import { prologue } from "./prologue";
import { polygon, polygonReady } from "./polygon";
import { beep, enableEffects, soundButton } from "./effects";
import { guardianWarning, ramHit, volley } from "./guardian";
import { profile } from "./profile";
import { blocked, interruptions } from "./interruptions";
import { Exam } from "./exam";
import { Squad, teamReady } from "./team";
import { SIGNAL, NIGHT } from "./missions";
import { forestReady, asleep, beastBarY, beastTick, beastXP, beasts, drawBeast, drawCone, drawForest, drawWarning, foeHP, gladeCount, gladePlan, isBeast, lootNames, makeItems, type Item, type Loot } from "./forest";
import { ropes, thief, cart, chaseTime, drawRopes, drawThief, drawCart } from "./contracts";
import { fan, rivalHit, rivalZone } from "./rival";
import { bosses, buildFighter, configure, matchup } from "./balance";
import { CART, KNOTS, jobs, missions } from "./missions";
import { drawRival } from "./village";
import { village, villageReady } from "./village";
import { streetLayer } from "./street";
import Phaser from "phaser";
import {
  c,
  use,
  ready,
  water,
  ground,
  hero,
  puppet,
  sweep,
  dot,
  box,
  label,
} from "./art";
const screen = document.querySelector<HTMLElement>("#screen")!;
const main = document.querySelector("main")!;
const entry = location.hash;
const tour = entry === "#tour" || entry === "#balance";
const {data,save} = profile(tour, () => conflict());
if (tour) {
  Object.assign(data, {
    won: true, toArena: false,
    level: Math.max(data.level, 6),
    tail: true,
    awake: true,
    bossRetry: null,
  });
  Object.assign(data.village, { room: 0, x: 888, y: 312, intro: true });
  const exit = document.createElement("button");
  exit.id = "tour";
  exit.textContent = "Осмотр · Выйти без сохранения";
  exit.onclick = () => {
    history.replaceState(null, "", location.pathname + location.search);
    location.reload();
  };
  document.body.append(exit);
}
window.addEventListener("hashchange", () => {
  if (location.hash !== entry && (tour || ["#tour", "#balance"].includes(location.hash))) location.reload();
});
type Point = { x: number; y: number };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function unit(x: number, y: number) {
  let n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}
function move(p: Point, v: Point, n: number) {
  p.x = Phaser.Math.Clamp(p.x + v.x * n, Math.max(140, 430 - p.y), 1120);
  p.y = Phaser.Math.Clamp(p.y + v.y * n, 230, 610);
}
const player = { x: 390, y: 400 };
class Doll {
  hp: number;
  max: number;
  wait = 1 + Math.random();
  warn = 0;
  strike = 0;
  from = { x: 0, y: 0 };
  hit = 0;
  kind = 0;
  target = { ...player };
  constructor(
    public x: number,
    public y: number,
    public type: string,
    hp: number,
  ) {
    this.hp = this.max = hp;
    if (type === "bird") this.wait = .6 + Math.random() * .5;
  }
  get boss() {
    return this.type === "ivao" || this.type === "badger" || this.type === "boss" || this.type === "rival";
  }
  get bow() {
    return this.type === "bow";
  }
}
type Shot = Point & { v: Point; enemy: boolean; cone?: boolean; volley?: Set<Doll> };
let enemies: Doll[] = [],
  shots: Shot[] = [],
  keys = new Set<string>(),
  stick = { x: 0, y: 0 },
  joystick = -1;
let cut = 0, cargo = 100;
const forestStage = 9;
let glade = 0,
  glades: { foes: Doll[]; items: Item[] }[] = [];
let squad: Squad | undefined;
const examStage = 10;
let exam: Exam | undefined;
function examBrief() {
  const step = data.examStep;
  const back: [string, () => void] = ["В деревню", visit];
  if (step < 3) return progress.show("I · Следопыт",
    "Ивао · Найди три флага. Следуй за золотыми отпечатками, обходи ловушки. Время есть!<br>Двигайся джойстиком или WASD. Осмотр · E или кнопка справа.",
    [["К флагу " + (step+1), () => start(examStage)], back]);
  if (step < 5) {
    const actions: [string, () => void][] = [];
    function wave(order:number) {
      if(step===3) data.examFirst=order;
      save();
      start(examStage);
    }
    const order = step===3 ? data.examFirst : 3-data.examFirst;
    if(!order || order===1)
      actions.push(["Сэйро, прикрой!", () => wave(1)]);
    if(!order || order===2)
      actions.push(["Кедрик, выноси!", () => wave(2)]);
    return progress.show("II · Два дела сразу",
      (actions.length===2 ? "Выбери порядок." : step===4 ? "Первая цель зачтена!" : "Продолжим!") +
      " Отдай приказ в бою · E или портрет.<br>Сэйро отвлечёт стрелка на 3 с. Беги вправо со свитком.<br>Кедрик вынесет раненого. Отгони кукол от носилок.",
      [...actions, back]);
  }
  progress.show("III · Испытание наставника",
    "Ивао · Уходи из сектора посоха и с линий веера.<br><b>📜 Свиток над головой</b> — встань в круг или позови Сэйро! Сначала попробуем без спешки.",
    [["Бой с Ивао", () => start(examStage)], back]);
}
function credit() {
  data.examStep++;
  save();
  beep(880);
  if (data.examStep<3) start(examStage);
  else examBrief();
}
function graduate() {
  if (beforeTrial) return trialReport("Победа");
  const repeat = data.chunin;
  data.chunin = true;
  data.level = Math.max(16,data.level);
  data.examStep = data.examFirst = 0;
  save();
  progress.show("Глава 1 завершена", "Ивао · Ты видишь всю команду. Веди, тюнин!<br>" +
    (repeat ? "Повтор пройден · награды уже получены" :
    "Тюнин · Ур. 16 · ◆ Знак командира и нашивка<br>В профиле тебя ждёт улучшение."),
    [["Персонаж", () => { visit(); progress.profile(); }], ["В деревню", visit]]);
}

function signal() {
  if (exam?.signal()) beep(810);
  if (squad?.signal(player, enemies)) beep(810);
}
function advanceTeam() {
  const part = squad!;
  if (part.boss || (!part.night && part.index === 2)) return next();
  if (part.night) data.gates++;
  else data.post++;
  save();
  const last = part.index === 1;
  progress.show(part.heading + " ✓", part.night && last
    ? "Затворы закрыты! Зови Сэйро до тарана или подведи командира к столбу и уйди в сторону."
    : !part.night && last ? "Сначала отвлеки часового, затем зови Кедрика у колеса."
    : "Подойди к колесу. Дай Кедрику сигнал и отгони кукол на три секунды.",
    [["Дальше", () => start(8)], ["В деревню", visit]]);
}
function retreatChoice() {
  const part = squad!;
  progress.show("Командир отступает!", "Кедрик застрял у затвора. Как поступишь?", [
    ["Помочь Кедрику · щит на один удар", () => { part.shield = true; }],
    ["Догнать · 2,5 с на атаку", () => { part.stun = 2.5; }],
  ]);
}
const knots = () => stage === 8 && data.active === KNOTS;
const delivery = () => stage === 8 && data.active === CART;
const chasing = () => delivery() && !data.cartReady;
let pack = 0,
  stage = -1,
  hp = 100,
  chakra = 50,
  rage = 0,
  power = 0,
  inv = 0,
  combo = 0,
  walk = 0,
  dir = 1,
  elapsed = 0,
  kills = 0,
  notice = "",
  timer = 0;
let cooldown = [0, 0, 0, 0, 0],
  dash = -1,
  velocity = { x: 0, y: 0 },
  spin = 0,
  spinDir = 1;
const turnDuration = 0.48;
const maxHP = () => progress.maxHP(),
  maxMP = () => progress.maxMP();
let dashPressed = false;
function clear() {
  dashPressed = false;
  keys.clear();
  joystick = -1;
  stick = { x: 0, y: 0 };
  pointers.clear();
}
function panel(
  title: string,
  body: string,
  options: [string, () => void][],
  intro = false,
) {
  clear();
  let tag = intro ? "article" : "section";
  screen.innerHTML =
    "<" + tag + ">" + title + "<p>" + body + "</p></" + tag + ">";
  for (let [name, fn] of options) {
    let b = document.createElement("button");
    b.textContent = name;
    screen.firstChild!.appendChild(b);
    b.onclick = () => {
      enableEffects();
      screen.replaceChildren();
      fn();
    };
  }
  if (intro || options.some(([name])=>name==="Продолжить"))
    soundButton(screen.firstElementChild!, !tour);
}
const rank = () => (data.chunin ? "Тюнин" : data.won ? "Генин" : "Ученик") + "  •  Ур. " + data.level;
const expand = document.querySelector<HTMLButtonElement>("#expand")!;
const installed = matchMedia(
  "(display-mode: standalone), (display-mode: fullscreen)",
);
const root = document.documentElement;
const installTip =
  "Чтобы убрать панель браузера, добавь игру на главный экран и открой с иконки. На iPhone в Safari нажми «Поделиться» → «На экран Домой». На Android в меню Chrome выбери «Установить приложение» или «Добавить на главный экран».";

async function fullscreen(manual: boolean) {
  if (document.fullscreenElement || installed.matches) return;
  try {
    await root.requestFullscreen({ navigationUI: "hide" });
  } catch {
    // The browser may reserve fullscreen for video or deny this request.
    if (manual) window.alert(installTip);
  }
}
function refreshExpand() {
  expand.hidden = installed.matches || !!document.fullscreenElement;
  expand.textContent = document.fullscreenEnabled
    ? "На весь экран"
    : "Как убрать панели?";
}
expand.onclick = () => fullscreen(true);
installed.addEventListener("change", refreshExpand);
document.addEventListener("fullscreenchange", refreshExpand);
refreshExpand();

const bossStage = 7;

function retryBoss() {
  if (data.bossRetry) ({ kills, elapsed } = data.bossRetry);
  start(bossStage);
}

const progress = missions(data, save, panel);
const town = village(
  data.village,
  save,
  panel,
  menu,
  () => start(0),
  data,
  progress,
  () => start(8),
  () => start(forestStage),
  examBrief,
  tour ? labMenu : undefined,
  beginArena,
);
function beginArena() {
  data.bossRetry = null;
  data.toArena = false;
  elapsed = kills = 0;
  start(3);
}
function visit() {
  squad = undefined;
  exam = undefined;
  stage = -2;
  if (navigator.maxTouchPoints && document.fullscreenEnabled)
    void fullscreen(false);
  town.enter();
}
window.addEventListener("pagehide", () => {
  if (stage === -2) town.flush();
});
let practice = false;
function training(done = false) {
  stage = -1;
  panel("<h2>" + (done ? "Получилось!" : "Тренировка") + "</h2>",
    "Выбери один приём. Тренировка не изменит ход экзамена.", [
      ...["Удар", "Сюрикен", "Рывок"].map((name, i): [string, () => void] =>
        [name, () => { practice = true; start(i); }]),
      ["В меню", menu],
    ]);
}
function resumeAcademy() {
  const a = data.academy;
  kills = a.kills;
  elapsed = a.seconds;
  start(a.stage, a.pack, true);
  if (a.perk) choosePerk();
}
function menu() {
  practice = false;
  const a = data.academy;
  const point = a.perk ? "Улучшение" : a.stage === 6 ? "Хвост" : "Волна " + (a.stage - 2) + " · " + (a.pack + 1) + "/4";
  squad = undefined;
  exam = undefined;
  stage = -1;
  panel(
    "<small>ДЕРЕВНЯ СКРЫТОЙ ПЛОТИНЫ</small><h1>БОБРУТО</h1><h2>ПУТЬ НИНДЗЯ</h2>",
    rank() +
      (data.won
        ? data.chunin ? "<br>Глава 1 завершена" : "<br>Выпускной экзамен сдан · Путь генина"
        : data.toArena ? "<br>Обучение пройдено · Полигон у плотины" : "<br>Глава 1 · Выпускной экзамен") +
      " · v0.8.0",
    [
      ...(data.won ? [["В деревню", visit] as [string, () => void]] : []),
      [
        data.bossRetry ? "Реванш со Стражем" : a.stage ? "Продолжить · " + point : data.toArena ? "К полигону" : data.won ? "Повторить выпускной экзамен" : "Начать обучение  ▶",
        () => {
          if (navigator.maxTouchPoints && document.fullscreenEnabled)
            void fullscreen(false);
          if (data.bossRetry) retryBoss();
          else if (a.stage) resumeAcademy();
          else if (data.toArena) visit();
          else if (data.won) beginArena();
          else if (data.prologueSeen) start(0);
          else prologue(screen, false, () => {
            data.prologueSeen = true;
            save();
            clear();
            start(0);
          });
        },
      ],
      ["Инвентарь", () => progress.bag(menu)],
      ["?", help],
      ["Тренировка", () => training()],
      ...(!tour && data.prologueSeen ? [["Пролог", () => prologue(screen, true, menu)] as [string, () => void]] : []),
      ...(data.bossRetry || a.stage
        ? [["Начать экзамен заново", () => panel("<h2>С начала?</h2>",
            "Вернёшься к первой кукле. Уровень и умения останутся.",
            [["Начать заново", () => start(0)], ["Назад", menu]])] as [string, () => void]]
        : []),
    ],
    true,
  );
}
function help() {
  panel(
    "<h2>Как играть</h2>",
    "WASD или джойстик слева — движение<br>ЛКМ / J — палка · ПКМ / K — сюрикен · Пробел — рывок<br>Q — хвостовой удар · R — пробуждение · Esc — пауза<br>Удерживай атаку. Герой целится в ближайшего врага.<br>Выходи из красных зон. Синие повязки у стрелков.<br>После поражения уровень и навыки остаются.",
    [["Назад", menu]],
  );
}
// Retain the village object shared by missions and town. A trial replaces only
// combat fields, never consumes items and cannot reach quest or exam rewards.
let beforeTrial: typeof data | undefined;
let hitsTaken = 0;
function labMenu() {
  squad = undefined;
  exam = undefined;
  if (!tour) return;
  if (beforeTrial) Object.assign(data, beforeTrial);
  beforeTrial = undefined;
  stage = -1;
  panel("<small>ОСМОТР · БЕЗ СОХРАНЕНИЯ</small><h2>Тест баланса</h2>", "", [
    ["Начать бой", trial],
    ["В деревню", visit],
  ]);
  configure(screen.querySelector("section")!);
}
function trial() {
  if (!tour) return;
  beforeTrial ??= { ...data };
  Object.assign(data, buildFighter(), { charm: null });
  const f = matchup();
  elapsed = kills = hitsTaken = 0;
  start(f.mentor ? examStage : f.guardian ? bossStage : 8);
  if (f.dummy) enemies = [new Doll(900, 400, f.melee ? "melee" : "bow", f.hp)];
  if (f.second) {
    enemies[0].hp /= 2;
    if (squad) squad.phase2 = true;
    if (exam) exam.startSecondPhase(false);
  }
  if (navigator.maxTouchPoints && document.fullscreenEnabled && !document.fullscreenElement)
    void fullscreen(false);
}
function trialReport(title: string, paused = false) {
  const f = matchup();
  const options: [string, () => void][] = [
    ["Повторить", trial],
    ["Настройки боя", labMenu],
  ];
  if (paused) options.unshift(["Продолжить", () => {}]);
  panel("<small>ТЕСТ БАЛАНСА</small><h2>" + title + "</h2>",
    f.name + " · " + rank() + " · " + elapsed.toFixed(1) + " с<br>" +
    "Здоровье героя " + Math.max(0, hp) + " / " + maxHP() +
    " · Врага " + Math.ceil(Math.max(0, enemies[0]?.hp ?? 0)) + " / " + f.hp +
    "<br>Пропущено ударов " + hitsTaken + " · Получено урона " + (maxHP() - hp),
    options);
}
function ramen(): [string, () => void][] {
  if (!data.village.ramen || hp >= maxHP()) return [];
  return [[
    data.village.ramen===1 ? "Последний рамен +40 · повторы без еды" : "Рамен +40",
    () => {
      hp = Math.min(maxHP(), hp + 40);
      data.village.ramen--;
      save();
    },
  ]];
}
function pause() {
  if (beforeTrial && !screen.childElementCount) return trialReport("Пауза", true);
  if (stage === -2 && !screen.childElementCount) return town.pause();
  if (exam && !screen.childElementCount)
    return progress.show("Право вести", "После выхода повторишь только текущий этап.",
      [["Продолжить", () => {}], ...(!exam.trail ? ramen() : []), ["В деревню", visit]]);
  if (stage === 8 && !screen.childElementCount) {
    const food = data.active !== 0 ? ramen() : [];
    return progress.show(
      jobs[data.active].name,
      delivery() && data.cartReady ? "Вор пойман. Можно вернуться к началу обороны." : "Выход в деревню начнёт испытание заново.",
      [["Продолжить", () => {}], ...food, ["В деревню", visit]],
    );
  }
  if (stage === forestStage && !screen.childElementCount) {
    const { wood, resin, mushroom } = data.loot;
    return progress.show(
      "Лес Тысячи Пней",
      "Древесина · " + wood + "　 Смола · " + resin + "　 Грибы · " + mushroom + "<br>Опыт · " + data.village.xp + "　 Собранное уже в рюкзаке.",
      [["Продолжить", () => {}], ...ramen(), ["В деревню", visit]],
    );
  }
  if (stage >= 0 && !screen.childElementCount)
    panel(
      "<h2>Перерыв на рамен</h2>",
      practice ? "Тренировку можно повторить в меню." :
      data.bossRetry ? "Реванш доступен в меню. Бой начнётся заново." :
      data.academy.stage ? "После выхода повторишь только эту группу." :
      "После выхода упражнения начнутся заново.",
      [
        ["Продолжить", () => {}],
        ["В меню", menu],
      ],
    );
}
const tasks = [
  "Подойди и бей палкой · J",
  "Разбей мишень сюрикенами · K",
  "Уйди рывком от выстрела · Пробел",
  "Волна 1 / 3  ·  Ближний бой",
  "Волна 2 / 3  ·  Стрелки",
  "Волна 3 / 3  ·  Смешанный бой",
  "Ударь хвостом рядом с куклой · Q",
  "Деревянный страж",
];
function checkpointAcademy(perk = false) {
  data.academy = { stage, pack, kills, seconds: Math.floor(elapsed), perk };
  save();
}
function start(n: number, round = 0, restoring = false) {
  squad = undefined;
  exam = undefined;
  pack = round;
  stage = n;
  shots = [];
  enemies = [];
  timer = 0;
  notice = "";
  entrance = n === bossStage && !beforeTrial ? 1.5 : 0;
  if (n === 0) {
    if (!practice && (data.bossRetry || data.academy.stage)) {
      data.academy.stage = 0;
      data.bossRetry = null;
      save();
    }
    elapsed = kills = 0;
  }
  if (!restoring && !beforeTrial && n >= 3 && n <= bossStage) {
    if (n === bossStage) {
      data.academy.stage = 0;
      data.bossRetry = { kills, elapsed };
      save();
    } else {
      if (n === 6) data.tail = true;
      checkpointAcademy();
    }
  }
  if ((n === 3 && !round) || restoring || practice || n === 0 || n === examStage || n === bossStage || n === forestStage || (n === 8 && !round)) {
    hp = maxHP();
    chakra = maxMP();
    walk = rage = power = inv = spin = combo = 0;
    dash = -1;
    dir = 1;
    cooldown.fill(0);
  }
  Object.assign(player, { x: 380, y: 400 });
  if (n === examStage) {
    elapsed = kills = 0;
    exam = new Exam(beforeTrial ? 5 : data.examStep,data.examFirst);
    Object.assign(player,{x:330,y:410});
    if (exam.duel) enemies = [new Doll(820,410,"ivao",bosses.ivao.hp)];
    else if (exam.carry) enemies = [new Doll(800,280,"bow",100)];
    else if (!exam.trail) enemies = [new Doll(710,385,"melee",145),new Doll(820,480,"melee",145)];
    return;
  }
  if (n === forestStage) {
    elapsed = kills = 0;
    glade = 0;
    glades = Array.from({ length: gladeCount }, (_, i) => ({
      foes: gladePlan(i).foes.map(([type, x, y]) => new Doll(x, y, type, foeHP[type])),
      items: makeItems(i),
    }));
    enterGlade(0, 250);
    return;
  }
  if (n === 8) {
    if (!round) elapsed = kills = 0;
    if (data.active === SIGNAL || data.active === NIGHT) {
      const night = data.active === NIGHT;
      squad = new Squad(night, night ? data.gates : data.post);
      if (squad.boss) enemies = [new Doll(830,415,"badger",bosses.badger.hp)];
      else if (squad.first) enemies = [new Doll(680,410,"dummy",48), new Doll(980,320,"bow",100)];
      else {
        enemies = [new Doll(950,440,"melee",145)];
        if (night || data.post === 2) enemies.push(new Doll(990,285,"bow",100));
        if (squad.index===2 || (night && data.gates)) enemies.push(new Doll(860,555,"melee",145));
      }
      return;
    }
    if (knots()) {
      cut = 0;
      enemies = [new Doll(300,535,"bow",95), new Doll(1060,270,"bow",95)];
      return;
    }
    if (delivery()) {
      if (!round) cargo = 100;
      if (chasing()) return;
      Object.assign(player, {x: 625, y: 315});
      enemies = [new Doll(225,390,"melee",110), new Doll(1060,475,"melee",110)];
      if (round) enemies.push(new Doll(620,240,"bow",100), new Doll(1020,270,"melee",110));
      notice = round ? "Волна 2 · Береги груз!" : "Вор пойман! Защити тележку";
      timer = 1.4;
      return;
    }
    if (data.active === 2) enemies.push(new Doll(940, 410, "rival", bosses.rival.hp));
    else {
      const types = data.active === 0 ? "ddd" : ["mmm", "bbmm", "mbmbm"][round];
      Array.from(types).forEach((t, i) =>
        enemies.push(
          new Doll(
            645 + 140 * (i % 3),
            245 + (i * 330) / (types.length - 1),
            t === "d" ? "dummy" : t === "b" ? "bow" : "melee",
            t === "d" ? 16 : 180 + round * 45,
          ),
        ),
      );
    }
    return;
  }
  if (n < 3)
    enemies.push(
      new Doll(
        n === 0 ? 590 : 890,
        400,
        n === 2 ? "bow" : "dummy",
        n === 0 ? 50 : 30,
      ),
    );
  else if (n === bossStage) {
    enemies.push(new Doll(900, 400, "boss", bosses.boss.hp));
  } else {
    if (n === 6) chakra = maxMP();
    const types = ["", "", "", "mmm", "bbb", "mmbbm", "ddd"][n];
    Array.from(types).forEach((t, i) =>
      enemies.push(
        new Doll(
          650 +
            ((i + round) % 2) * 320 +
            (round ? Math.random() * 160 - 80 : 0),
          245 + (((i + round) % types.length) * 340) / (types.length - 1),
          t === "b" ? "bow" : t === "m" ? "melee" : "dummy",
          n === 6 ? 40 : 155 + round * 25,
        ),
      ),
    );
  }
}
function enterGlade(i: number, x: number) {
  if (stage === forestStage && glades[glade] && i !== glade) glades[glade].foes = enemies;
  glade = i;
  enemies = glades[i].foes;
  shots = [];
  inv = 0.8;
  Object.assign(player, { x, y: 410 });
}
function tell(text: string) {
  notice = text;
  timer = 1.8;
}
function collect(kind: keyof Loot) {
  data.loot[kind]++;
  beep(760);
  tell("+1 · " + lootNames[kind] + " · всего " + data.loot[kind]);
  save();
}
function slain(d: Doll) {
  if (!isBeast(d.type)) return;
  const first = !data.bestiary[d.type]++;
  const loot = d.type === "log" ? "wood" : "resin";
  const grown = progress.gain(beastXP);
  collect(loot);
  tell("+" + beastXP + " опыта · +1 " + lootNames[loot].toLowerCase());
  if (grown) tell("Уровень " + data.level + "! Улучшение ждёт в журнале");
  else if (first) tell("Новая запись в бестиарии · " + beasts[d.type].name);
}
// Returns true when the hero leaves the current glade.
function exploreForest(v: Point) {
  const here = glades[glade];
  here.items = here.items.filter((item) => {
    if (dist(item, player) > 48) return true;
    collect(item.kind);
    return false;
  });
  const onTrail = Math.abs(player.y - 410) < 95;
  if (onTrail && v.x < 0 && player.x <= 142) {
    if (glade) enterGlade(glade - 1, 1010);
    else visit();
    return true;
  }
  if (onTrail && v.x > 0 && player.x >= 1118) {
    if (glade === gladeCount - 1) tell("Тропу завалило пнями. Дальше пока не пройти");
    else if (enemies.length) tell(enemies.every(asleep) ? "Одно из брёвен явно притворяется" : "Сначала разберись с обитателями поляны");
    else {
      enterGlade(glade + 1, 250);
      return true;
    }
  }
  return false;
}
function lostMission(tip = "") {
  progress.show(
    jobs[data.active].name,
    squad ? squad.heading + " · Начни этот этап заново. Предыдущие этапы зачтены." :
    chasing() ? "Вор скрылся! Перехвати его рывком на повороте." :
    delivery() ? (cargo <= 0 ? "Тележка разбита!" : "Бобруто устал!") + " Повтори оборону без погони." :
    data.active === 2 && tip ? tip :
    data.active === 0
      ? "Время вышло! Попаданий " + kills + " из 9."
      : "Испытание не пройдено. Можно попробовать снова.",
    [
      ["Повторить", () => start(8)],
      ["В деревню", visit],
    ],
  );
}
function next() {
  if (practice) return training(true);
  if (beforeTrial) return trialReport("Победа");
  if (stage === 8) {
    if (((data.active === 0 || data.active === 1) && pack < 2) || (delivery() && pack === 0)) {
      hp = Math.min(maxHP(), hp + 25);
      start(8, pack + 1);
      return;
    }
    visit();
    progress.finish(data.active);
    return;
  }
  beep(840);
  if (stage === 2) {
    if (data.won) return beginArena();
    data.toArena = true;
    Object.assign(data.village, { x: 888, y: 312, room: 0 });
    save();
    return visit();
  }
  if (stage >= 3 && stage <= 5 && pack < 3) {
    hp = Math.min(maxHP(), hp + 30);
    start(stage, pack + 1);
    return;
  }
  if (stage === bossStage) {
    data.bossRetry = null;
    const repeat = data.won;
    data.won = true;
    data.level = Math.max(6, data.level);
    save();
    panel(
      repeat ? "<h2>Выпускной экзамен сдан повторно</h2>" : "<h2>Экзамен сдан! Ты генин!</h2>",
      (repeat ? rank() : '<span class="headband">≋</span><br>Ивао вручает тебе повязку генина!<br>Катана в рюкзаке. Не грызть!') +
        "<br>" + kills + " кукол · " + Math.floor(elapsed) + " с",
      [
        ["В деревню", visit],
        ["Путь ниндзя", () => progress.path(visit, "В деревню")],
        ["Повторить выпускной экзамен", beginArena],
      ],
    );
    return;
  }
  if (stage >= 3 && data.level < stage - 1) {
    checkpointAcademy(true);
    choosePerk();
  } else start(stage + 1);
}
function choosePerk() {
  const perks = [
    ["str", "Сила +20%"],
    ["mana", "Чакра +25"],
    ["speed", "Скорость +15%"],
    ["hp", "Здоровье +25"],
  ] as const;
  panel(
    "<h2>Уровень " + (data.level + 1) + "</h2>",
    "Выбери одно постоянное улучшение",
    Phaser.Utils.Array.Shuffle([...perks])
      .slice(0, 3)
      .map(([k, name]) => [
        name,
        () => {
          data[k]++;
          data.level++;
          hp = maxHP();
          start(stage + 1);
        },
      ]),
  );
}
const acts = ["KeyJ", "KeyK", "Space", "KeyQ", "KeyR"];
const buttons = [
  [1050, 621, 58],
  [1176, 540, 49],
  [906, 637, 46],
  [1024, 487, 47],
  [1172, 405, 47],
];
const pointers = new Map<number, string>();
function pos(e: PointerEvent) {
  let r = main.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * 1280) / r.width,
    y: ((e.clientY - r.top) * 720) / r.height,
  };
}
function drag(e: PointerEvent) {
  let p = pos(e);
  if (e.pointerId === joystick) stick = unit(p.x - 146, p.y - 565);
}
main.oncontextmenu = (e) => e.preventDefault();
main.onpointerdown = (e) => {
  if (blocked() || screen.childElementCount) return;
  let p = pos(e);
  if (stage === -2 && town.pointer(p.x, p.y)) return;
  if (p.y < 101 && p.x > 1160) return pause();
  if (exam?.button && p.x>=975 && p.x<=1257 && p.y>=105 && p.y<=189) return signal();
  if (squad?.buttonHit(p)) return signal();
  main.setPointerCapture(e.pointerId);
  const idx = buttons.findIndex(([x, y, r]) => dist(p, { x, y }) < r + 9);
  if (stage !== -2 && idx >= 0) {
    if (idx === 2) dashPressed = true;
    pointers.set(e.pointerId, acts[idx]);
  }
  else if (p.x < 370 && p.y > 375 && e.pointerType !== "mouse") {
    joystick = e.pointerId;
    drag(e);
  } else if (e.pointerType === "mouse")
    pointers.set(e.pointerId, e.button === 2 ? "KeyK" : "KeyJ");
};
main.onpointermove = drag;
main.onpointerup = main.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  if (e.pointerId === joystick) {
    joystick = -1;
    stick = { x: 0, y: 0 };
  }
};
window.onkeydown = (e) => {
  if (blocked() || e.target instanceof HTMLButtonElement && e.target.closest("#storage")) return;
  if (e.code === "KeyR" && !e.repeat && screen.querySelector("#awaken"))
    return screen.querySelector<HTMLButtonElement>("#awaken")!.click();
  if (stage === -2 && !screen.childElementCount) {
    keys.add(e.code);
    if (!e.repeat) town.key(e.code);
    if (["Space", "Enter"].includes(e.code)) e.preventDefault();
    return;
  }
  if ((squad || exam) && e.code === "KeyE" && !screen.childElementCount && !e.repeat) return signal();
  if (e.code === "Space" && !e.repeat && !screen.childElementCount) dashPressed = true;
  if (e.code === "Escape") pause();
  else if (!screen.childElementCount) keys.add(e.code);
};
window.onkeyup = (e) => keys.delete(e.code);
const conflict = interruptions(clear, () =>
  stage >= 0 && !screen.childElementCount ||
  stage === -2 && (!screen.childElementCount || !!screen.querySelector(".timer,.pond"))
);
const held = (s: string) =>
  keys.has(s) || Array.from(pointers.values()).includes(s);
function hurt(n: number, tip = "") {
  if (inv > 0) return;
  if (squad?.shield) { squad.shield = false; inv = .72; beep(540); return; }
  hp -= n;
  if (beforeTrial) hitsTaken++;
  inv = 0.72;
  rage = Math.min(100, rage + 15);
  beep(102);
  if (hp <= 0) {
    if (beforeTrial) return trialReport("Поражение");
    if (exam) return progress.show("Ещё попытка", "Ивао · Зачёты на месте. Попробуем ещё раз?",
      [["Повторить", () => start(examStage)], ["В деревню", visit]]);
    if (stage === 8) return lostMission(tip);
    if (stage === forestStage)
      return progress.show("Лес победил", "Бобруто проснулся на опушке. Собранное осталось в рюкзаке.", [
        ["Ещё раз", () => start(forestStage)],
        ["В деревню", visit],
      ]);
    const atBoss = stage === bossStage;
    if (atBoss) {
      data.bossRetry = { kills, elapsed };
      save();
    }
    panel(
      "<h2>Бобруто вырубился</h2>",
      (atBoss
        ? "Остался только Страж! " + tip + "<br>"
        : "Начни с этой же группы. ") +
        rank() +
        "<br>Побеждено кукол: " +
        kills +
        " · " +
        Math.floor(elapsed) +
        " с<br>Уровень и способности остаются у героя.",
      [
        atBoss
          ? ["Реванш со Стражем", retryBoss]
          : ["Повторить группу", resumeAcademy],
        ["Меню", menu],
      ],
    );
  }
}
function hit(d: Doll, n: number) {
  if (squad?.first && squad.needCall && d.type==="dummy") return;
  d.hp -= n * (power > 0 ? 2 : 1);
  if (exam?.duel) d.hp = Math.max(exam.healthFloor,d.hp);
  d.hit = 0.11;
  rage = Math.min(100, rage + 4);
  beep(310);
}
// A sleeping log is never targeted, otherwise auto-aim would expose the ambush.
function forestTarget(v: Point): Point {
  const seen = enemies.filter((d) => !asleep(d)).sort((a, b) => dist(a, player) - dist(b, player));
  return seen[0] ?? { x: player.x + (v.x || (v.y ? 0.01 * dir : dir)), y: player.y + v.y };
}
const dashWindow = () => shots.some(s => s.enemy && dist(s, player) < 275);
function awaken() {
  power = 9;
  rage = 0;
  beep(150);
}
let entrance = 0;
function tick(dt: number) {
  if (entrance > 0) {
    entrance = Math.max(0, entrance - dt);
    return;
  }
  if (exam?.lesson) return;
  elapsed += dt;
  const archery = stage === 8 && data.active === 0;
  if (archery) {
    if (elapsed >= 45) return lostMission();
    for (const d of enemies)
      d.y = 410 + Math.sin(elapsed * (1.15 + 0.4 * pack) + d.x) * 150;
  }
  inv -= dt;
  power -= dt;
  dash -= dt;
  spin -= dt;
  timer -= dt;
  cooldown = cooldown.map((v) => v - dt);
  chakra = Math.min(maxMP(), chakra + dt * 6);
  let v = unit(
    stick.x + Number(held("KeyD")) - Number(held("KeyA")),
    stick.y + Number(held("KeyS")) - Number(held("KeyW")),
  );
  const target = chasing() ? thief(elapsed) : stage === forestStage ? forestTarget(v) : enemies.reduce<Point>((a,b) =>
    dist(player, a) < dist(player, b) ? a : b, knots() ? ropes[cut] : enemies[0] ?? {x:player.x+dir,y:player.y});
  let aim = unit(target.x - player.x, target.y - player.y);
  dir = aim.x < 0 ? -1 : 1;
  const dashNow = dashPressed || held("Space");
  dashPressed = false;
  if (dashNow && cooldown[2] <= 0) {
    velocity = v.x || v.y ? v : chasing() ? aim : { x: -dir, y: 0 };
    dash = 0.18;
    inv = progress.skill(0) ? 0.66 : 0.36;
    cooldown[2] = progress.skill(1) ? 0.85 : 1.25;
    beep(550);
    if (stage === 2 && dashWindow()) {
      next();
      return;
    }
  }
  if (v.x || v.y) walk += dt * 16;
  else walk = 0;
  move(
    player,
    dash > 0 ? velocity : v,
    dt * (dash > 0 ? 900 : 230 * (1 + data.speed * 0.15)),
  );
  if (exam?.trail) { if (exam.fork(player)) credit(); return; }
  if (stage === forestStage && exploreForest(dash > 0 ? velocity : v)) return;
  if (chasing()) {
    if (dist(player, target) < 70) {
      data.cartReady = true;
      save();
      start(8);
    } else if (elapsed >= chaseTime) lostMission();
    return;
  }
  if (
    held("KeyJ") &&
    cooldown[0] <= 0 &&
    !archery &&
    stage !== 1 &&
    stage !== 2 &&
    stage !== 6
  ) {
    combo = cooldown[0] < -0.5 ? 1 : (combo % 3) + 1;
    cooldown[0] = data.katana ? 0.29 : 0.36;
    if (knots()) {
      const i = ropes.findIndex((r,i) => i >= cut && dist(player,r) < (data.katana ? 140 : 115));
      if (i === cut) {
        beep(640 + cut * 140);
        if (++cut === ropes.length) return next();
        notice = "Готово! К узлу " + (cut+1);
        timer = .7;
      } else if (i >= 0) {
        notice = "Узел затянулся! Сначала № " + (cut+1);
        timer = .8;
        cooldown[0] = .65;
      }
    }
    for (let d of enemies)
      if (dist(d, player) < (d.boss ? 150 : 115) + (data.katana ? 25 : 0))
        hit(
          d,
          (data.katana ? (combo === 3 ? 28 : 16) : (combo === 3 ? 26 : 15) + (progress.wearing(2) ? 8 : 0)) *
            (1 + data.str * 0.2),
        );
  }
  if (held("KeyK") && cooldown[1] <= 0 && ![0, 2, 6].includes(stage)) {
    cooldown[1] = progress.wearing(0) ? 0.56 : 0.68;
    const volley = progress.skill(3) ? new Set<Doll>() : undefined;
    shots.push({ ...player, v: aim, enemy: false, volley });
    if (volley)
      for (const angle of [-0.24, 0.24]) {
        const a = Math.atan2(aim.y, aim.x) + angle;
        shots.push({
          ...player,
          v: { x: Math.cos(a), y: Math.sin(a) },
          enemy: false, volley,
        });
      }
    beep(680);
  }
  if (
    !archery &&
    data.tail &&
    held("KeyQ") &&
    chakra >= (progress.skill(5) ? 15 : 20) &&
    cooldown[3] <= 0 &&
    stage >= 3
  ) {
    chakra -= progress.skill(5) ? 15 : 20;
    cooldown[3] = 1.6;
    spin = turnDuration;
    spinDir = dir;
    for (let d of enemies)
      if (dist(d, player) < (progress.skill(5) ? 245 : 185)) {
        hit(d, progress.skill(4) ? 80 : 55);
        if (!d.boss && d.type !== "bird") move(d, unit(d.x - player.x, d.y - player.y), 90);
      }
  }
  if (
    data.awake &&
    (stage === bossStage || exam || stage === forestStage || (stage === 8 && !archery)) &&
    rage >= 100 &&
    held("KeyR") &&
    power <= 0
  ) {
    awaken();
  }
  for (let s of shots) {
    let speed = s.enemy ? 255 : 690;
    s.x += s.v.x * speed * dt;
    s.y += s.v.y * speed * dt;
    if (s.enemy && dist(s, player) < 30) {
      if (stage !== 2) hurt(exam?.duel ? 10 : 8, exam?.duel ? "Веер Ивао · уйди с линии броска." : stage === bossStage ? "Волна снарядов · ищи просвет между лучами."
        : "Веер Сэйро · уйди с пунктирных линий.");
      s.x = -999;
    }
    if (!s.enemy)
      for (let d of enemies)
        if (dist(s, d) < (d.boss ? 57 : 37)) {
          if (exam?.blocksShot) {
            s.x = -999;
            break;
          }
          if (s.volley?.has(d)) continue;
          s.volley?.add(d);
          hit(d, progress.skill(2) ? 24 : 16);
          s.x = -999;
          break;
        }
  }
  shots = shots.filter((s) => s.x > 0 && s.x < 1280 && s.y > 0 && s.y < 720);
  if (hp <= 0) return;
  enemies = enemies.filter((d) => {
    if (d.hp <= 0) {
      kills++;
      slain(d);
    }
    return d.hp > 0;
  });
  if (stage === forestStage) {
    glades[glade].foes = enemies;
  } else if (exam) {
    if (exam.duel) {
      if (!enemies.length) return graduate();
      const d = enemies[0];
      d.hit -= dt;
      exam.tick(dt,d,player,hurt,v => shots.push({x:d.x,y:d.y,v,enemy:true}),beep);
      if (exam.lesson) clear();
      return;
    }
    if (exam.wave(dt,player,enemies)) return credit();
  } else if (squad) {
    if (squad.boss && !enemies.length) return next();
    if (squad.update(dt, enemies)) return advanceTeam();
    if (squad.boss) {
      enemies[0].hit -= dt;
      squad.tickBoss(dt, enemies[0], player, hurt, retreatChoice);
      return;
    }
  } else if (!enemies.length && !knots()) return next();
  for (let d of enemies) {
    d.hit -= dt;
    d.strike -= dt;
    if (d.type === "dummy") continue;
    if (isBeast(d.type)) {
      beastTick(d, enemies, player, glade, dt, {
        move: (v, n) => move(d, v, n),
        hurt,
        shoot: (v) => shots.push({ x: d.x, y: d.y - 25, v, enemy: true, cone: true }),
      });
      if (hp <= 0) return;
      continue;
    }
    for (const other of enemies)
      if (other !== d && dist(d, other) < 75)
        move(d, unit(d.x - other.x, d.y - other.y), dt * 85);
    const raider = delivery() && !d.bow;
    if (exam && d.bow && exam.cover>0) { d.warn=0; d.wait=.5; continue; }
    const goal = raider ? cart : exam && !d.bow && dist(player,d)>115 ? exam.stretcher : squad?.goal(d,player) ?? player;
    let near = dist(goal, d),
      toward = unit(goal.x - d.x, goal.y - d.y),
      fast = d.boss && d.hp <= d.max / 2;
    if (fast && stage === bossStage && !data.awake) {
      data.awake = true;
      rage = 100;
      save();
      if (!beforeTrial) {
        panel("<h2>Один хвост!</h2>",
          "Бой на паузе. Оранжевая полоска полна!<br>Нажми «Зверь» или R. Урон удвоится на 9 секунд.",
          [["Зверь", awaken], ["Продолжить без силы", () => {}]]);
        const button = screen.querySelector("button")!;
        button.id = "awaken";
        button.focus();
        return;
      }
    }
    if (d.warn > 0) {
      d.warn -= dt;
      if (d.warn <= 0) {
        d.strike = 0.32;
        d.from = { x: d.x, y: d.y };
        if (raider) {
          if (dist(d, cart) < 130) {
            cargo = Math.max(0,cargo - 12);
            beep(135);
            if (!cargo) return lostMission();
          }
        } else if (d.type === "rival") {
          if (d.kind === 2) {
            for (const v of fan(d)) shots.push({ x: d.x, y: d.y, v, enemy: true });
          } else if (rivalHit(d, player)) hurt(d.kind === 3 ? 16 : 18,
            d.kind === 3 ? "Крест Сэйро · отскочи по диагонали."
            : d.kind === 1 ? "Взмах Сэйро · уйди за его спину."
            : "Кольцо Сэйро · в центре безопасно.");
        } else if (d.bow)
          shots.push({
            x: d.x,
            y: d.y,
            v: unit(d.target.x - d.x, d.target.y - d.y),
            enemy: true,
          });
        else if (d.kind === 2) {
          const connects = ramHit(d, d.target, player);
          d.x = d.target.x;
          d.y = d.target.y;
          if (connects) hurt(16, "Таран · сделай рывок вбок.");
        } else if (d.kind === 3) {
          for (const v of volley) shots.push({x:d.x, y:d.y, v, enemy:true});
        } else if (dist(player, d.kind === 1 ? d : d.target) < radius(d))
          hurt(d.boss ? 18 : 10, "Удар по площади · выйди из красного круга.");
        d.wait = d.bow ? 1.8 : fast ? 0.55 : 1.1;
        if (hp <= 0) return;
      }
    } else {
      d.wait -= dt;
      if (d.bow && stage > 2 && near < 195) move(d, toward, -dt * 72);
      if (!d.bow && near > 85) move(d, toward, dt * (fast ? 170 : 105));
      if (d.wait <= 0 && (d.bow || near < 115 || d.boss)) {
        d.kind = d.boss ? (d.kind + 1) % 4 : 0;
        d.target = { ...goal };
        d.from = { x: d.x, y: d.y };
        d.warn = fast ? bosses[d.type === "boss" ? "boss" : "rival"].fastWindup : 0.85;
      }
    }
  }
}
function radius(d: Doll) {
  return d.boss ? (d.kind === 1 ? 190 : 105) : 75;
}
function draw() {
  if (stage >= 3 && stage <= bossStage) polygon(stage === bossStage ? Math.min(1, (1.5 - entrance) * 2) : 0);
  else if (stage !== forestStage && !exam?.trail) c.drawImage(ground, 0, 0);
  if (stage < 0) {
    hero(950, 627, 4.75, 0, 0, data.won, false, false, 0, 0, data.katana, data.chunin, progress.wearing(1));
    return;
  }
  if (stage === forestStage) drawForest(glade, glades[glade].items, !enemies.length, elapsed);
  exam?.floor(elapsed,player,enemies[0]);
  squad?.drawFloor(elapsed,enemies[0]);
  if (knots()) drawRopes(cut, elapsed);
  if (chasing()) drawThief(elapsed);
  else if (delivery()) drawCart(cargo);
  for (let d of enemies)
    if (isBeast(d.type)) drawWarning(d);
    else if (d.type === "rival" && (d.warn > 0 || d.strike > 0)) {
      rivalZone(c, d, Math.max(0,d.strike));
    } else if (d.warn > 0) {
      if (d.type === "boss" && d.kind >= 2) guardianWarning(c, d);
      else if (d.bow) {
        c.strokeStyle = "#e9232888";
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(d.x, d.y);
        c.lineTo(d.target.x, d.target.y);
        c.stroke();
      } else {
        let p = d.kind === 0 ? d.target : d;
        dot(p.x, p.y, radius(d), radius(d), "#f11b304a");
        c.strokeStyle = "#dc2222";
        c.lineWidth = 4;
        c.stroke();
      }
    }
  for (let d of enemies) {
    if (d.type === "ivao") exam!.mentor(d,elapsed);
    else if (d.type === "badger") squad!.drawBoss(d,player,elapsed);
    else if (d.type === "rival")
      drawRival(d.x, d.y, d.strike, d.hit, elapsed, player.x);
    else if (isBeast(d.type)) {
      drawBeast(d, player, elapsed);
      if (asleep(d)) continue;
    } else if (entrance > 0) {
      if (entrance <= 1) {
        c.save();
        c.translate(d.x - 260 * entrance, d.y - 230 * entrance);
        c.scale(1 - .67 * entrance, 1 - .67 * entrance);
        c.translate(-d.x, -d.y);
        puppet(d, elapsed + 1 - entrance);
        c.restore();
      }
    } else puppet(d, elapsed);
    if (!d.boss) {
      const y = isBeast(d.type) ? beastBarY(d) : d.y - 102;
      box(d.x - 36, y, 72, 9, "#301d29");
      box(d.x - 35, y + 1, (70 * d.hp) / d.max, 7, "#fa4534");
    } else {
      box(450, 92, 520, 18, "#381e28");
      box(452, 94, (516 * d.hp) / d.max, 14, "#e73323");
    }
  }
  let { x, y } = player;
  const turn = spin > 0 ? Math.max(0.001, 1 - spin / turnDuration) : 0;
  if (turn) sweep(x, y, turn, spinDir, power > 0);
  if (dash > -0.14) water(x, y, velocity.x, velocity.y);
  c.globalAlpha = inv > 0 ? 0.6 : 1;
  hero(
    x,
    y,
    turn ? spinDir : dir,
    Math.sin(walk),
    Math.max(0, cooldown[0] * (data.katana ? 3.7 : 3)),
    data.won,
    power > 0,
    cooldown[1] > 0.5,
    turn,
    elapsed,
    data.katana, data.chunin, progress.wearing(1),
  );
  c.globalAlpha = 1;
  for (let s of shots) {
    if (s.cone) {
      drawCone(s);
      continue;
    }
    dot(s.x, s.y - 25, 12, 12, s.enemy ? "#ff3e13" : "#12435b", 2);
    label("✦", s.x, s.y - 25, 23);
  }
  exam?.drawCover(player);
  c.shadowColor = "#241629";
  c.shadowBlur = 5;
  label(rank(), 179, 34, 21);
  [hp / maxHP(), chakra / maxMP(), rage / 100].forEach((value, i) => {
    box(157, 49 + i * 21, 181, 19, "#fff", 9, 3);
    box(
      159,
      51 + i * 21,
      177 * Math.max(value, 0),
      15,
      ["#f54e39", "#41dcff", "#ffac2d"][i],
    );
  });
  ["ОЗ " + Math.max(0,Math.ceil(hp)), "Чакра " + Math.floor(chakra), "Ярость " + Math.floor(rage) + "%"].forEach((text,i)=>{
    box(36,49+i*21,124,19,"#132637df",4);
    label(text,98,59+i*21,18);
  });
  c.shadowBlur = 0;
  box(399, 19, 686, 57, "#112033a6", 25);
  let task = tasks[stage];
  if (stage >= 3 && stage <= 5) task += "   •   " + (pack + 1) + "/4";
  if (stage === 8)
    task =
      knots() ? "Узел " + Math.min(3,cut+1) + "/3 · Подойди и бей" :
      chasing() ? "Догони вора · Рывок · " + Math.max(0, Math.ceil(chaseTime-elapsed)) + " с" :
      delivery() ? "Груз " + cargo + "% · Волна " + (pack+1) + "/2" :
      data.active === 0
        ? "Сюрикен ✦ / K · " + kills + "/9 · " + Math.ceil(45 - elapsed) + " с"
        : data.active === 1
          ? "Ореховая катастрофа · " + (pack + 1) + "/3"
          : "Поединок с Сэйро";
  else if (navigator.maxTouchPoints)
    task = [
      "Подойди к кукле и удерживай «Удар»",
      "Удерживай ✦ для броска сюрикена",
      "Жми «Рывок», когда снаряд близко",
      task,
      task,
      task,
      "У куклы нажми «Хвост»",
      task,
    ][stage];
  const promptDash = stage === 2 && cooldown[2] <= 0 && dashWindow();
  if (stage === 2) {
    const key = navigator.maxTouchPoints ? "«Рывок»" : "пробел";
    task = promptDash ? "Сейчас! Жми " + key :
      cooldown[2] > 0 ? "Рано! Дождись подсказки" : "Жди выстрела · Рывок · " + key;
  }
  if (stage === forestStage)
    task = "Лес · Поляна " + (glade + 1) + "/" + gladeCount + " · " +
      (enemies.some((d) => !asleep(d)) ? "Бой" : enemies.length ? "Здесь подозрительно тихо" : glade < gladeCount - 1 ? "Путь свободен" : "Лес затих");
  if (squad) task = squad.heading + " · " + squad.task();
  if (exam) task = exam.task() + (beforeTrial && enemies.length ? " · " + Math.ceil(enemies[0].hp) + " ОЗ" : "");
  if (beforeTrial && enemies.length && !exam) {
    const d = enemies[0];
    const phase = d.boss ? (d.hp <= d.max / 2 ? " II" : " I") : "";
    task = matchup().name + phase + " · " + Math.ceil(d.hp) + " ОЗ · " + Math.floor(elapsed) + " с";
  }
  if (main.ariaLabel !== task) main.ariaLabel = task;
  label(timer > 0 ? notice : task, 741, 49, squad || exam ? 23 : 28);
  squad?.drawButton(player);
  exam?.drawButton();
  dot(1215, 53, 37, 37, "#142d40");
  box(1203, 39, 8, 28, "white");
  box(1219, 39, 8, 28, "white");
  dot(146, 565, 99, 99, "#13273877");
  c.strokeStyle = "white";
  c.lineWidth = 3;
  c.stroke();
  dot(146 + stick.x * 57, 565 + stick.y * 57, 42, 42, "#ffefe3ad");
  buttons.forEach(([bx, by, r], i) => {
    if (
      ((chasing() || exam?.trail) && i !== 2) ||
      (stage === 8 && data.active === 0 && [0, 3, 4].includes(i)) ||
      (i === 3 && !data.tail) ||
      (i === 4 && (!data.awake || (stage !== bossStage && stage !== 8 && !exam && stage !== forestStage)))
    )
      return;
    const disabled =
      cooldown[i] > 0 ||
      (i === 3 && chakra < (progress.skill(5) ? 15 : 20)) ||
      (i === 4 && rage < 100);
    if (i === 2 && promptDash) dot(bx, by, r + 10, r + 10, "#ffd345");
    dot(bx, by, r, r, disabled ? "#28354199" : "#1d263b99", 0);
    dot(bx, by, r - 1, r - 1, "transparent");
    c.strokeStyle = "white";
    c.lineWidth = 2;
    c.stroke();
    label(
      cooldown[i] > 0.4
        ? cooldown[i].toFixed(1)
        : ["Удар", "✦", "Рывок", "Хвост", "Зверь"][i],
      bx,
      by,
      i === 1 ? 46 : 22,
    );
  });
}
// Observe decoding failures immediately, even before Phaser calls create().
const assets = Promise.all([ready, polygonReady, villageReady, teamReady, forestReady]).then(
  () => true,
  () => false,
);
class Academy extends Phaser.Scene {
  surface!: Phaser.Textures.CanvasTexture;
  create() {
    this.surface = this.textures.createCanvas("world", 1280, 720)!;
    use(this.surface.getContext());
    this.add.image(640, 360, "world");
    assets.then(ok => {
      const boot = document.querySelector<HTMLElement>("#boot")!;
      if (!ok) {
        boot.classList.add("failed");
        return;
      }
      boot.remove();
      if (entry === "#balance") labMenu();
      else if (tour) visit();
      else menu();
    });
  }
  update(_: number, ms: number) {
    if (blocked()) return;
    const outside = stage === -2 && data.village.room === 0;
    const layer = streetLayer(outside);
    use(outside ? layer : this.surface.getContext());
    if (stage === -2)
      return town.render(
        Math.min(ms / 1000, 0.05),
        stick.x + Number(held("KeyD")) - Number(held("KeyA")),
        stick.y + Number(held("KeyS")) - Number(held("KeyW")),
        stick,
      );
    if (stage >= 0 && !screen.childElementCount)
      tick(Math.min(ms / 1000, 0.05));
    if (stage >= 0 || screen.childElementCount) draw();
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  width: 1280,
  height: 720,
  parent: main,
  scene: Academy,
  banner: false,
  input: { mouse: false, touch: false, keyboard: false },
  audio: { noAudio: true },
});
if ("serviceWorker" in navigator && location.port !== "5173")
  navigator.serviceWorker.register("./sw.js").catch(() => {
    document.querySelector<HTMLElement>("#offline")!.hidden = false;
  });
