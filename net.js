import { firebaseConfig as cfg } from './config.js';
export const demo = !cfg.apiKey;
export async function connect() {
  if (demo) return local();
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  const [a, au, d] = await Promise.all(['app', 'auth', 'database'].map(n => import(base + n + '.js')));
  const app = a.initializeApp(cfg), auth = au.getAuth(app), db = d.getDatabase(app);
  const { user } = await au.signInAnonymously(auth);
  let offset = 0;
  d.onValue(d.ref(db, '.info/serverTimeOffset'), s => offset = s.val() || 0);
  return {
    uid: user.uid,
    now: () => Date.now() + offset,
    stamp: () => d.serverTimestamp(),
    get: async p => (await d.get(d.ref(db, p))).val(),
    set: (p, v) => d.set(d.ref(db, p), v),
    update: v => d.update(d.ref(db), v),
    watch: (p, f) => d.onValue(d.ref(db, p), s => f(s.val()))
  };
}
function local() {
  const KEY = 'xmasquiz-demo', subs = [];
  const uid = sessionStorage.uid || (sessionStorage.uid = Math.random().toString(36).slice(2, 10));
  const read = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const at = (o, p) => p.split('/').reduce((x, k) => x?.[k], o) ?? null;
  const fire = () => subs.forEach(s => { const v = at(read(), s.p), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.f(v); } });
  const write = m => {
    const o = read();
    for (const [p, v] of Object.entries(m)) {
      const k = p.split('/'), last = k.pop(); let x = o;
      for (const n of k) x = x[n] ??= {};
      x[last] = v;
    }
    localStorage.setItem(KEY, JSON.stringify(o)); queueMicrotask(fire);
  };
  addEventListener('storage', fire);
  return {
    uid, now: () => Date.now(), stamp: () => Date.now(),
    get: async p => at(read(), p),
    set: async (p, v) => write({ [p]: v }),
    update: async m => write(m),
    watch: (p, f) => { const s = { p, f, last: undefined }; subs.push(s); queueMicrotask(fire); }
  };
}
