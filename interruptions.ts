// One clock for the ramen deadline and its CSS progress bar.
let stoppedAt: number | undefined;
let pausedMs = 0;
export const gameTime = () => (stoppedAt ?? performance.now()) - pausedMs;
export const blocked = () => stoppedAt !== undefined;

export function interruptions(clear: () => void, running: () => boolean) {
  const portrait = matchMedia("(orientation: portrait)");
  const gate = document.querySelector<HTMLElement>("#gate")!;
  const message = gate.querySelector("p")!;
  const button = gate.querySelector("button")!;
  let resume = false, stale = false;
  function refresh() {
    const covered = portrait.matches || document.hidden;
    const stop = covered || resume || stale;
    if (stop && !blocked()) {
      stoppedAt = performance.now();
      clear();
    } else if (!stop && stoppedAt !== undefined) {
      pausedMs += performance.now() - stoppedAt;
      stoppedAt = undefined;
    }
    for (const element of document.querySelectorAll<HTMLElement>("main,#expand,#tour,#storage"))
      element.inert = stop;
    gate.hidden = covered || !stop;
    gate.inert = covered;
    if (!gate.hidden) {
      message.textContent = stale
        ? "Сохранение изменилось в другой вкладке. Загрузи свежий профиль, чтобы продолжить."
        : "Игра на паузе";
      button.textContent = stale ? "Загрузить профиль" : "Продолжить";
      button.focus();
    }
  }
  function suspend() {
    clear();
    if (running()) resume = true;
    refresh();
  }
  button.onclick = () => {
    if (stale) return location.reload();
    resume = false;
    refresh();
  };
  window.addEventListener("blur", suspend);
  window.addEventListener("pagehide", suspend);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", () => document.hidden ? suspend() : refresh());
  portrait.addEventListener("change", () => portrait.matches ? suspend() : refresh());
  refresh();
  return () => { stale = true; refresh(); };
}
