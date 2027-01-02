import { beep } from "./effects";
import { blocked } from "./interruptions";
import "./prologue.css";

type Panel = {
  alt: string;
  lines?: [string,string][];
  sound?: string;
  pitch?: number;
  motion?: string;
};
const panels: Panel[] = [
  {alt:"Утро у плотины. Между домами тянутся мостки над водой.",
    lines:[["Место","Деревня Скрытой Плотины"],["Время","Утро выпускного экзамена"]], motion:"river"},
  {alt:"Лапа затягивает ремешок сумки со звездой.",sound:"ШРК",pitch:430,
    lines:[["Бобруто","Так. Снаряжение на месте."]]},
  {alt:"Бобруто стоит на заборе, уперев лапы в бока.",
    lines:[["Бобруто","Сегодня эта деревня запомнит моё имя!"]],motion:"rise"},
  {alt:"Ремешок зацепился за щепку.",sound:"ТЯК!",pitch:640,lines:[["Бобруто","А?"]],motion:"snap"},
  {alt:"Бобруто растянулся на мостках. Сумка осталась на заборе.",sound:"БУХ!",pitch:102,motion:"bump"},
  {alt:"На голове у Бобруто кленовый лист. Он косится по сторонам.",
    lines:[["Бобруто","Приземление с отвлекающим манёвром."],["","Всё по плану."]]},
  {alt:"Бревно катится к прохожему. Корзина закрывает ему обзор.",sound:"ТУК-ТУК",pitch:230,
    lines:[["Бобруто","Эй, осторожно!"]],motion:"river"},
  {alt:"Бобруто упирается лапами в доски и останавливает бревно палкой.",sound:"ШРР!",pitch:140,motion:"snap"},
  {alt:"Прохожий опускает корзину. Бобруто переводит дух.",
    lines:[["Прохожий","Спасибо! На экзамен спешишь?"],["Бобруто","На выдачу повязки. Экзамен — это по дороге."]]},
  {alt:"Звонит колокол. Бобруто бежит к академии.",sound:"ДОН-Н!",pitch:810,
    lines:[["Бобруто","Уже?!"]],motion:"snap"},
  {alt:"У высокой двери академии Бобруто сжимает палку.",sound:"ТУК! ТУК!",pitch:210,
    lines:[["Бобруто","Так… Просто покажи, чему научился."]],motion:"rise"},
  {alt:"Бобруто открывает дверь и улыбается.",
    lines:[["Ивао","Бобруто! Готов?"],["Бобруто","А вы?"]]},
];

export function prologue(screen: HTMLElement, replay: boolean, done: () => void) {
  let index = 0;
  const book = document.createElement("div");
  book.className = "comic";
  book.innerHTML = `
    <div class="strip"><div class="picture"></div><div class="lines" aria-live="polite"></div></div>
    <div class="reader">
      <button class="leave">${replay ? "Закрыть" : "Пропустить"}</button>
      <span class="count"></span><div class="track"><i></i></div>
      <button class="prev" aria-label="Предыдущий кадр">←</button><button class="next"></button>
    </div>`;
  screen.replaceChildren(book);
  const get = (s:string) => book.querySelector<HTMLElement>(s)!;
  const next = get(".next"), prev = book.querySelector<HTMLButtonElement>(".prev")!;
  const picture = get(".picture");
  function finish() {
    window.removeEventListener("keydown", control, true);
    book.remove();
    done();
  }
  function render() {
    const frame = panels[index];
    const img = new Image();
    img.alt = frame.alt;
    img.draggable = false;
    img.className = frame.motion || "zoom";
    img.style.left = index % 2 ? "-101.8%" : "-1.2%";
    img.style.top = index % 4 >= 2 ? "-101.8%" : "-1.2%";
    img.style.transformOrigin = (index%2 ? "75%" : "25%") + (index%4>=2 ? " 75%" : " 25%");
    img.style.objectPosition = img.style.transformOrigin;
    img.onerror = () => {
      if (picture.contains(img)) picture.textContent = frame.alt;
    };
    img.src = "./prologue-" + (1 + Math.floor(index / 4)) + ".webp";
    picture.replaceChildren(img);
    const lines = get(".lines");
    lines.replaceChildren();
    if (frame.sound) {
      const fx = document.createElement("strong");
      fx.textContent = frame.sound;
      lines.append(fx);
    }
    for (const [who,text] of frame.lines ?? []) {
      const bubble = document.createElement("div");
      if (who) {
        const tag = document.createElement("b");
        tag.textContent = who;
        bubble.append(tag);
      }
      bubble.append(text);
      lines.append(bubble);
    }
    if (frame.pitch) beep(frame.pitch);
    prev.disabled = index === 0;
    get(".count").textContent = (index + 1) + " / " + panels.length;
    get("i").style.width = 100 * (index+1) / panels.length + "%";
    next.textContent = index < panels.length - 1 ? "Дальше ▶" : replay ? "Вернуться" : "К уроку ▶";
  }
  function forward() {
    if (++index === panels.length) finish();
    else render();
  }
  function back() {
    if (index) { index--; render(); }
  }
  function control(e:KeyboardEvent) {
    if (blocked() || !book.isConnected) return;
    e.stopPropagation();
    if (e.code === "Tab") return;
    if (e.code === "Enter" || e.code === "Space") {
      if (e.repeat) e.preventDefault();
      else if (!book.contains(document.activeElement)) { e.preventDefault(); forward(); }
      return;
    }
    if (e.repeat) return;
    if (e.code === "ArrowRight") forward();
    if (e.code === "ArrowLeft") back();
    if (e.code === "Escape") finish();
  }
  window.addEventListener("keydown",control,true);
  get(".leave").onclick = finish;
  get(".strip").onclick = next.onclick = forward;
  prev.onclick = back;
  render();
  next.focus({preventScroll:true});
}
