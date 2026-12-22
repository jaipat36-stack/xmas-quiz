// เสียงประกอบจอพิธีกร: ทำนองสังเคราะห์เอง (Jingle Bells, ค.ศ.1857 สาธารณสมบัติ) หรือไฟล์เพลงจากเครื่อง
let ac, out, timer, mode = '', muted = false, own = null;
const F = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880, B: 987.77, c: 1046.5 };
const JINGLE = 'E E E- E E E- E G C D E--- F F F F F E E E E D D E D- G- E E E- E E E- E G C D E--- F F F F F E E E G G F D C---';
const seq = s => s.split(' ').map(n => [F[n[0]], n.length]);
function note(f, at, len, type = 'triangle', vol = .25) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len);
}
function loop(notes, unit, type, vol) {
  let i = 0, t = ac.currentTime + .05;
  const fill = () => {
    if (t < ac.currentTime) t = ac.currentTime + .05;
    while (t < ac.currentTime + 1.5) {
      const [f, n] = notes[i++ % notes.length];
      if (f) note(f, t, unit * n, type, vol);
      t += unit * n;
    }
  };
  fill(); timer = setInterval(fill, 300);
}
export function init() {          // ต้องเรียกจากการกด/เลือกของผู้ใช้
  if (ac) return;
  ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); ac.resume();
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;top:10px;right:10px;display:flex;gap:8px';
  const mk = text => { const b = document.createElement('button'); b.textContent = text; b.style.cssText = 'font-size:16px;padding:8px 12px'; box.append(b); return b; };
  const mute = mk('🔊'), pick = mk('🎵 ใช้เพลงของฉัน'), file = document.createElement('input');
  file.type = 'file'; file.accept = 'audio/*';
  mute.onclick = () => { muted = !muted; mute.textContent = muted ? '🔇' : '🔊'; out.gain.value = muted ? 0 : 1; if (own) own.muted = muted; };
  pick.onclick = () => file.click();
  file.onchange = () => {
    if (!file.files[0]) return;
    own?.pause(); own = new Audio(URL.createObjectURL(file.files[0])); own.loop = true; own.volume = .5; own.muted = muted;
    const m = mode; mode = ''; play(m);
  };
  document.body.append(box);
}
export function play(next) {
  if (!ac || next === mode) return;
  mode = next; clearInterval(timer); own?.pause();
  out.disconnect(); out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination);  // ตัดเสียงที่ค้างคิว
  const background = mode === 'lobby' || mode === 'question';
  if (background && own) return void own.play().catch(() => {});
  if (mode === 'lobby') loop(seq(JINGLE), .2, 'triangle', .22);
  if (mode === 'question') loop(seq('C G E G D A F A'), .25, 'square', .07);
  if (mode === 'reveal') seq('C E G c---').reduce((t, [f, n]) => (note(f, t, .14 * n), t + .14 * n), ac.currentTime + .05);
  if (mode === 'end') seq('G G G c-- G c-----').reduce((t, [f, n]) => (note(f, t, .16 * n, 'square', .12), t + .16 * n), ac.currentTime + .05);
}
