import type { Loot } from "./forest";

export const recipes = [
  { id: "oak", name: "Дубок", wood: 4, resin: 2, hp: 10, mana: 0 },
  { id: "spring", name: "Родник", wood: 3, resin: 3, hp: 0, mana: 10 },
] as const;
type Recipe = typeof recipes[number];
type Charm = Recipe["id"];
export const newForge = () => ({ lesson: null as Charm | null, crafted: [] as Charm[], charm: null as Charm | null });
export type Gear = ReturnType<typeof newForge>;
type Smith = Gear & { loot: Loot };

export const effect = (r: Recipe) => r.hp ? "+" + r.hp + " к здоровью" : "+" + r.mana + " к запасу чакры";
export function bonus(p: Gear, stat: "hp" | "mana") {
  return recipes.find(r => p.charm === r.id && p.crafted.includes(r.id))?.[stat] ?? 0;
}
function ready(p: Smith, r: Recipe) {
  return !p.crafted.includes(r.id) && p.loot.wood >= r.wood && p.loot.resin >= r.resin;
}

type Action = [string, () => void];
export function lessonText(p: Smith) {
  if (p.crafted.length) return "Первый оберег ✓";
  const r = recipes.find(r => r.id === p.lesson);
  if (!r) return "Первый оберег · Поговори с Клыкачом";
  return r.name + " · " + (ready(p, r) ? "Вернись к Клыкачу" :
    "В лес · Древесина " + p.loot.wood + "/" + r.wood + " · Смола " + p.loot.resin + "/" + r.resin);
}

export function forge(p: Smith, save: () => void,
  show: (title: string, text: string, actions: Action[]) => void,
  back: () => void, toForest: () => void, icon: (i: number) => string) {
  function scene(title: string, body: string, actions: Action[]) {
    show(title, body, actions);
    const root = document.querySelector<HTMLElement>("#screen section")!;
    root.classList.add("forge");
    root.insertAdjacentHTML("afterbegin", "<small>КЛЫКАЧ　/　КУЗНИЦА</small>");
  }
  const leave: Action = ["Выйти", back];
  function intro() {
    scene("Первый оберег",
      "Эй, зубастый! Это рукоять молота, а не обед!<br><br>Я Клыкач. Хочешь, научу делать обереги? Один бережёт здоровье, другой копит чакру.",
      [["Выбрать оберег", plans], ["Как это работает?", explain], leave]);
  }
  function explain() {
    scene("Урок Клыкача",
      "Из дерева вырежем основу. Смолой закрепим узор. А зубы… зубы в дело не пускай!<br><br>Надеть можно один оберег. Меняй их в рюкзаке перед боем.",
      [["К рецептам", plans], leave]);
  }
  function plans() {
    const cards = recipes.map((r, i) =>
      '<span class="recipe">' + icon(i) + '<strong>' + r.name + '</strong><b>' + effect(r) +
      '</b>' + (p.crafted.includes(r.id) ? (p.charm === r.id ? "Надето" : "В рюкзаке") :
        "Древесина × " + r.wood + "<br>Смола × " + r.resin) + '</span>');
    scene(p.crafted.length ? "Мои обереги" : "Выбери рецепт",
      '<span class="plans">' + cards.join("") + '</span>',
      [...recipes.map((r): Action => [r.name, () => {
        if (!p.crafted.length) {
          p.lesson = r.id;
          save();
        }
        details(r);
      }]), ["Совет", explain], leave]);
  }
  function details(r: Recipe) {
    const own = p.crafted.includes(r.id);
    const art = '<span class="pendant">' + icon(recipes.indexOf(r)) + '</span>';
    const other: Action = ["К рецептам", plans];
    const equip: Action = [p.charm === r.id ? "Снять" : "Надеть", () => {
      p.charm = p.charm === r.id ? null : r.id;
      save();
      plans();
    }];
    if (own) {
      scene(r.name, art + effect(r) + (p.charm === r.id ? " · Надето" : " · В рюкзаке") +
        "<br>Второй такой же не нужен. Шея-то одна!", [equip, other, leave]);
      return;
    }
    const cost = (label: string, count: number, price: number) =>
      '<span class="cost">' + label + ' ' + count + ' / ' + price +
      (count < price ? ' · найди ещё ' + (price - count) : ' ✓') + '</span>';
    const make: Action = ["Создать «" + r.name + "»", () => {
      if (!ready(p, r)) return details(r);
      const first = !p.crafted.length;
      p.loot.wood -= r.wood;
      p.loot.resin -= r.resin;
      p.crafted.push(r.id);
      p.lesson = null;
      save();
      scene(first ? "Первый оберег ✓" : "Готово!", art + "<b>" + r.name + " · " + effect(r) +
        "</b><br>Вот это работа! Даже следов зубов нет. Оберег уже в рюкзаке." +
        (p.charm ? " Если наденешь его, прежний вернётся в рюкзак." : ""),
        [equip, other, leave]);
    }];
    const enough = ready(p, r);
    scene(r.name + " · " + effect(r),
      art + cost("Древесина", p.loot.wood, r.wood) + cost("Смола", p.loot.resin, r.resin) +
      (enough ? "Всё на месте! Вырезай узор, а я разогрею смолу." :
        "Собери материалы в лесу и вернись. Древесину дают Бревнобу, смолу — Шишкамару."),
      [enough ? make : ["К воротам леса", toForest], other, leave]);
  }
  const active = recipes.find(r => r.id === p.lesson);
  if (p.crafted.length) plans();
  else if (active) details(active);
  else intro();
}
