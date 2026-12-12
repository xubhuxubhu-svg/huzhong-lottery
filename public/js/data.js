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
    if (mode !== 'demo') { try { o = JSON.parse(localStorage.getItem(KEY(src)) || 'null'); } catch (e) { o = null; } }
    if (!o || !o.months) o = { months: {}, fetched: {} };
    if (!o.fetched) o.fetched = {};
    mem[src] = o; return o;
  }
  function save(src) {
    if (mode === 'demo') return;
    const o = mem[src]; if (!o) return;
    try { localStorage.setItem(KEY(src), JSON.stringify({ months: o.months, fetched: o.fetched, fails: o.fails || [] })); }
    catch (e) { lastError = '手機儲存空間不足'; }
  }

  // 是否需要（重新）抓這個月
  function needs(o, ym) {
    if (!o.months[ym]) return true;
    const cur = ymOf(now());
    const t = o.fetched[ym] || 0;
    if (ym === cur) return Date.now() - t > 10 * 60 * 1000;
    const [y, m] = ym.split('-').map(Number);
    return t < new Date(y, m, 2).getTime(); // 上個月：月底後再補一次
  }
  // 完全沒有資料的月份數（第一次使用才需要大量下載）
  function missingCount(src) {
    const o = load(src);
    return allMonths().filter((ym) => !o.months[ym]).length;
  }

  async function detect() {
    if (mode !== 'unknown') return mode;
    try {
      const r = await withTimeout(fetch('api/ping', { cache: 'no-store' }), 8000);
      const j = await r.json();
      mode = j && j.ok ? 'live' : 'demo';
    } catch (e) { mode = 'demo'; }
    return mode;
  }

  // ---- 抓資料：先試「手機直接連官網」，不行再「經由主機」----
  const OFFICIAL = 'https://api.taiwanlottery.com/TLCAPIWeB/Lottery/';
  const OFF = {
    super: { url: 'SuperLotto638Result', key: 'superLotto638Res', main: 6, special: true },
    lotto: { url: 'Lotto649Result', key: 'lotto649Res', main: 6, special: true },
    daily: { url: 'Daily539Result', key: 'daily539Res', main: 5 },
    s3: { url: '3DHistoryResult', key: 'lotto3DHistoryRes', digits: true },
    s4: { url: '4DHistoryResult', key: 'lotto4DHistoryRes', digits: true },
  };
  let route = null; // direct | server
  let lastError = '';
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('連線逾時')), ms))]);
  }
  function normalize(src, j) {
    const g = OFF[src];
    const list = (j && j.content && j.content[g.key]) || [];
    return list.map((r) => {
      const d = String(r.lotteryDate || '').slice(0, 10);
      if (g.digits) return { p: String(r.period), d, n: (r.drawNumberAppear || []).map(Number) };
      const all = (r.drawNumberSize || []).map(Number);
      const o = { p: String(r.period), d, n: all.slice(0, g.main).sort((a, b) => a - b) };
      if (g.special) o.s = all[g.main];
      return o;
    }).filter((x) => x.d && x.n.length);
  }
  async function directMonth(src, ym) {
    const r = await withTimeout(fetch(`${OFFICIAL}${OFF[src].url}?period&month=${ym}&pageNum=1&pageSize=50`, { cache: 'no-store' }), 12000);
    if (!r.ok) throw new Error('官網回應 ' + r.status);
    return normalize(src, await r.json());
  }
  async function pickRoute() {
    if (route) return route;
    try { await directMonth('super', ymOf(now())); route = 'direct'; }
    catch (e) { route = 'server'; }
    return route;
  }
  async function fetchBatch(src, months, onEach) {
    const out = {}, errs = [];
    if (route === 'direct') {
      let i = 0;
      const worker = async () => {
        while (i < months.length) {
          const ym = months[i++];
          try { out[ym] = await directMonth(src, ym); } catch (e) { errs.push(ym); lastError = '手機直連官網失敗：' + e.message; }
          onEach && onEach();
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      return { out, errs };
    }
    try {
      const r = await withTimeout(fetch('api/draws?game=' + src + '&months=' + months.join(','), { cache: 'no-store' }), 60000);
      const j = await r.json();
      Object.assign(out, j.months || {});
      (j.errors || []).forEach((e) => errs.push(e));
      if (j.errors && j.errors.length) lastError = '主機連官網失敗：' + (j.reason || '官網沒有回應');
    } catch (e) { months.forEach((m) => errs.push(m)); lastError = '主機連線失敗：' + e.message; }
    months.forEach(() => onEach && onEach());
    return { out, errs };
  }

  // ---- 示範資料（預覽用，非真實開獎）----
  function demoMonth(src, ym) {
    const g = Object.values(GAMES).find((x) => x.src === src && !x.multi);
    const [y, m] = ym.split('-').map(Number);
    const rand = Fate.rng(Fate.hashStr('demo' + src + ym));
    const out = []; const last = new Date(y, m, 0).getDate();
    const today = now();
    for (let d = 1; d <= last; d++) {
      const dt = new Date(y, m - 1, d);
      if (dt > today) break;
      if (!g.days.includes(dt.getDay())) continue;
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
      await pickRoute();
      // 新的月份先抓，讓最新開獎最快出現
      const miss = months.filter((ym) => needs(o, ym)).reverse();
      let done = 0; const fails = [];
      const step = () => { done++; onProgress && onProgress(done, miss.length); };
      for (let i = 0; i < miss.length; i += 12) {
        const batch = miss.slice(i, i + 12);
        let { out, errs } = await fetchBatch(src, batch, step);
        // 主機失敗時改試手機直連（反之亦然）
        if (errs.length === batch.length && i === 0) {
          const other = route === 'direct' ? 'server' : 'direct';
          const keep = route; route = other;
          const r2 = await fetchBatch(src, batch, null);
          if (r2.errs.length < batch.length) { out = r2.out; errs = r2.errs; } else route = keep;
        }
        Object.entries(out).forEach(([ym, list]) => { o.months[ym] = list; o.fetched[ym] = Date.now(); });
        errs.forEach((e) => fails.push(e));
        save(src);
        if (errs.length === batch.length && i === 0 && !Object.keys(o.months).length) break; // 完全連不上就停
      }
      o.fails = fails;
      if (!fails.length) lastError = '';
      save(src);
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
    [cur, ymOf(pd), ...(o.fails || [])].forEach((ym) => { delete o.fetched[ym]; });
    return ensure(src, onProgress);
  }

  // 資料狀態
  function status(gameId) {
    const g = GAMES[gameId]; const o = load(g.src);
    const list = draws(gameId);
    const last = Math.max(0, ...Object.values(o.fetched || {}));
    return { latest: list[0] || null, count: list.length, fetched: last, fails: (o.fails || []).length, manual: manual(g.src).length, route, error: lastError };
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

    // ---- 自動偵測新開獎：開獎日晚上 21:00 之後，若還沒有今天的資料就自動更新 ----
  function expectedLatest(gameId) {
    const g = GAMES[gameId]; const d = new Date(now());
    if (d.getHours() < 21) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 8; i++) { if (g.days.includes(d.getDay())) break; d.setDate(d.getDate() - 1); }
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  async function autoCheck() {
    await detect(); if (mode !== 'live') return [];
    const news = [];
    for (const src of ['super', 'lotto', 'daily', 's3', 's4']) {
      const gid = src; const o = load(src);
      if (!Object.keys(o.months).length) continue; // 尚未第一次下載的不在背景大量抓
      const before = draws(gid)[0];
      if (before && before.d >= expectedLatest(gid)) continue;
      delete o.fetched[ymOf(now())];
      await ensure(src);
      const after = draws(gid)[0];
      if (after && (!before || after.p !== before.p)) news.push({ game: gid, rec: after });
    }
    return news;
  }

  window.LotteryData = { autoCheck, missingCount, RULES, SOURCES, manual, addManual, delManual, refresh, status, GAMES, ORDER, ensure, draws, filterDraws, stats, ranking, nextDraw, detect, firstYear, getMode: () => mode, allMonths };
})();
