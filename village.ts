import { SIGNAL, NIGHT, KNOTS, CART, repeatXP, reward, jobs, type missions } from "./missions";
import { drawStreets } from "./street";
import { c, hero, box, dot, label } from "./art";
import { route, distance, walkable, type Point } from "./roads";
const images = ["town", "home", "hall", "shop", "people"].map((name) => {
  const image = new Image();
  image.src = "./" + name + ".webp";
  return image;
});
export const villageReady = Promise.all(images.map((i) => i.decode()));
const names = ["Скрытая Плотина", "Дом Бобруто", "Резиденция", "Лапшичная"];
const tasks = [
  "Найди Моти на площади",
  "Загляни в лапшичную",
  "Ищи кота у мельницы",
  "Догони кота у плотины",
  "Вернись к Моти",
  "Свободная прогулка",
];
export const initial = {
  x: 888,
  y: 312,
  room: 0,
  quest: 0,
  intro: false,
  broken: false,
  xp: 0,
  ramen: 0,
};
type Option = [string, () => void];
type Spot = Point & { name: string; act: () => void; portrait: number };
const navy = "#102442ee",
  gold = "#ffda80";
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const close = () => {};
export function village(
  s: typeof initial,
  save: () => void,
  panel: (title: string, body: string, options: Option[]) => void,
  menu: () => void,
  exam: () => void,
  player: { won: boolean; toArena: boolean; chunin: boolean; examStep: number; active: number; done: number[]; level: number; katana: boolean; cartReady: boolean },
  progress: ReturnType<typeof missions>,
  fight: () => void,
  forest: () => void,
  beginExam: () => void,
  lab: (() => void) | undefined,
  beginArena: () => void,
) {
  const screen = document.querySelector<HTMLElement>("#screen")!;
  let time = 0,
    fade = 0,
    face = 1,
    dash = 0,
    step = 0,
    lastSave = 0,
    dirty = false;
  let path: Point[] = [],
    escapePath: Point[] = [];
  let escapeAt = -10;
  function checkpoint() {
    save();
    dirty = false;
    lastSave = time;
  }
  function say(
    name: string,
    text: string,
    portrait = -1,
    options: Option[] = [["Дальше", close]],
  ) {
    path = [];
    panel("<h2>" + name + "</h2>", text, options);
    const el = screen.querySelector("section")!;
    el.className = "talk";
    if (portrait >= 0) {
      const pic = document.createElement("canvas");
      pic.width = pic.height = 220;
      const p = pic.getContext("2d")!;
      if (portrait < 5)
        p.drawImage(
          images[4],
          (portrait % 3) * 512 + 48,
          Math.floor(portrait / 3) * 512,
          400,
          400,
          0,
          0,
          220,
          220,
        );
      else if (portrait === 5)
        p.drawImage(images[2], 635, 138, 400, 400, 0, 0, 220, 220);
      else p.drawImage(images[3], 705, 55, 350, 350, 0, 0, 220, 220);
      el.prepend(pic);
    }
  }
  function directions() {
    say(
      "Ивао",
      "Тренировка окончена! Иди по золотым огонькам к Полигону у плотины. У ворот нажми «Полигон» или E. На карте можно выбрать ★ Полигон — Бобруто сам найдёт дорогу.",
      0,
      [
        ["Показать карту", map],
        ["Сам найду!", close],
      ],
    );
  }
  function enter() {
    if (!s.room && !walkable(s)) {
      s.x = 888;
      s.y = 312;
    }
    fade = 0.32;
    path = [];
    if (headingToArena()) return directions();
    if (!s.intro) {
      s.intro = true;
      checkpoint();
      say(
        "Ивао",
        "Генин, тебя ждёт Моти под большим клёном! За поручениями загляни в журнал. Чтобы стать тюнином, получи мою рекомендацию и достигни уровня 15.",
        0,
        [
          ["Показать карту", map],
          ["Сам найду!", close],
        ],
      );
    }
  }
  function change(room: number, side = false) {
    const door = doors[s.room - 1];
    Object.assign(
      s,
      room
        ? { x: 640, y: 568 }
        : side
          ? { x: 1072, y: 592 }
          : { x: door.x, y: door.y + 22 },
    );
    s.room = room;
    fade = 0.38;
    path = [];
    checkpoint();
  }
  function advance(q: number) {
    s.quest = q;
    checkpoint();
  }
  function moti() {
    if (!s.quest)
      return say(
        "Бабушка Моти",
        "Беленький, в красном шарфе. Уже целый час не ел! Найди моего котика, пока он не съел всю деревню.",
        1,
        [
          [
            "Я найду его!",
            () => {
              advance(1);
              say(
                "Бабушка Моти",
                "Начни с лапшичной. Я слышала оттуда крик «Кто съел мой обед?!»",
                1,
              );
            },
          ],
          ["Чуть позже", close],
        ],
      );
    if (s.quest === 4)
      return say(
        "Бабушка Моти",
        "Какой же ты худенький! Подожди, я принесу тебе кастрюльку.",
        1,
        [
          [
            "А кот?",
            () => {
              s.xp += 50;
              if (player.level < 15 && s.xp >= (player.level - 5) * 100)
                player.level++;
              s.ramen++;
              advance(5);
              say(
                "Бабушка Моти",
                "Ой, это соседский! Мой всё это время спал на крыше. А рамен всё равно твой!<br>Котастрофа завершена · +50 опыта · +1 рамен",
                1,
              );
            },
          ],
        ],
      );
    say(
      "Бабушка Моти",
      s.quest === 5
        ? "Сосед спрашивал, где его рыба. Я сказала, что ты уже расследуешь."
        : tasks[s.quest] + ". И не забудь поесть!",
      1,
    );
  }
  function chef() {
    if (s.quest !== 1)
      return say(
        "Рамэндзо",
        s.quest === 2
          ? "Следы ведут к мельнице. Скажи коту, что чаевые рыбой не принимаю!"
          : "Рамен дня — с двойной лапшой. Диетический. Две порции вместо трёх!",
        6,
      );
    const clue = () => {
      advance(2);
      escapeAt = time;
      say(
        "Рамэндзо",
        "Вон он! Через боковую дверь, к мельнице! Беги по следам лап.",
        6,
      );
    };
    say("Рамэндзо", "Кот? Он уже пообедал. За твой счёт!", 6, [
      ["Куда он убежал?", clue],
      [
        "А что он заказал?",
        () =>
          say(
            "Рамэндзо",
            "Две порции рамена, три рыбины и чай. Сказал, что следит за фигурой.",
            6,
            [["Куда он убежал?", clue]],
          ),
      ],
    ]);
  }
  function cat() {
    if (s.quest === 2) {
      advance(3);
      escapePath = route(mill, seal);
      escapeAt = time;
      return say(
        "Белый кот",
        "Мр-р-яу!<br>Кот ускользнул на плотину. На досках остались мокрые следы.",
        4,
      );
    }
    say(
      "Древняя печать",
      "Под лапой кота вспыхнул синий знак. Изнутри раздался низкий голос…",
      -1,
      [
        [
          "Прислушаться",
          () =>
            say("???", "Не трогай это.", -1, [
              [
                "Отступить",
                () => {
                  advance(4);
                  say(
                    "Бобруто",
                    "Кажется, я съел слишком много рамена… Пойдём, усатый. Моти заждалась!",
                    4,
                  );
                },
              ],
            ]),
        ],
      ],
    );
  }
  function spot(
    x: number,
    y: number,
    name: string,
    act: () => void,
    portrait = -1,
  ): Spot {
    return { x, y, name, act, portrait };
  }
  const doors = [
    spot(1292, 556, names[1], () => change(1)),
    spot(516, 260, names[2], () => change(2)),
    spot(1016, 564, names[3], () => change(3)),
  ];
  const grandma = spot(560, 600, "Моти", moti, 1);
  const mill = spot(668, 816, "Кот", cat, 4),
    seal = spot(924, 748, "Кот", cat, 4);
  const arena = spot(1084, 704, "Полигон", () =>
    say(
      "Полигон у плотины",
      player.won
        ? "Хочешь повторить выпускной экзамен? Твоё звание и награды останутся с тобой."
        : "Пора показать, чему ты научился в академии! Победи на выпускном экзамене, чтобы стать генином.",
      0,
      [
        [player.won ? "Повторить выпускной экзамен" : "Начать экзамен", beginArena],
        ["Отойти", close],
      ],
    ),
  );
  const academy = spot(
    936,
    304,
    "Ивао",
    () =>
      say(
        "Ивао",
        "Готов вести команду? Или повторим выпускной? Повтор заменит сохранённый этап академии.",
        0,
        [
          ["Экзамен на тюнина", desk],
          ["Повторить академию", exam],
          ["Остаться", close],
        ],
      ),
    0,
  );
  const friend = spot(
    604,
    748,
    "Кедрик",
    () =>
      say(
        "Кедрик",
        "Я почти догнал его! Но тут на меня напал орех. Пришлось обезвредить.",
        2,
      ),
    2,
  );
  const rival = spot(
    1272,
    308,
    "Сэйро",
    () =>
      say(
        "Сэйро",
        "Мой рекорд — сто попаданий подряд. А ты пока попробуй попасть домой.",
        3,
      ),
    3,
  );
  const crate = spot(
    460,
    612,
    "Ящик",
    () => {
      s.broken = !s.broken;
      checkpoint();
      say(
        "Бобруто",
        s.broken
          ? "Один удар — и в щепки! Надеюсь, это был учебный ящик…"
          : "Как новый! Лишних досок всего три.",
      );
    },
    5,
  );
  const pier = spot(172, 864, "Пристань", () =>
    say(
      "Рыбуши",
      "Возьми поручение на доске. Пока ты читаешь, рыба успеет подрасти.",
      -1,
      [
        ["Доска заданий", board],
        ["Отойти", close],
      ],
    ),
  );
  // The painted north-west gate already opens onto a forest path.
  const gate = spot(186, 206, "Лес Тысячи Пней", () =>
    say(
      "Табличка у ворот",
      "Лес Тысячи Пней. Пересчитывали дважды: один пень ушёл. Брёвна на тропе не пинать, они обидчивые.",
      -1,
      [
        ["Войти в лес", forest],
        ["Остаться", close],
      ],
    ),
  );
  function workshop() {
    path = [];
    progress.smith(close, () => {
      if (s.room) change(0);
      travel(gate);
    });
  }
  const smithy = spot(196, 560, "Кузница", workshop);
  const exit = spot(640, 663, "Выйти", () => change(0));
  const rooms = [
    [
      exit,
      spot(315, 495, "Футон", () => {
        dash = 0;
        say("Бобруто", "Пять минут отдыха… Я же не проспал следующий экзамен?");
      }),
      spot(632, 414, "Карта", map),
      spot(974, 420, "Манекен", () =>
        say(
          "Бобруто",
          "Дома не тренируюсь. Один раз уже пришлось объяснять дырку в крыше.",
        ),
      ),
      spot(1130, 460, "Сундук", () =>
        say(
          "Сундук",
          "Учебная палка, запасная футболка и один совершенно секретный носок.",
        ),
      ),
    ],
    [
      exit,
      spot(640, 411, "Дед Пень", () =>
        say("Дед Пень", "Истинная сила ниндзя заключается в… хр-р-р…", 5, [
          ["Доска заданий", board],
          ["Пусть спит", close],
        ]),
      ),
      spot(173, 437, "Карта", map),
      spot(1132, 439, "Печать", () =>
        say(
          "Древняя печать",
          s.quest >= 4
            ? "Та же спираль, что и на плотине. Почему я слышу воду?"
            : "Камень холодный. В глубине мерцает синий знак.",
        ),
      ),
      spot(422, 425, "Доска заданий", board),
      spot(934, 420, "Свитки", () =>
        say(
          "Архив",
          "Правила тишины в резиденции. Том 12. Не будить старейшину при чтении.",
        ),
      ),
    ],
    [
      exit,
      spot(659, 379, "Рамэндзо", chef),
      spot(1094, 344, "Во двор", () => change(0, true)),
      spot(368, 425, "Гости", () =>
        say("Посетитель", "Моя рыба только что ушла на четырёх лапах."),
      ),
    ],
  ];
  function spots() {
    if (s.room) return player.won ? rooms[s.room - 1] : [exit];
    if (!player.won) return [academy, arena];
    return [
      ...doors,
      grandma,
      academy,
      arena,
      friend,
      rival,
      crate,
      pier,
      gate,
      smithy,
      ...(s.quest === 2 ? [mill] : s.quest === 3 ? [seal] : []),
    ];
  }
  const toMill = route(doors[2], mill),
    toSeal = route(mill, seal);
  const headingToArena = () => player.toArena || !player.won;
  function target() {
    if (headingToArena()) return arena;
    if (player.active >= 0) return destination();
    return [grandma, doors[2], mill, seal, grandma][s.quest];
  }
  function nearest() {
    return spots()
      .sort((a, b) => distance(s, a) - distance(s, b))
      .find((p) => distance(s, p) < (s.room ? 146 : 58));
  }
  function destination() {
    return [academy, friend, rival, doors[2], pier, academy, friend, rival, academy][player.active];
  }
  function goalText() {
    if (headingToArena()) return "Полигон у плотины";
    return (
      jobs[player.active]?.place ||
      (s.quest === 5 && player.done.length < jobs.length
        ? "Журнал · новые задания"
        : tasks[s.quest])
    );
  }
  function requirements(id: number) {
    const required = id === SIGNAL ? [KNOTS, CART] : id === NIGHT ? [SIGNAL] : [];
    return required.filter(i => !progress.obtained(i)).map(i => jobs[i].name);
  }
  function board() {
    path = [];
    const opts: Option[] = jobs.map((j, i) => [
      (player.active === i
        ? "★ "
        : progress.obtained(i)
          ? "✓ "
          : requirements(i).length ? "🔒 " : j.rank + " · ") + j.name,
      () => brief(i),
    ]);
    progress.show(
      "Доска заданий",
      "Выбери поручение · " +
        player.done.length +
        " из " +
        jobs.length +
        " выполнено · ✓ можно повторить",
      [...opts, ["Назад", journal]],
    );
    document.querySelector("#screen section")!.classList.add("board");
  }
  function brief(id: number) {
    const job = jobs[id],
      done = progress.obtained(id);
    const opts: Option[] = [];
    const {xp,detail} = reward(id,done);
    const missing = requirements(id);
    if (missing.length) return progress.show(job.name,
      "Сначала выполни «" + missing.join("» и «") + "».", [["К доске", board]]);
    const resume = id === CART && player.cartReady;
    opts.push([
      player.active === id ? "К цели" : done ? "Повторить задание" : "Взять задание",
      () => {
        player.active = id;
        checkpoint();
        if (id === 3 && s.room === 3) return;
        if (s.room) change(0);
        travel(destination());
      },
    ]);
    progress.show(job.rank + " · " + job.name,
        (resume ? "Вор пойман! Возвращайся к обороне тележки." : job.story) +
        "<br><b>" + (id===3 ? "Рамэндзо в лапшичной" : id===4 ? "Рыбуши на пристани" : job.place) + " · " + (done ? "Повтор · " + repeatXP + " опыта без предметов" :
          xp + " опыта" + detail + " · " + job.loot) + "</b><br>Подойди и нажми E или кнопку действия",
        [...opts, ["К доске", board]]);
  }
  function desk() {
    path = [];
    const ready = player.level >= 15 && progress.obtained(NIGHT);
    const next = [KNOTS, CART, SIGNAL, NIGHT].find(i => !progress.obtained(i))
      ?? jobs.findIndex((_,i) => !progress.obtained(i));
    const actions: Option[] = ready
      ? [[player.examStep ? "Продолжить экзамен" : player.chunin ? "Повторить экзамен" : "К испытаниям", beginExam]]
      : [["К заданию · " + jobs[Math.max(0,next)].name, () => brief(Math.max(0,next))]];
    if (!ready && progress.obtained(NIGHT)) {
      const other = [3,4,1,2,0].find(i=>i!==next && !progress.obtained(i));
      if (other !== undefined) actions.push([jobs[other].name + " · +" + reward(other,false).xp,()=>brief(other)]);
      actions.push(["Доска заданий",board]);
    }
    progress.show("Право вести · экзамен на тюнина", (player.level >= 15 ? "✓ Уровень 15 или выше" : "До уровня 15 осталось опыта · " + Math.max(0,900-s.xp)) +
      "<br>" + (progress.obtained(NIGHT) ? "✓ Рекомендация Ивао" : "Нужна рекомендация за «Ночную смену у шлюза»") +
      (player.chunin ? "<br>◆ Глава 1 завершена · повтор без наград" : "") +
      (ready ? "<br>Флаги · " + Math.min(player.examStep,3) + "/3　 Цели команды · " + Math.max(0,player.examStep-3) + "/2　 Дуэль" : ""),
      [...actions, ["Закрыть", close]]);
  }
  function journal() {
    path = [];
    if (!player.won)
      return progress.show("Журнал · Академия", "Выпускной экзамен · Полигон у плотины", [
        ["Путь ниндзя", () => progress.path(journal)],
        ["Карта", map],
        ["Закрыть", close],
      ]);
    progress.show(
      "Журнал · Ур. " + player.level,
      "Котастрофа (вне доски) · " +
        (s.quest === 5 ? "Завершено" : tasks[s.quest]) +
        "<br>" +
        "Доска · " + player.done.length + "/" + jobs.length +
        (player.active>=0 ? " · " + jobs[player.active].name : "") +
        "<br>Опыт · " +
        s.xp +
        "　 Рамен · " +
        s.ramen + "<br>" + progress.lesson() + (progress.obtained(NIGHT) ? " · Рекомендация Ивао ✓" : ""),
      [
        ["Доска заданий", board],
        ["Экзамен на тюнина", desk],
        ["Путь ниндзя", () => progress.path(journal)],
        ["Бестиарий", () => progress.bestiary(journal)],
        ["Кузница", workshop],
        ["Персонаж", progress.profile],
        ["Карта", map],
        ...(player.active >= 0
          ? [
              [
                "Следить за котом",
                () => {
                  player.active = -1;
                  checkpoint();
                },
              ] as Option,
            ]
          : []),
        ["Закрыть", close],
      ],
    );
  }
  function interact() {
    const a = nearest();
    if (!a) return;
    if (!player.won) return a === academy ? directions() : a.act();
    const id = player.active;
    if (
      (id !== 3 && a === destination()) ||
      (id === 3 && s.room === 3 && a.name === "Рамэндзо")
    ) {
      const j = jobs[id];
      say(id===4 ? "Рыбуши" : j.place, id === CART && player.cartReady ? "Вора мы поймали. Осталось защитить тележку! Сначала останови кукол с красным поясом." : j.story, id === 3 ? 6 : a.portrait, [
        [
          "Начать",
          id === 3
            ? () => progress.cook()
            : id === 4
              ? () => progress.fish()
              : fight,
        ],
        ["Поговорить", a.act],
        ["Позже", close],
      ]);
    } else a.act();
  }
  function travel(a: Spot) {
    path = route(s, a === grandma ? { x: 608, y: 612 } : a);
    if (a.portrait >= 0)
      while (path.length && distance(path.at(-1)!, a) < 39) path.pop();
  }
  function map() {
    const goal = target();
    panel("<h2>Скрытая Плотина</h2>", "", [["Закрыть", close]]);
    const el = screen.querySelector("section")!;
    el.className = "map";
    const p = el.querySelector("p")!;
    p.style.backgroundImage = "url(" + images[0].src + ")";
    const here = s.room ? doors[s.room - 1] : s;
    const places = player.won ? [
      ...doors,
      grandma,
      academy,
      arena,
      pier,
      gate,
      smithy,
      rival,
      friend,
      ...(goal === mill || goal === seal ? [goal] : []),
    ] : [academy, arena];
    for (const a of places) {
      const b = document.createElement("button");
      b.textContent = (a === goal ? "★ " : "") + (a===doors[2] && player.active===3 ? "Лапшичная · Рамэндзо" : a===pier && player.active===4 ? "Пристань · Рыбуши" : a.name);
      // Separate the cat and the exam marker on narrow phone maps.
      const offset = goal === seal ? (a === seal ? -68 : a === arena ? 68 : 0) : 0;
      b.style.left = (a.x + offset) / 14.48 + "%";
      b.style.top =
        (a.y + (a === doors[0] || a === gate ? -95 : a === mill ? 68 : 0)) / 10.86 + "%";
      if (a === goal) b.className = "goal";
      b.onclick = () => {
        screen.replaceChildren();
        if (s.room) change(0);
        travel(a);
      };
      p.append(b);
    }
    const pin = document.createElement("i");
    pin.style.left = here.x / 14.48 + "%";
    pin.style.top = (here.y + 77) / 10.86 + "%";
    p.append(pin);
    el.querySelector("h2")!.textContent = "Куда пойти? Нажми на название";
  }
  function pause() {
    checkpoint();
    path = [];
    panel(
      "<h2>" + names[s.room] + "</h2>",
      (player.chunin ? "Тюнин" : player.won ? "Генин" : "Ученик") + " · Ур. " + player.level + "<br>" + goalText(),
      [
        ["Продолжить", close],
        ["Журнал", journal],
        ...(player.won && lab ? [["Тест баланса", lab] as Option] : []),
        ["В меню", menu],
      ],
    );
  }
  function key(code: string) {
    if (code === "KeyE" || code === "Enter") interact();
    if (code === "KeyM") map();
    if (player.won && code === "KeyB") progress.bag();
    if (player.won && code === "KeyI") progress.profile();
    if (code === "KeyJ") journal();
    if (code === "Escape") pause();
    if (code === "Space" && dash <= 0) dash = 0.85;
  }
  function pointer(x: number, y: number) {
    if (y < 100) {
      if (x > 1160) pause();
      else if (x > 1000) map();
      else if (player.won && x > 700 && x < 860) progress.bag();
      else journal();
      return true;
    }
    if (y > 525 && x > 880) {
      key(x > 1065 ? "KeyE" : "Space");
      return true;
    }
    return false;
  }
  function inside(x: number, y: number) {
    if (y > 656 || x < 160 || x > 1140) return false;
    if (s.room === 1)
      return y > 407 && !(x < 388 && y < 537) && !(x > 1030 && y < 465);
    if (s.room === 2) return y > 407;
    return x >= 348 && y > (x > 957 ? 333 : 374);
  }
  function move(dt: number, dx: number, dy: number) {
    const length = Math.hypot(dx, dy);
    if (length) path = [];
    let speed = (s.room ? 345 : 146) * dt * (dash > 0.63 ? 2.15 : 1);
    dash -= dt;
    const moving = length || path.length;
    if (!moving) {
      step = 0;
      if (dirty) checkpoint();
      return;
    }
    const approachingGate = player.toArena && distance(s, arena) >= 58;
    dirty = true;
    step = Math.sin(time * 16);
    if (path.length) {
      while (path.length && speed > 0) {
        const next = path[0],
          d = distance(s, next);
        if (next.x !== s.x) face = Math.sign(next.x - s.x);
        if (d <= speed) {
          Object.assign(s, path.shift());
          speed -= d;
        } else {
          s.x += ((next.x - s.x) * speed) / d;
          s.y += ((next.y - s.y) * speed) / d;
          break;
        }
      }
    } else {
      if (dx) face = Math.sign(dx);
      while (speed > 0) {
        const part = Math.min(speed, 2) / length;
        const x = s.x + part * dx,
          y = s.y + part * dy;
        const valid = (x: number, y: number) =>
          s.room ? inside(x, y) : walkable({ x, y });
        if (valid(x, y)) {
          s.x = x;
          s.y = y;
        } else if (dx && valid(x, s.y)) s.x = x;
        else if (dy && valid(s.x, y)) s.y = y;
        speed -= 2;
      }
    }
    if ((approachingGate && distance(s, arena) < 58) || time - lastSave > 0.6) checkpoint();
  }
  function badge(
    text: string,
    x: number,
    y: number,
    selected = false,
    size = 21,
  ) {
    const w = text.length * size * 0.61 + 30;
    box(x - w / 2 - 2, y - size * 0.85 - 2, w + 4, size * 1.7 + 4, gold, 15);
    box(x - w / 2, y - size * 0.85, w, size * 1.7, selected ? gold : navy, 14);
    label(text, x, y + 1, size, selected ? navy : "#fff6da");
  }
  function sprite(i: number, x: number, y: number, h: number) {
    const width = s.room
      ? h
      : (h * 1280 * c.canvas.height) / (720 * c.canvas.width);
    dot(x, y, width * 0.36, h * 0.075, "#321b2877");
    c.drawImage(
      images[4],
      (i % 3) * 512,
      Math.floor(i / 3) * 512,
      512,
      512,
      x - width / 2,
      y - h + 3,
      width,
      h,
    );
  }
  function arenaGate(x: number, y: number, scale: number) {
    c.save();
    c.translate(x, y);
    c.scale(scale, 1);
    dot(0, 0, 92, 12, "#321b2844");
    for (const side of [-1, 1]) {
      const u = 64 * side;
      box(u - 8, -148, 16, 150, "#b73d23", 4, 3);
      box(u - 6, -136, 4, 115, "#ff9860");
      box(u - 12, -22, 24, 24, "#263451", 4, 3);
      box(u - 12, -21, 24, 5, gold);
    }
    c.translate(0, -40);
    box(-86, -88, 172, 10, "#a43528", 3, 3);
    box(-89, -112, 178, 15, "#e4572d", 4, 3);
    box(-97, -118, 194, 10, "#234259", 5, 3);
    box(-94, -117, 188, 3, "#81b3bb");
    dot(0, -95, 26, 26, gold, 3);
    dot(0, -95, 21, 21, "#ba301d");
    dot(0, -95, 14, 14, "#fff7de");
    dot(0, -95, 7, 7, "#ba301d");
    c.restore();
  }
  let guide: Point[] = [];
  function render(dt: number, dx: number, dy: number, stick: Point) {
    time += dt;
    const blocked = !!screen.childElementCount;
    if (!blocked) move(dt, dx, dy);
    // On wide phones show more landscape instead of stretching buildings.
    const ratio = c.canvas.width / c.canvas.height;
    const zoomY = s.room ? 1 : Math.max(2, (720 * ratio) / 1448);
    const zoomX = s.room ? 1 : (zoomY * 1280) / (720 * ratio);
    const left = s.room ? 0 : clamp(s.x * zoomX - 640, 0, 1448 * zoomX - 1280);
    const top = s.room ? 0 : clamp(s.y * zoomY - 365, 0, 1086 * zoomY - 720);
    const x = (p: Point) => p.x * zoomX - left,
      y = (p: Point) => p.y * zoomY - top;
    const near = nearest(),
      goal = target();
    document.querySelector("main")!.ariaLabel =
      names[s.room] + " · " + goalText() + " · " + (near?.name || "");
    c.save();
    if (s.room) c.drawImage(images[s.room], 0, 0, 1280, 720);
    else {
      drawStreets(left, top, zoomX, zoomY, images[0]);
      for (let i = 0; i < 60; i++) {
        const a = x({ x: 754 + (i % 4) * 86 + ((i * 29) % 42), y: 0 }),
          b = y({ x: 0, y: 829 + ((time * 126 + i * 13) % 131) });
        dot(a, b, 1.8, 14, "#eeffff77");
      }
      if (s.quest === 3 || s.quest === 4) {
        const a = x(seal),
          b = y(seal);
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.arc(a, b, 17 + i * 13 + 3 * Math.sin(time * 4), 0, 7);
          c.strokeStyle = "#73ffff";
          c.lineWidth = 4;
          c.stroke();
        }
      }
      arenaGate(x(arena), y(arena), zoomX / zoomY);
      const pawprints = goal === mill || goal === seal;
      let trail = path;
      if (pawprints) trail = goal === mill ? toMill : toSeal;
      if (goal === arena && !path.length && near !== arena) {
        // Manual movement should reveal the route without starting autowalk.
        if (!guide.length || distance(s, guide[0]) > 30) guide = route(s, arena);
        trail = guide;
      }
      for (let i = 4; i < trail.length; i += 7) {
        const a = x(trail[i]),
          b = y(trail[i]);
        if (pawprints) {
          dot(a, b, 7, 5, "#502b26bb");
          for (let j = -1; j < 2; j++)
            dot(a + j * 6, b - 8 + Math.abs(j) * 2, 2.7, 3, "#502b26bb");
        } else dot(a, b, 6, 6, gold, 2);
      }
    }
    if (
      s.room === 3 &&
      (s.quest === 1 || (s.quest === 2 && time - escapeAt < 0.7))
    ) {
      const t = s.quest === 1 ? 0 : time - escapeAt;
      sprite(
        4,
        1064 + t * 245,
        337 - 64 * t - 15 * Math.abs(Math.sin(t * 17)),
        86,
      );
    }
    function drawPlayer() {
      if (s.quest === 4)
        sprite(
          4,
          x(s) - face * (s.room ? 112 : 78),
          y(s) - 3,
          s.room ? 90 : 64,
        );
      if (!s.room) {
        dot(x(s),y(s)-3,39,13,"#123449bb");
        dot(x(s),y(s)-3,36,10,"#fff3a7");
        dot(x(s),y(s)-3,32,7,"#614c36");
      }
      hero(x(s), y(s), face * (s.room ? 1.58 : 1.04), step, 0, player.won, false, false, 0, 0, player.katana, player.chunin, progress.wearing(1));
    }
    const list = spots();
    if (s.room) drawPlayer();
    else {
      for (const a of [...list, s].sort((a, b) => a.y - b.y)) {
        if (a === s) {
          drawPlayer();
          continue;
        }
        if (!("portrait" in a) || a.portrait < 0) continue;
        if (a === crate && s.broken) {
          badge("Починить", x(a), y(a), false, 17);
          continue;
        }
        if (a === seal) {
          const fleeing = escapePath[Math.floor((time - escapeAt) * 43)];
          if (fleeing) {
            sprite(
              4,
              x(fleeing),
              y(fleeing) - Math.abs(Math.sin(time * 15)) * 13,
              79,
            );
            continue;
          }
        }
        const h = a.portrait === 4 ? 79 : a === crate ? 90 : 128;
        sprite(
          a.portrait,
          x(a),
          y(a),
          h + (a === crate ? 0 : 2 * Math.sin(time * 4 + a.x)),
        );
      }
      for (let i = 0; i < 21; i++) {
        const u = (i * 187 + time * 34 - left * 0.65 + 3000) % 1390,
          v = (i * 257 + time * 51 - top * 0.72 + 2200) % 790;
        c.save();
        c.translate(u, v);
        c.rotate(time * 2 + i);
        dot(0, 0, 7, 3, i % 2 ? "#ff8b21cc" : "#cf3527bb");
        c.restore();
      }
    }
    if (blocked) return c.restore();
    for (const a of list) {
      if (a === crate && s.broken) continue;
      if (a === seal && time - escapeAt < escapePath.length / 43) continue;
      const highlight = a === goal || a === near;
      if (s.room && a !== exit && !highlight && distance(s, a) > 310) continue;
      badge(
        (a === goal ? "★ " : "") + a.name,
        x(a),
        y(a) -
          (s.room
            ? a === exit
              ? 0
              : 77
            : a === arena
              ? 191
              : a.portrait < 0
                ? 61
                : a.portrait >= 4
                  ? 103
                  : 153),
        highlight,
        s.room ? 23 : 20,
      );
    }
    badge(names[s.room], 182, 46, false, 25);
    badge(s.room ? near?.name || "Осмотрись" : goalText(), 520, 46, true, 22);
    if (player.won) badge("Рюкзак", 785, 46, false, 24);
    badge("Журнал", 929, 46);
    badge("Карта", 1081, 46);
    badge("II", 1210, 46, false, 28);
    dot(146, 565, 95, 95, "#10244295", 3);
    dot(146 + stick.x * 51, 565 + stick.y * 51, 41, 41, "#fff8dfbb", 2);
    for (const [a, title, active] of [
      [980, "Рывок", dash <= 0],
      [
        1157,
        near === crate && s.broken ? "Чинить" : near?.name || "Действие",
        !!near,
      ],
    ] as const) {
      const r = a === 980 ? 60 : 82;
      dot(a, 609, r + 3, r + 3, active ? gold : "#eee9");
      dot(a, 609, r, r, active && a !== 980 ? "#a94421ee" : "#102442a8");
      label(a === 980 ? "»" : "E", a, 593, 32, gold);
      label(title, a, 628, Math.min(23, 222 / title.length));
    }
    if (fade > 0) {
      box(0, 0, 1280, 720, "rgba(9,17,33," + fade * 2.5 + ")");
      fade -= dt;
    }
    c.restore();
  }
  return { enter, render, pointer, key, pause, flush: () => { if (dirty) checkpoint(); } };
}

export function drawRival(
  x: number,
  y: number,
  strike: number,
  hit: number,
  t: number,
  px: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(px < x ? -1 : 1, 1);
  dot(0, 0, 65, 13, "#38212c66");
  if (hit > 0) c.globalAlpha = 0.6;
  const lunge = Math.sin(Math.PI * Math.min(1, strike / 0.32));
  c.translate(lunge * 48, Math.sin(t * 7) * 3);
  c.rotate(0.28 * lunge);
  c.drawImage(images[4], 0, 512, 512, 512, -79, -163, 166, 166);
  if (strike > 0) {
    c.beginPath();
    c.arc(0, -80, 93, -1.2, 1.1);
    c.lineWidth = 10;
    c.strokeStyle = "#b6ffff";
    c.stroke();
  }
  c.restore();
}
