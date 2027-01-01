import { recipes, effect, type Gear } from "./forge";
import "./inventory.css";
import type { Loot } from "./forest";

type Loadout = Gear & {
  done: number[];
  stowed: number[];
  won: boolean;
  katana: boolean;
  loot: Loot;
  village: { ramen: number };
};

// Slot numbers match the original quest rewards. Old saves have nothing stowed.
export const equipped = (p: Loadout, slot: number) =>
  !(slot === 2 && p.katana) && p.done.includes(slot) && !p.stowed.includes(slot);

const icons = [
  '<g transform="rotate(42 32 32)"><rect x="27" y="3" width="10" height="58" rx="4" fill="#bb6731"/><path d="M30 7v36" stroke="#ffd484"/><path d="M27 43h10m-10 5h10m-10 5h10"/></g>',
  '<path fill="#268f8c" d="M22 8Q32 17 42 8l17 11-8 12-7-5 2 29H18l2-29-7 5-8-12Z"/><path stroke="#93ede0" fill="none" d="M19 11q13 17 26 0M21 49h22"/><path fill="#ffe59e" d="M33 25h8v8l-4 3-4-3Z"/>',
  '<path fill="#965334" d="M8 16h48v33l-8 6H16l-8-6Z"/><path fill="#cf8643" d="M6 13h52v19l-26 8-26-8Z"/><rect fill="#ffd974" x="26" y="30" width="12" height="13" rx="2"/>',
  '<g transform="rotate(42 32 32)"><path fill="#974a30" d="M20 6Q32 1 44 6l-7 35H27Z"/><path stroke="#ed9654" d="M26 10l4 24"/><path fill="#503549" d="M28 40h8v20h-8Z"/><path stroke="#ffd466" d="M25 14h14M27 33h10M27 43h10M27 56h10"/></g>',
  '<path fill="#497357" d="M11 28q8-2 7-19l8-3 6 13 6-13 8 3q-1 17 7 19l-3 28H14Z"/><path stroke="#f8c367" d="M32 20v33M16 31h11v11H16Zm21 0h11v11H37Z" fill="#97603a"/><path d="M16 49h32"/>',
  '<path fill="#334879" d="M8 11h48v41l-24 6-24-6Z"/><path fill="#5276a4" d="M6 10h52v21l-26 8-26-8Z"/><path fill="#eefaff" d="M32 13l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/><circle cx="32" cy="31" r="3"/>',
  '<path fill="#28375c" d="M7 16h50v22H20L6 55l-1-11 5-6H7Z"/><rect x="15" y="18" width="34" height="18" rx="4" fill="#d0dce1"/><path d="M21 30q4-6 10-2t12-2M29 27q-4-7 5-5l1 6" fill="none"/>',
  '<path stroke="#f7c078" d="M31 33L52 4M36 33L61 10"/><path fill="#cf4431" d="M6 28q3 26 26 26t26-26Z"/><ellipse fill="#ffb238" cx="32" cy="28" rx="26" ry="9"/><path stroke="#fff1ce" d="M11 39q21 10 42 0M24 55h16"/><circle fill="#fff5d5" cx="24" cy="24" r="9"/><circle fill="#ff892b" stroke="none" cx="24" cy="24" r="5"/><path stroke="#438958" d="M39 26l4 2m4-4 4 3"/>',
  '<path fill="#5bb7cf" d="M6 32Q24 8 46 27l13-10v30L46 37Q24 56 6 32Z"/><path fill="#ffac64" d="M22 21l8-10 10 11M24 43l9 9 5-10"/><path fill="none" d="M23 23q8 9 0 18M31 29l4 3-4 3m7-6 4 3-4 3"/><circle cx="16" cy="30" r="2"/>',
  '<g transform="rotate(42 32 32)"><path fill="#d2f9ff" d="M29 43Q38 24 31 2Q43 10 36 43Z"/><path d="M32 40Q38 23 34 12" stroke="#55a5ca" stroke-width="2"/><path fill="#302946" d="M29 44h7v17h-7Z"/><path stroke="#ec6362" d="M30 48l5 3-5 3 5 3"/><rect x="22" y="40" width="21" height="5" rx="2" fill="#ffca57"/></g>',
  '<rect fill="#9a5b31" x="5" y="33" width="46" height="18" rx="8"/><rect fill="#b06d3b" x="12" y="15" width="46" height="18" rx="8"/><path stroke="#6d3d24" d="M12 42h22M20 24h22"/><ellipse fill="#efc07b" cx="47" cy="42" rx="6" ry="9"/><ellipse fill="#efc07b" cx="54" cy="24" rx="6" ry="9"/>',
  '<path fill="#f5a623" d="M32 5Q35 20 47 32 57 47 43 56 32 62 21 56 7 47 17 32 29 20 32 5Z"/><path stroke="#fff0b0" stroke-width="5" fill="none" d="M22 40q-3 7 3 11"/>',
  '<path fill="#fff0d2" d="M24 33h16l3 24q-11 5-22 0Z"/><path fill="#c8402f" d="M5 36Q8 8 32 8t27 28q-27 8-54 0Z"/><g fill="#fff0d2" stroke="none"><circle cx="20" cy="25" r="4"/><circle cx="34" cy="18" r="4"/><circle cx="46" cy="29" r="4"/></g>',
  '<path fill="none" stroke="#dc985e" stroke-width="5" d="M12 4l20 22L52 4"/><path fill="#d48b39" d="M14 31h36Q49 52 32 60 15 52 14 31Z"/><path fill="#74ad58" d="M10 33Q12 11 32 17 51 11 54 33Z"/><path stroke="#ffe3a2" d="M24 39l3 8"/>',
  '<path fill="none" stroke="#dc985e" stroke-width="5" d="M12 4l20 22L52 4"/><path fill="#43cdde" stroke="#ffe394" d="M32 13Q70 58 32 60 0 58 32 13Z"/><path stroke="#edffff" fill="none" stroke-width="5" d="M28 34q-9 13 3 16"/>',
];
export const charmIcon = (i: number) => icon(13 + i);
const icon = (i: number) => `<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#251f32" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${icons[i]}</svg>`;
const slots = [2, 1, 0];
const effects = [
  "15 урона за удар, 26 за третий. Любимая палка Бобруто.",
  "Лёгкая форма ученика. Без прибавки к здоровью.",
  "Сюрикены не кончаются. Бросок каждые 0,68 с.",
  "+8 к каждому удару до усиления силой. Серия даёт 23, 23 и 34 урона.",
  "+20 к запасу здоровья. Орехи внутри лучше не трогать.",
  "Бросок каждые 0,49 с вместо 0,68 с. Сюрикены не кончаются.",
  "Знак генина. Бобруто носит его с гордостью.",
  "В паузе боевого поручения восстанавливает до 40 здоровья.",
  "Пока хранится в запасе. Соседский кот уже почуял улов.",
  "Быстрая серия 16, 16, 28. Удар каждые 0,29 с. Дальность +25.",
  "Из Леса Тысячи Пней. Пригодится в кузнице.",
  "Липкая и душистая. Пригодится в кузнице.",
  "Рамэндзо обещал придумать рецепт. Сырым не грызть.",
  ...recipes.map(effect),
];

