import type { Loot } from "./forest";

export const recipes = [
  { id: "oak", name: "Дубок", wood: 4, resin: 2, hp: 10, mana: 0 },
  { id: "spring", name: "Родник", wood: 3, resin: 3, hp: 0, mana: 10 },
] as const;
type Recipe = typeof recipes[number];
type Charm = Recipe["id"];
export const newForge = () => ({ crafted: [] as Charm[], charm: null as Charm | null });
export type Gear = ReturnType<typeof newForge>;
type Smith = Gear & { loot: Loot };

export const effect = (r: Recipe) => r.hp ? "+" + r.hp + " к здоровью" : "+" + r.mana + " к запасу чакры";
export function bonus(p: Gear, stat: "hp" | "mana") {
  return recipes.find(r => p.charm === r.id && p.crafted.includes(r.id))?.[stat] ?? 0;
}
function ready(p: Smith, r: Recipe) {
  return !p.crafted.includes(r.id) && p.loot.wood >= r.wood && p.loot.resin >= r.resin;
}
export function forge(p: Smith, save: () => void,
  show: (title: string, text: string, actions: [string, () => void][]) => void,
  back: () => void, icon: (i: number) => string) {
  function draw() {
    const cards = recipes.map((r, i) => {
      const owned = p.crafted.includes(r.id);
      const cost = (label: string, count: number, price: number) =>
        '<span>' + label + ' ' + count + ' из ' + price +
        (count < price ? ' · нужно ещё ' + (price - count) : ' ✓') + '</span>';
      return '<span class="recipe">' + icon(i) + '<strong>' + r.name + '</strong>' +
        '<b>' + effect(r) + '</b>' + (owned ? (p.charm === r.id ? "Надето" : "В рюкзаке") :
          cost("Древесина", p.loot.wood, r.wood) + cost("Смола", p.loot.resin, r.resin)) + '</span>';
    });
    show("Кузница · Обереги", '<span class="plans">' + cards.join("") +
      '</span>Материалы ищи в лесу. Надеть можно один оберег.',
      [...recipes.map((r): [string, () => void] => ["Создать «" + r.name + "»", () => {
        if (!ready(p, r)) return draw();
        p.loot.wood -= r.wood;
        p.loot.resin -= r.resin;
        p.crafted.push(r.id);
        save();
        show("Готово! «" + r.name + "»", effect(r) + ". Оберег уже в рюкзаке." +
          (p.charm ? " Если наденешь его, прежний вернётся в рюкзак." : ""),
          [["Надеть", () => { p.charm = r.id; save(); draw(); }], ["В кузницу", () => draw()]]);
      }]), ["В журнал", back]]);
    const root = document.querySelector<HTMLElement>("#screen section")!;
    root.classList.add("forge");
    const buttons = root.querySelectorAll("button");
    recipes.forEach((r, i) => {
      buttons[i].disabled = !ready(p, r);
      if (p.crafted.includes(r.id)) buttons[i].textContent = "Создано";
    });
  }
  draw();
}
