import { jobs, newProgress } from "./missions";
import { initial } from "./village";

const key = "bobruto-v1";
const previous = key + "-previous";
const damaged = key + "-damaged";
const fresh = () => ({
  ...newProgress(),
  level: 1, str: 0, mana: 0, speed: 0, hp: 0,
  tail: false, awake: false, won: false, toArena: false, prologueSeen: false,
  village: { ...initial },
  academy: { stage: 0, pack: 0, kills: 0, seconds: 0, perk: false },
  bossRetry: null as { kills: number; elapsed: number } | null,
});
type Profile = ReturnType<typeof fresh>;
type Fields = Record<string, unknown>;
const record = (v: unknown): v is Fields => !!v && typeof v === "object" && !Array.isArray(v);

// Read known fields only. Missing fields are normal on earlier releases.
function decode(raw: string) {
  const src: unknown = JSON.parse(raw);
  if (!record(src)) throw Error("profile");
  const data = fresh();
  let repaired = false;
  function read(obj: Fields, dest: Fields, limits: Record<string, [number, number]> = {}) {
    for (const [k, def] of Object.entries(dest)) {
      if (!Object.hasOwn(obj,k)) continue;
      const v = obj[k];
      if (typeof def === "number") {
        const [min,max] = limits[k] ?? [0, Number.MAX_SAFE_INTEGER];
        if (typeof v === "number" && v >= min && v <= max &&
            (k === "x" || k === "y" || Number.isSafeInteger(v))) dest[k] = v;
        else repaired = true;
      } else if (typeof def === "boolean") {
        if (typeof v === "boolean") dest[k] = v;
        else repaired = true;
      } else if (record(def)) {
        if (record(v)) read(v,def,k === "village" ? {
          x:[0,1448], y:[0,1086], room:[0,3], quest:[0,5],
        } : k === "academy" ? { stage:[0,6], pack:[0,3] } : {});
        else repaired = true;
      }
    }
  }
  read(src,data,{
    active:[-1,jobs.length-1], post:[0,2], gates:[0,2], examStep:[0,5], examFirst:[0,2],
    level:[1,16], str:[0,16], speed:[0,16], mana:[0,16], hp:[0,16], boosts:[0,10],
  });
  const charms = ["oak","spring"] as const;
  function list<T>(k:string, valid:readonly T[]) {
    const v = src[k];
    if (v === undefined) return [];
    if (!Array.isArray(v)) { repaired=true; return []; }
    const items = [...new Set(v.filter(x => valid.includes(x)))];
    if (items.length !== v.length) repaired=true;
    return items as T[];
  }
  data.done = list("done",jobs.map((_,i)=>i));
  data.stowed = list("stowed",[0,1,2]);
  data.skills = list("skills",[0,1,2,3,4,5]);
  data.crafted = list("crafted",charms);
  for (const k of ["lesson","charm"] as const) {
    const id = src[k];
    if (id == null) continue;
    if ((id==="oak" || id==="spring") && (k==="lesson" || data.crafted.includes(id))) data[k]=id;
    else repaired=true;
  }
  const retry=src.bossRetry;
  if (retry != null) {
    if (record(retry) && typeof retry.kills==="number" && Number.isSafeInteger(retry.kills) &&
        retry.kills>=0 && typeof retry.elapsed==="number" && Number.isFinite(retry.elapsed) &&
        retry.elapsed>=0) data.bossRetry={kills:retry.kills,elapsed:retry.elapsed};
    else repaired=true;
  }
  const a = data.academy;
  if (data.bossRetry || a.stage < 3 || (a.stage === 6 && a.pack !== 0) ||
      (a.perk && (data.level !== a.stage - 2 || (a.stage < 6 && a.pack !== 3)))) {
    if (a.stage) repaired = true;
    data.academy = fresh().academy;
  }
  if (data.examStep===4 && !data.examFirst) { data.examStep=3; repaired=true; }
  if (data.chunin) { data.level=16; data.won=true; }
  if (data.won || data.academy.stage || data.bossRetry) data.toArena = false;
  if (data.toArena) data.village.room = 0;
  if (data.won || data.academy.stage || data.bossRetry || data.toArena || data.level > 1) data.prologueSeen = true;
  return {data,repaired};
}

export function profile(tour:boolean, conflict:()=>void) {
  const warning=document.querySelector<HTMLElement>("#storage")!;
  function warn(text:string, action?:string, fn?:()=>void) {
    if (tour) return;
    warning.hidden=!text;
    warning.textContent=text;
    if (action && fn) {
      const button=document.createElement("button");
      button.textContent=action;
      button.onclick=fn;
      warning.append(button);
    }
  }
  let data:Profile=fresh();
  let baseline:string|null=null;
  let stale=false, disabled=tour, repair=false;
  try {
    baseline=localStorage.getItem(key);
    if (baseline!==null) {
      try {
        const parsed=decode(baseline);
        data=parsed.data;
        repair=parsed.repaired;
      } catch {
        const backup=localStorage.getItem(previous);
        if (!backup) throw Error("no backup");
        data=decode(backup).data;
        repair=true;
      }
      if (repair) warn("Профиль повреждён. Загружены доступные данные.");
    }
  } catch {
    // Never let an empty session overwrite an unreadable profile.
    disabled=true;
    warn("Игра без сохранения. Профиль не удалось прочитать.", "Перезагрузить", ()=>location.reload());
  }
  function current() {
    if (disabled || stale) return false;
    if (localStorage.getItem(key)===baseline) return true;
    stale=true;
    conflict();
    return false;
  }
  function failed() {
    warn("Прогресс не записан. Проверь место и доступ к хранилищу.", "Повторить запись", save);
  }
  function check() {
    try { current(); } catch { failed(); }
  }
  if (!disabled) {
    window.addEventListener("storage",e=>{ if(e.key===key || e.key===null) check(); });
    window.addEventListener("pageshow",check);
  }
  function save() {
    if (disabled || stale) return;
    const snapshot=JSON.stringify(data);
    function commit() {
      try {
        if (!current()) return;
        if (baseline!==snapshot) {
          if (baseline!==null) localStorage.setItem(repair ? damaged : previous,baseline);
          localStorage.setItem(key,snapshot);
          baseline=snapshot;
          repair=false;
        }
        warn("");
      } catch { failed(); }
    }
    // Serialize the read/compare/write across same-origin tabs where supported.
    if (navigator.locks) void navigator.locks.request(key,commit).catch(failed);
    else commit();
  }
  return {data,save};
}