export function inventory(p: Loadout, jobs: {name: string; loot: string}[], save: () => void,
  panel: (title: string, body: string, options: [string, () => void][]) => void,
  close: () => void) {
  const names = ["Палка", "Футболка", "Сумка", ...slots.map(i => jobs[i].loot), "Повязка", "Рамен", "Рыба", "Катана", "Древесина", "Смола", "Гриб", ...recipes.map(r => r.name)];
  const counts = [Number(p.won), p.village.ramen, p.done.includes(4) ? 5 : 0, 0, p.loot.wood, p.loot.resin, p.loot.mushroom];
  const owned = (i: number) => i >= 13 ? p.crafted.includes(recipes[i-13].id) : i === 9 ? p.won : i < 3 || (i < 6 ? p.done.includes(slots[i-3]) : counts[i-6] > 0);
  const worn = (i: number) => i >= 13 ? p.charm === recipes[i-13].id : i === 9 ? p.katana : i === 0 && p.katana ? false : i < 6 ? equipped(p, slots[i%3]) === (i >= 3) : i === 6 && p.won;
  function show(i: number) {
    const slot = slots[i%3];
    const charm = recipes[i-13];
    const hint = charm ? "В деревне открой Журнал → Кузница" : i < 6 ? "Задание «" + jobs[slot].name + "»" :
      ["Сдай выпускной экзамен", "Помоги Моти или повару", "Задание «Рыбалка по-бобриному»", "Сдай выпускной экзамен", "Ищи на полянах леса или победи Бревнобу", "Ищи на полянах леса или победи Шишкамару", "Растёт на полянах леса"][i-6];
    const info = !owned(i) ? hint : worn(i) ? "Надето" : charm || i < 6 || i === 9 ? "В рюкзаке" : "В запасе × " + counts[i-6];
    const action = i >= 3 && worn(i) ? "Снять" : i%3 === 0 ? "Взять" : "Надеть";
    const status = (j: number) => !owned(j) ? "Ещё нет" : worn(j) ? "Надето" :
      j >= 7 && j < 13 && j !== 9 ? "В запасе " + counts[j-6] : "В рюкзаке";
    const grid = names.map((name,j) => `
      <button aria-label="${name}" aria-describedby="state-${j}${i===j ? ' item-description' : ''}" aria-pressed="${i===j}" class="${owned(j) ? "" : "locked"}">
      ${icon(j)}<span>${name}</span><b>${worn(j) ? "✓" : !owned(j) ? "?" : j >= 7 && j < 13 && j !== 9 ? "×"+counts[j-6] : ""}</b><span hidden id="state-${j}">${status(j)}</span></button>`).join("");
    const rarity = charm ? "Оберег · один на выбор" : ["Обычное","Обычное","Обычное","Редкое","Необычное","Необычное","Знак деревни","Еда","Улов","Редкое","Ресурс","Ресурс","Ресурс"][i];
    panel('<h2>Рюкзак · Инвентарь</h2>', "", [["Закрыть", () => {
      close();
      const source = Array.from(document.querySelectorAll<HTMLButtonElement>("#screen button"))
        .find(btn => btn.textContent === "Инвентарь");
      (source ?? document.querySelector("main"))?.focus();
    }]]);
    const root = document.querySelector<HTMLElement>("#screen section")!;
    root.className = "pack";
    root.querySelector("p")!.remove();
    root.insertAdjacentHTML("beforeend", `<div class="slots" role="group" aria-label="Предметы">${grid}</div>
      <div class="details">${icon(i)}<small>${rarity}</small><strong>${names[i]}</strong>
      <div id="item-description">${effects[i]}${owned(i) ? "" : `<em>${info}</em>`}</div>
      ${owned(i) ? `<em>${info}</em>` : ""}</div>`);
    const items = root.querySelectorAll<HTMLButtonElement>(".slots button");
    items.forEach((btn,j) => {
      btn.onclick = () => show(j);
      btn.onkeydown = e => {
        const offsets: Record<string,number> = { ArrowRight:1, ArrowLeft:-1, ArrowUp:-5, ArrowDown:5 };
        if (e.key in offsets) {
          e.preventDefault();
          items[j + offsets[e.key]]?.focus();
        }
      };
    });
    items[i].focus();
    if ((charm || i < 6 || i === 9) && owned(i) && (i >= 3 || !worn(i))) {
      const btn = document.createElement("button");
      btn.textContent = action;
      btn.onclick = () => {
        if (charm) {
          p.charm = worn(i) ? null : charm.id;
          save();
          show(i);
          return;
        }
        const selectReward = i >= 3 && i < 6 && !worn(i);
        if (slot === 2) p.katana = i === 9 && !p.katana;
        p.stowed = p.stowed.filter(k => k !== slot);
        if (!selectReward && p.done.includes(slot)) p.stowed.push(slot);
        save();
        show(i);
      };
      root.querySelector(".details")!.append(btn);
    }
  }
  show(p.katana ? 9 : equipped(p, 2) ? 3 : 0);
}
