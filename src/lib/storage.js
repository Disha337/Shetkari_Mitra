const KEY = 'shetkari.diary.v1';
/** localStorage wrapped in try/catch with in-memory fallback; `persistent` drives a visible UI note. */
export function createStore(ls) {
  let mem = []; let ok = true;
  try { ls = ls ?? globalThis.localStorage; ls.setItem('__t', '1'); ls.removeItem('__t'); } catch { ok = false; }
  const read = () => { if (!ok) return mem; try { return JSON.parse(ls.getItem(KEY) || '[]'); } catch { return []; } };
  const write = (a) => { if (!ok) { mem = a; return; } try { ls.setItem(KEY, JSON.stringify(a)); } catch { ok = false; mem = a; } };
  const mk = (e, sample = false, i = 0) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    crop: e.crop, activity: e.activity, date: e.date, ordinal: e.ordinal ?? null, sample, createdAt: Date.now() + i });
  return {
    get persistent() { return ok; },
    list: read,
    add(e) { const entry = mk(e); write([...read(), entry]); return entry; },
    clear() { write([]); },
    addDemo(today, addDays) {
      if (read().some((e) => e.sample)) return false;
      const d = (c, a, n, o) => ({ crop: c, activity: a, date: addDays(today, -n), ordinal: o });
      const demo = [d('cotton', 'spraying', 10, 1), d('cotton', 'sowing', 45), d('maize', 'fertilizer', 5),
        d('maize', 'irrigation', 2), d('sugarcane', 'weeding', 7)].map((e, i) => mk(e, true, i));
      write([...read(), ...demo]); return true;
    },
  };
}
