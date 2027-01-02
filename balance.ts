export const commander = "Барсунуки";
export const bosses = {
  ivao: { hp: 2600, windup: .95, fastWindup: .8, rest: 1, fastRest: .8, staff: 20, radius: 200, signal: 2.5, spin: 1.5, step: .18 },
  badger: { hp: 2400, windup: 0.95, fastWindup: 0.75, rest: 1.2, fastRest: 1, ram: 18, sweep: 16, wave: 12 },
  boss: { hp: 1500, fastWindup: 0.7 },
  rival: { hp: 2000, fastWindup: 0.55 },
};
const opponents = [
  "Страж академии", "Сэйро", "Манекен ближнего боя", "Манекен-стрелок", commander, "Ивао",
];
const gear = ["Подсумок", "Жилет", "Дубинка", "Катана"];
const choice = { foe: 0, level: 5, phase: 0, group: 0, gear: [false, false, false, false] };

// Reproducible builds with one upgrade per earned level except graduation.
export function buildFighter() {
  const { level } = choice;
  const points = level - 1 - Number(level >= 6);
  const [hp, str, mana, speed] = [3, 2, 1, 0].map(n => Math.floor((points + n) / 4));
  return {
    level, hp, str, mana, speed,
    chunin: false, won: level >= 6, awake: level >= 6, tail: level >= 4,
    skills: [0, 2, 4, 1, 3, 5].slice(0, Math.max(0, level - 6)),
    stowed: [],
    katana: choice.gear[3],
    done: gear.slice(0,3).map((_, i) => i).filter(i => choice.gear[i]),
    active: choice.foe === 4 ? 8 : choice.foe === 1 ? 2 : 1,
    gates: choice.foe === 4 ? 2 : 0,
  };
}

export function matchup() {
  const { foe, phase, group } = choice;
  return {
    name: opponents[foe],
    mentor: foe === 5,
    guardian: foe === 0,
    second: (foe < 2 || foe >= 4) && phase === 1,
    melee: foe === 2,
    dummy: foe === 2 || foe === 3,
    hp: foe === 5 ? bosses.ivao.hp : foe === 4 ? bosses.badger.hp : foe < 2 ? (foe ? bosses.rival : bosses.boss).hp : 155 + 25 * group,
  };
}

export function configure(root: HTMLElement) {
  root.classList.add("lab");
  const form = root.querySelector("p")!;
  form.innerHTML = `
    <label>Противник<select id="foe"></select></label>
    <label>Бобруто<select id="level"></select></label>
    <label><span id="mode"></span><select id="start"></select></label>
    <span class="gear">${gear.map(name => '<label><input type="checkbox">' + name + '</label>').join("")}</span>
    <span id="stats"></span>`;
  function options(id: string, names: string[], selected: number, set: (i: number) => void) {
    const field = form.querySelector<HTMLSelectElement>("#" + id)!;
    field.replaceChildren(...names.map(name => new Option(name)));
    field.selectedIndex = selected;
    field.onchange = () => { set(field.selectedIndex); refresh(); };
  }
  options("foe", opponents, choice.foe, i => choice.foe = i);
  options("level", Array.from({length: 15}, (_, i) =>
    (i < 5 ? "Ученик" : "Генин") + " · " + (i + 1)), choice.level - 1, i => choice.level = i + 1);
  form.querySelectorAll("input").forEach((input, i) => {
    input.checked = choice.gear[i];
    input.onchange = () => {
      choice.gear[i] = input.checked;
      if (i >= 2 && input.checked) {
        const other = i === 2 ? 3 : 2;
        form.querySelectorAll("input")[other].checked = choice.gear[other] = false;
      }
      refresh();
    };
  });
  function refresh() {
    const f = matchup(), hero = buildFighter();
    form.querySelector("#mode")!.textContent = f.dummy ? "Группа академии" : "Начало боя";
    if (f.dummy) options("start", ["1", "2", "3", "4"], choice.group, i => choice.group = i);
    else options("start", ["С начала", "Фаза II"], choice.phase, i => choice.phase = i);
    form.querySelector("#stats")!.textContent =
      `Враг · ${f.second ? f.hp / 2 : f.hp} ОЗ   /   Герой · ${100 + hero.hp * 25 + (choice.gear[1] ? 20 : 0)} ОЗ · ${50 + hero.mana * 25} чакры · техник ${hero.skills.length}`;
  }
  refresh();
}
