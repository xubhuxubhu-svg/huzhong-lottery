// 胡中頭獎 — 主機程式
// 功能：1. 提供網頁  2. 代替手機去台灣彩券官網抓開獎資料（手機無法直接抓官網）
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const BASE = 'https://api.taiwanlottery.com/TLCAPIWeB/Lottery';

// 各彩種在官網的資料位址
const GAMES = {
  super: { url: 'SuperLotto638Result', key: 'superLotto638Res', main: 6, special: true },   // 威力彩
  lotto: { url: 'Lotto649Result', key: 'lotto649Res', main: 6, special: true },             // 大樂透（49樂合彩同號）
  daily: { url: 'Daily539Result', key: 'daily539Res', main: 5, special: false },            // 今彩539（39樂合彩同號）
  s3: { url: '3DHistoryResult', key: 'lotto3DHistoryRes', digits: true },                   // 3星彩
  s4: { url: '4DHistoryResult', key: 'lotto4DHistoryRes', digits: true },                   // 4星彩
};

// 記憶體暫存：過去月份永久保存，當月 10 分鐘更新一次
const cache = new Map();

function nowTW() {
  return new Date(Date.now() + 8 * 3600 * 1000); // 台灣時間
}
function curMonth() {
  const d = nowTW();
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

async function fetchMonth(game, ym) {
  const g = GAMES[game];
  const ck = game + ':' + ym;
  const hit = cache.get(ck);
  const isCurrent = ym >= curMonth();
  if (hit && (!isCurrent || Date.now() - hit.t < 10 * 60 * 1000)) return hit.data;

  const url = `${BASE}/${g.url}?period&month=${ym}&pageNum=1&pageSize=50`;
  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 12000);
      let res;
      try { res = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36', Accept: 'application/json', Referer: 'https://www.taiwanlottery.com/', Origin: 'https://www.taiwanlottery.com' } }); }
      finally { clearTimeout(timer); }
      if (!res.ok) throw new Error('官網回應 ' + res.status);
      const j = await res.json();
      const list = (j.content && j.content[g.key]) || [];
      const data = list.map((r) => {
        const date = String(r.lotteryDate || '').slice(0, 10);
        if (g.digits) {
          const n = (r.drawNumberAppear || []).map(Number);
          return { p: String(r.period), d: date, n };
        }
        const all = (r.drawNumberSize || []).map(Number);
        const o = { p: String(r.period), d: date, n: all.slice(0, g.main).sort((a, b) => a - b) };
        if (g.special) o.s = all[g.main];
        return o;
      }).filter((x) => x.d && x.n.length);
      cache.set(ck, { t: Date.now(), data });
      return data;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }
  throw lastErr;
}

// 一次抓多個月（同時最多 4 個）
async function fetchMonths(game, months) {
  const out = {};
  const errors = [];
  let reason = '';
  let idx = 0;
  async function worker() {
    while (idx < months.length) {
      const m = months[idx++];
      try { out[m] = await fetchMonth(game, m); } catch (e) { errors.push(m); reason = e.name === 'AbortError' ? '官網沒有回應（逾時）' : String(e.message || e); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { months: out, errors, reason };
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  try {
    if (u.pathname === '/api/ping') return send(res, 200, { ok: true, month: curMonth() });

    // 連線診斷：在瀏覽器打開 /api/test 可看主機能不能連到官網
    if (u.pathname === '/api/test') {
      const t0 = Date.now();
      try {
        cache.delete('super:' + curMonth());
        const d = await fetchMonth('super', curMonth());
        return send(res, 200, { 結果: '成功', 花費毫秒: Date.now() - t0, 本月威力彩期數: d.length, 最新一期: d[0] || null });
      } catch (e) {
        return send(res, 200, { 結果: '失敗', 花費毫秒: Date.now() - t0, 原因: e.name === 'AbortError' ? '官網沒有回應（逾時）' : String(e.message || e) });
      }
    }

    // 例：/api/draws?game=super&months=2025-01,2025-02
    if (u.pathname === '/api/draws') {
      const game = u.searchParams.get('game');
      if (!GAMES[game]) return send(res, 400, { error: '彩種錯誤' });
      const months = (u.searchParams.get('months') || '').split(',')
        .filter((m) => /^\d{4}-\d{2}$/.test(m)).slice(0, 24);
      const r = await fetchMonths(game, months);
      return send(res, 200, r);
    }

    // 靜態網頁檔案
    let p = decodeURIComponent(u.pathname);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(PUBLIC, p));
    if (!file.startsWith(PUBLIC)) return send(res, 403, '禁止', 'text/plain; charset=utf-8');
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, '找不到', 'text/plain; charset=utf-8');
      const ext = path.extname(file);
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': p.startsWith('/lib/') ? 'public, max-age=604800' : 'no-cache',
      });
      res.end(buf);
    });
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, () => console.log('胡中頭獎 啟動於連接埠 ' + PORT));
