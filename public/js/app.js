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
    fate: { pid: null, game: 'super', multi: 3, dateMode: 'today', methods: { bazi: true, wuxing: true, zodiac: true, ziwei: true, yijing: true, name: true, today: true, hot: true, cold: false }, win: 100, sets: 5 },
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
  function setTab(tab, first) {
    S.tab = tab; saveS();
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.page').forEach((p) => p.classList.toggle('on', p.id === 'page-' + tab));
    render(tab);
    if (!first && innerWidth < 900) window.scrollTo({ top: $('#main').offsetTop - 10, behavior: 'smooth' });
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); });
  function render(tab) { ({ fate: renderFate, stats: renderStats, records: renderRecords, people: renderPeople })[tab](); }

  // ===== 載入資料（含進度）=====
  async function ready(gameId, box) {
    const src = G[gameId].src;
    box.innerHTML = `<div class="card loading">財神正在搬運 ${G[gameId].name} 近十年開獎資料…<div class="progress"><i id="prog"></i></div><div class="hint" id="progTxt"></div></div>`;
    const o = await D.ensure(src, (a, b) => {
      const p = $('#prog', box), tx = $('#progTxt', box);
      if (p) p.style.width = Math.round((a / b) * 100) + '%';
      if (tx) tx.textContent = `已完成 ${a} / ${b} 個月`;
    });
    $('#demoBanner').hidden = D.getMode() !== 'demo';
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
        toast(st.fails ? `有 ${st.fails} 個月份暫時抓不到，可稍後再試` : '已補齊到最新一期');
        renderRecords();
      }
      else if (a === 'rimg') openImport('image', g.src);
      else if (a === 'rtext') openImport('text', g.src);
      else if (a === 'rmanual') openImport('manual', g.src);
      else if (a === 'rdel') { D.delManual(g.src, t.dataset.v); toast('已刪除手動資料'); renderRecords(); }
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
      : `${g.name}：最新一期 <b>${st.latest ? '第 ' + esc(st.latest.p) + ' 期（' + st.latest.d.replace(/-/g, '/') + '）' : '無'}</b>　共 ${st.count} 期${st.manual ? '（含手動 ' + st.manual + ' 期）' : ''}<br>上次向官網更新：${t ? fmtDate(t) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : '尚未更新'}${st.fails ? `　<span class="bad">有 ${st.fails} 個月份抓取失敗</span>` : ''}`;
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
      $('#modal').hidden = true; toast(`已匯入 ${recs.length} 期`); render(S.tab);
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
      $('#dYes').onclick = () => { savePeople(people().filter((x) => x.id !== p.id)); if (S.fate.pid === p.id) S.fate.pid = null; saveS(); close(); render(S.tab); toast('已刪除'); };
    };
    $('#fSave').onclick = () => {
      const np = collect();
      if (!np.surname || !np.given) return toast('請輸入姓和名');
      try { F.chart(np); } catch (e) { return toast('日期不正確'); }
      const list = people(); const i = list.findIndex((x) => x.id === np.id);
      if (i >= 0) list[i] = np; else list.push(np);
      savePeople(list); S.fate.pid = np.id; saveS(); close(); render(S.tab); toast('已儲存 ' + np.surname + np.given);
      after && after();
    };
  }

  // =================================================================
  // 財神選號
  // =================================================================
  const FATE_M = [['bazi', '八字四柱'], ['wuxing', '五行喜用神'], ['zodiac', '生肖'], ['ziwei', '紫微主星'], ['yijing', '易經本命卦'], ['name', '姓名學']];
  const CALC_M = [['today', '今日流日'], ['hot', '歷史熱門'], ['cold', '歷史冷門']];

  function pickOf(g) { const c = (S.fate.counts || {})[g.id]; return c && c >= g.pick ? c : g.pick; }
  function countOpts(g) { const o = []; for (let n = g.pick; n <= g.pick + 6; n++) o.push({ v: n, t: n === g.pick ? n + ' 個（標準）' : n + ' 個' }); return o; }
  function renderFate() {
    const P = $('#page-fate'), f = S.fate, list = people();
    if (!list.find((x) => x.id === f.pid)) f.pid = list.length ? list[0].id : null;
    const g = G[f.game];
    const me = list.find((x) => x.id === f.pid);
    const nd = D.nextDraw(f.game);
    P.innerHTML = `
    <div class="card"><h2><span class="seal">一</span>求財之人</h2>
      ${list.length ? `<div class="chips">${list.map((p) => `<span class="chip ${p.id === f.pid ? 'on' : ''}" data-act="fpid" data-v="${p.id}">${esc(p.surname + p.given)}</span>`).join('')}<span class="chip" data-act="fadd">＋ 新增</span></div>`
        : `<div class="empty">先輸入你的姓名與生辰，財神才知道要保佑誰！<br><button class="btn gold" data-act="fadd" style="margin-top:10px">＋ 輸入姓名生辰</button></div>`}
    </div>
    <div class="card"><h2><span class="seal">二</span>彩券與推算日</h2>
      ${chipRow(D.ORDER.map((id) => ({ v: id, t: G[id].name })), (v) => v === f.game, 'fgame')}
      ${ruleHTML(f.game)}
      ${!g.multi && !g.digits ? `<div class="label">每組選幾個號碼${g.second ? '（第一區）' : ''}</div>${chipRow(countOpts(g), (v) => +v === pickOf(g), 'fcount', 'sm')}<div class="hint">${g.pick} 個是標準玩法；選更多個是「包牌」，下注金額會增加。${g.second ? '第二區固定選 1 個。' : ''}</div>` : ''}
      ${g.multi ? `<div class="label">玩法</div>${chipRow(g.multi.map((m) => ({ v: m, t: MULTI_NAME[m] + '（選 ' + m + ' 個號碼）' })), (v) => +v === f.multi, 'fmulti')}` : ''}
      <div class="label">推算日期</div>
      ${chipRow([{ v: 'today', t: '今天 ' + fmtDate(new Date()) }, { v: 'next', t: '下次開獎日 ' + fmtDate(nd) }], (v) => v === f.dateMode, 'fdate')}
    </div>
    <div class="card"><h2><span class="seal">三</span>選擇推算方式</h2>
      <div class="label">命理<span class="mini"><button class="mini-btn" data-act="fmall">全選</button><button class="mini-btn" data-act="fmnone">清除</button></span></div>
      <div class="chips">${FATE_M.map(([k, t]) => {
        const dis = me && k === 'ziwei' && !me.time;
        return `<span class="chip ${f.methods[k] && !dis ? 'on' : ''}" data-act="fm" data-v="${k}" ${dis ? 'style="opacity:.45" title="需要出生時間"' : ''}>${t}${dis ? '（需出生時間）' : ''}</span>`;
      }).join('')}</div>
      <div class="label">當日與歷史</div>
      <div class="chips">${CALC_M.map(([k, t]) => `<span class="chip ${f.methods[k] ? 'on' : ''}" data-act="fm" data-v="${k}">${t}</span>`).join('')}</div>
      ${f.methods.hot || f.methods.cold ? `<div class="label">歷史資料範圍</div>${chipRow([{ v: 50, t: '最近50期' }, { v: 100, t: '最近100期' }, { v: 300, t: '最近300期' }, { v: 0, t: '近十年全部' }], (v) => +v === f.win, 'fwin', 'sm')}` : ''}
      <div class="label">產生幾組號碼</div>
      ${chipRow([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ v: n, t: n })), (v) => +v === f.sets, 'fsets', 'num')}
      <button class="big-btn" id="goBtn">財神開示</button>
    </div>
    <div id="report"></div>`;
    P.onclick = (e) => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act, v = t.dataset.v;
      if (a === 'fpid') f.pid = v;
      else if (a === 'fadd') return openForm(null);
      else if (a === 'fgame') f.game = v;
      else if (a === 'fmulti') f.multi = +v;
      else if (a === 'fcount') { f.counts = f.counts || {}; f.counts[f.game] = +v; }
      else if (a === 'fdate') f.dateMode = v;
      else if (a === 'fm') f.methods[v] = !f.methods[v];
      else if (a === 'fmall') FATE_M.forEach(([k]) => (f.methods[k] = true));
      else if (a === 'fmnone') FATE_M.forEach(([k]) => (f.methods[k] = false));
      else if (a === 'fwin') f.win = +v;
      else if (a === 'fsets') f.sets = +v;
      else return;
      saveS(); renderFate();
    };
    $('#goBtn', P).onclick = runFate;
  }

  async function runFate() {
    const f = S.fate, me = people().find((x) => x.id === f.pid);
    if (!me) return openForm(null);
    const methods = Object.assign({}, f.methods);
    if (!me.time) methods.ziwei = false;
    if (!Object.values(methods).some(Boolean)) return toast('請至少選一種推算方式');
    const out = $('#report');
    const g = G[f.game];
    let hist = null, histNote = '';
    if (methods.hot || methods.cold) {
      await ready(f.game, out);
      let list = D.draws(f.game);
      if (f.win) list = list.slice(0, f.win);
      const s = D.stats(f.game, list, {});
      hist = g.digits ? { pos: s.pos, main: s.main } : { main: s.main, second: s.second };
      histNote = list.length ? `${list[list.length - 1].d.replace(/-/g, '/')} ～ ${list[0].d.replace(/-/g, '/')}，共 ${list.length} 期` : '';
      hist.list = list;
    }
    const date = f.dateMode === 'next' ? D.nextDraw(f.game) : new Date();
    const c = F.chart(me);
    const t = F.dayInfo(date);
    const gm = g.digits ? { digits: g.digits } : { range: g.range, pick: g.multi ? f.multi : pickOf(g), second: g.second };
    const seed = [me.id, me.date, me.time, t.y, t.m, t.dd, f.game, gm.pick, JSON.stringify(methods)].join('|');
    const sets = F.recommend(c, t, gm, methods, hist, f.sets, seed);
    out.innerHTML = reportHTML(me, c, t, g, gm, methods, sets, hist, histNote, date);
    Art.rain(2200);
    setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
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

  function reportHTML(me, c, t, g, gm, methods, sets, hist, histNote, date) {
    const tl = F.todayLuck(c, t);
    const zero = !!g.digits;
    const used = Object.keys(methods).filter((k) => methods[k]).map((k) => F.METHOD_LABEL[k]);
    const name = me.surname + me.given;
    let h = `<div class="card report-head"><h2 style="justify-content:center"><span class="seal">財神開示</span></h2>
      <div class="who">${esc(name)}　${g.name}${g.multi ? '・' + MULTI_NAME[gm.pick] : ''}${!g.multi && !g.digits && gm.pick > g.pick ? '・每組 ' + gm.pick + ' 個（包牌）' : ''}</div>
      <div class="hint">推算日 ${fmtDate(date)}　${t.yearGZ}年 ${t.monthGZ}月 ${t.dayGZ}日　農曆${t.lunarMonthCn}月${t.lunarDayCn}</div>
      <div class="gauge">${gaugeSVG(tl.score)}<div class="val"><b>${tl.score}</b><span>財運指數</span></div></div>
      <div class="stars">${stars(tl.score)}</div>
      <div class="hint" style="margin-top:6px">結合：${used.join('、')}</div></div>`;

    // 建議號碼
    h += `<div class="card"><h2><span class="seal">號碼</span>建議購買號碼</h2>${sets.map((s, i) => {
      let b = zero ? s.main.map((n) => ball(n, 'gold')).join('') : s.main.map((n) => ball(pad(n))).join('');
      if (s.second) b += `<span class="plus">＋</span>${s.second.map((n) => ball(pad(n), 'gold')).join('')}`;
      return `<div class="set ${i === 0 ? 'top' : ''}"><div class="set-title"><span>${i + 1}. ${s.title}</span>${i === 0 ? '<span class="tag">最旺</span>' : ''}</div>
        <div class="balls">${b}</div>${reasonsHTML(s, zero, g)}</div>`;
    }).join('')}<div class="hint">同一天、同一人、同樣的勾選，算出的號碼會相同；隔天會依新的流日重新推算。</div></div>`;

    // 綜合建議
    h += `<div class="card"><h2><span class="seal">總論</span>重點命盤與今日建議</h2><div class="advice">${advice(me, c, t, tl, methods)}</div></div>`;

    // 各項命理
    h += `<div class="card"><h2><span class="seal">命盤</span>命盤詳解</h2>`;
    if (methods.bazi) h += secBazi(c);
    if (methods.wuxing) h += secWuxing(c);
    if (methods.zodiac) h += secZodiac(c, t, g);
    if (methods.ziwei) h += secZiwei(c);
    if (methods.yijing) h += secYijing(c, t);
    if (methods.name) h += secName(c);
    if (methods.today) h += `<details class="sec" open><summary>今日流日</summary><div class="kv" style="margin-top:6px"><dt>流年</dt><dd>${t.yearGZ}年</dd><dt>流月</dt><dd>${t.monthGZ}月</dd><dt>流日</dt><dd>${t.dayGZ}日（${F.GAN.indexOf(t.dayGZ[0]) >= 0 ? '天干屬' + ({ 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' })[t.dayGZ[0]] : ''}）</dd></div>${tl.notes.map((n) => `<p>${n}</p>`).join('')}</details>`;
    if ((methods.hot || methods.cold) && hist) h += secHist(g, hist, histNote, methods);
    if (!methods.bazi && !methods.wuxing && !methods.zodiac && !methods.ziwei && !methods.yijing && !methods.name && !methods.today) h += `<div class="hint">這次只用歷史資料推算，沒有勾選命理項目。</div>`;
    h += `</div><div class="hint" style="text-align:center;margin-bottom:12px">以上為命理趣味參考，開獎結果完全隨機，購買彩券請量力而為。</div>`;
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
    a.push(`今日財運指數 <b>${tl.score}</b> 分（${tl.score >= 85 ? '大旺，正是出手好時機' : tl.score >= 70 ? '旺，可適量投注' : tl.score >= 55 ? '平穩，小額試手氣' : '偏弱，娛樂為主'}）。`);
    if (m.bazi || m.wuxing) a.push(`建議到住處<b>${DIR[c.yong]}</b>的彩券行購買，身上帶點<b>${COLOR[c.yong]}</b>的物品；號碼可多留意尾數 <b>${tailOf(c.yong)}</b>。`);
    return a.join('<br>');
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
  function secHist(g, hist, note, m) {
    const zero = !!g.digits;
    const blk = g.digits ? hist.main : hist.main;
    const hot = D.ranking(blk, 5), cold = D.ranking(blk, 5, true);
    const longGap = Object.keys(blk.gap).map(Number).sort((a, b) => blk.gap[b] - blk.gap[a]).slice(0, 5);
    const bl = (arr) => arr.map((r) => ball(two(r.n !== undefined ? r.n : r, zero), 'sm' + (zero ? ' gold' : ''))).join('');
    return `<details class="sec" open><summary>歷史開獎參考</summary><div class="hint">${note}</div>
      ${m.hot ? `<div class="label">最熱門</div><div class="balls">${bl(hot)}</div>` : ''}
      ${m.cold ? `<div class="label">最冷門</div><div class="balls">${bl(cold)}</div><div class="label">最久未開出</div><div class="balls">${longGap.map((n) => `<span class="ball-count">${ball(two(n, zero), 'sm jade')}${blk.gap[n]}期</span>`).join('')}</div>` : ''}
    </details>`;
  }

  // ===== 啟動 =====
  D.detect().then(() => { $('#demoBanner').hidden = D.getMode() !== 'demo'; });
  setTab(S.tab || 'fate', true);
  setTimeout(() => Art.rain(1600), 300);
})();
