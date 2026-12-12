// 胡中頭獎 — 歷史開獎分析（只用開獎紀錄，不含任何個人命盤）
(function () {
  const pad = (n) => String(n).padStart(2, '0');
  const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

  function zs(obj, keys) {
    const v = keys.map((k) => obj[k] || 0);
    const m = v.reduce((a, b) => a + b, 0) / (v.length || 1);
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length || 1)) || 1;
    const out = {}; keys.forEach((k, i) => (out[k] = (v[i] - m) / sd)); return out;
  }
  const pct = (arr, p) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

  // 分析一個號碼池：draws 為「每期開出的號碼陣列」（新到舊）
  function analyzePool(rows, N, drawn, from = 1) {
    const nums = []; for (let n = from; n <= N; n++) nums.push(n);
    const freq = {}, recent = {}, gap = {}, pair = {};
    nums.forEach((n) => { freq[n] = 0; recent[n] = 0; gap[n] = rows.length; pair[n] = 0; });
    rows.forEach((r, i) => r.forEach((n) => { if (freq[n] === undefined) return; freq[n]++; if (i < 20) recent[n]++; if (gap[n] === rows.length) gap[n] = i; }));
    // 拖牌：上一期開出的號碼，歷史上常和哪些號碼在下一期出現
    const last = rows[0] || [];
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].some((x) => last.includes(x))) rows[i - 1].forEach((n) => { if (pair[n] !== undefined) pair[n]++; });
    }
    const interval = N / drawn;
    const overdue = {}; nums.forEach((n) => (overdue[n] = Math.min(gap[n] / interval, 4)));
    const zF = zs(freq, nums), zR = zs(recent, nums), zO = zs(overdue, nums), zP = zs(pair, nums);
    const rank = nums.slice().sort((a, b) => freq[b] - freq[a] || a - b);
    return { nums, freq, recent, gap, pair, zF, zR, zO, zP, rank, W: rows.length, last };
  }

  const STRATS = [
    { key: 'all', title: '歷史綜合最佳組', w: [1, 0.8, 0.6, 0.5] },
    { key: 'hot', title: '長期熱門組', w: [1.6, 0.3, 0, 0] },
    { key: 'trend', title: '近期動能組', w: [0.3, 1.6, 0, 0.2] },
    { key: 'cold', title: '冷號回補組', w: [0, 0, 1.6, 0] },
    { key: 'pair', title: '拖牌關聯組', w: [0.3, 0.2, 0, 1.6] },
    { key: 'bal', title: '結構均衡組', w: [0.8, 0.6, 0.6, 0.3], strict: true },
  ];

  function tagsOf(A, n) {
    const t = [];
    const r = A.rank.indexOf(n) + 1;
    t.push(`${A.W}期中開出${A.freq[n]}次（第${r}名）`);
    if (A.recent[n] >= 3) t.push(`近20期開${A.recent[n]}次`);
    if (A.gap[n] === 0) t.push('上期剛開出');
    else if (A.overdue && A.zO[n] > 0.8) t.push(`已${A.gap[n]}期未開`);
    else t.push(`遺漏${A.gap[n]}期`);
    if (A.zP[n] > 1) t.push('與上期號碼常連動');
    return t.slice(0, 3);
  }

  function rngOf(seed) { return Fate.rng(Fate.hashStr(seed)); }

  // 產生號碼型的組合
  function makeSets(A, k, drawn, count, seed, struct) {
    const rand = rngOf(seed);
    const sets = []; const used = {};
    for (let s = 0; s < count; s++) {
      const st = STRATS[s % STRATS.length];
      const sc = {}; A.nums.forEach((n) => (sc[n] = st.w[0] * A.zF[n] + st.w[1] * A.zR[n] + st.w[2] * A.zO[n] + st.w[3] * A.zP[n]));
      let best = null, bestFit = -1e9;
      const tries = s === 0 ? 400 : 250;
      for (let t = 0; t < tries; t++) {
        const pool = A.nums.slice(); const pick = [];
        for (let i = 0; i < k; i++) {
          const ws = pool.map((n) => Math.exp((sc[n] - (used[n] || 0) * 0.5) / 0.7));
          let r = rand() * ws.reduce((a, b) => a + b, 0), j = 0;
          while (j < ws.length - 1 && r > ws[j]) { r -= ws[j]; j++; }
          pick.push(pool.splice(j, 1)[0]);
        }
        let fit = pick.reduce((a, n) => a + sc[n], 0);
        if (struct && k === drawn) {
          const sum = pick.reduce((a, b) => a + b, 0);
          if (sum >= struct.sumLo && sum <= struct.sumHi) fit += st.strict ? 3 : 1.5; else fit -= st.strict ? 3 : 1;
          const odd = pick.filter((n) => n % 2).length;
          if (Math.abs(odd - struct.odd) <= (st.strict ? 0 : 1)) fit += 1;
          const big = pick.filter((n) => n > struct.mid).length;
          if (Math.abs(big - struct.big) <= (st.strict ? 0 : 1)) fit += 1;
          const srt = pick.slice().sort((a, b) => a - b); let run = 0;
          for (let i = 1; i < srt.length; i++) if (srt[i] - srt[i - 1] === 1) run++;
          if (run > 2) fit -= 1.5;
        }
        if (fit > bestFit) { bestFit = fit; best = pick; }
      }
      best.sort((a, b) => a - b);
      best.forEach((n) => (used[n] = (used[n] || 0) + 1));
      sets.push({ title: st.title, main: best, strat: st.key });
    }
    return sets;
  }

  function structOf(rows, N, drawn) {
    const sums = rows.map((r) => r.reduce((a, b) => a + b, 0));
    const odds = {}, bigs = {}; const mid = Math.floor(N / 2);
    rows.forEach((r) => { const o = r.filter((n) => n % 2).length, b = r.filter((n) => n > mid).length; odds[o] = (odds[o] || 0) + 1; bigs[b] = (bigs[b] || 0) + 1; });
    const mode = (m) => Number(Object.keys(m).sort((a, b) => m[b] - m[a])[0] || 0);
    return { sumLo: pct(sums, 0.25), sumHi: pct(sums, 0.75), odd: mode(odds), big: mode(bigs), mid, drawn };
  }

  // 主函式
  // game: LotteryData.GAMES 的物件；pick：每組要選幾個；list：開獎紀錄（新到舊）
  function analyze(game, list, pick, count) {
    if (!list || !list.length) return null;
    const seed = [game.id, list[0].p, list.length, pick, count].join('|');
    if (game.digits) {
      const pos = []; const sets = [];
      for (let p = 0; p < game.digits; p++) {
        const A = analyzePool(list.map((r) => [r.n[p]]), 9, 1, 0); A.overdue = true; pos.push(A);
      }
      const rand = rngOf(seed);
      const sums = list.map((r) => r.n.reduce((a, b) => a + b, 0));
      const lo = pct(sums, 0.25), hi = pct(sums, 0.75);
      for (let s = 0; s < count; s++) {
        const st = STRATS[s % STRATS.length];
        let best = null, bf = -1e9;
        for (let t = 0; t < 200; t++) {
          const ds = pos.map((A) => {
            const sc = A.nums.map((n) => st.w[0] * A.zF[n] + st.w[1] * A.zR[n] + st.w[2] * A.zO[n] + st.w[3] * A.zP[n]);
            const ws = sc.map((v) => Math.exp(v / 0.8)); let r = rand() * ws.reduce((a, b) => a + b, 0), j = 0;
            while (j < ws.length - 1 && r > ws[j]) { r -= ws[j]; j++; } return { d: A.nums[j], v: sc[j] };
          });
          const sum = ds.reduce((a, x) => a + x.d, 0);
          const fit = ds.reduce((a, x) => a + x.v, 0) + (sum >= lo && sum <= hi ? 1.5 : -1) - sets.filter((x) => x.main.join('') === ds.map((y) => y.d).join('')).length * 9;
          if (fit > bf) { bf = fit; best = ds.map((x) => x.d); }
        }
        sets.push({ title: st.title, main: best, strat: st.key });
      }
      sets.forEach((s) => {
        s.notes = s.main.map((d, p) => `<b>${['千位', '百位', '十位', '個位'].slice(4 - game.digits)[p]} ${d}</b>：${tagsOf(pos[p], d).join('、')}`);
        s.notes.push(`數字和 ${s.main.reduce((a, b) => a + b, 0)}（歷史常見 ${lo}～${hi}）`);
      });
      const summary = { W: list.length, from: list[list.length - 1].d, to: list[0].d, sumLo: lo, sumHi: hi,
        hot: pos.map((A) => A.rank.slice(0, 3)), cold: pos.map((A) => A.nums.slice().sort((a, b) => A.gap[b] - A.gap[a]).slice(0, 3)) };
      return { sets, summary, digits: true };
    }
    const drawn = game.pick; // 每期開出幾個（樂合彩用 539／大樂透的號碼）
    const rows = list.map((r) => r.n);
    const A = analyzePool(rows, game.range, drawn); A.overdue = true;
    const struct = structOf(rows, game.range, drawn);
    const sets = makeSets(A, pick, drawn, count, seed, struct);
    let B = null;
    if (game.second) {
      B = analyzePool(list.filter((r) => r.s).map((r) => [r.s]), game.second.range, 1); B.overdue = true;
      const rand = rngOf(seed + 'b');
      sets.forEach((s, i) => {
        const st = STRATS[i % STRATS.length];
        const sc = B.nums.map((n) => st.w[0] * B.zF[n] + st.w[1] * B.zR[n] + st.w[2] * B.zO[n] + st.w[3] * B.zP[n]);
        if (i === 0) s.second = [B.nums[sc.indexOf(Math.max(...sc))]];
        else { const ws = sc.map((v) => Math.exp(v / 0.8)); let r = rand() * ws.reduce((a, b) => a + b, 0), j = 0; while (j < ws.length - 1 && r > ws[j]) { r -= ws[j]; j++; } s.second = [B.nums[j]]; }
      });
    }
    sets.forEach((s) => {
      s.notes = s.main.map((n) => `<b>${pad(n)}</b>：${tagsOf(A, n).join('、')}`);
      if (s.second) s.notes.push(`<b>第二區 ${pad(s.second[0])}</b>：${tagsOf(B, s.second[0]).join('、')}`);
      if (pick === drawn) {
        const sum = s.main.reduce((a, b) => a + b, 0), odd = s.main.filter((n) => n % 2).length, big = s.main.filter((n) => n > struct.mid).length;
        s.notes.push(`和值 ${sum}（歷史常見 ${struct.sumLo}～${struct.sumHi}）・奇偶 ${odd}:${pick - odd}・大小 ${big}:${pick - big}`);
      }
    });
    const summary = { W: list.length, from: list[list.length - 1].d, to: list[0].d, struct, hot: A.rank.slice(0, 6),
      cold: A.nums.slice().sort((a, b) => A.gap[b] - A.gap[a]).slice(0, 6), coldGap: A.gap, freq: A.freq, last: A.last };
    return { sets, summary, A, B };
  }

  // 頭獎機率（每組號碼都相同）
  function odds(game, pick) {
    if (game.digits) return { p: 1 / Math.pow(10, game.digits), text: `1 / ${Math.pow(10, game.digits).toLocaleString()}`, note: `${game.digits} 位數字全部對中且順序相同（正彩）` };
    if (game.multi) {
      const drawn = game.pick;
      const p = C(drawn, pick) / C(game.range, pick);
      return { p, text: `1 / ${Math.round(1 / p).toLocaleString()}`, note: `所選 ${pick} 個號碼全部在開出的 ${drawn} 個號碼中` };
    }
    let p = C(pick, game.pick) / C(game.range, game.pick);
    if (game.second) p = p / game.second.range;
    const base = Math.round(1 / p);
    return { p, text: `1 / ${base.toLocaleString()}`, note: pick > game.pick ? `包牌 ${pick} 個號碼（共 ${C(pick, game.pick).toLocaleString()} 注）` : '一般選號一注' };
  }

  window.HistoryAI = { analyze, odds, analyzePool };
})();
