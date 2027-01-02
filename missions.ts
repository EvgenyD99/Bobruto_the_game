import { prologue } from "./prologue";
import { gameTime } from "./interruptions";
import { newForge, forge, bonus, lessonText } from "./forge";
import { beasts, noLoot, type Beast } from "./forest";
import { equipped, inventory, charmIcon } from "./inventory";
export const jobs = [
  {
    name: "Меткий хвост",
    rank: "D",
    place: "Ивао",
    story:
      "Ивао запустил девять подвижных мишеней. Удерживай ✦ или K. Сбей их сюрикенами за 45 секунд. Можно подойти ближе.",
    loot: "Подсумок стрелка",
    xp: 80,
  },
  {
    name: "Ореховая катастрофа",
    rank: "C",
    place: "Кедрик",
    story:
      "Кедрик спрятал орехи в учебных куклах. Теперь куклы их охраняют! Выдержи три волны и верни запасы.",
    loot: "Ореховый жилет",
    xp: 80,
  },
  {
    name: "Кто здесь сильнее?",
    rank: "C",
    place: "Сэйро",
    story:
      "Сэйро вызывает тебя на поединок. Заходи за спину, уходи с линий креста и ищи просвет в кольце. Во второй фазе он ускорится.",
    loot: "Боевая дубинка",
    xp: 120,
  },
  {
    name: "Рамен на скорость",
    rank: "D",
    place: "Рамэндзо",
    story:
      "В лапшичной очередь до самой плотины. Запомни три заказа и повтори порядок ингредиентов до конца смены.",
    loot: "Две порции рамена",
    xp: 80,
  },
  {
    name: "Рыбалка по-бобриному",
    rank: "D",
    place: "Пристань",
    story:
      "Рыбуши просит поймать пять рыб у причала. Подсекай, когда поплавок окажется в золотой полосе.",
    loot: "Пять рыб",
    xp: 70,
  },
  {
    name: "Три узла", rank: "C", place: "Ивао", xp: 90, loot: "Знак «Острый глаз»",
    story: "Оставь хоть один мост целым! Подойди к золотому узлу и бей вблизи. Разруби 1, 2, 3 по порядку под огнём стрелков.",
  },
  {
    name: "Не тот мешок", rank: "C", place: "Кедрик", xp: 110, loot: "Знак «Страж груза»",
    story: "Вместо орехов я спрятал в мешок свиток патруля! Догони вора за 18 секунд и защити тележку от двух волн кукол.",
  },
  {
    name: "Сигнал троих", rank: "B", place: "Сэйро", xp: 150, loot: "Доступ к ночной смене",
    story: "Три поста. Сначала дай мне сигнал E или нажми «Отвлеки». Разбей мишень. У золотого колеса зови Кедрика и прикрывай его.",
  },
  {
    name: "Ночная смена у шлюза", rank: "B", place: "Ивао", xp: 190, loot: "Рекомендация Ивао",
    story: "Закрой два затвора с Кедриком. Против командира зови Сэйро до появления полосы тарана. Уходи с линии удара!",
  },
];
export const SIGNAL = 7, NIGHT = 8;
export const KNOTS = 5, CART = 6, repeatXP = 20;
// Only the first three jobs award a bonus for each required target.
export function reward(id:number, replay:boolean) {
  const count = [9,12,1][id] ?? 0;
  const xp = replay ? repeatXP : jobs[id].xp + count * 5;
  const detail = count && !replay ? " (" + jobs[id].xp + " + " + count + " × 5)" : "";
  return {xp, detail};
}
export const newProgress = () => ({
  ...newForge(),
  chunin: false, examStep: 0, examFirst: 0,
  active: -1,
  repeats: 0,
  cartReady: false,
  post: 0,
  gates: 0,
  perfectCatch: false,
  perfectCook: false,
  done: [] as number[],
  katana: false,
  stowed: [] as number[],
  skills: [] as number[],
  boosts: 0,
  loot: noLoot(),
  bestiary: { log: 0, bird: 0 } as Record<Beast, number>,
});
type Progress = ReturnType<typeof newProgress> & {
  won: boolean;
  level: number;
  str: number;
  mana: number;
  speed: number;
  hp: number;
  village: { xp: number; ramen: number };
};
type Option = [string, () => void];
export function missions(
  p: Progress,
  save: () => void,
  panel: (title: string, body: string, options: Option[]) => void,
) {
  const s = p.village;
  const close = () => {};
  const skill = (i: number) => p.skills.includes(i);
  const wearing = (i: number) => equipped(p, i);
  const obtained = (i: number) => p.done.includes(i);
  const points = () => Math.max(0, p.level - 6 - p.skills.length);
  function show(title: string, text: string, actions: Option[]) {
    panel("<h2>" + title + "</h2>", text, actions);
    document.querySelector("#screen section")!.classList.add("missions");
  }
  function badges(): [string, string, boolean][] {
    return [
      ["Первый свиток", "Выполни любое поручение", p.done.length > 0],
      ["Острый глаз", "Разруби все три узла", obtained(KNOTS)],
      ["Страж груза", "Защити тележку", obtained(CART)],
      ["Достойный соперник", "Победи Сэйро", obtained(2)],
      ["Без осечек", "Поймай пять рыб без промаха", p.perfectCatch],
      ["Шеф-повар", "Три заказа подряд без ошибки", p.perfectCook],
      ["Ещё разок", "Заверши повтор поручения", p.repeats > 0],
      ["Гордость деревни", "Выполни первые семь поручений", jobs.slice(0, SIGNAL).every((_,i) => obtained(i))],
    ];
  }
  function path(back: () => void, exit = "В журнал") {
    const rank = p.chunin ? "Тюнин" : p.won ? "Генин" : "Ученик";
    const ready = obtained(NIGHT);
    const xp = p.level >= 15 ? 0 : Math.max(0, 900 - s.xp);
    show("Путь ниндзя · " + rank + " · Ур. " + p.level,
      "✓ Обучение пройдено" +
      (p.won ? "<br>✓ Выпускной экзамен сдан · Повязка получена" : "<br>Выпускной экзамен · Полигон у плотины") +
      (p.chunin ? "<br>✓ Рекомендация Ивао · Экзамен на тюнина сдан<br>Знак командира<br>Глава 1 завершена" :
        "<br>" + (ready ? "✓ Рекомендация Ивао" : "Рекомендация · Ночная смена у шлюза") +
        "<br>" + (xp ? "До уровня 15 ещё " + xp + " опыта" : "✓ Уровень 15") +
        "<br>Экзамен на тюнина · " + (ready && !xp ? (p.examStep ? "начат" : "доступен в журнале") : "закрыт")),
      [["Пролог", () => prologue(document.querySelector("#screen")!, true, () => path(back, exit))], ...(p.won ? [["Достижения", () => achievements(back, exit)] as Option] : []), [exit, back]]);
  }
  function achievements(back: () => void, exit: string) {
    const list = badges();
    show("Достижения · " + list.filter(b => b[2]).length + "/" + list.length,
      '<span class="medals">' + list.map(([name, hint, earned]) =>
        '<span class="' + (earned ? "earned" : "") + '"><b>' + (earned ? "★ " : "☆ ") +
        name + '</b><br>' + hint + '</span>').join("") + '</span>', [[exit, back]]);
  }
  // Returns true on a new level.
  function gain(xp: number) {
    const before = p.level;
    s.xp += xp;
    while (p.level < 15 && s.xp >= (p.level - 5) * 100) p.level++;
    return p.level > before;
  }
  function bestiary(back: () => void) {
    const list = Object.entries(beasts) as [Beast, (typeof beasts)[Beast]][];
    show("Бестиарий · " + list.filter(([k]) => p.bestiary[k]).length + "/" + list.length,
      '<span class="medals">' + list.map(([k, b]) => {
        const n = p.bestiary[k];
        return '<span class="' + (n ? "earned" : "") + '"><b>' + (n ? b.name + " · побед " + n : "???") +
          "</b><br>" + (n ? b.text : "Обитает в Лесу Тысячи Пней") + "</span>";
      }).join("") + "</span>", [["В журнал", back]]);
  }
  function finish(id: number, perfect = false) {
    if (p.active !== id || !jobs[id]) return;
    const j = jobs[id], replay = obtained(id), before = p.level;
    const prior = badges();
    // Later contracts have fixed totals, regardless of optional kills or retries.
    const {xp} = reward(id,replay);
    if (replay) p.repeats++;
    else {
      p.done.push(id);
      if (id === 2 && p.katana) p.stowed.push(2);
      if (id === 3) s.ramen += 2;
    }
    if (id === SIGNAL) p.post = 0;
    if (id === NIGHT) p.gates = 0;
    if (id === CART) p.cartReady = false;
    if (id === 3 && perfect) p.perfectCook = true;
    if (id === 4 && perfect) p.perfectCatch = true;
    p.active = -1;
    gain(xp);
    save();
    const unlocked = badges().filter((b,i) => b[2] && !prior[i][2]).map(b => b[0]);
    show(replay ? "Повтор завершён" : "Поручение выполнено",
      j.name + " · +" + xp + " опыта" +
        (!replay && (id < KNOTS || id >= SIGNAL) ? "<br>" + j.loot : "") +
        (unlocked.length ? "<br><b>★ " + unlocked.join(" · ") + "</b>" : "") +
        (p.level > before ? "<br>Уровень " + p.level + " · Улучшений доступно " + (p.level-6-p.boosts) : "") +
        (id === NIGHT && !p.chunin ? p.level >= 15 ? "<br>Журнал → Экзамен на тюнина" :
          "<br>До экзамена ещё " + (900-s.xp) + " опыта. Выбери поручение на доске или сходи в лес." : ""),
      [["Персонаж", profile], ["В деревню", close]]);
  }
  const maxHP = () => 100 + p.hp * 25 + (wearing(1) ? 20 : 0) + bonus(p, "hp");
  const maxMP = () => 50 + p.mana * 25 + bonus(p, "mana");
  function smith(back: () => void, toForest: () => void) { forge(p, save, show, back, toForest, charmIcon); }
  function profile() {
    const opts: Option[] = [];
    if (p.boosts < p.level - 6) {
      for (const [key, name] of [
        ["str", "Сила +20%"],
        ["hp", "Здоровье +25"],
        ["mana", "Чакра +25"],
      ] as const) {
        opts.push([
          name,
          () => {
            p[key]++;
            p.boosts++;
            save();
            profile();
          },
        ]);
      }
    }
    show(
      "Бобруто · " + (p.chunin ? "Тюнин " : "Генин ") + p.level,
      (p.chunin ? "◆ Знак командира · Глава 1 завершена<br>" : "") +
        "Опыт " + s.xp + (p.level < 15 ? " / " + (p.level - 5) * 100 : "") +
        "　 •　 Здоровье " +
        maxHP() +
        "　 •　 Чакра " +
        maxMP() +
        (p.level===15 ? "<br>Уровень 16 — за экзамен на тюнина" : "") + "<br>Сила +" +
        p.str * 20 +
        "%　 •　 Скорость +" +
        p.speed * 15 +
        "%" +
        (opts.length ? "<br>Улучшений доступно · " + (p.level-6-p.boosts) : ""),
      [
        ...opts,
        ["Техники · " + (p.skills.length===6 ? "все изучены" : points()), tree],
        ["Инвентарь", () => bag(profile)],
        ["Закрыть", close],
      ],
    );
  }
  const nodes = [
    ["Подмена", "После рывка ещё 0,3 с неуязвимости"],
    ["Текучая вода", "Рывок восстанавливается за 0,85 с"],
    ["Меткая лапа", "Сюрикены наносят на 8 больше урона"],
    ["Веер сюрикенов", "До трёх целей · один удар по каждой"],
    ["Могучий хвост", "Удар хвостом сильнее на 25"],
    ["Водяной вихрь", "Радиус хвоста +60, цена −5 чакры"],
  ];
  function tree() {
    show(
      p.skills.length===6 ? "Изучены все 6 техник" : "Техники · очки " + points(),
      "С уровня 7 — по очку за уровень. Всего 6 техник.<br>" +
        [0, 2, 4]
          .map((i) =>
            [i, i + 1]
              .map((k) => (skill(k) ? "✓ " : "") + nodes[k][0])
              .join(" → "),
          )
          .join("<br>"),
      [
        ...[0, 2, 4].map((i): Option => [
          ["Вода", "Бросок", "Хвост"][i / 2],
          () => node(i + Number(skill(i))),
        ]),
        ["Назад", profile],
      ],
    );
  }
  function node(i: number) {
    const opts: Option[] = [];
    if (points() > 0 && !skill(i))
      opts.push([
        "Изучить",
        () => {
          p.skills.push(i);
          save();
          tree();
        },
      ]);
    show(
      nodes[i][0],
      nodes[i][1] +
        "<br>" +
        (skill(i)
          ? "Изучено"
          : points()
            ? "Цена · 1 очко"
            : "Повысь уровень для изучения"),
      [...opts, ["Назад", tree]],
    );
  }
  function bag(back = close) {
    inventory(p, jobs, save, panel, back);
  }
  function fish(count = 0, miss = 0) {
    const left = 10 + Math.floor(Math.random() * 52);
    show(
      "Тихая заводь · " + count + " / 5",
      "Рыбуши: «Тише! Она уже читает твои мысли».<br>Подсеки в золотой зоне · Промахи " +
        miss +
        '<div class="pond"><i style="left:' +
        left +
        '%"></i><b style="animation-duration:' +
        (1.6 - count * 0.16) +
        's"></b></div>',
      [
        [
          "Подсечь",
          () => {
            if (caught) {
              if (count === 4) finish(4, miss === 0);
              else fish(count + 1, miss);
            } else fish(count, miss + 1);
          },
        ],
        ["Отойти", close],
      ],
    );
    const zone = document.querySelector(".pond i")!,
      float = document.querySelector(".pond b")!;
    let caught = false;
    const button = document.querySelector("#screen section > button")!;
    button.addEventListener("click", () => {
      const a = zone.getBoundingClientRect(), b = float.getBoundingClientRect();
      const x = b.left + b.width / 2;
      caught = x >= a.left && x <= a.right;
    }, { capture: true });
  }
  const ingredients = ["Лапша", "Яйцо", "Нори", "Лук"];
  function cook(round = 0, perfect = true) {
    const order = Array.from(
      { length: round + 3 },
      () => ingredients[Math.floor(Math.random() * 4)],
    );
    let picked: string[] = [],
      start = 0;
    function take() {
      show(
        "Заказ " + (round + 1) + " / 3",
        (picked.join(" → ") || "Повтори заказ по памяти") +
          "<div class='timer'></div>",
        ingredients.map((v,index): Option => [
          v,
          () => {
            if (gameTime() - start > 15000 || order[picked.length] !== v)
              return fail();
            picked.push(v);
            if (picked.length < order.length) {
              take();
              document.querySelectorAll<HTMLButtonElement>("#screen button")[index].focus();
            }
            else if (round < 2) cook(round + 1, perfect);
            else finish(3, perfect);
          },
        ]),
      );
      const meter = document.querySelector<HTMLElement>(".timer")!;
      meter.style.animationDelay = -(gameTime() - start) + "ms";
      meter.onanimationend = () => {
        if (meter.isConnected) fail();
      };
    }
    function fail() {
      show("Рамэндзо", "Эту порцию я съем сам. Ещё раз?", [
        ["Повторить заказ", () => cook(round, false)],
        ["Отойти", close],
      ]);
    }
    show(
      "Рамэндзо · заказ " + (round + 1) + " / 3",
      "Запомни порядок · 15 секунд. Без ошибок — знак «Шеф-повар».<br><b>" +
        order.join(" → ") +
        "</b>",
      [
        [
          "Готовить",
          () => {
            start = gameTime();
            take();
          },
        ],
        ["Отойти", close],
      ],
    );
  }
  return { lesson: () => lessonText(p), smith, maxHP, maxMP, show, path, bestiary, gain, wearing, bag, profile, finish, cook, fish, skill, obtained, points };
}
