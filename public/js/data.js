// 胡中頭獎 — 開獎資料：抓取、手機暫存、統計
(function () {
  const ALL = [1, 2, 3, 4, 5, 6];
  const GAMES = {
    super: { id: 'super', name: '威力彩', src: 'super', range: 38, pick: 6, second: { range: 8, pick: 1, label: '第二區' }, days: [1, 4], color: '#d4202c' },
    lotto: { id: 'lotto', name: '大樂透', src: 'lotto', range: 49, pick: 6, special: '特別號', days: [2, 5], color: '#e0661b' },
    daily: { id: 'daily', name: '今彩539', src: 'daily', range: 39, pick: 5, days: ALL, color: '#c2185b' },
    m39: { id: 'm39', name: '39樂合彩', src: 'daily', range: 39, pick: 5, multi: [2, 3, 4], days: ALL, color: '#8e24aa' },
    m49: { id: 'm49', name: '49樂合彩', src: 'lotto', range: 49, pick: 6, multi: [2, 3, 4], noSpecial: true, days: [2, 5], color: '#5e35b1' },
    s3: { id: 's3', name: '3星彩', src: 's3', digits: 3, days: ALL, color: '#00897b' },
    s4: { id: 's4', name: '4星彩', src: 's4', digits: 4, days: ALL, color: '#2e7d32' },
  };
  const ORDER = ['super', 'lotto', 'daily', 'm39', 'm49', 's3', 's4'];
  // 玩法說明
  const RULES = {
    super: { buy: '第一區 01～38 選 <b>6</b> 個，再從第二區 01～08 選 <b>1</b> 個', draw: '開出第一區 6 個號碼＋第二區 1 個號碼', when: '每週一、四晚上開獎' },
    lotto: { buy: '01～49 選 <b>6</b> 個號碼', draw: '開出 6 個獎號＋1 個特別號（特別號用於貳獎、伍獎、柒獎）', when: '每週二、五晚上開獎' },
    daily: { buy: '01～39 選 <b>5</b> 個號碼', draw: '開出 5 個號碼', when: '每週一至六晚上開獎' },
    m39: { buy: '01～39 選 <b>2</b> 個（二合）、<b>3</b> 個（三合）或 <b>4</b> 個（四合）', draw: '開獎號碼就是今彩539 的 5 個號碼', when: '每週一至六晚上開獎' },
    m49: { buy: '01～49 選 <b>2</b> 個（二合）、<b>3</b> 個（三合）或 <b>4</b> 個（四合）', draw: '開獎號碼就是大樂透的 6 個獎號（不含特別號）', when: '每週二、五晚上開獎' },
    s3: { buy: '選 <b>3</b> 位數字（每一位 0～9，例如 3、7、1）', draw: '開出 3 位數字，有順序之分', when: '每週一至六晚上開獎' },
    s4: { buy: '選 <b>4</b> 位數字（每一位 0～9，例如 2、0、8、6）', draw: '開出 4 位數字，有順序之分', when: '每週一至六晚上開獎' },
  };
  // 匯入用：實際存資料的 5 種彩券
  const SOURCES = [
    { src: 'super', game: 'super', name: '威力彩' },
    { src: 'lotto', game: 'lotto', name: '大樂透（含49樂合彩）' },
    { src: 'daily', game: 'daily', name: '今彩539（含39樂合彩）' },
    { src: 's3', game: 's3', name: '3星彩' },
    { src: 's4', game: 's4', name: '4星彩' },
  ];
  const YEARS = 10;

  let mode = 'unknown'; // live | demo
  const mem = {};

  function now() { return new Date(); }
  function ymOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function allMonths() {
    const n = now(); const out = [];
    for (let y = n.getFullYear() - YEARS + 1; y <= n.getFullYear(); y++)
      for (let m = 1; m <= 12; m++) { const ym = y + '-' + String(m).padStart(2, '0'); if (ym <= ymOf(n)) out.push(ym); }
    return out;
  }
  function firstYear() { return now().getFullYear() - YEARS + 1; }

  // ---- 手機暫存 ----
  const KEY = (src) => 'hz_draws_' + src;
  function load(src) {
    if (mem[src]) return mem[src];
    let o = null;
    try { o = JSON.parse(localStorage.getItem(KEY(src)) || 'null'); } catch (e) { o = null; }
    if (!o || o.mode !== mode) o = { mode, months: {}, fetched: {} };
    mem[src] = o; return o;
  }
  function save(src) {
    if (mode === 'demo') return;
    try { localStorage.setItem(KEY(src), JSON.stringify(mem[src])); } catch (e) { /* 空間不足時只留在記憶體 */ }
  }

  // 是否需要（重新）抓這個月
  function needs(o, ym) {
    if (!o.months[ym]) return true;
    const cur = ymOf(now());
    const t = o.fetched[ym] || 0;
    if (ym === cur) return Date.now() - t > 15 * 60 * 1000;
    // 上個月：若抓取時間早於下個月 2 號，再抓一次補齊月底
    const [y, m] = ym.split('-').map(Number);
    const after = new Date(y, m, 2).getTime();
    return t < after;
  }

  async function detect() {
    if (mode !== 'unknown') return mode;
    try {
      const r = await fetch('api/ping', { cache: 'no-store' });
      const j = await r.json();
      mode = j && j.ok ? 'live' : 'demo';
    } catch (e) { mode = 'demo'; }
    return mode;
  }

  // ---- 示範資料（預覽用，非真實開獎）----
  function demoMonth(src, ym) {
    const g = Object.values(GAMES).find((x) => x.src === src && !x.multi);
    const [y, m] = ym.split('-').map(Number);
    const rand = Fate.rng(Fate.hashStr('demo' + src + ym));
    const out = []; const last = new Date(y, m, 0).getDate();
    const today = now();
    let seq = 0;
    for (let d = 1; d <= last; d++) {
      const dt = new Date(y, m - 1, d);
      if (dt > today) break;
      if (!g.days.includes(dt.getDay())) continue;
      seq++;
      const date = ym + '-' + String(d).padStart(2, '0');
      const pnum = String(y - 1911).padStart(3, '0') + String(Math.floor((dt - new Date(y, 0, 1)) / 86400000 / 7 * g.days.length) + 1).padStart(6, '0');
      if (g.digits) out.push({ p: pnum, d: date, n: Array.from({ length: g.digits }, () => Math.floor(rand() * 10)) });
      else {
        const pool = Array.from({ length: g.range }, (_, i) => i + 1); const n = [];
        for (let k = 0; k < g.pick; k++) n.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
        const o = { p: pnum, d: date, n: n.sort((a, b) => a - b) };
        if (g.second) o.s = 1 + Math.floor(rand() * g.second.range);
        else if (g.special) o.s = pool[Math.floor(rand() * pool.length)];
        out.push(o);
      }
    }
    return out.reverse();
  }

  // ---- 確保資料齊全 ----
  const loading = {};
  async function ensure(src, onProgress) {
    if (loading[src]) return loading[src];
    loading[src] = (async () => {
      await detect();
      const o = load(src);
      const months = allMonths();
      if (mode === 'demo') {
        months.forEach((ym) => { if (!o.months[ym]) o.months[ym] = demoMonth(src, ym); });
        return o;
      }
      const miss = months.filter((ym) => needs(o, ym));
      let done = 0; const fails = [];
      for (let i = 0; i < miss.length; i += 12) {
        const batch = miss.slice(i, i + 12);
        try {
          const r = await fetch('api/draws?game=' + src + '&months=' + batch.join(','), { cache: 'no-store' });
          const j = await r.json();
          Object.entries(j.months || {}).forEach(([ym, list]) => { o.months[ym] = list; o.fetched[ym] = Date.now(); });
          (j.errors || []).forEach((e) => fails.push(e));
        } catch (e) { batch.forEach((b) => fails.push(b)); }
        done += batch.length;
        save(src);
        onProgress && onProgress(done, miss.length);
      }
      o.fails = fails;
      return o;
    })();
    try { return await loading[src]; } finally { delete loading[src]; }
  }

  // ---- 手動匯入的資料（另外保存，不會被自動更新蓋掉）----
  const MKEY = (src) => 'hz_manual_' + src;
  function manual(src) { try { return JSON.parse(localStorage.getItem(MKEY(src)) || '[]'); } catch (e) { return []; } }
  function saveManual(src, list) { try { localStorage.setItem(MKEY(src), JSON.stringify(list)); return true; } catch (e) { return false; } }
  function addManual(src, recs) {
    const list = manual(src);
    recs.forEach((r) => { const i = list.findIndex((x) => x.p === r.p); if (i >= 0) list[i] = r; else list.push(r); });
    return saveManual(src, list);
  }
  function delManual(src, p) { saveManual(src, manual(src).filter((x) => x.p !== p)); }

  // 強制重新檢查：當月、上個月、以及之前抓失敗的月份
  async function refresh(src, onProgress) {
    await detect();
    const o = load(src);
    const cur = ymOf(now()); const pd = new Date(now()); pd.setDate(1); pd.setMonth(pd.getMonth() - 1);
    [cur, ymOf(pd), ...(o.fails || [])].forEach((ym) => { delete o.fetched[ym]; delete o.months[ym]; });
    return ensure(src, onProgress);
  }

  // 資料狀態
  function status(gameId) {
    const g = GAMES[gameId]; const o = load(g.src);
    const list = draws(gameId);
    const last = Math.max(0, ...Object.values(o.fetched || {}));
    return { latest: list[0] || null, count: list.length, fetched: last, fails: (o.fails || []).length, manual: manual(g.src).length };
  }

  // 取得某彩種全部開獎（新到舊）
  function draws(gameId) {
    const g = GAMES[gameId]; const o = load(g.src);
    const list = [];
    const seen = new Set();
    manual(g.src).forEach((r) => { list.push(Object.assign({ m: true }, r)); seen.add(r.p); });
    Object.keys(o.months).sort().reverse().forEach((ym) => o.months[ym].forEach((r) => { if (!seen.has(r.p)) list.push(r); }));
    list.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.p.localeCompare(a.p)));
    return list;
  }

  function filterDraws(list, years, months) {
    return list.filter((r) => {
      const y = Number(r.d.slice(0, 4)), m = Number(r.d.slice(5, 7));
      return (!years || years.includes(y)) && (!months || months.includes(m));
    });
  }

  // ---- 統計 ----
  // 回傳 { total, main:{count,gap}, second:{count,gap}, pos:[{count,gap}...] }
  function stats(gameId, list, opt = {}) {
    const g = GAMES[gameId];
    const res = { total: list.length };
    const blank = (from, to) => { const c = {}; for (let n = from; n <= to; n++) c[n] = 0; return c; };
    const gapOf = (from, to, has) => {
      const gap = {};
      for (let n = from; n <= to; n++) { const i = list.findIndex((r) => has(r, n)); gap[n] = i < 0 ? list.length : i; }
      return gap;
    };
    if (g.digits) {
      res.pos = [];
      for (let p = 0; p < g.digits; p++) {
        const count = blank(0, 9); list.forEach((r) => count[r.n[p]]++);
        res.pos.push({ count, gap: gapOf(0, 9, (r, n) => r.n[p] === n) });
      }
      const count = blank(0, 9); list.forEach((r) => r.n.forEach((d) => count[d]++));
      res.main = { count, gap: gapOf(0, 9, (r, n) => r.n.includes(n)) };
    } else {
      const withSp = opt.includeSpecial && g.special && !g.noSpecial;
      const count = blank(1, g.range);
      list.forEach((r) => { r.n.forEach((n) => count[n]++); if (withSp && r.s) count[r.s]++; });
      res.main = { count, gap: gapOf(1, g.range, (r, n) => r.n.includes(n) || (withSp && r.s === n)) };
      if (g.second) {
        const c2 = blank(1, g.second.range); list.forEach((r) => { if (r.s) c2[r.s]++; });
        res.second = { count: c2, gap: gapOf(1, g.second.range, (r, n) => r.s === n) };
      }
    }
    return res;
  }

  function ranking(block, topN, asc) {
    const total = Object.values(block.count).reduce((a, b) => a + b, 0) || 1;
    return Object.keys(block.count).map(Number)
      .map((n) => ({ n, c: block.count[n], gap: block.gap[n], pct: (block.count[n] / total) * 100 }))
      .sort((a, b) => (asc ? a.c - b.c : b.c - a.c) || a.n - b.n)
      .slice(0, topN);
  }

  // 下一次開獎日
  function nextDraw(gameId) {
    const g = GAMES[gameId]; const d = new Date(now());
    if (d.getHours() >= 20) d.setDate(d.getDate() + 1);
    for (let i = 0; i < 8; i++) { if (g.days.includes(d.getDay())) return d; d.setDate(d.getDate() + 1); }
    return d;
  }

  window.LotteryData = { RULES, SOURCES, manual, addManual, delManual, refresh, status, GAMES, ORDER, ensure, draws, filterDraws, stats, ranking, nextDraw, detect, firstYear, getMode: () => mode, allMonths };
})();
