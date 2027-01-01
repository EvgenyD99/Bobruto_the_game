// Short synthesized cues. Gameplay remains available without Web Audio or storage.
let audio: AudioContext | undefined;
let muted = false, lastHit = -1;
const key = "bobruto-muted";
try { muted = localStorage.getItem(key) === "1"; } catch {}

export function enableEffects() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(()=>{});
  } catch { audio = undefined; }
}

export function beep(f:number) {
  const ctx=audio;
  if (!ctx || muted || ctx.state!=="running") return;
  const now=ctx.currentTime;
  if (f===310) {
    if (now-lastHit < .08) return;
    lastHit=now;
  }
  function pulse(at:number, shape:OscillatorType, end:number, volume:number, duration:number) {
    if (!ctx) return;
    const o=ctx.createOscillator(), gain=ctx.createGain();
    o.type=shape;
    o.frequency.setValueAtTime(f,at);
    o.frequency.exponentialRampToValueAtTime(end,at+duration);
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.linearRampToValueAtTime(volume,at+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(gain).connect(ctx.destination);
    o.start(at);
    o.stop(at+duration);
  }
  if (f===980) {
    for(const offset of [0,.14,.28]) pulse(now+offset,"triangle",760,.085,.12);
  } else if (f===810) pulse(now,"sine",1180,.08,.23);
  else if (f===102) pulse(now,"sawtooth",55,.09,.26);
  else pulse(now,"sine",f*.45,f===310 ? .04 : .07,.16);
}

export function soundButton(container:Element, remember:boolean) {
  const button=document.createElement("button");
  const refresh=()=>{
    button.textContent=muted ? "Звук выкл." : "Звук вкл.";
    button.setAttribute("aria-pressed",String(!muted));
  };
  button.onclick=()=>{
    muted=!muted;
    if (remember) try { localStorage.setItem(key,muted?"1":"0"); } catch {}
    if (muted) void audio?.suspend().catch(()=>{});
    else enableEffects();
    refresh();
  };
  refresh();
  container.append(button);
}
