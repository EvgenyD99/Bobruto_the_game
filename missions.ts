export const jobs = [
  {
    name: "Меткий хвост",
    rank: "D",
    place: "Ивао",
    story:
      "Ивао запустил девять подвижных мишеней. Сбей их сюрикенами за 45 секунд. Можно подойти ближе.",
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
      "Сэйро вызывает тебя на поединок. Уклоняйся от наскоков и кругового удара. Во второй фазе он ускорится.",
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
];
export const newProgress = () => ({
  active: -1,
  done: [] as number[],
  skills: [] as number[],
  boosts: 0,
});
type Progress = ReturnType<typeof newProgress> & {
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
  const obtained = (i: number) => p.done.includes(i);
  const points = () => p.level - 6 - p.skills.length;
  function show(title: string, text: string, actions: Option[]) {
    panel("<h2>" + title + "</h2>", text, actions);
    document.querySelector("#screen section")!.classList.add("missions");
  }
  function finish(id: number, foes = 0) {
    if (obtained(id) || p.active !== id) return;
    const j = jobs[id],
      bonus = foes * 5;
    p.done.push(id);
    p.active = -1;
    if (id === 3) s.ramen += 2;
    s.xp += j.xp + bonus;
    const before = p.level;
    while (p.level < 15 && s.xp >= (p.level - 5) * 100) p.level++;
    save();
    show(
      "Поручение выполнено",
      j.name +
        " · " +
        j.loot +
        "<br>+" +
        j.xp +
        " опыта за задание · +" +
        bonus +
        " за победы" +
        (p.level > before
          ? "<br>Уровень " + p.level + "! Выбери улучшение и технику."
          : ""),
      [
        ["Персонаж", profile],
        ["В деревню", close],
      ],
    );
  }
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
      "Бобруто · Генин " + p.level,
      "Опыт " +
        s.xp +
        " / " +
        (p.level - 5) * 100 +
        "　 •　 Здоровье " +
        (100 + p.hp * 25 + (obtained(1) ? 20 : 0)) +
        "　 •　 Чакра " +
        (50 + p.mana * 25) +
        "<br>Сила +" +
        p.str * 20 +
        "%　 •　 Скорость +" +
        p.speed * 15 +
        "%" +
        (opts.length ? "<br>Выбери одно постоянное улучшение" : ""),
      [
        ...opts,
        ["Техники · " + points(), tree],
        ["Инвентарь", bag],
        ["Закрыть", close],
      ],
    );
  }
  const nodes = [
    ["Подмена", "После рывка ещё 0,3 с неуязвимости"],
    ["Текучая вода", "Рывок восстанавливается за 0,85 с"],
    ["Меткая лапа", "Сюрикены наносят на 8 больше урона"],
    ["Веер сюрикенов", "Ещё два снаряда по сторонам"],
    ["Могучий хвост", "Удар хвостом сильнее на 25"],
    ["Водяной вихрь", "Радиус хвоста +60, цена −5 чакры"],
  ];
  function tree() {
    show(
      "Техники · очки " + points(),
      "По одному очку за уровень. Выбери ветку.<br>" +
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
  function bag() {
    show(
      "Инвентарь",
      "<b>Надето автоматически</b><br>Повязка генина · " +
        (obtained(1) ? "Необычный жилет (+20 здоровья)" : "Футболка") +
        "<br>" +
        (obtained(2) ? "Редкая дубинка (+8 урона)" : "Обычная палка") +
        " · " +
        (obtained(0)
          ? "Необычный подсумок (быстрее броски)"
          : "Сумка для сюрикенов") +
        "<br>Рамен × " +
        s.ramen +
        "　 •　 Рыба × " +
        (obtained(4) ? 5 : 0) +
        "<br>Рамен можно съесть в паузе боевого поручения.",
      [["Назад", profile]],
    );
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
            const a = zone.getBoundingClientRect(),
              b = float.getBoundingClientRect(),
              x = b.left + b.width / 2;
            if (x >= a.left && x <= a.right) {
              if (count === 4) finish(4);
              else fish(count + 1, miss);
            } else fish(count, miss + 1);
          },
        ],
        ["Отойти", close],
      ],
    );
    const zone = document.querySelector(".pond i")!,
      float = document.querySelector(".pond b")!;
  }
  const ingredients = ["Лапша", "Яйцо", "Нори", "Лук"];
  function cook(round = 0) {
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
        ingredients.map((v): Option => [
          v,
          () => {
            if (performance.now() - start > 15000 || order[picked.length] !== v)
              return fail();
            picked.push(v);
            if (picked.length < order.length) take();
            else if (round < 2) cook(round + 1);
            else finish(3);
          },
        ]),
      );
      const meter = document.querySelector<HTMLElement>(".timer")!;
      meter.style.animationDelay = -(performance.now() - start) + "ms";
      meter.onanimationend = () => {
        if (meter.isConnected) fail();
      };
    }
    function fail() {
      show("Рамэндзо", "Эту порцию я съем сам. Ещё раз?", [
        ["Повторить заказ", () => cook(round)],
        ["Отойти", close],
      ]);
    }
    show(
      "Рамэндзо · заказ " + (round + 1) + " / 3",
      "Запомни порядок. После старта у тебя 15 секунд.<br><b>" +
        order.join(" → ") +
        "</b>",
      [
        [
          "Готовить",
          () => {
            start = performance.now();
            take();
          },
        ],
        ["Отойти", close],
      ],
    );
  }
  return { show, profile, finish, cook, fish, skill, obtained, points };
}
