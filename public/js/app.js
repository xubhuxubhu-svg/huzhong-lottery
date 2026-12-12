// 胡中頭獎 — 畫面與操作
(function () {
  const D = window.LotteryData, F = window.Fate;
  const G = D.GAMES;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WEEK = '日一二三四五六';
  const thisYear = new Date().getFullYear();
  const YEARS = []; for (let y = D.firstYear(); y <= thisYear; y++) YEARS.push(y);
  const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const MULTI_NAME = { 2: '二合', 3: '三合', 4: '四合' };

  // ===== 設定保存 =====
  const defaults = {
    tab: 'fate',
    stats: { game: 'super', years: YEARS.slice(), months: MONTHS.slice(), top: 6, mode: 'merge', special: false },
    rec: { game: 'super', year: thisYear, month: 0 },
    fate: { pid: null, game: 'super', multi: 3, dateMode: 'today', methods: { bazi: true, wuxing: true, zodiac: true, ziwei: true, yijing: true, name: true, qimen: true, today: true }, win: 100, sets: 5, face: 0, scMax: 99 },
  };
  let S;
  try { S = JSON.parse(localStorage.getItem('hz_settings') || 'null'); } catch (e) { S = null; }
  S = Object.assign({}, defaults, S || {});
  ['stats', 'rec', 'fate'].forEach((k) => (S[k] = Object.assign({}, defaults[k], S[k] || {})));
  S.fate.methods = Object.assign({}, defaults.fate.methods, S.fate.methods || {});
  const saveS = () => { try { localStorage.setItem('hz_settings', JSON.stringify(S)); } catch (e) {} };

  // ===== 家人資料 =====
  function people() { try { return JSON.parse(localStorage.getItem('hz_profiles') || '[]'); } catch (e) { return []; } }
  function savePeople(list) { try { localStorage.setItem('hz_profiles', JSON.stringify(list)); } catch (e) { toast('這個瀏覽器無法儲存資料'); } }

  // ===== 小工具 =====
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 2200); }
  function ball(n, cls = '') { return `<span class="ball ${cls}">${n}</span>`; }
  const two = (n, zero) => (zero ? String(n) : pad(n));
  function chipRow(items, isOn, act, extra = '') {
    return `<div class="chips">${items.map((it) => `<span class="chip ${extra} ${isOn(it.v) ? 'on' : ''}" data-act="${act}" data-v="${esc(it.v)}">${esc(it.t)}</span>`).join('')}</div>`;
  }
  function ruleHTML(id) {
    const r = D.RULES[id];
    return `<div class="rule"><div class="rule-t">${G[id].name} 怎麼玩</div>
      <div><span class="rule-k">購買</span>${r.buy}</div><div><span class="rule-k">開獎</span>${r.draw}</div><div><span class="rule-k">時間</span>${r.when}</div></div>`;
  }
  const drawCount = (g) => (g.digits ? g.digits : g.pick);
  function fmtDate(d) { return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`; }
  function dateOfStr(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }

  // 今日資訊列
  (function () {
    const t = F.dayInfo(new Date());
    $('#todayLine').textContent = `今天 ${fmtDate(new Date())}　農曆${t.lunarMonthCn}月${t.lunarDayCn}　${t.yearGZ}年 ${t.monthGZ}月 ${t.dayGZ}日`;
  })();

  // ===== 分頁切換 =====
  // 每個分頁只在第一次或資料有變動時重畫，切換時保留畫面與捲動位置
  const rendered = {}, dirty = {}, scrollPos = {};
  function markDirty(...tabs) { tabs.forEach((t) => (dirty[t] = true)); }
  function setTab(tab, first) {
    if (!first) scrollPos[S.tab] = window.scrollY;
    S.tab = tab; saveS();
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.page').forEach((p) => p.classList.toggle('on', p.id === 'page-' + tab));
    if (!rendered[tab] || dirty[tab]) { rendered[tab] = true; dirty[tab] = false; render(tab); }
    if (!first) {
      const y = scrollPos[tab] !== undefined ? scrollPos[tab] : (innerWidth < 900 ? $('#main').offsetTop - 10 : 0);
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); });
  function render(tab) { ({ fate: renderFate, stats: renderStats, records: renderRecords, people: renderPeople })[tab](); }

  // ===== 載入資料（含進度）=====
  async function ready(gameId, box) {
    const src = G[gameId].src;
    await D.detect();
    $('#demoBanner').hidden = D.getMode() !== 'demo';
    // 已經下載過：直接用手機裡的資料，背景再悄悄補最新一期
    if (D.getMode() === 'live' && D.missingCount(src) === 0) {
      D.ensure(src).then(() => { if (S.tab === 'records') showStatus(S.rec.game); });
      return;
    }
    box.innerHTML = `<div class="card loading">財神正在搬運 ${G[gameId].name} 近十年開獎資料…<div class="progress"><i id="prog"></i></div><div class="hint" id="progTxt"></div></div>`;
    const o = await D.ensure(src, (a, b) => {
      const p = $('#prog', box), tx = $('#progTxt', box);
      if (p) p.style.width = Math.round((a / b) * 100) + '%';
      if (tx) tx.textContent = `已完成 ${a} / ${b} 個月（只有第一次需要下載，之後會記住）`;
    });
    const st = D.status(gameId);
    if (!st.count && st.error) {
      box.innerHTML = `<div class="card"><h2>暫時抓不到官網資料</h2><p class="bad">${esc(st.error)}</p>
        <p class="hint">可以稍後再試，或到「開獎紀錄」用截圖、貼上文字、手動新增來補資料。也可以把這個畫面截圖給製作者。</p></div>`;
      await new Promise((r) => setTimeout(r, 1500));
    } else box.innerHTML = '';
    return o;
  }

  // =================================================================
  // 號碼統計
  // =================================================================
  async function renderStats() {
    const P = $('#page-stats'), st = S.stats, g = G[st.game];
    P.innerHTML = `
    <div class="card">
      <h2><span class="seal">統計</span>號碼出現頻率</h2>
      <div class="label">彩券種類</div>
      ${chipRow(D.ORDER.map((id) => ({ v: id, t: G[id].name })), (v) => v === st.game, 'sgame')}
      ${ruleHTML(st.game)}
      <div class="label">分析方式</div>
      ${chipRow([{ v: 'merge', t: '勾選年月合併統計' }, { v: 'year', t: '依年度逐年分析' }], (v) => v === st.mode, 'smode')}
      <div class="label">年份<span class="mini"><button class="mini-btn" data-act="yall">全選</button><button class="mini-btn" data-act="ynone">清除</button></span></div>
      ${chipRow(YEARS.map((y) => ({ v: y, t: y + '年' })), (v) => st.years.includes(+v), 'syear', 'sm')}
      <div class="label">月份<span class="mini"><button class="mini-btn" data-act="mall">全選</button><button class="mini-btn" data-act="mnone">清除</button></span></div>
      ${chipRow(MONTHS.map((m) => ({ v: m, t: m + '月' })), (v) => st.months.includes(+v), 'smonth', 'sm')}
      <div class="label">顯示前幾名<span class="mini"><button class="mini-btn" data-act="stopstd">依玩法：每期開出 ${drawCount(g)} 個</button></span></div>
      <div class="row">${chipRow([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ v: n, t: n })), (v) => +v === st.top, 'stop', 'num')}
        <label class="field" style="width:110px"><span>自訂數量</span><input type="number" min="1" max="49" value="${st.top}" id="topCustom"></label></div>
      ${g.special ? `<div class="label"></div><label class="check"><input type="checkbox" id="spChk" ${st.special ? 'checked' : ''}>特別號一起統計</label>` : ''}
      ${g.multi ? `<div class="hint" style="margin-top:8px">${g.name}的號碼與${g.src === 'daily' ? '今彩539' : '大樂透（不含特別號）'}相同，統計結果一致。</div>` : ''}
    </div>
    <div id="statOut"></div>`;
    bindStats(P);
    const out = $('#statOut', P);
    await ready(st.game, out);
    if (S.tab !== 'stats') return;
    out.innerHTML = statsHTML();
  }

  function bindStats(P) {
    const st = S.stats, g = G[st.game];
    P.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const v = t.dataset.v, a = t.dataset.act;
      const tog = (arr, x) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x].sort((p, q) => p - q));
      if (a === 'sgame') { st.game = v; st.top = drawCount(G[v]); }
      else if (a === 'stopstd') st.top = drawCount(g);
      else if (a === 'smode') st.mode = v;
      else if (a === 'syear') st.years = tog(st.years, +v);
      else if (a === 'smonth') st.months = tog(st.months, +v);
      else if (a === 'stop') st.top = +v;
      else if (a === 'yall') st.years = YEARS.slice();
      else if (a === 'ynone') st.years = [];
      else if (a === 'mall') st.months = MONTHS.slice();
      else if (a === 'mnone') st.months = [];
      else return;
      saveS(); renderStats();
    };
    const tc = $('#topCustom', P);
    tc.onchange = () => { st.top = Math.max(1, Math.min(49, parseInt(tc.value, 10) || 6)); saveS(); renderStats(); };
    const sp = $('#spChk', P); if (sp) sp.onchange = () => { st.special = sp.checked; saveS(); renderStats(); };
  }

  function rankHTML(rows, cold, zero, cls) {
    const max = Math.max(...rows.map((r) => r.c), 1);
    return `<div class="rank">${rows.map((r, i) => `
      <div class="rank-row"><span class="rank-no">${i + 1}</span>${ball(two(r.n, zero), 'sm ' + (cls || ''))}
        <div class="bar ${cold ? 'cold' : ''}"><i style="width:${(r.c / max) * 100}%"></i></div>
        <span class="rank-val">${r.c} 次 ${r.pct.toFixed(1)}%<small>${r.gap === 0 ? '上期剛開出' : '已 ' + r.gap + ' 期未開'}</small></span></div>`).join('')}</div>`;
  }
  function heatHTML(block, zero) {
    const vals = Object.values(block.count); const mn = Math.min(...vals), mx = Math.max(...vals);
    return `<div class="heat">${Object.keys(block.count).map(Number).map((n) => {
      const r = mx === mn ? 0.5 : (block.count[n] - mn) / (mx - mn);
      const bg = `hsl(${8 + r * 38} ${70 + r * 25}% ${18 + r * 38}%)`;
      return `<div style="background:${bg};color:${r > 0.6 ? '#4a1d00' : '#fff4d6'}"><b>${two(n, zero)}</b>${block.count[n]}次</div>`;
    }).join('')}</div>`;
  }

  function statsHTML() {
    const st = S.stats, g = G[st.game];
    if (!st.years.length || !st.months.length) return `<div class="card empty">請至少勾選一個年份和一個月份。</div>`;
    const all = D.draws(st.game);
    const zero = !!g.digits;
    if (st.mode === 'year') {
      const cards = st.years.slice().reverse().map((y) => {
        const list = D.filterDraws(all, [y], st.months);
        if (!list.length) return `<div class="year-card"><h4>${y} 年</h4><div class="hint">沒有開獎資料</div></div>`;
        const s = D.stats(st.game, list, { includeSpecial: st.special });
        const blockHTML = (block, cls) => `<div class="balls">${D.ranking(block, st.top).map((r) => `<span class="ball-count">${ball(two(r.n, zero), 'sm ' + (cls || ''))}${r.c}次</span>`).join('')}</div>`;
        let inner = '';
        if (g.digits) inner = s.pos.map((p, i) => `<div class="hint">${posName(g.digits, i)}</div>${blockHTML(p)}`).join('');
        else { inner = blockHTML(s.main); if (s.second) inner += `<div class="hint" style="margin-top:6px">第二區</div>${blockHTML(s.second, 'gold')}`; }
        return `<div class="year-card"><h4>${y} 年　<span class="hint">共 ${list.length} 期</span></h4>${inner}</div>`;
      }).join('');
      return `<div class="card"><h2><span class="seal">逐年</span>${g.name} 各年度出現最多的前 ${st.top} 名</h2><div class="hint" style="margin-bottom:8px">月份：${monthText()}</div><div class="year-grid">${cards}</div></div>`;
    }
    const list = D.filterDraws(all, st.years, st.months);
    if (!list.length) return `<div class="card empty">這個範圍內沒有開獎資料。</div>`;
    const s = D.stats(st.game, list, { includeSpecial: st.special });
    const range = `${list[list.length - 1].d.replace(/-/g, '/')} ～ ${list[0].d.replace(/-/g, '/')}`;
    let h = `<div class="card"><h2><span class="seal">結果</span>${g.name} 統計結果</h2>
      <div class="summary"><span class="pill">共 <b>${list.length}</b> 期</span><span class="pill">${range}</span><span class="pill">月份：${monthText()}</span></div></div>`;
    if (g.digits) {
      h += `<div class="cols2">${s.pos.map((p, i) => `<div class="card"><h2>${posName(g.digits, i)} 熱門前 ${st.top}</h2>${rankHTML(D.ranking(p, st.top), false, true)}</div>`).join('')}</div>`;
      h += `<div class="card"><h2>不分位數　數字出現次數</h2>${heatHTML(s.main, true)}</div>`;
    } else {
      h += `<div class="cols2"><div class="card"><h2><span class="seal">熱</span>出現最多前 ${st.top} 名</h2>${rankHTML(D.ranking(s.main, st.top), false, false)}</div>
        <div class="card"><h2><span class="seal">冷</span>出現最少前 ${st.top} 名</h2>${rankHTML(D.ranking(s.main, st.top, true), true, false)}</div></div>`;
      if (s.second) h += `<div class="card"><h2><span class="seal">二區</span>威力彩第二區 出現次數排名</h2>${rankHTML(D.ranking(s.second, Math.min(st.top, 8)), false, false, 'gold')}</div>`;
      h += `<div class="card"><h2>全部號碼熱度圖</h2><div class="hint" style="margin-bottom:8px">顏色越金越熱門，越暗紅越冷門</div>${heatHTML(s.main, false)}</div>`;
    }
    return h;
  }
  function posName(n, i) { return (n === 3 ? ['百位', '十位', '個位'] : ['千位', '百位', '十位', '個位'])[i]; }
  function monthText() { const m = S.stats.months; return m.length === 12 ? '全年' : m.map((x) => x + '月').join('、'); }

  // =================================================================
  // 開獎紀錄
  // =================================================================
  async function renderRecords() {
    const P = $('#page-records'), r = S.rec, g = G[r.game];
    P.innerHTML = `<div class="card"><h2><span class="seal">更新</span>開獎資料更新</h2><div id="dataStatus" class="hint">讀取中…</div>
      <div class="upd-btns">
        <button class="btn gold" data-act="rrefresh">自動補齊最新開獎</button>
        <button class="btn" data-act="rimg">從截圖／圖片匯入</button>
        <button class="btn" data-act="rtext">貼上文字匯入</button>
        <button class="btn" data-act="rmanual">手動新增一期</button>
      </div>
      <div class="hint" style="margin-top:6px">平常打開網頁就會自動補齊；官網暫時連不上時，可以用截圖或手動輸入補資料。手動資料另外保存，不會被自動更新蓋掉。</div></div>
    <div class="card"><h2><span class="seal">紀錄</span>歷史開獎號碼</h2>
      <div class="label">彩券種類</div>${chipRow(D.ORDER.map((id) => ({ v: id, t: G[id].name })), (v) => v === r.game, 'rgame')}
      ${ruleHTML(r.game)}
      <div class="grid2" style="margin-top:10px">
        <label class="field"><span>年份</span><select id="rYear">${YEARS.slice().reverse().map((y) => `<option value="${y}" ${y === r.year ? 'selected' : ''}>${y} 年</option>`).join('')}</select></label>
        <label class="field"><span>月份</span><select id="rMonth"><option value="0">全年</option>${MONTHS.map((m) => `<option value="${m}" ${m === r.month ? 'selected' : ''}>${m} 月</option>`).join('')}</select></label>
      </div></div><div id="recOut"></div>`;
    P.onclick = async (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act;
      if (a === 'rgame') { r.game = t.dataset.v; saveS(); renderRecords(); }
      else if (a === 'rrefresh') {
        if (D.getMode() === 'demo') return toast('預覽模式無法連線官網，放上雲端主機後就能使用');
        t.disabled = true; t.textContent = '補齊中…';
        await D.refresh(g.src, (x, y) => (t.textContent = `補齊中 ${x}/${y}`));
        const st = D.status(r.game);
        toast(st.fails ? `有 ${st.fails} 個月份暫時抓不到：${st.error || ''}` : '已補齊到最新一期');
        markDirty('stats');
        renderRecords();
      }
      else if (a === 'rimg') openImport('image', g.src);
      else if (a === 'rtext') openImport('text', g.src);
      else if (a === 'rmanual') openImport('manual', g.src);
      else if (a === 'rdel') { D.delManual(g.src, t.dataset.v); toast('已刪除手動資料'); markDirty('stats'); renderRecords(); }
    };
    $('#rYear', P).onchange = (e) => { r.year = +e.target.value; saveS(); renderRecords(); };
    $('#rMonth', P).onchange = (e) => { r.month = +e.target.value; saveS(); renderRecords(); };
    const out = $('#recOut', P);
    await ready(r.game, out);
    if (S.tab !== 'records') return;
    showStatus(r.game);
    const list = D.filterDraws(D.draws(r.game), [r.year], r.month ? [r.month] : null);
    if (!list.length) { out.innerHTML = `<div class="card empty">這段期間沒有開獎資料。</div>`; return; }
    out.innerHTML = `<div class="card"><h2>${g.name}　${r.year} 年${r.month ? r.month + ' 月' : ''}　共 ${list.length} 期</h2>${list.map((x) => {
      const d = dateOfStr(x.d);
      let balls = g.digits ? x.n.map((n) => ball(n, 'sm gold')).join('') : x.n.map((n) => ball(pad(n), 'sm')).join('');
      if (g.second && x.s) balls += `<span class="plus">＋</span>${ball(pad(x.s), 'sm gold')}`;
      else if (g.special && !g.noSpecial && x.s) balls += `<span class="plus">特</span>${ball(pad(x.s), 'sm jade')}`;
      const tag = x.m ? `<span class="mtag">手動</span><button class="mini-btn" data-act="rdel" data-v="${esc(x.p)}">刪除</button>` : '';
      return `<div class="rec"><div class="rec-meta"><b>第 ${esc(x.p)} 期</b>${x.d.replace(/-/g, '/')}（${WEEK[d.getDay()]}）${tag}</div><div class="balls">${balls}</div></div>`;
    }).join('')}</div>`;
  }

  function showStatus(id) {
    const box = $('#dataStatus'); if (!box) return;
    const st = D.status(id), g = G[id];
    const t = st.fetched ? new Date(st.fetched) : null;
    box.innerHTML = D.getMode() === 'demo' ? '預覽模式：目前為示範資料，無法連線官網。'
      : `${g.name}：最新一期 <b>${st.latest ? '第 ' + esc(st.latest.p) + ' 期（' + st.latest.d.replace(/-/g, '/') + '）' : '無'}</b>　共 ${st.count} 期${st.manual ? '（含手動 ' + st.manual + ' 期）' : ''}<br>上次向官網更新：${t ? fmtDate(t) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : '尚未更新'}${st.fails ? `　<span class="bad">有 ${st.fails} 個月份抓取失敗</span>` : ''}<br>連線方式：${st.route === 'direct' ? '手機直接連官網' : st.route === 'server' ? '經由雲端主機' : '—'}${st.error ? `<br><span class="bad">${esc(st.error)}</span>` : ''}`;
  }

  // ===== 匯入（截圖辨識／貼上文字／手動）=====
  const SRC_GAME = { super: 'super', lotto: 'lotto', daily: 'daily', s3: 's3', s4: 's4' };
  function numPlaceholder(src) {
    return { super: '07 18 23 30 34 37 ＋ 01', lotto: '04 12 28 29 35 48 特 38', daily: '01 05 07 13 25', s3: '3 0 7', s4: '6 1 9 9' }[src];
  }
  function toAscii(t) { return t.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[／]/g, '/'); }
  // 從文字中找出各期資料
  function parseDraws(text, src) {
    const g = G[SRC_GAME[src]];
    text = toAscii(text);
    const rows = [];
    const per = /(?<!\d)(1\d{2})(\d{6})(?!\d)/g;
    const marks = []; let m;
    while ((m = per.exec(text))) marks.push({ i: m.index, p: m[0], len: m[0].length });
    const segs = marks.length ? marks.map((k, j) => ({ p: k.p, t: text.slice(k.i + k.len, j + 1 < marks.length ? marks[j + 1].i : text.length) }))
      : text.split(/\n+/).map((t) => ({ p: '', t }));
    segs.forEach((sg) => {
      let t = sg.t, d = '';
      const dm = t.match(/(20\d{2}|1\d{2})\s*[\/\-.年]\s*(\d{1,2})\s*[\/\-.月]\s*(\d{1,2})/);
      if (dm) { let y = +dm[1]; if (y < 1911) y += 1911; d = `${y}-${pad(+dm[2])}-${pad(+dm[3])}`; t = t.replace(dm[0], ' '); }
      if (!d && sg.p) {
        // 沒有日期時，用期號的年份當提示
        d = '';
      }
      let nums;
      if (g.digits) {
        const toks = t.match(/\d+/g) || [];
        nums = toks.join('').split('').map(Number).slice(0, g.digits);
        const joined = toks.find((x) => x.length === g.digits); if (joined) nums = joined.split('').map(Number);
      } else {
        nums = (t.match(/(?<!\d)\d{1,2}(?!\d)/g) || []).map(Number).filter((n) => n >= 1 && n <= g.range);
        const need = g.pick + (g.second || g.special ? 1 : 0);
        nums = nums.slice(0, need);
      }
      if (nums.length >= (g.digits || g.pick)) rows.push({ p: sg.p, d, nums: nums.map((n) => (g.digits ? String(n) : pad(n))).join(' ') });
    });
    return rows;
  }
  // 檢查一列並轉成開獎資料
  function rowToRec(row, src) {
    const g = G[SRC_GAME[src]];
    const p = String(row.p || '').trim();
    if (!/^\d{9}$/.test(p)) return { err: '期號要 9 位數字（例如 115000099）' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.d || '')) return { err: '請填開獎日期' };
    let nums = (toAscii(row.nums || '').match(/\d+/g) || []);
    if (g.digits) {
      nums = nums.join('').split('').map(Number);
      if (nums.length !== g.digits) return { err: `要 ${g.digits} 位數字` };
      return { rec: { p, d: row.d, n: nums } };
    }
    nums = nums.map(Number);
    const need = g.pick + (g.second || g.special ? 1 : 0);
    if (nums.length !== need) return { err: `要 ${need} 個號碼（${g.second ? '6 個＋第二區 1 個' : g.special ? '6 個＋特別號 1 個' : g.pick + ' 個'}）` };
    const main = nums.slice(0, g.pick);
    if (main.some((n) => n < 1 || n > g.range)) return { err: `號碼要在 01～${g.range} 之間` };
    if (new Set(main).size !== main.length) return { err: '號碼不能重複' };
    const rec = { p, d: row.d, n: main.sort((a, b) => a - b) };
    if (g.second) { if (nums[6] < 1 || nums[6] > 8) return { err: '第二區要在 01～08 之間' }; rec.s = nums[6]; }
    if (g.special) { if (main.includes(nums[6]) || nums[6] < 1 || nums[6] > 49) return { err: '特別號不正確' }; rec.s = nums[6]; }
    return { rec };
  }
  let tessLoad = null;
  function loadTess() {
    if (window.Tesseract) return Promise.resolve();
    if (!tessLoad) tessLoad = new Promise((ok, no) => {
      const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      sc.onload = ok; sc.onerror = () => { tessLoad = null; no(new Error('辨識工具載入失敗')); }; document.head.appendChild(sc);
    });
    return tessLoad;
  }

  function openImport(mode, src0) {
    const st = { src: src0 in SRC_GAME ? src0 : 'super', rows: mode === 'manual' ? [{ p: '', d: '', nums: '' }] : [] };
    const box = $('#modalBox');
    const titles = { image: '從截圖／圖片匯入', text: '貼上文字匯入', manual: '手動新增開獎' };
    function draw() {
      const g = G[SRC_GAME[st.src]];
      box.innerHTML = `<div class="card" style="margin:0"><h2>${titles[mode]}</h2>
        <div class="label">彩券種類</div>
        <div class="chips">${D.SOURCES.map((x) => `<span class="chip sm ${x.src === st.src ? 'on' : ''}" data-act="isrc" data-v="${x.src}">${x.name}</span>`).join('')}</div>
        ${ruleHTML(SRC_GAME[st.src])}
        ${mode === 'image' ? `<div class="label">選擇截圖或照片</div><input type="file" accept="image/*" id="iFile" class="file-in">
          <div class="hint">建議截取官網或新聞的開獎號碼區域，字越清楚越準。辨識完成後請逐期核對。</div><div id="iProg"></div><img id="iPrev" class="iprev" hidden alt="">` : ''}
        ${mode === 'text' ? `<div class="label">貼上開獎文字（可一次貼多期）</div><textarea id="iText" rows="5" placeholder="例：第115000099期 2026/12/10 07 18 23 30 34 37 第二區 01">${esc(st.text || '')}</textarea>
          <button class="btn" id="iParse" style="margin-top:6px">解析文字</button>` : ''}
        <div class="label">${st.rows.length ? '要匯入的資料（可直接修改）' : ''}</div>
        <div id="iRows">${st.rows.map((r, i) => `<div class="irow" data-i="${i}">
            <input type="text" inputmode="numeric" placeholder="期號 9 碼" value="${esc(r.p)}" data-f="p">
            <input type="date" value="${esc(r.d)}" data-f="d">
            <input type="text" inputmode="numeric" placeholder="${numPlaceholder(st.src)}" value="${esc(r.nums)}" data-f="nums" class="wide">
            <button class="mini-btn" data-act="idel" data-v="${i}">刪</button><div class="ierr bad" data-e="${i}"></div></div>`).join('')}</div>
        ${mode !== 'image' || st.rows.length ? `<button class="mini-btn" data-act="iadd" style="margin-top:6px">＋ 再加一期</button>` : ''}
        <div class="hint" style="margin-top:6px">號碼格式：${numPlaceholder(st.src)}${g.digits ? '（依開出順序）' : ''}</div>
        <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" id="iCancel">取消</button><button class="btn gold" id="iSave">儲存匯入</button></div></div>`;
      $$('#iRows input').forEach((inp) => (inp.oninput = () => { st.rows[+inp.closest('.irow').dataset.i][inp.dataset.f] = inp.value; }));
      $('#iCancel').onclick = () => ($('#modal').hidden = true);
      $('#iSave').onclick = save;
      const fi = $('#iFile'); if (fi) fi.onchange = () => fi.files[0] && ocr(fi.files[0]);
      const pb = $('#iParse'); if (pb) pb.onclick = () => {
        st.text = $('#iText').value;
        const rows = parseDraws(st.text, st.src);
        if (!rows.length) return toast('沒有找到號碼，請確認格式');
        st.rows = rows; draw(); toast(`找到 ${rows.length} 期，請核對`);
      };
    }
    async function ocr(file) {
      const prog = $('#iProg'), img = $('#iPrev');
      img.src = URL.createObjectURL(file); img.hidden = false;
      prog.innerHTML = `<div class="progress"><i id="ocrBar"></i></div><div class="hint" id="ocrTxt">載入辨識工具…</div>`;
      try {
        await loadTess();
        const res = await Tesseract.recognize(file, 'eng', { logger: (m) => {
          const b = $('#ocrBar'), tx = $('#ocrTxt');
          if (m.status === 'recognizing text' && b) { b.style.width = Math.round(m.progress * 100) + '%'; tx.textContent = '辨識中 ' + Math.round(m.progress * 100) + '%'; }
        } });
        const rows = parseDraws(res.data.text, st.src);
        if (!rows.length) { prog.innerHTML = `<div class="bad">沒有辨識出號碼，可改用「貼上文字」或「手動新增」。</div>`; return; }
        st.rows = rows; draw(); toast(`辨識出 ${rows.length} 期，請逐期核對`);
      } catch (e) {
        prog.innerHTML = `<div class="bad">辨識失敗：${esc(e.message || e)}。可改用「貼上文字」或「手動新增」。</div>`;
      }
    }
    function save() {
      const recs = []; let bad = 0;
      st.rows.forEach((r, i) => {
        const res = rowToRec(r, st.src);
        const el = $(`[data-e="${i}"]`, box);
        if (res.err) { bad++; if (el) el.textContent = res.err; } else { recs.push(res.rec); if (el) el.textContent = ''; }
      });
      if (!st.rows.length) return toast('沒有資料可匯入');
      if (bad) return toast(`有 ${bad} 期資料需要修正`);
      if (!D.addManual(st.src, recs)) return toast('這個瀏覽器無法儲存資料');
      $('#modal').hidden = true; toast(`已匯入 ${recs.length} 期`); markDirty('stats', 'records'); render(S.tab);
    }
    box.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.dataset.act === 'isrc') { st.src = t.dataset.v; draw(); }
      if (t.dataset.act === 'iadd') { st.rows.push({ p: '', d: '', nums: '' }); draw(); }
      if (t.dataset.act === 'idel') { st.rows.splice(+t.dataset.v, 1); draw(); }
    };
    $('#modal').onclick = (e) => { if (e.target.id === 'modal') $('#modal').hidden = true; };
    $('#modal').hidden = false;
    draw();
  }

  // =================================================================
  // 家人命盤（資料管理）
  // =================================================================
  function renderPeople() {
    const P = $('#page-people'), list = people();
    P.innerHTML = `<div class="card"><h2><span class="seal">家人</span>家人命盤資料</h2>
      <div class="hint" style="margin-bottom:10px">資料只存在這支手機裡，不會上傳。</div>
      ${list.length ? list.map((p) => `<div class="person"><div class="avatar">${esc((p.surname || '?')[0])}</div>
        <div class="info"><b>${esc(p.surname + p.given)}</b>　${p.gender}<br>${p.calendar === 'lunar' ? '農曆' : '國曆'} ${p.date.replace(/-/g, '/')}${p.leap ? '（閏月）' : ''}　${p.time ? p.time : '時辰不詳'}</div>
        <button class="btn" data-act="pedit" data-v="${p.id}">修改</button></div>`).join('') : `<div class="empty">還沒有資料，按下方按鈕新增。</div>`}
      <button class="btn gold" style="width:100%;margin-top:8px" data-act="padd">＋ 新增家人</button></div>`;
    P.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.dataset.act === 'padd') openForm(null);
      if (t.dataset.act === 'pedit') openForm(people().find((x) => x.id === t.dataset.v));
    };
  }

  function openForm(p, after) {
    const isNew = !p;
    p = p || { id: 'p' + Date.now(), surname: '', given: '', gender: '男', calendar: 'solar', leap: false, date: '1980-01-01', time: '', strokes: null };
    const [yy, mm, dd] = p.date.split('-').map(Number);
    const box = $('#modalBox');
    box.innerHTML = `<div class="card" style="margin:0"><h2>${isNew ? '新增家人' : '修改資料'}</h2>
      <div class="grid2">
        <label class="field"><span>姓（複姓請全部填入，如：歐陽）</span><input type="text" id="fSur" value="${esc(p.surname)}" maxlength="2"></label>
        <label class="field"><span>名</span><input type="text" id="fGiv" value="${esc(p.given)}" maxlength="3"></label>
      </div>
      <div class="label">性別</div>${chipRow([{ v: '男', t: '男' }, { v: '女', t: '女' }], (v) => v === p.gender, 'fgender')}
      <div class="label">曆法</div>${chipRow([{ v: 'solar', t: '國曆' }, { v: 'lunar', t: '農曆' }], (v) => v === p.calendar, 'fcal')}
      <div class="label">出生日期</div>
      <div class="row" style="flex-wrap:nowrap">
        <select id="fY">${Array.from({ length: thisYear - 1919 }, (_, i) => thisYear - i).map((y) => `<option ${y === yy ? 'selected' : ''} value="${y}">${y} 年</option>`).join('')}</select>
        <select id="fM">${MONTHS.map((m) => `<option ${m === mm ? 'selected' : ''} value="${m}">${m} 月</option>`).join('')}</select>
        <select id="fD">${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option ${d === dd ? 'selected' : ''} value="${d}">${d} 日</option>`).join('')}</select>
      </div>
      <label class="check" id="leapWrap" style="margin-top:8px;${p.calendar === 'lunar' ? '' : 'display:none'}"><input type="checkbox" id="fLeap" ${p.leap ? 'checked' : ''}>這個月是閏月</label>
      <div class="label">出生時間</div>
      <div class="row"><input type="time" id="fT" value="${p.time || '12:00'}" style="width:150px" ${p.time ? '' : 'disabled'}>
        <label class="check"><input type="checkbox" id="fNoT" ${p.time ? '' : 'checked'}>不知道出生時間</label></div>
      <div class="hint">沒有出生時間時，八字只排三柱，紫微斗數無法排盤。</div>
      <div class="label">姓名筆畫（康熙字典筆畫，可自行修改）</div><div class="stroke-box" id="fStroke"></div>
      <div class="hint" id="fConv"></div>
      <div class="row" style="margin-top:14px;justify-content:space-between">
        ${isNew ? '<span></span>' : '<button class="btn danger" id="fDel">刪除</button>'}
        <div class="row"><button class="btn" id="fCancel">取消</button><button class="btn gold" id="fSave">儲存</button></div>
      </div></div>`;
    $('#modal').hidden = false;
    const st = { gender: p.gender, calendar: p.calendar, strokes: p.strokes ? p.strokes.slice() : null };
    const chars = () => ($('#fSur').value.trim() + $('#fGiv').value.trim()).split('');
    function drawStrokes() {
      const cs = chars();
      $('#fStroke').innerHTML = cs.map((c, i) => {
        const auto = F.charInfo(c).s;
        const v = st.strokes && st.strokes[i] ? st.strokes[i] : auto || '';
        return `<label><b>${esc(c)}</b><input type="number" min="1" max="60" data-i="${i}" value="${v}" placeholder="?"></label>`;
      }).join('') || '<span class="hint">輸入姓名後顯示</span>';
      $$('#fStroke input').forEach((inp) => (inp.oninput = () => {
        st.strokes = st.strokes || [];
        st.strokes[+inp.dataset.i] = parseInt(inp.value, 10) || null;
      }));
    }
    function conv() {
      try {
        const tmp = collect(true);
        const c = F.chart(tmp);
        const s = c.solar, l = c.lunar;
        $('#fConv').textContent = `國曆 ${s.getYear()}/${s.getMonth()}/${s.getDay()}　農曆 ${l.getYearInGanZhi()}年 ${l.getMonthInChinese()}月${l.getDayInChinese()}　生肖${c.zodiac.name}`;
      } catch (e) { $('#fConv').textContent = '日期不正確，請重新選擇'; }
    }
    function collect(silent) {
      const y = +$('#fY').value, m = +$('#fM').value, d = +$('#fD').value;
      const noT = $('#fNoT').checked;
      return { id: p.id, surname: $('#fSur').value.trim(), given: $('#fGiv').value.trim(), gender: st.gender, calendar: st.calendar,
        leap: st.calendar === 'lunar' && $('#fLeap').checked, date: `${y}-${pad(m)}-${pad(d)}`, time: noT ? '' : $('#fT').value || '12:00',
        strokes: st.strokes ? chars().map((c, i) => st.strokes[i] || null) : null };
    }
    drawStrokes(); conv();
    $('#fSur').oninput = () => { st.strokes = null; drawStrokes(); };
    $('#fGiv').oninput = () => { st.strokes = null; drawStrokes(); };
    ['#fY', '#fM', '#fD', '#fLeap', '#fT'].forEach((s) => ($(s).onchange = conv));
    $('#fNoT').onchange = () => { $('#fT').disabled = $('#fNoT').checked; conv(); };
    box.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.dataset.act === 'fgender') st.gender = t.dataset.v;
      if (t.dataset.act === 'fcal') { st.calendar = t.dataset.v; $('#leapWrap').style.display = st.calendar === 'lunar' ? '' : 'none'; }
      $$('[data-act=' + t.dataset.act + ']', box).forEach((c) => c.classList.toggle('on', c === t));
      conv();
    };
    const close = () => { $('#modal').hidden = true; };
    $('#fCancel').onclick = close;
    $('#modal').onclick = (e) => { if (e.target.id === 'modal') close(); };
    if (!isNew) $('#fDel').onclick = () => {
      box.innerHTML = `<div class="card" style="margin:0"><h2>確定刪除 ${esc(p.surname + p.given)}？</h2><div class="row" style="justify-content:flex-end"><button class="btn" id="dNo">取消</button><button class="btn danger" id="dYes">刪除</button></div></div>`;
      $('#dNo').onclick = close;
      $('#dYes').onclick = () => { savePeople(people().filter((x) => x.id !== p.id)); if (S.fate.pid === p.id) S.fate.pid = null; saveS(); close(); markDirty('fate', 'people'); render(S.tab); toast('已刪除'); };
    };
    $('#fSave').onclick = () => {
      const np = collect();
      if (!np.surname || !np.given) return toast('請輸入姓和名');
      try { F.chart(np); } catch (e) { return toast('日期不正確'); }
      const list = people(); const i = list.findIndex((x) => x.id === np.id);
      if (i >= 0) list[i] = np; else list.push(np);
      savePeople(list); S.fate.pid = np.id; saveS(); close(); markDirty('fate', 'people'); render(S.tab); toast('已儲存 ' + np.surname + np.given);
      after && after();
    };
  }

  // =================================================================
  // 財神選號
  // =================================================================
  const FATE_M = [['bazi', '八字四柱'], ['wuxing', '五行喜用神'], ['zodiac', '生肖'], ['ziwei', '紫微主星'], ['yijing', '易經本命卦'], ['name', '姓名學'], ['qimen', '奇門遁甲'], ['today', '今日流日']];
  const FACES = [0, 100, 200, 300, 500, 1000, 2000];
  const isScratch = () => S.fate.game === 'scratch';

  function pickOf(g) { const c = (S.fate.counts || {})[g.id]; return c && c >= g.pick ? c : g.pick; }
  function countOpts(g) { const o = []; for (let n = g.pick; n <= g.pick + 6; n++) o.push({ v: n, t: n === g.pick ? n + ' 個（標準）' : n + ' 個' }); return o; }
  function curGM(g) { return g.digits ? { digits: g.digits } : { range: g.range, pick: g.multi ? S.fate.multi : pickOf(g), second: g.second }; }

  let qmLoad = null;
  function loadQimen() {
    if (window.Qimen) return Promise.resolve();
    if (!qmLoad) qmLoad = new Promise((ok, no) => {
      const sc = document.createElement('script'); sc.src = 'lib/qimen.standalone.min.js';
      sc.onload = ok; sc.onerror = () => { qmLoad = null; no(new Error('奇門工具載入失敗')); }; document.head.appendChild(sc);
    });
    return qmLoad;
  }

  function renderFate() {
    const P = $('#page-fate');
    if (!$('#fateForm', P)) {
      P.innerHTML = `<div id="fateForm"></div><div id="fateLoad"></div><div id="fateOut"></div>`;
      try { const last = localStorage.getItem('hz_last_out'); if (last) $('#fateOut', P).innerHTML = last; } catch (e) {}
      bindOut();
    }
    const f = S.fate, list = people();
    if (!list.find((x) => x.id === f.pid)) f.pid = list.length ? list[0].id : null;
    const sc = isScratch();
    const g = sc ? null : G[f.game];
    const me = list.find((x) => x.id === f.pid);
    const nd = sc ? null : D.nextDraw(f.game);
    $('#fateForm', P).innerHTML = `
    <div class="card"><h2><span class="seal">一</span>求財之人</h2>
      ${list.length ? `<div class="chips">${list.map((p) => `<span class="chip ${p.id === f.pid ? 'on' : ''}" data-act="fpid" data-v="${p.id}">${esc(p.surname + p.given)}</span>`).join('')}<span class="chip" data-act="fadd">＋ 新增</span></div>`
        : `<div class="empty">先輸入你的姓名與生辰，財神才知道要保佑誰！<br><button class="btn gold" data-act="fadd" style="margin-top:10px">＋ 輸入姓名生辰</button><div class="hint" style="margin-top:6px">「歷史開獎分析」不需要個人資料。</div></div>`}
    </div>
    <div class="card"><h2><span class="seal">二</span>彩券與推算日</h2>
      ${chipRow([...D.ORDER.map((id) => ({ v: id, t: G[id].name })), { v: 'scratch', t: '刮刮樂' }], (v) => v === f.game, 'fgame')}
      ${sc ? `<div class="rule"><div class="rule-t">刮刮樂 怎麼玩</div><div><span class="rule-k">購買</span>到彩券行挑選喜歡的款式，<b>每張都有票號</b>，可以依幸運票號挑選</div><div><span class="rule-k">開獎</span>現場刮開，立即知道是否中獎</div><div><span class="rule-k">面額</span>常見 100、200、300、500、1000、2000 元</div></div>
        <div class="label">想買的面額</div>${chipRow(FACES.map((v) => ({ v, t: v ? v + ' 元' : '不限' })), (v) => +v === (f.face || 0), 'fface', 'sm')}
        <div class="label">票號範圍</div><div class="row"><span>0 ～</span><input type="number" id="scMax" min="9" max="999" value="${f.scMax || 99}" style="width:110px"><span class="hint">一本刮刮樂的票號通常從 000 開始</span></div>`
        : `${ruleHTML(f.game)}
      ${!g.multi && !g.digits ? `<div class="label">每組選幾個號碼${g.second ? '（第一區）' : ''}</div>${chipRow(countOpts(g), (v) => +v === pickOf(g), 'fcount', 'sm')}<div class="hint">${g.pick} 個是標準玩法；選更多個是「包牌」，下注金額會增加。${g.second ? '第二區固定選 1 個。' : ''}</div>` : ''}
      ${g.multi ? `<div class="label">玩法</div>${chipRow(g.multi.map((m) => ({ v: m, t: MULTI_NAME[m] + '（選 ' + m + ' 個號碼）' })), (v) => +v === f.multi, 'fmulti')}` : ''}`}
      <div class="label">推算日期</div>
      ${chipRow(sc ? [{ v: 'today', t: '今天 ' + fmtDate(new Date()) }] : [{ v: 'today', t: '今天 ' + fmtDate(new Date()) }, { v: 'next', t: '下次開獎日 ' + fmtDate(nd) }], (v) => v === (sc ? 'today' : f.dateMode), 'fdate')}
    </div>
    <div class="card"><h2><span class="seal">三</span>命理推算</h2>
      <div class="label">選擇命理（可複選）<span class="mini"><button class="mini-btn" data-act="fmall">全選</button><button class="mini-btn" data-act="fmnone">清除</button></span></div>
      <div class="chips">${FATE_M.map(([k, t]) => {
        const dis = me && k === 'ziwei' && !me.time;
        return `<span class="chip ${f.methods[k] && !dis ? 'on' : ''}" data-act="fm" data-v="${k}" ${dis ? 'style="opacity:.45"' : ''}>${t}${dis ? '（需出生時間）' : ''}</span>`;
      }).join('')}</div>
      ${sc ? '' : `<div class="label">歷史資料範圍（歷史開獎分析用）</div>${chipRow([{ v: 50, t: '最近50期' }, { v: 100, t: '最近100期' }, { v: 300, t: '最近300期' }, { v: 0, t: '近十年全部' }], (v) => +v === f.win, 'fwin', 'sm')}`}
      <div class="label">產生幾組號碼</div>
      ${chipRow([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ v: n, t: n })), (v) => +v === f.sets, 'fsets', 'num')}
      <button class="big-btn" data-act="go">財神開示</button>
      ${sc ? '' : `<div class="sub-btns"><button class="btn" data-act="hist">歷史開獎分析</button><button class="btn" data-act="ask">號碼問神</button></div>
      <div class="hint" style="margin-top:6px">財神開示：命理號碼＋歷史計算號碼。歷史開獎分析：只用開獎紀錄計算，不含個人命盤。號碼問神：輸入自己的號碼，請財神評語。</div>`}
    </div>`;
    const form = $('#fateForm', P);
    form.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act, v = t.dataset.v;
      if (a === 'fpid') f.pid = v;
      else if (a === 'fadd') return openForm(null);
      else if (a === 'fgame') { f.game = v; if (v === 'scratch') f.dateMode = 'today'; }
      else if (a === 'fmulti') f.multi = +v;
      else if (a === 'fcount') { f.counts = f.counts || {}; f.counts[f.game] = +v; }
      else if (a === 'fface') f.face = +v;
      else if (a === 'fdate') f.dateMode = v;
      else if (a === 'fm') f.methods[v] = !f.methods[v];
      else if (a === 'fmall') FATE_M.forEach(([k]) => (f.methods[k] = true));
      else if (a === 'fmnone') FATE_M.forEach(([k]) => (f.methods[k] = false));
      else if (a === 'fwin') f.win = +v;
      else if (a === 'fsets') f.sets = +v;
      else if (a === 'go') return isScratch() ? runScratch() : runFate();
      else if (a === 'hist') return runHistory();
      else if (a === 'ask') return openAsk();
      else return;
      saveS(); renderFate();
    };
    const mx = $('#scMax', form);
    if (mx) mx.onchange = () => { f.scMax = Math.max(9, Math.min(999, parseInt(mx.value, 10) || 99)); saveS(); };
  }

  function showOut(html, keep = true) {
    const out = $('#fateOut');
    out.innerHTML = html;
    if (keep) { try { localStorage.setItem('hz_last_out', html); } catch (e) {} }
    Art.rain(2000);
    setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  // 準備：開獎資料（取歷史範圍）
  async function histList(gameId) {
    await ready(gameId, $('#fateLoad'));
    $('#fateLoad').innerHTML = '';
    let list = D.draws(gameId);
    if (S.fate.win) list = list.slice(0, S.fate.win);
    return list;
  }
  function selMethods(me) {
    const m = {}; FATE_M.forEach(([k]) => (m[k] = !!S.fate.methods[k]));
    if (me && !me.time) m.ziwei = false;
    return m;
  }
  async function prepFate(me, methods) {
    if (methods.qimen) { try { await loadQimen(); } catch (e) { methods.qimen = false; toast('奇門遁甲工具載入失敗，本次略過'); } }
    const f = S.fate;
    const date = !isScratch() && f.dateMode === 'next' ? D.nextDraw(f.game) : new Date();
    const c = F.chart(me);
    const t = F.dayInfo(date);
    if (methods.qimen) {
      const hour = !isScratch() && f.dateMode === 'next' ? 20 : new Date().getHours();
      try { t.qimen = F.qimen(date.getFullYear(), date.getMonth() + 1, date.getDate(), hour); t.qimenHour = hour; } catch (e) { t.qimen = null; }
    }
    return { c, t, date };
  }

  async function runFate() {
    const f = S.fate, me = people().find((x) => x.id === f.pid);
    if (!me) return openForm(null);
    const methods = selMethods(me);
    if (!Object.values(methods).some(Boolean)) return toast('請至少選一種命理');
    const g = G[f.game], gm = curGM(g);
    const { c, t, date } = await prepFate(me, methods);
    const seed = [me.id, me.date, me.time, t.y, t.m, t.dd, f.game, gm.pick, JSON.stringify(methods)].join('|');
    const sets = F.recommend(c, t, gm, methods, null, f.sets, seed);
    const list = await histList(f.game);
    const H = list.length ? HistoryAI.analyze(g, list, gm.pick || g.digits, f.sets) : null;
    showOut(reportHTML(me, c, t, g, gm, methods, sets, H, date));
  }

  async function runHistory() {
    const f = S.fate, g = G[f.game], gm = curGM(g);
    const list = await histList(f.game);
    if (!list.length) return showOut(`<div class="card empty">目前沒有 ${g.name} 的開獎資料，請到「開獎紀錄」補齊或匯入。</div>`, false);
    const H = HistoryAI.analyze(g, list, gm.pick || g.digits, f.sets);
    showOut(`<div class="card report-head"><h2 style="justify-content:center"><span class="seal">歷史分析</span></h2>
      <div class="who">${g.name}${g.multi ? '・' + MULTI_NAME[gm.pick] : ''}　歷史開獎分析</div>
      <div class="hint">只用開獎紀錄計算，不含任何個人命盤</div></div>${historyCardHTML(H, g, gm, true)}`);
  }

  // ---- 歷史計算卡片 ----
  function historyCardHTML(H, g, gm, full) {
    if (!H) return `<div class="card"><h2><span class="seal">歷史</span>歷史計算號碼</h2><div class="hint">目前沒有開獎資料，無法計算。請到「開獎紀錄」補齊或匯入。</div></div>`;
    const zero = !!g.digits, s = H.summary;
    let h = `<div class="card"><h2><span class="seal">歷史</span>歷史計算號碼</h2>
      <div class="hint">依據 ${s.from.replace(/-/g, '/')} ～ ${s.to.replace(/-/g, '/')}，共 ${s.W} 期開獎紀錄。綜合「長期出現次數、近20期熱度、遺漏期數、與上期號碼的連動」，並比對歷史常見的和值、奇偶、大小分布。</div>
      ${H.sets.map((st, i) => {
        let b = zero ? st.main.map((n) => ball(n, 'gold')).join('') : st.main.map((n) => ball(pad(n), 'jade')).join('');
        if (st.second) b += `<span class="plus">＋</span>${ball(pad(st.second[0]), 'gold')}`;
        return `<div class="set ${i === 0 ? 'top' : ''}"><div class="set-title"><span>${i + 1}. ${st.title}</span>${i === 0 ? '<span class="tag">歷史首選</span>' : ''}</div><div class="balls">${b}</div><div class="why">${st.notes.map((x) => `<div>${x}</div>`).join('')}</div></div>`;
      }).join('')}`;
    if (full && !zero) {
      const bl = (arr) => arr.map((n) => ball(pad(n), 'sm')).join('');
      h += `<h3>這段期間的特徵</h3><dl class="kv"><dt>最熱門</dt><dd><div class="balls">${bl(s.hot)}</div></dd>
        <dt>最久未開</dt><dd><div class="balls">${s.cold.map((n) => `<span class="ball-count">${ball(pad(n), 'sm jade')}${s.coldGap[n]}期</span>`).join('')}</div></dd>
        <dt>和值常見</dt><dd>${s.struct.sumLo} ～ ${s.struct.sumHi}</dd><dt>最常見奇偶</dt><dd>奇 ${s.struct.odd}：偶 ${s.struct.drawn - s.struct.odd}</dd>
        <dt>最常見大小</dt><dd>大 ${s.struct.big}：小 ${s.struct.drawn - s.struct.big}（${s.struct.mid + 1} 以上為大）</dd></dl>`;
    }
    if (full && zero) h += `<h3>各位數熱門數字</h3><dl class="kv">${s.hot.map((a, p) => `<dt>${posName(g.digits, p)}</dt><dd>${a.join('、')}</dd>`).join('')}<dt>數字和常見</dt><dd>${s.sumLo} ～ ${s.sumHi}</dd></dl>`;
    const od = HistoryAI.odds(g, gm.pick || g.digits);
    h += `<div class="odds">每一組的頭獎機率：<b>${od.text}</b><span class="hint">（${od.note}）</span></div>
      <div class="hint">開獎是隨機的，歷史統計無法預測下一期；以上是依過去紀錄整理出的參考組合。</div></div>`;
    return h;
  }

  // ---- 號碼問神 ----
  function askState() { const f = S.fate; f.ask = f.ask || {}; f.ask[f.game] = f.ask[f.game] || { main: [], second: null, digits: [] }; return f.ask[f.game]; }
  function openAsk() {
    const g = G[S.fate.game], gm = curGM(g), st = askState();
    const need = g.digits || gm.pick;
    let grid = '';
    if (g.digits) {
      grid = Array.from({ length: g.digits }, (_, p) => `<div class="label">${posName(g.digits, p)}</div><div class="numgrid d10">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button class="nb ${st.digits[p] === d ? 'on' : ''}" data-act="ad" data-p="${p}" data-v="${d}">${d}</button>`).join('')}</div>`).join('');
    } else {
      grid = `<div class="label">${g.second ? '第一區' : '號碼'}：請點選 ${need} 個（已選 <b id="askCnt">${st.main.length}</b> 個）<span class="mini"><button class="mini-btn" data-act="aclr">清除</button></span></div>
        <div class="numgrid">${Array.from({ length: g.range }, (_, i) => i + 1).map((n) => `<button class="nb ${st.main.includes(n) ? 'on' : ''}" data-act="an" data-v="${n}">${pad(n)}</button>`).join('')}</div>`;
      if (g.second) grid += `<div class="label">第二區：請點選 1 個</div><div class="numgrid">${Array.from({ length: 8 }, (_, i) => i + 1).map((n) => `<button class="nb gold ${st.second === n ? 'on' : ''}" data-act="as" data-v="${n}">${pad(n)}</button>`).join('')}</div>`;
    }
    const html = `<div class="card"><h2><span class="seal">問神</span>號碼問神　${g.name}${g.multi ? '・' + MULTI_NAME[gm.pick] : ''}</h2>
      ${ruleHTML(g.id)}${grid}
      <button class="big-btn" data-act="askgo">請財神評語</button>
      <div class="hint" style="margin-top:6px">有選「求財之人」會結合個人命理；沒有的話只依歷史紀錄評語。</div></div><div id="askOut"></div>`;
    const out = $('#fateOut'); out.innerHTML = html;
    setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
  function bindOut() {
    $('#fateOut').onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act; const g = G[S.fate.game]; if (!g) return;
      const st = askState(), gm = curGM(g), need = gm.pick;
      if (a === 'an') {
        const n = +t.dataset.v;
        if (st.main.includes(n)) st.main = st.main.filter((x) => x !== n);
        else { if (st.main.length >= need) return toast(`最多選 ${need} 個`); st.main.push(n); }
        t.classList.toggle('on', st.main.includes(n)); const cnt = $('#askCnt'); if (cnt) cnt.textContent = st.main.length;
      } else if (a === 'as') { st.second = +t.dataset.v; $$('[data-act=as]').forEach((b) => b.classList.toggle('on', b === t)); }
      else if (a === 'ad') { st.digits[+t.dataset.p] = +t.dataset.v; $$(`[data-act=ad][data-p="${t.dataset.p}"]`).forEach((b) => b.classList.toggle('on', b === t)); }
      else if (a === 'aclr') { st.main = []; $$('[data-act=an]').forEach((b) => b.classList.remove('on')); const cnt = $('#askCnt'); if (cnt) cnt.textContent = 0; }
      else if (a === 'askgo') return runAsk();
      else return;
      saveS();
    };
  }
  async function runAsk() {
    const f = S.fate, g = G[f.game], gm = curGM(g), st = askState();
    let main;
    if (g.digits) { main = st.digits.slice(0, g.digits); if (main.length < g.digits || main.some((x) => x === undefined || x === null)) return toast(`請每一位都選一個數字`); }
    else { if (st.main.length !== gm.pick) return toast(`請選滿 ${gm.pick} 個號碼`); if (g.second && !st.second) return toast('請選第二區號碼'); main = st.main.slice().sort((a, b) => a - b); }
    const me = people().find((x) => x.id === f.pid);
    const methods = selMethods(me);
    const hasFate = me && Object.values(methods).some(Boolean);
    let ctx = null; if (hasFate) ctx = await prepFate(me, methods);
    const list = await histList(f.game);
    const lines = []; let fateSum = 0, histSum = 0, nF = 0, nH = 0;
    const pctRank = (scObj, keys, n) => { const sorted = keys.slice().sort((a, b) => scObj[a] - scObj[b]); return Math.round((sorted.indexOf(n) / Math.max(1, keys.length - 1)) * 100); };
    const judge = (v) => (v >= 75 ? '<span class="good">大吉</span>' : v >= 50 ? '<span class="mid">吉</span>' : v >= 25 ? '<span class="mid">平</span>' : '<span class="bad">弱</span>');
    const items = g.digits ? main.map((d, p) => ({ n: d, p })) : main.map((n) => ({ n }));
    if (g.second) items.push({ n: st.second, second: true });
    items.forEach((it) => {
      const parts = []; let score = [];
      if (ctx) {
        const S1 = F.scoreNumbers(ctx.c, ctx.t, it.second ? { N: 8, methods } : g.digits ? { N: 10, zero: true, methods, pos: it.p } : { N: g.range, methods });
        const r = pctRank(S1.sc, S1.nums, it.n); fateSum += r; nF++; score.push(r);
        const why = Object.entries(S1.why[it.n]).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
        parts.push(`命理契合 ${r} 分${why.length ? '（' + why.join('、') + '）' : ''}`);
      }
      if (list.length) {
        const rows = it.second ? list.filter((r) => r.s).map((r) => [r.s]) : g.digits ? list.map((r) => [r.n[it.p]]) : list.map((r) => r.n);
        const A = HistoryAI.analyzePool(rows, it.second ? 8 : g.digits ? 9 : g.range, it.second || g.digits ? 1 : g.pick, g.digits && !it.second ? 0 : 1);
        const comb = {}; A.nums.forEach((n) => (comb[n] = A.zF[n] + 0.8 * A.zR[n] + 0.5 * A.zO[n]));
        const r = pctRank(comb, A.nums, it.n); histSum += r; nH++; score.push(r);
        parts.push(`歷史 ${A.W} 期開出 ${A.freq[it.n]} 次、遺漏 ${A.gap[it.n]} 期`);
      }
      const avg = score.length ? score.reduce((a, b) => a + b, 0) / score.length : 50;
      const label = it.second ? `第二區 ${pad(it.n)}` : g.digits ? `${posName(g.digits, it.p)} ${it.n}` : pad(it.n);
      lines.push(`<div><b>${label}</b>　${judge(avg)}　${parts.join('；')}</div>`);
    });
    const fScore = nF ? fateSum / nF : null, hScore = nH ? histSum / nH : null;
    let total = fScore !== null && hScore !== null ? fScore * 0.6 + hScore * 0.4 : (fScore !== null ? fScore : hScore !== null ? hScore : 50);
    let structNote = '';
    if (!g.digits && list.length && gm.pick === g.pick) {
      const rows = list.map((r) => r.n); const sums = rows.map((r) => r.reduce((a, b) => a + b, 0)).sort((a, b) => a - b);
      const lo = sums[Math.floor(sums.length * 0.25)], hi = sums[Math.floor(sums.length * 0.75)];
      const sum = main.reduce((a, b) => a + b, 0), odd = main.filter((n) => n % 2).length;
      const ok = sum >= lo && sum <= hi; if (ok) total += 5;
      structNote = `和值 ${sum}${ok ? '，落在歷史常見範圍 ' : '，不在歷史常見範圍 '}${lo}～${hi}；奇偶 ${odd}:${main.length - odd}。`;
    }
    total = Math.max(5, Math.min(99, Math.round(total)));
    const sign = total >= 85 ? ['上上籤', '號碼與你的氣場高度相合，財神點頭微笑，可以安心下注。'] : total >= 70 ? ['上籤', '多數號碼與命理、歷史走勢相合，整體不錯。'] : total >= 55 ? ['中籤', '有幾個號碼氣勢較弱，可參考「財神開示」的號碼替換一兩個。'] : ['下籤', '這組號碼與今日氣場不太相合，建議換掉評為「弱」的號碼。'];
    const od = HistoryAI.odds(g, g.digits || gm.pick);
    const disp = g.digits ? main.map((d) => ball(d, 'gold')).join('') : main.map((n) => ball(pad(n))).join('') + (g.second ? `<span class="plus">＋</span>${ball(pad(st.second), 'gold')}` : '');
    $('#askOut').innerHTML = `<div class="card report-head"><h2 style="justify-content:center"><span class="seal">財神評語</span></h2>
      <div class="balls" style="justify-content:center">${disp}</div>
      <div class="gauge">${gaugeSVG(total)}<div class="val"><b>${total}</b><span>財神契合度</span></div></div>
      <div class="sign">${sign[0]}</div><p>${sign[1]}</p>${structNote ? `<p class="hint">${structNote}</p>` : ''}
      <div class="odds">頭獎機率：<b>${od.text}</b><span class="hint">（${od.note}）</span></div>
      <div class="hint">每一組號碼的頭獎機率都一樣；契合度是命理與歷史的趣味評分，不會改變中獎機率。</div></div>
      <div class="card"><h2>逐號評語</h2><div class="why" style="font-size:15px;gap:6px">${lines.join('')}</div>
      ${!ctx ? '<div class="hint" style="margin-top:6px">沒有選擇求財之人或命理，本次只依歷史紀錄評語。</div>' : ''}</div>`;
    Art.rain(1500);
    setTimeout(() => $('#askOut').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  // ---- 刮刮樂 ----
  const SC_WORDS = { 木: '「綠」「春」「森林」「福樹」', 火: '「紅」「旺」「鴻運」「紅包」', 土: '「黃金」「元寶」「福」「滿」', 金: '「金」「銀」「財」「富貴」', 水: '「海」「藍」「龍」「聚寶」' };
  const SC_HOURS = { 木: '早上 3～7 點（寅、卯時），一般可選早上開店後', 火: '上午 9 點～下午 1 點（巳、午時）', 土: '上午 7～9 點、下午 1～3 點、晚上 7～9 點（辰、未、戌時）', 金: '下午 3～7 點（申、酉時）', 水: '晚上 9 點以後（亥時）' };
  async function runScratch() {
    const f = S.fate, me = people().find((x) => x.id === f.pid);
    if (!me) return openForm(null);
    const methods = selMethods(me);
    if (!Object.values(methods).some(Boolean)) return toast('請至少選一種命理');
    const { c, t, date } = await prepFate(me, methods);
    const max = f.scMax || 99;
    const nums = F.scratch(c, t, methods, max, f.sets, [me.id, t.y, t.m, t.dd, max, JSON.stringify(methods)].join('|'));
    const tl = F.todayLuck(c, t);
    const w = String(max).length;
    const suggest = tl.score >= 85 ? [500, 1000, 2000] : tl.score >= 70 ? [200, 300, 500] : tl.score >= 55 ? [100, 200] : [100];
    const face = f.face || 0;
    const faceNote = !face ? '' : suggest.includes(face) ? `你想買的 <b>${face} 元</b> 正好符合今日財氣，可以安心選購。` : face > Math.max(...suggest) ? `你想買的 <b>${face} 元</b> 高於今日建議，財神提醒：量力而為，可改買 ${suggest.join('、')} 元的款式。` : `你想買的 <b>${face} 元</b> 比今日財氣保守，也很好，小額試手氣。`;
    const dir = methods.qimen && t.qimen && t.qimen.sheng ? `${t.qimen.sheng.dir}（今日奇門生門方）` : DIR[c.yong];
    let h = `<div class="card report-head"><h2 style="justify-content:center"><span class="seal">刮刮樂開示</span></h2>
      <div class="who">${esc(me.surname + me.given)}　刮刮樂</div><div class="hint">推算日 ${fmtDate(date)}　${t.dayGZ}日</div>
      <div class="gauge">${gaugeSVG(tl.score)}<div class="val"><b>${tl.score}</b><span>財運指數</span></div></div><div class="stars">${stars(tl.score)}</div></div>
      <div class="card"><h2><span class="seal">票號</span>今日幸運票號（0 ～ ${max}）</h2>
      ${nums.map((x, i) => `<div class="set ${i === 0 ? 'top' : ''}"><div class="set-title"><span>${i + 1}. 第 ${String(x.n).padStart(w, '0')} 號</span>${i === 0 ? '<span class="tag">最旺</span>' : ''}</div>
        <div class="balls"><span class="ball gold big">${String(x.n).padStart(w, '0')}</span></div><div class="why"><div>${x.why.length ? x.why.join('、') : '綜合氣數'}</div></div></div>`).join('')}
      <div class="hint">挑選時看刮刮樂上的票號，選末幾碼符合幸運號碼的那一張。</div></div>
      <div class="card"><h2><span class="seal">選款</span>刮刮樂選購建議</h2><dl class="kv">
        <dt>建議面額</dt><dd>${suggest.map((x) => x + ' 元').join('、')}${faceNote ? '<br>' + faceNote : ''}</dd>
        <dt>票面顏色</dt><dd>以${COLOR[c.yong]}為主的款式（用神 ${c.yong}）</dd>
        <dt>名稱吉字</dt><dd>款式名稱有 ${SC_WORDS[c.yong]} 等字更好</dd>
        <dt>購買方位</dt><dd>住處${dir}的彩券行</dd>
        <dt>購買時段</dt><dd>${SC_HOURS[c.yong]}</dd></dl>
        <div class="hint" style="margin-top:6px">刮刮樂款式常常更換，請依彩券行現有的款式，挑符合面額與顏色的即可。</div></div>`;
    h += `<div class="card"><h2><span class="seal">命盤</span>命盤詳解</h2>${detailSecs(c, t, { range: 49 }, methods)}</div>
      <div class="hint" style="text-align:center;margin-bottom:12px">以上為命理趣味參考，刮刮樂中獎完全隨機，購買請量力而為。</div>`;
    showOut(h);
  }

  // ===== 報告 =====
  const DIR = { 木: '東方', 火: '南方', 土: '中央、東北、西南', 金: '西方', 水: '北方' };
  const COLOR = { 木: '綠色、青色', 火: '紅色、紫色', 土: '黃色、咖啡色', 金: '白色、金色', 水: '黑色、藍色' };
  const HAI = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  const stars = (s) => '★'.repeat(Math.round(s / 20)) + '☆'.repeat(5 - Math.round(s / 20));
  const tailOf = (e) => ({ 水: '1、6', 火: '2、7', 木: '3、8', 金: '4、9', 土: '5、0' })[e];

  function gaugeSVG(v) {
    const r = 70, C = 2 * Math.PI * r, L = C * 0.75;
    return `<svg viewBox="0 0 170 170"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#b37800"/><stop offset=".6" stop-color="#f6c744"/><stop offset="1" stop-color="#fff6c2"/></linearGradient></defs>
      <circle cx="85" cy="85" r="${r}" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="14" stroke-dasharray="${L} ${C}" transform="rotate(135 85 85)" stroke-linecap="round"/>
      <circle cx="85" cy="85" r="${r}" fill="none" stroke="url(#gg)" stroke-width="14" stroke-dasharray="${(L * v) / 100} ${C}" transform="rotate(135 85 85)" stroke-linecap="round"/></svg>`;
  }

  function reasonsHTML(set, zero, g) {
    const lines = [];
    Object.entries(set.reasons).forEach(([k, rs]) => {
      let label;
      if (k.includes(':')) { const [pos, d] = k.split(':'); label = `${posName(g.digits, +pos)} ${d}`; }
      else if (k.startsWith('二')) label = `第二區 ${pad(k.slice(1))}`;
      else label = pad(k);
      lines.push(`<div><b>${label}</b>：${rs.length ? rs.join('、') : '綜合氣數'}</div>`);
    });
    return `<div class="why">${lines.join('')}</div>`;
  }

  function reportHTML(me, c, t, g, gm, methods, sets, H, date) {
    const tl = F.todayLuck(c, t);
    const zero = !!g.digits;
    const used = Object.keys(methods).filter((k) => methods[k]).map((k) => F.METHOD_LABEL[k]);
    const name = me.surname + me.given;
    let h = `<div class="card report-head"><h2 style="justify-content:center"><span class="seal">財神開示</span></h2>
      <div class="who">${esc(name)}　${g.name}${g.multi ? '・' + MULTI_NAME[gm.pick] : ''}${!g.multi && !g.digits && gm.pick > g.pick ? '・每組 ' + gm.pick + ' 個（包牌）' : ''}</div>
      <div class="hint">推算日 ${fmtDate(date)}　${t.yearGZ}年 ${t.monthGZ}月 ${t.dayGZ}日　農曆${t.lunarMonthCn}月${t.lunarDayCn}</div>
      <div class="gauge">${gaugeSVG(tl.score)}<div class="val"><b>${tl.score}</b><span>財運指數</span></div></div>
      <div class="stars">${stars(tl.score)}</div>
      <div class="hint" style="margin-top:6px">命理：${used.join('、')}</div></div>`;

    h += `<div class="card"><h2><span class="seal">命理</span>命理建議號碼</h2>${sets.map((s, i) => {
      let b = zero ? s.main.map((n) => ball(n, 'gold')).join('') : s.main.map((n) => ball(pad(n))).join('');
      if (s.second) b += `<span class="plus">＋</span>${s.second.map((n) => ball(pad(n), 'gold')).join('')}`;
      return `<div class="set ${i === 0 ? 'top' : ''}"><div class="set-title"><span>${i + 1}. ${s.title}</span>${i === 0 ? '<span class="tag">最旺</span>' : ''}</div>
        <div class="balls">${b}</div>${reasonsHTML(s, zero, g)}</div>`;
    }).join('')}<div class="hint">第 1 組是所有勾選命理合併計算的結果；其後各組分別以單一命理為主。同一天、同一人、同樣的勾選，算出的號碼相同。</div>
      <div class="odds">每一組的頭獎機率：<b>${HistoryAI.odds(g, gm.pick || g.digits).text}</b></div></div>`;

    h += historyCardHTML(H, g, gm, false);
    h += `<div class="card"><h2><span class="seal">總論</span>重點命盤與今日建議</h2><div class="advice">${advice(me, c, t, tl, methods)}</div></div>`;
    h += `<div class="card"><h2><span class="seal">命盤</span>命盤詳解</h2>${detailSecs(c, t, g, methods)}</div>
      <div class="hint" style="text-align:center;margin-bottom:12px">以上為命理趣味參考，開獎結果完全隨機，購買彩券請量力而為。</div>`;
    return h;
  }

  function detailSecs(c, t, g, methods) {
    const tl = F.todayLuck(c, t);
    let h = '';
    if (methods.bazi) h += secBazi(c);
    if (methods.wuxing) h += secWuxing(c);
    if (methods.zodiac) h += secZodiac(c, t, g);
    if (methods.ziwei) h += secZiwei(c);
    if (methods.yijing) h += secYijing(c, t);
    if (methods.name) h += secName(c);
    if (methods.qimen) h += secQimen(c, t);
    if (methods.today) h += `<details class="sec" open><summary>今日流日</summary><div class="kv" style="margin-top:6px"><dt>流年</dt><dd>${t.yearGZ}年</dd><dt>流月</dt><dd>${t.monthGZ}月</dd><dt>流日</dt><dd>${t.dayGZ}日</dd></div>${tl.notes.map((n) => `<p>${n}</p>`).join('')}</details>`;
    return h;
  }

  function advice(me, c, t, tl, m) {
    const a = [];
    const name = esc(me.surname + me.given);
    if (m.bazi || m.wuxing) a.push(`${name}的日主為「<b>${c.dayGan}${c.me}</b>」，命局<b>${c.strength}</b>，用神為「<b>${c.yong}</b>」${c.xi.length ? '、喜神為「' + c.xi.join('、') + '」' : ''}。${F.WX_TRAIT[c.me]}`);
    if (m.zodiac) a.push(`生肖屬<b>${c.zodiac.name}</b>，今年的生肖號碼是 ${F.zodiacNums(c.zodiac.zi, t.ygzZhi, 49).map(pad).join('、')}。`);
    if (m.ziwei && c.ziwei && c.ziwei.ming) a.push(`紫微命宮主星為「<b>${c.ziwei.ming.map((s) => s.name).join('、') || '無'}</b>」，財帛宮為「<b>${c.ziwei.cai.map((s) => s.name).join('、') || '無主星'}</b>」。`);
    if (m.yijing) a.push(`本命卦為「<b>${c.yijing.full}</b>」：${c.yijing.mean}`);
    if (m.name && c.name && c.name.grids) { const z = c.name.grids[4]; a.push(`姓名總格 <b>${z.v}</b> 畫屬「${z.luck}」${z.cai ? '，而且是財富數' : ''}，三才配置${c.name.sancai.ok ? '相生順暢' : '稍有相剋，選號宜補人格五行'}。`); }
    if (m.qimen && t.qimen && t.qimen.sheng) a.push(`奇門遁甲：${t.qimen.yy}遁${t.qimen.ju}局，求財看<b>生門</b>，今日生門落<b>${t.qimen.sheng.gua}宮（${t.qimen.sheng.dir}方）</b>，${t.qimen.score >= 2 ? '有吉神相助，財氣旺。' : '宜穩中求財。'}`);
    a.push(`今日財運指數 <b>${tl.score}</b> 分（${tl.score >= 85 ? '大旺，正是出手好時機' : tl.score >= 70 ? '旺，可適量投注' : tl.score >= 55 ? '平穩，小額試手氣' : '偏弱，娛樂為主'}）。`);
    const dir = m.qimen && t.qimen && t.qimen.sheng ? t.qimen.sheng.dir + '方' : DIR[c.yong];
    if (m.bazi || m.wuxing || m.qimen) a.push(`建議到住處<b>${dir}</b>的彩券行購買，身上帶點<b>${COLOR[c.yong]}</b>的物品；號碼可多留意尾數 <b>${tailOf(c.yong)}</b>。`);
    return a.join('<br>');
  }

  function qmGrid(q, title) {
    return `<div class="hint" style="margin-top:6px">${title}</div>
      <div class="qm-grid">${q.cells.map((x) => x.gua === '中' ? `<div class="qm mid"><b>中宮</b><div>${x.di || ''}</div><div class="hint">${q.yy}遁${q.ju}局</div></div>`
        : `<div class="qm ${x.door === '生門' ? 'sheng' : ''}"><div class="qm-top"><span>${x.god}</span><span>${x.gua}${x.num}</span></div>
          <div class="qm-star">${x.star}</div><div class="qm-door ${F.GOOD_DOOR.includes(x.door) ? 'good' : ''}">${x.door}</div>
          <div class="qm-gan">${x.tian}<small>／${x.di}</small></div><div class="qm-dir">${x.dir}</div></div>`).join('')}</div>`;
  }
  function secQimen(c, t) {
    const q = t.qimen;
    if (!q) return `<details class="sec"><summary>奇門遁甲</summary><p class="hint">奇門盤無法產生，請稍後再試。</p></details>`;
    let h = `<details class="sec" open><summary>奇門遁甲</summary>
      <dl class="kv" style="margin-top:6px"><dt>盤局</dt><dd>${q.jq}${q.yuan}・${q.yy}遁${q.ju}局（拆補法）</dd><dt>時辰</dt><dd>${q.day}日 ${q.time}時（${t.qimenHour}:00 起盤）</dd>
      <dt>值符／值使</dt><dd>${q.zhifu}落${q.zfGong}宮／${q.zhishi}落${q.zsGong}宮</dd>
      <dt>生門（財）</dt><dd class="good">${q.sheng ? `${q.sheng.gua}宮・${q.sheng.dir}方・${q.sheng.star}・${q.sheng.god}` : '—'}</dd>
      <dt>戊（財星）</dt><dd>${q.wu ? `${q.wu.gua}宮・${q.wu.dir}方` : '—'}</dd></dl>
      ${qmGrid(q, '推算日奇門盤（金框為生門）')}`;
    if (c.qimen) h += qmGrid(c.qimen, '本命奇門盤（出生時辰）');
    else h += `<div class="hint">未填出生時間，只排推算日奇門盤。</div>`;
    return h + `<div class="hint">每宮由上而下：八神・卦位、九星、八門、天盤干／地盤干、方位。</div></details>`;
  }

  function secBazi(c) {
    const P = c.pillars;
    const cols = ['年柱', '月柱', '日柱', '時柱'];
    const cell = (i, fn) => (P[i] ? fn(P[i]) : '—');
    return `<details class="sec" open><summary>八字四柱</summary>
      <div class="pillars">
        <div class="hd"></div>${cols.map((x) => `<div class="hd">${x}</div>`).join('')}
        <div class="hd">十神</div>${cols.map((_, i) => `<div>${cell(i, (p) => p.god)}</div>`).join('')}
        <div class="hd">天干</div>${cols.map((_, i) => `<div class="gz" style="color:${P[i] ? F.WX_COLOR[P[i].ganWx] : ''}">${cell(i, (p) => p.gan)}</div>`).join('')}
        <div class="hd">地支</div>${cols.map((_, i) => `<div class="gz" style="color:${P[i] ? F.WX_COLOR[P[i].zhiWx] : ''}">${cell(i, (p) => p.zhi)}</div>`).join('')}
        <div class="hd">藏干</div>${cols.map((_, i) => `<div>${cell(i, (p) => p.hide)}</div>`).join('')}
      </div>
      ${c.hasTime ? '' : '<div class="hint">未填出生時間，時柱從缺。</div>'}
      <p>日主「${c.dayGan}」屬${c.me}。${F.WX_TRAIT[c.me]}</p></details>`;
  }
  function secWuxing(c) {
    return `<details class="sec" open><summary>五行強弱與喜用神</summary>
      <div class="wxbars">${F.WX.map((e) => `<div class="wxbar"><b style="color:${F.WX_COLOR[e]}">${e}</b><div class="bar"><i style="width:${c.pct[e]}%;--c:${F.WX_COLOR[e]}"></i></div><span>${c.pct[e]}%</span></div>`).join('')}</div>
      <dl class="kv"><dt>身強身弱</dt><dd>${c.strength}（同類助力 ${Math.round(c.ratio * 100)}%）</dd>
        <dt>用神</dt><dd class="good">${c.yong}　幸運尾數 ${tailOf(c.yong)}</dd>
        <dt>喜神</dt><dd class="good">${c.xi.join('、') || '—'}</dd>
        <dt>忌神</dt><dd class="bad">${c.ji.join('、') || '—'}</dd>
        <dt>五行缺</dt><dd>${c.missing.length ? c.missing.join('、') : '五行俱全'}</dd>
        <dt>財星</dt><dd>${F.KE[c.me]}（日主所剋者為財）</dd>
        <dt>幸運方位</dt><dd>${DIR[c.yong]}</dd><dt>幸運顏色</dt><dd>${COLOR[c.yong]}</dd></dl></details>`;
  }
  function secZodiac(c, t, g) {
    const mz = F.ZHI[c.zodiac.zi], yz = F.ZHI[t.ygzZhi];
    let ts = '與今年太歲相安';
    if (mz === yz) ts = '本命年（值太歲），宜穩中求財';
    else if ((c.zodiac.zi + 6) % 12 === t.ygzZhi) ts = '沖太歲，宜小額娛樂';
    else if (HAI[mz] === yz) ts = '害太歲，宜謹慎';
    else if (F.LIUHE[mz] === yz) ts = '與太歲六合，貴人相助';
    else if ((F.SANHE.find((x) => x.includes(mz)) || '').includes(yz)) ts = '與太歲三合，運勢順遂';
    const N = g.digits ? 49 : g.range;
    const lh = F.ZHI.indexOf(F.LIUHE[mz]);
    const sh = (F.SANHE.find((x) => x.includes(mz)) || '').replace(mz, '').split('').map((z) => F.ZHI.indexOf(z));
    return `<details class="sec" open><summary>生肖</summary><dl class="kv" style="margin-top:6px">
      <dt>生肖</dt><dd>${c.zodiac.name}（${mz}）</dd><dt>今年太歲</dt><dd>${F.SX[t.ygzZhi]}年，${ts}</dd>
      <dt>本命號碼</dt><dd>${F.zodiacNums(c.zodiac.zi, t.ygzZhi, N).map(pad).join('、')}</dd>
      <dt>六合貴人</dt><dd>${F.SX[lh]}：${F.zodiacNums(lh, t.ygzZhi, N).map(pad).join('、')}</dd>
      <dt>三合貴人</dt><dd>${sh.map((z) => F.SX[z] + '：' + F.zodiacNums(z, t.ygzZhi, N).map(pad).join('、')).join('<br>')}</dd></dl>
      <div class="hint">生肖號碼依當年生肖排序：今年生肖為 01、13、25、37、49，依序往前一肖遞增。</div></details>`;
  }
  function secZiwei(c) {
    const z = c.ziwei;
    if (!z) return `<details class="sec"><summary>紫微主星</summary><p class="hint">需要出生時間才能排紫微斗數。</p></details>`;
    if (z.error) return `<details class="sec"><summary>紫微主星</summary><p class="hint">排盤失敗，請確認生日是否正確。</p></details>`;
    const st = (arr) => arr.length ? arr.map((s) => `${s.name}${s.b ? '（' + s.b + '）' : ''}${s.m ? '化' + s.m : ''}`).join('、') : '無主星';
    return `<details class="sec" open><summary>紫微主星</summary><dl class="kv" style="margin-top:6px">
      <dt>命宮</dt><dd>${st(z.ming)}${z.borrowed ? '（命無正曜，借遷移宮）' : ''}　位於${z.mingZhi}宮</dd>
      <dt>財帛宮</dt><dd>${st(z.cai)}</dd><dt>福德宮</dt><dd>${st(z.fu)}</dd>
      <dt>五行局</dt><dd>${z.ju}</dd><dt>命主／身主</dt><dd>${z.soul}／${z.body}</dd>
      ${z.lu ? `<dt>化祿</dt><dd>${z.lu.star}化祿在${z.lu.palace}宮</dd>` : ''}</dl>
      ${[...z.ming, ...z.cai].map((s) => F.STAR_MEAN[s.name] ? `<p><b>${s.name}</b>：${F.STAR_MEAN[s.name]}</p>` : '').join('')}</details>`;
  }
  function secYijing(c, t) {
    const y = c.yijing;
    // 今日卦：以推算日農曆年月日 ＋ 本人時辰起卦
    const ly = F.ZHI.indexOf(t.lunar.getYearZhi()) + 1;
    const su = ly + t.lunarM + t.lunarD;
    const hz = c.hasTime ? Math.floor(((+c.p.time.split(':')[0] + 1) % 24) / 2) + 1 : 1;
    const up = su % 8 || 8, lo = (su + hz) % 8 || 8, mv = (su + hz) % 6 || 6;
    const td = F.hexagram(up, lo);
    const box = (h, mvv, title) => `<div class="hexbox"><div class="hexsym">${F.TRI_SYM[h.upper]}<br>${F.TRI_SYM[h.lower]}</div>
      <div><div class="hint">${title}</div><b style="font-size:20px;font-family:var(--serif)">${h.full}</b>　第 ${h.num} 卦　動爻第 ${mvv} 爻
      <div>${h.mean}</div><div class="${h.luck === 3 ? 'good' : h.luck === 1 ? 'bad' : 'mid'}">${['', '宜守', '平', '大吉'][h.luck]}</div></div></div>`;
    return `<details class="sec" open><summary>易經本命卦</summary>
      ${box(y, y.moving, '本命卦（出生年月日時起卦）')}
      <div style="height:10px"></div>${box(td, mv, '今日財運卦（推算日起卦）')}
      ${y.timeGuess ? '<div class="hint">未填出生時間，以子時起卦。</div>' : ''}</details>`;
  }
  function secName(c) {
    const n = c.name;
    if (!n) return '';
    if (n.missing) return `<details class="sec" open><summary>姓名學</summary><p class="hint">有字查不到筆畫（${n.chars.filter((x) => !x.s).map((x) => x.ch).join('')}），請到「家人命盤」修改資料並手動填入筆畫。</p></details>`;
    const cls = (l) => (l === '大吉' ? 'good' : l === '凶' ? 'bad' : 'mid');
    return `<details class="sec" open><summary>姓名學</summary>
      <div class="stroke-box" style="margin:8px 0">${n.chars.map((x) => `<label><b>${esc(x.ch)}</b>${x.s} 畫${x.wx ? '・' + x.wx : ''}</label>`).join('')}</div>
      <div class="grids5">${n.grids.map((g) => `<div>${g.k}<b>${g.v}</b><span class="${cls(g.luck)}">${g.luck}</span><br>${g.wx}${g.cai ? '・財' : ''}</div>`).join('')}</div>
      <p>三才配置：天${n.sancai.tian}・人${n.sancai.ren}・地${n.sancai.di}　<span class="${n.sancai.ok ? 'good' : 'mid'}">${n.sancai.ok ? '相生順暢，吉' : '略有相剋'}</span></p>
      <div class="hint">筆畫採康熙字典筆畫；數字字依字義計算（如「三」算 3 畫）。</div></details>`;
  }
  // ===== 啟動 =====
  D.detect().then(() => { $('#demoBanner').hidden = D.getMode() !== 'demo'; autoUpdate(); });
  // 自動偵測新開獎：打開時、回到畫面時、每 10 分鐘檢查一次
  let autoBusy = false;
  async function autoUpdate() {
    if (autoBusy) return; autoBusy = true;
    try {
      const news = await D.autoCheck();
      if (news.length) {
        toast('新開獎已更新：' + news.map((x) => G[x.game].name + ' 第' + x.rec.p + '期').join('、'));
        markDirty('stats', 'records');
        if (S.tab === 'records' || S.tab === 'stats') { dirty[S.tab] = false; render(S.tab); }
      }
    } catch (e) {} finally { autoBusy = false; }
  }
  setInterval(autoUpdate, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') autoUpdate(); });
  // 安裝成手機 App（加入主畫面後可離線開啟外框）
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic/.test(location.hostname)) {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
  }
  setTab(S.tab || 'fate', true);
  setTimeout(() => Art.rain(1600), 300);
})();
