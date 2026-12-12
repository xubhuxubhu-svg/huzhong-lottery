// 胡中頭獎 — 財神、八卦、金幣雨
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  // 八卦環
  function drawBagua(svg) {
    // 先天八卦順序：乾、兌、離、震、坤、艮、坎、巽（1 = 陽爻，0 = 陰爻；由內到外）
    const tris = [[1, 1, 1], [1, 1, 0], [1, 0, 1], [1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]];
    const names = ['乾', '兌', '離', '震', '坤', '艮', '坎', '巽'];
    let h = `<defs><linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f5c542"/><stop offset="1" stop-color="#a66d00"/></linearGradient></defs>`;
    h += `<circle cx="100" cy="100" r="96" fill="none" stroke="url(#gGold)" stroke-width="3"/>`;
    h += `<circle cx="100" cy="100" r="62" fill="none" stroke="url(#gGold)" stroke-width="1.5" stroke-dasharray="2 4"/>`;
    tris.forEach((t, i) => {
      const ang = i * 45;
      let g = `<g transform="rotate(${ang} 100 100)">`;
      t.forEach((yang, k) => {
        const y = 30 - k * 8;
        if (yang) g += `<rect x="86" y="${y}" width="28" height="4.5" rx="1" fill="url(#gGold)"/>`;
        else g += `<rect x="86" y="${y}" width="12" height="4.5" rx="1" fill="url(#gGold)"/><rect x="102" y="${y}" width="12" height="4.5" rx="1" fill="url(#gGold)"/>`;
      });
      g += `<text x="100" y="45" text-anchor="middle" font-size="9" fill="#ffe38a" font-weight="700">${names[i]}</text></g>`;
      h += g;
    });
    svg.innerHTML = h;
  }

  // 財神爺（原創 Q 版）
  function drawGod(svg) {
    svg.innerHTML = `
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#f6c744"/><stop offset="1" stop-color="#b37800"/></linearGradient>
      <linearGradient id="robe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef3b2f"/><stop offset="1" stop-color="#9c0d12"/></linearGradient>
      <radialGradient id="face" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe7cf"/><stop offset="1" stop-color="#f4bf95"/></radialGradient>
    </defs>
    <!-- 長袍 -->
    <path d="M38 218 C40 160 62 132 100 128 C138 132 160 160 162 218 Z" fill="url(#robe)" stroke="#5c0508" stroke-width="2"/>
    <path d="M100 130 L100 218" stroke="#f6c744" stroke-width="5"/>
    <path d="M70 140 Q100 162 130 140" fill="none" stroke="url(#gold)" stroke-width="7" stroke-linecap="round"/>
    <circle cx="74" cy="182" r="9" fill="url(#gold)" stroke="#8a5a00"/><text x="74" y="186" font-size="11" text-anchor="middle" fill="#8a1010" font-weight="900">$</text>
    <circle cx="126" cy="182" r="9" fill="url(#gold)" stroke="#8a5a00"/><text x="126" y="186" font-size="11" text-anchor="middle" fill="#8a1010" font-weight="900">$</text>
    <!-- 袖子與手 -->
    <path d="M46 176 Q60 150 84 156 L88 182 Q66 192 46 176Z" fill="#c81e22" stroke="#5c0508" stroke-width="2"/>
    <path d="M154 176 Q140 150 116 156 L112 182 Q134 192 154 176Z" fill="#c81e22" stroke="#5c0508" stroke-width="2"/>
    <circle cx="86" cy="176" r="8" fill="url(#face)"/><circle cx="114" cy="176" r="8" fill="url(#face)"/>
    <!-- 元寶 -->
    <g transform="translate(100 172)">
      <path d="M-30 0 Q-34 -14 -18 -12 Q-10 -26 0 -26 Q10 -26 18 -12 Q34 -14 30 0 Q26 16 0 16 Q-26 16 -30 0Z" fill="url(#gold)" stroke="#8a5a00" stroke-width="2"/>
      <ellipse cx="0" cy="-12" rx="11" ry="9" fill="#ffe680" stroke="#8a5a00" stroke-width="1.5"/>
      <text x="0" y="10" font-size="13" text-anchor="middle" fill="#8a1010" font-weight="900">財</text>
    </g>
    <!-- 臉 -->
    <circle cx="100" cy="86" r="34" fill="url(#face)" stroke="#c98a5c" stroke-width="1.5"/>
    <ellipse cx="80" cy="94" rx="7" ry="4.5" fill="#ff8f8f" opacity=".55"/><ellipse cx="120" cy="94" rx="7" ry="4.5" fill="#ff8f8f" opacity=".55"/>
    <path d="M80 80 Q86 74 92 80" fill="none" stroke="#3a1a0a" stroke-width="3" stroke-linecap="round"/>
    <path d="M108 80 Q114 74 120 80" fill="none" stroke="#3a1a0a" stroke-width="3" stroke-linecap="round"/>
    <path d="M78 70 Q86 65 94 69" fill="none" stroke="#2a1205" stroke-width="3" stroke-linecap="round"/>
    <path d="M106 69 Q114 65 122 70" fill="none" stroke="#2a1205" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="100" cy="90" rx="5" ry="4" fill="#f0a77d"/>
    <!-- 鬍子 -->
    <path d="M84 100 Q92 96 100 100 Q108 96 116 100 Q112 106 100 104 Q88 106 84 100Z" fill="#1d1410"/>
    <path d="M90 106 Q100 112 110 106 Q112 132 100 146 Q88 132 90 106Z" fill="#1d1410"/>
    <path d="M94 102 Q100 108 106 102" fill="none" stroke="#c0392b" stroke-width="2.5" stroke-linecap="round"/>
    <!-- 帽子（烏紗帽） -->
    <path d="M66 62 Q66 34 100 30 Q134 34 134 62 Z" fill="#1b1b1f" stroke="#000" stroke-width="1.5"/>
    <rect x="64" y="56" width="72" height="10" rx="4" fill="url(#gold)" stroke="#8a5a00"/>
    <ellipse cx="44" cy="54" rx="24" ry="7" fill="#1b1b1f" stroke="url(#gold)" stroke-width="2"/>
    <ellipse cx="156" cy="54" rx="24" ry="7" fill="#1b1b1f" stroke="url(#gold)" stroke-width="2"/>
    <circle cx="100" cy="44" r="7" fill="#e8202a" stroke="url(#gold)" stroke-width="2.5"/>
    <path d="M100 18 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="url(#gold)"/>`;
  }

  // 金幣雨
  const cv = document.getElementById('coinRain');
  const ctx = cv.getContext('2d');
  let parts = [], running = false, until = 0;
  function resize() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  addEventListener('resize', resize); resize();
  function coin(x, y, r, rot, flip) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.15, Math.abs(flip)), 1);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fff6c2'); g.addColorStop(0.55, '#f6c744'); g.addColorStop(1, '#a86b00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = r * 0.1; ctx.stroke();
    ctx.fillStyle = '#9c1015'; ctx.font = `900 ${r * 1.25}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, r * 0.06); ctx.restore();
  }
  function ingot(x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 30, s / 30);
    const g = ctx.createLinearGradient(0, -26, 0, 16); g.addColorStop(0, '#fff6c2'); g.addColorStop(0.5, '#f6c744'); g.addColorStop(1, '#a86b00');
    ctx.fillStyle = g; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-34, -14, -18, -12); ctx.quadraticCurveTo(-10, -26, 0, -26);
    ctx.quadraticCurveTo(10, -26, 18, -12); ctx.quadraticCurveTo(34, -14, 30, 0); ctx.quadraticCurveTo(26, 16, 0, 16); ctx.quadraticCurveTo(-26, 16, -30, 0);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function tick() {
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const t = performance.now();
    if (t < until && parts.length < 90) for (let i = 0; i < 3; i++) spawn();
    parts.forEach((p) => {
      p.y += p.vy; p.x += p.vx; p.vy += 0.05; p.rot += p.vr; p.ph += p.vp;
      if (p.k === 'c') coin(p.x, p.y, p.r, p.rot, Math.cos(p.ph)); else ingot(p.x, p.y, p.r * 1.4, p.rot * 0.3);
    });
    parts = parts.filter((p) => p.y < innerHeight + 60);
    if (parts.length || t < until) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function spawn() {
    parts.push({ x: Math.random() * innerWidth, y: -40 - Math.random() * 60, vx: (Math.random() - 0.5) * 1.2, vy: 1.5 + Math.random() * 2.5,
      r: 9 + Math.random() * 10, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.1, ph: Math.random() * 6, vp: 0.08 + Math.random() * 0.12,
      k: Math.random() < 0.82 ? 'c' : 'i' });
  }
  function rain(ms) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    until = performance.now() + (ms || 1800);
    if (!running) { running = true; requestAnimationFrame(tick); }
  }

  drawBagua(document.getElementById('baguaRing'));
  drawGod(document.getElementById('caishen'));
  // 底部元寶列
  const ing = document.querySelector('.ingots');
  if (ing) for (let i = 0; i < 7; i++) ing.insertAdjacentHTML('beforeend', `<svg viewBox="-36 -30 72 50"><path d="M-30 0 Q-34 -14 -18 -12 Q-10 -26 0 -26 Q10 -26 18 -12 Q34 -14 30 0 Q26 16 0 16 Q-26 16 -30 0Z" fill="url(#gold)" stroke="#8a5a00" stroke-width="2"/><ellipse cx="0" cy="-12" rx="11" ry="9" fill="#ffe680" stroke="#8a5a00" stroke-width="1.5"/></svg>`);

  window.Art = { rain };
})();
