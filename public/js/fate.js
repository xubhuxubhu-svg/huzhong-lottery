// 胡中頭獎 — 命理推算核心（八字、五行、生肖、紫微、易經、姓名學、流日）
(function () {
  const GAN = '甲乙丙丁戊己庚辛壬癸';
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const SX = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
  const WX = ['木', '火', '土', '金', '水'];
  const GAN_WX = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  const ZHI_WX = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
  const HIDE = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
  const HIDE_W = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };
  // 五行生剋
  const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
  const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };    // 我剋
  const BY = (m, v) => Object.keys(m).find((k) => m[k] === v);
  const SHENG_ME = (e) => BY(SHENG, e); // 生我
  const KE_ME = (e) => BY(KE, e);       // 剋我
  // 河圖數：尾數 1、6 水；2、7 火；3、8 木；4、9 金；5、0 土
  const HETU = { 水: [1, 6], 火: [2, 7], 木: [3, 8], 金: [4, 9], 土: [5, 0] };
  const tailWx = (n) => WX.find((e) => HETU[e].includes(n % 10));
  // 姓名學三才：尾數 1、2 木；3、4 火；5、6 土；7、8 金；9、0 水
  const scWx = (n) => ['水', '木', '木', '火', '火', '土', '土', '金', '金', '水'][n % 10];

  const WX_COLOR = { 木: '#3fa34d', 火: '#e8452c', 土: '#c9933a', 金: '#f2d16b', 水: '#3a8fd9' };
  const WX_TRAIT = {
    木: '仁厚上進，像大樹一樣穩健成長，財運宜長期累積、細水長流。',
    火: '熱情果斷，行動力強，財運來得快，宜把握瞬間的好機會。',
    土: '誠信踏實，善於守成，財庫穩固，適合穩紮穩打。',
    金: '決斷明快，重義氣，對數字敏感，偏財運常在關鍵時刻出現。',
    水: '聰明靈活，善於變通，財如流水，人脈即是財脈。',
  };

  function tenGod(dayGanIdx, otherGanIdx) {
    const me = GAN_WX[dayGanIdx], ot = GAN_WX[otherGanIdx];
    const same = dayGanIdx % 2 === otherGanIdx % 2;
    if (me === ot) return same ? '比肩' : '劫財';
    if (SHENG_ME(me) === ot) return same ? '偏印' : '正印';
    if (SHENG[me] === ot) return same ? '食神' : '傷官';
    if (KE[me] === ot) return same ? '偏財' : '正財';
    return same ? '七殺' : '正官';
  }
  function relName(me, ot) {
    if (me === ot) return '比劫';
    if (SHENG_ME(me) === ot) return '印星';
    if (SHENG[me] === ot) return '食傷';
    if (KE[me] === ot) return '財星';
    return '官殺';
  }

  // ===== 64 卦 =====
  // 先天八卦數：1乾 2兌 3離 4震 5巽 6坎 7艮 8坤
  const TRI = ['', '乾', '兌', '離', '震', '巽', '坎', '艮', '坤'];
  const TRI_SYM = ['', '☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];
  const TRI_WX = ['', '金', '金', '火', '木', '木', '水', '土', '土'];
  const TRI_NATURE = ['', '天', '澤', '火', '雷', '風', '水', '山', '地'];
  // 上卦 × 下卦 → 卦序（文王序）
  const ORDER = ['乾', '震', '坎', '艮', '坤', '巽', '離', '兌'];
  const KW = { // [下卦][上卦]
    乾: [1, 34, 5, 26, 11, 9, 14, 43], 震: [25, 51, 3, 27, 24, 42, 21, 17],
    坎: [6, 40, 29, 4, 7, 59, 64, 47], 艮: [33, 62, 39, 52, 15, 53, 56, 31],
    坤: [12, 16, 8, 23, 2, 20, 35, 45], 巽: [44, 32, 48, 18, 46, 57, 50, 28],
    離: [13, 55, 63, 22, 36, 37, 30, 49], 兌: [10, 54, 60, 41, 19, 61, 38, 58],
  };
  const HEX_NAME = ',乾,坤,屯,蒙,需,訟,師,比,小畜,履,泰,否,同人,大有,謙,豫,隨,蠱,臨,觀,噬嗑,賁,剝,復,无妄,大畜,頤,大過,坎,離,咸,恆,遯,大壯,晉,明夷,家人,睽,蹇,解,損,益,夬,姤,萃,升,困,井,革,鼎,震,艮,漸,歸妹,豐,旅,巽,兌,渙,節,中孚,小過,既濟,未濟'.split(',');
  const HEX_LUCK = [0, 3, 2, 1, 1, 2, 1, 2, 3, 2, 2, 3, 1, 3, 3, 3, 2, 2, 1, 3, 2, 2, 2, 1, 2, 1, 3, 2, 1, 1, 2, 3, 2, 1, 2, 3, 1, 3, 1, 1, 2, 2, 3, 2, 1, 3, 3, 1, 2, 2, 3, 2, 1, 3, 1, 3, 1, 2, 3, 2, 2, 3, 1, 2, 2];
  const HEX_MEAN = ['',
    '天行健，自強不息。財運剛健上揚，主動出擊易有收穫。', '厚德載物，柔順守成。財運穩定，宜跟隨大勢、不宜冒進。',
    '萬事起頭難，草創之象。小試身手，耐心等待時機。', '蒙昧初開，宜多學習。投注宜小額，先看清局勢。',
    '雲上於天，等待之象。好運將至，耐心守候必有甘霖。', '爭訟之象，易有口舌。投注宜獨自決定，不宜與人爭論。',
    '兵眾之象，團結為上。與家人合買，集眾人之力更旺。', '親比和睦，貴人相助。與人合作，財運加分。',
    '小有積蓄，密雲不雨。小財可期，大財尚待時日。', '如履虎尾，小心謹慎。量力而為，穩中求勝。',
    '天地交泰，萬事亨通。上上大吉，財氣暢通之時。', '天地不交，閉塞之象。宜守不宜攻，小額娛樂即可。',
    '與人同心，和氣生財。與親友同樂，好運加倍。', '火在天上，大有收穫。財運極旺，豐收之卦。',
    '謙受益，滿招損。低調行事，福氣自來。', '雷出地奮，喜悅之象。心情愉快時下注，運勢更佳。',
    '隨順時勢，隨機應變。跟著直覺走，順勢而為。', '整頓革新，除舊佈新。換個新號碼組合，有新氣象。',
    '居高臨下，好運降臨。財星照臨，把握良機。', '觀察時勢，靜觀其變。先觀察號碼走勢，再做決定。',
    '咬合之象，排除障礙。突破瓶頸，堅持有成。', '文飾之象，外表亮麗。小有喜事，宜小不宜大。',
    '剝落之象，宜守成。暫時保守，等待否極泰來。', '一陽來復，好運回歸。運勢觸底反彈，重新出發。',
    '無妄之災宜防，順其自然。不強求，反而有意外之喜。', '大有積蓄，厚積薄發。長期累積，終有大成。',
    '頤養之象，自求口實。量入為出，穩健投注。', '過猶不及，負擔較重。切勿過度投注。',
    '重重險阻，謹慎通過。保持冷靜，娛樂為主。', '光明附麗，熱情如火。財運明亮，靈感豐富。',
    '感應之象，心有靈犀。憑感覺選號，常有共鳴。', '恆久之道，持之以恆。固定號碼長期守候。',
    '退避之象，以退為進。暫時休息，養精蓄銳。', '雷在天上，氣勢壯盛。運勢強勁，但勿過度自信。',
    '旭日東昇，步步高升。財運漸入佳境。', '光明受損，韜光養晦。低調保守為宜。',
    '家人和睦，家和萬事興。全家合買，福氣滿堂。', '睽違乖離，小事吉。小額嘗試，不宜大注。',
    '蹇難之象，見險而止。暫緩投注，等待轉機。', '解除困難，雨過天晴。困境解除，好運將來。',
    '損下益上，先捨後得。有捨才有得，小投入換機會。', '損上益下，增益之象。財運增長，利有所往。',
    '決斷之象，果斷出手。看準號碼，果斷下注。', '不期而遇，偶然之喜。偏財運佳，常有意外收穫。',
    '萃聚之象，人財兩旺。聚眾之力，財氣匯集。', '步步上升，積小成大。運勢穩定上揚。',
    '困頓之象，守正待時。目前宜守，不宜加碼。', '井水不竭，取之有道。財源穩定，細水長流。',
    '變革之象，順勢改變。換個新思路選號。', '鼎新之象，穩重有成。三足鼎立，大吉之兆。',
    '震動之象，驚喜連連。突來好運，把握機會。', '靜止之象，知止而止。見好就收，適可而止。',
    '循序漸進，穩步發展。慢慢累積，必有收穫。', '歸妹之象，宜守本分。小額娛樂，不宜強求。',
    '豐盛之象，盛大光明。財運鼎盛，正是好時機。', '旅行之象，漂泊不定。出外購買或換彩券行，或有轉機。',
    '巽風之象，順勢而入。柔順變通，小利可得。', '喜悅之象，和樂融融。心情愉快，財運亨通。',
    '渙散之象，聚散有時。集中心力選號，切勿分散。', '節制之象，適可而止。設定預算，節制有度。',
    '誠信之象，中心誠信。心誠則靈，好運自來。', '小有過越，宜小不宜大。小額投注為宜。',
    '既濟之象，功成之時。好運已到，見好就收。', '未濟之象，尚未完成。持續努力，好運在後頭。',
  ];
  function hexagram(upper, lower) {
    const num = KW[TRI[lower]][ORDER.indexOf(TRI[upper])];
    return { upper, lower, num, name: HEX_NAME[num], luck: HEX_LUCK[num], mean: HEX_MEAN[num],
      full: (upper === lower ? TRI_SYM[upper] + ' ' + HEX_NAME[num] + '為' + TRI_NATURE[upper] : TRI_NATURE[upper] + TRI_NATURE[lower] + HEX_NAME[num]) };
  }

  // ===== 姓名學 81 數 =====
  const JI = [1, 3, 5, 6, 11, 13, 15, 16, 21, 23, 24, 25, 29, 31, 32, 33, 35, 37, 39, 41, 45, 47, 48, 52, 57, 61, 63, 65, 67, 68, 81];
  const BANJI = [7, 8, 17, 18, 30, 38, 51, 55, 58, 71, 73, 75, 77, 78];
  const CAI_NUM = [15, 16, 24, 29, 32, 33, 41, 52]; // 常見財富數
  function luck81(n) {
    let x = n; while (x > 81) x -= 80;
    if (JI.includes(x)) return '大吉';
    if (BANJI.includes(x)) return '半吉';
    return '凶';
  }
  const NUMERAL = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 百: 6, 千: 3, 萬: 15 };
  function charInfo(ch) {
    const raw = (window.KANGXI || {})[ch];
    if ('一二三四五六七八九十'.includes(ch)) return { ch, s: NUMERAL[ch], wx: raw ? decodeWx(raw) : null };
    if (!raw) return { ch, s: null, wx: null };
    return { ch, s: parseInt(raw, 10), wx: decodeWx(raw) };
  }
  function decodeWx(raw) {
    const c = raw.replace(/\d/g, '');
    return { J: '金', M: '木', S: '水', H: '火', T: '土' }[c] || null;
  }

  // ===== 紫微主星 =====
  const STARS = ['紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍'];
  const STAR_WX = { 紫微: '土', 天機: '木', 太陽: '火', 武曲: '金', 天同: '水', 廉貞: '火', 天府: '土', 太陰: '水', 貪狼: '木', 巨門: '水', 天相: '水', 天梁: '土', 七殺: '金', 破軍: '水' };
  const STAR_MEAN = {
    紫微: '帝王之星，氣度非凡，有領導格局，財運主貴而後富。', 天機: '智慧之星，善於分析計算，適合研究號碼走勢。',
    太陽: '光明之星，熱心大方，財來財去，樂於分享好運。', 武曲: '正財之星，對金錢敏銳，財運強勁，是天生的財星。',
    天同: '福星，知足常樂，常有意外福氣降臨。', 廉貞: '次桃花之星，個性鮮明，偏財運起伏較大。',
    天府: '財庫之星，善於守財，財運穩健豐厚。', 太陰: '田宅財星，細膩溫和，財運如月光漸盈。',
    貪狼: '偏財之星，多才多藝，最具偏財與橫財運。', 巨門: '口才之星，思慮深遠，宜謹慎理財。',
    天相: '印星，穩重可靠，財運平順，常得貴人提攜。', 天梁: '蔭星，逢凶化吉，有長輩庇蔭之福。',
    七殺: '將星，衝勁十足，敢於冒險，偏財運爆發力強。', 破軍: '耗星，破舊立新，財運大起大落，宜見好就收。',
  };

  // ===== 奇門遁甲（排盤工具：qimen-dunjia，拆補法）=====
  const QM_NUM = { 坎: 1, 坤: 2, 震: 3, 巽: 4, 中: 5, 乾: 6, 兌: 7, 艮: 8, 離: 9 };
  const QM_DIR = { 巽: '東南', 離: '南', 坤: '西南', 震: '東', 中: '中央', 兌: '西', 艮: '東北', 坎: '北', 乾: '西北' };
  const QM_WX = { 巽: '木', 離: '火', 坤: '土', 震: '木', 中: '土', 兌: '金', 艮: '土', 坎: '水', 乾: '金' };
  const GOOD_DOOR = ['開門', '休門', '生門'];
  const GOOD_GOD = ['值符', '太陰', '六合', '九天', '九地'];
  function qimen(y, m, d, h) {
    if (!window.Qimen) return null;
    const p2 = (x) => String(x).padStart(2, '0');
    const o = Qimen.chartToObject(Qimen.generateChartByDatetime(`${y}${p2(m)}${p2(d)}${p2(h)}`));
    const cells = o.方位.map((gua, i) => ({ gua, num: QM_NUM[gua], dir: QM_DIR[gua], wx: QM_WX[gua], god: o.八神[i] || '', star: o.九星[i] || '', door: o.天門[i] || '', tian: o.天盤[i] || '', di: o.地盤[i] || '' }));
    const find = (f) => cells.find(f) || null;
    const sheng = find((c) => c.door === '生門');
    const score = sheng ? (GOOD_GOD.includes(sheng.god) ? 2 : 0) + (['戊', '乙', '丙', '丁'].includes(sheng.tian) ? 1 : 0) + (['天心', '天任', '天輔', '天禽'].includes(sheng.star) ? 1 : 0) : 0;
    return { yy: o.陰陽, ju: o.局數, jq: o.節氣, yuan: o.三元, zhifu: o.值符, zhishi: o.值使, zfGong: o.值符落宮, zsGong: o.值使落宮, time: o.時柱, day: o.日柱,
      cells, sheng, kai: find((c) => c.door === '開門'), wu: find((c) => c.tian === '戊'), zf: find((c) => c.gua === o.值符落宮), score };
  }

  // ===== 工具 =====
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const fold = (v, N, zero) => { // 把數字摺進號碼範圍
    v = Math.round(Math.abs(v));
    if (zero) return v % 10;
    if (v < 1) return null;
    return ((v - 1) % N) + 1;
  };
  function timeIndex(hh) { if (hh === 0) return 0; if (hh === 23) return 12; return Math.floor((hh + 1) / 2); }
  function hourZhi(hh) { return Math.floor(((hh + 1) % 24) / 2); } // 0 = 子

  // ===== 解析出生資料 =====
  function birthSolar(p) {
    const [y, m, d] = p.date.split('-').map(Number);
    let hh = 12, mm = 0;
    if (p.time) [hh, mm] = p.time.split(':').map(Number);
    if (p.calendar === 'lunar') {
      const l = Lunar.fromYmdHms(y, p.leap ? -m : m, d, hh, mm, 0);
      return l.getSolar();
    }
    return Solar.fromYmdHms(y, m, d, hh, mm, 0);
  }

  // ===== 命盤 =====
  function chart(p) {
    const solar = birthSolar(p);
    const lunar = solar.getLunar();
    const hasTime = !!p.time;
    const ec = lunar.getEightChar();
    const raw = [ec.getYear(), ec.getMonth(), ec.getDay()];
    if (hasTime) raw.push(ec.getTime());
    const labels = ['年柱', '月柱', '日柱', '時柱'];
    const dayGanIdx = GAN.indexOf(raw[2][0]);
    const pillars = raw.map((gz, i) => {
      const gi = GAN.indexOf(gz[0]), zi = ZHI.indexOf(gz[1]);
      return { label: labels[i], gan: gz[0], zhi: gz[1], gi, zi, ganWx: GAN_WX[gi], zhiWx: ZHI_WX[zi],
        god: i === 2 ? '日主' : tenGod(dayGanIdx, gi), hide: HIDE[gz[1]] };
    });

    // 五行力量
    const power = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    pillars.forEach((pl, i) => {
      power[pl.ganWx] += 1; count[pl.ganWx]++; count[pl.zhiWx]++;
      const hs = pl.hide.split(''); const w = HIDE_W[hs.length];
      const mul = i === 1 ? 2 : 1; // 月令加倍
      hs.forEach((g, k) => { power[GAN_WX[GAN.indexOf(g)]] += w[k] * mul; });
    });
    const total = WX.reduce((s, e) => s + power[e], 0);
    const me = GAN_WX[dayGanIdx];
    const support = power[me] + power[SHENG_ME(me)];
    const ratio = support / total;
    let strength, yong, xi, ji;
    if (ratio >= 0.55) {
      strength = '身強'; yong = KE[me]; xi = [SHENG[me], KE_ME(me)]; ji = [SHENG_ME(me), me];
    } else if (ratio <= 0.42) {
      strength = '身弱'; yong = SHENG_ME(me); xi = [me]; ji = [KE[me], KE_ME(me)];
    } else {
      strength = '中和';
      const sorted = WX.slice().sort((a, b) => power[a] - power[b]);
      yong = sorted[0]; xi = [SHENG_ME(yong)].filter((e) => e !== sorted[4]); ji = [sorted[4]];
    }
    const missing = WX.filter((e) => count[e] === 0);
    const pct = {}; WX.forEach((e) => (pct[e] = Math.round((power[e] / total) * 100)));

    const yearZhi = ZHI.indexOf(lunar.getYearZhiExact ? lunar.getYearZhiExact() : raw[0][1]);
    const zodiac = { zi: ZHI.indexOf(raw[0][1]), name: SX[ZHI.indexOf(raw[0][1])] };

    // 紫微
    let ziwei = null;
    if (hasTime && window.iztro) {
      try {
        const [hh] = p.time.split(':').map(Number);
        const a = iztro.astro.bySolar(`${solar.getYear()}-${solar.getMonth()}-${solar.getDay()}`, timeIndex(hh), p.gender === '女' ? '女' : '男', true, 'zh-TW');
        const pal = (n) => a.palaces.find((x) => x.name.replace('宮', '') === n.replace('宮', ''));
        const starsOf = (pp) => (pp ? pp.majorStars.map((s) => ({ name: s.name, b: s.brightness || '', m: s.mutagen || '' })) : []);
        const ming = pal('命宮');
        let mingStars = starsOf(ming), borrowed = false;
        if (!mingStars.length) { mingStars = starsOf(pal('遷移')); borrowed = true; }
        let luStar = null;
        a.palaces.forEach((pp) => [...pp.majorStars, ...pp.minorStars].forEach((s) => { if (s.mutagen === '祿') luStar = { star: s.name, palace: pp.name }; }));
        ziwei = { ming: mingStars, borrowed, cai: starsOf(pal('財帛')), fu: starsOf(pal('福德')),
          mingZhi: ming ? ming.earthlyBranch : '', ju: a.fiveElementsClass, soul: a.soul, body: a.body, lu: luStar };
      } catch (e) { ziwei = { error: String(e) }; }
    }

    // 易經本命卦（梅花易數：年月日時起卦）
    const ly = ZHI.indexOf(lunar.getYearZhi()) + 1;
    const lm = Math.abs(lunar.getMonth());
    const ld = lunar.getDay();
    const hz = hasTime ? hourZhi(Number(p.time.split(':')[0])) + 1 : 1;
    const sumU = ly + lm + ld, sumL = sumU + hz;
    const up = sumU % 8 || 8, lo = sumL % 8 || 8, mv = sumL % 6 || 6;
    const hex = hexagram(up, lo);
    const yijing = { ...hex, moving: mv, sumU, sumL, upName: TRI[up], loName: TRI[lo], upSym: TRI_SYM[up], loSym: TRI_SYM[lo], upWx: TRI_WX[up], loWx: TRI_WX[lo], timeGuess: !hasTime };

    // 姓名學
    let name = null;
    const sur = (p.surname || '').trim().split(''), giv = (p.given || '').trim().split('');
    if (sur.length && giv.length) {
      const info = [...sur, ...giv].map((c, i) => {
        const ci = charInfo(c);
        if (p.strokes && p.strokes[i]) ci.s = Number(p.strokes[i]);
        return ci;
      });
      if (info.every((c) => c.s)) {
        const S = info.slice(0, sur.length).map((c) => c.s), G = info.slice(sur.length).map((c) => c.s);
        const sum = (a) => a.reduce((x, y) => x + y, 0);
        const tian = S.length === 1 ? S[0] + 1 : sum(S);
        const ren = S[S.length - 1] + G[0];
        const di = G.length === 1 ? G[0] + 1 : sum(G);
        const zong = sum(S) + sum(G);
        let wai;
        if (S.length === 1 && G.length === 1) wai = 2;
        else if (S.length === 1) wai = G[G.length - 1] + 1;
        else if (G.length === 1) wai = S[0] + 1;
        else wai = S[0] + G[G.length - 1];
        const grids = [['天格', tian], ['人格', ren], ['地格', di], ['外格', wai], ['總格', zong]]
          .map(([k, v]) => ({ k, v, wx: scWx(v), luck: luck81(v), cai: CAI_NUM.includes(v) }));
        const st = scWx(tian), sr = scWx(ren), sd = scWx(di);
        const good = (a, b) => a === b || SHENG[a] === b || SHENG[b] === a;
        const sancai = { tian: st, ren: sr, di: sd, ok: good(st, sr) && good(sr, sd) };
        name = { chars: info, grids, sancai, full: sur.join('') + giv.join('') };
      } else {
        name = { chars: info, missing: true, full: sur.join('') + giv.join('') };
      }
    }

    let qm = null;
    if (hasTime && window.Qimen) { try { qm = qimen(solar.getYear(), solar.getMonth(), solar.getDay(), Number(p.time.split(':')[0])); } catch (e) { qm = null; } }
    return { qimen: qm, p, solar, lunar, hasTime, pillars, dayGan: raw[2][0], me, power, pct, count, missing, strength, ratio, yong, xi, ji, zodiac, yearZhi, ziwei, yijing, name };
  }

  // ===== 推算日（今天）的干支 =====
  function dayInfo(date) {
    const s = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
    const l = s.getLunar();
    const dgz = l.getDayInGanZhi(), mgz = l.getMonthInGanZhiExact(), ygz = l.getYearInGanZhiExact();
    return { solar: s, lunar: l, y: s.getYear(), m: s.getMonth(), d: s.getDate ? s.getDate() : s.getDay(), dd: s.getDay(),
      dayGZ: dgz, monthGZ: mgz, yearGZ: ygz, dgi: GAN.indexOf(dgz[0]), dzi: ZHI.indexOf(dgz[1]), ygzZhi: ZHI.indexOf(ygz[1]),
      lunarM: Math.abs(l.getMonth()), lunarD: l.getDay(), lunarDayCn: l.getDayInChinese(), lunarMonthCn: l.getMonthInChinese(), week: '日一二三四五六'[date.getDay()] };
  }

  // 生肖號碼（依當年生肖排序：今年生肖 = 1、13、25…，往前一肖遞增）
  function zodiacNums(zi, yearZi, N) {
    const off = (yearZi - zi + 12) % 12;
    const out = []; for (let n = off + 1; n <= N; n += 12) out.push(n); return out;
  }
  const SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
  const LIUHE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  const CHONG = (zi) => (zi + 6) % 12;
  const sanheOf = (z) => (SANHE.find((g) => g.includes(z)) || '').replace(z, '').split('');

  // 今日財運
  function todayLuck(c, t) {
    const dEl = GAN_WX[t.dgi];
    const rel = relName(c.me, dEl);
    let score = 62; const notes = [];
    const relScore = { 財星: 16, 食傷: 8, 印星: 4, 比劫: -4, 官殺: 0 };
    score += relScore[rel];
    notes.push(`今日 ${t.dayGZ} 日，天干「${t.dayGZ[0]}」屬${dEl}，對你的日主「${c.dayGan}${c.me}」來說是「${rel}」${rel === '財星' ? '，正是財星臨門之日！' : rel === '食傷' ? '，食傷生財，靈感旺盛。' : rel === '印星' ? '，有貴人扶持。' : rel === '比劫' ? '，競爭者多，宜獨自選號。' : '，宜穩健守成。'}`);
    if (dEl === c.yong) { score += 12; notes.push(`流日五行「${dEl}」正是你的用神，運勢大旺。`); }
    else if (c.xi.includes(dEl)) { score += 7; notes.push(`流日五行「${dEl}」是你的喜神，運勢加分。`); }
    else if (c.ji.includes(dEl)) { score -= 9; notes.push(`流日五行「${dEl}」為你的忌神，宜小額娛樂。`); }
    const mz = ZHI[c.zodiac.zi], tz = ZHI[t.dzi];
    if (LIUHE[mz] === tz) { score += 8; notes.push(`今日地支「${tz}」與你的生肖「${SX[c.zodiac.zi]}」六合，貴人暗助。`); }
    else if (sanheOf(mz).includes(tz)) { score += 6; notes.push(`今日地支「${tz}」與你的生肖「${SX[c.zodiac.zi]}」三合，人和財旺。`); }
    else if (CHONG(c.zodiac.zi) === t.dzi) { score -= 12; notes.push(`今日地支「${tz}」與你的生肖「${SX[c.zodiac.zi]}」相沖，宜保守。`); }
    else if (mz === tz) { score += 3; notes.push(`今日是你的本命生肖日，氣場相合。`); }
    score = Math.max(28, Math.min(99, score));
    return { score, rel, dEl, notes };
  }

  // ===== 號碼評分 =====
  // methods: bazi wuxing zodiac ziwei yijing name today hot cold
  function scoreNumbers(c, t, opt) {
    const { N, zero, methods, hist } = opt; // zero = 數字型（0~9）
    const nums = []; for (let n = zero ? 0 : 1; n <= (zero ? 9 : N); n++) nums.push(n);
    const sc = {}, why = {};
    nums.forEach((n) => { sc[n] = 0; why[n] = {}; });
    const add = (n, v, tag, m) => {
      if (n === null || sc[n] === undefined) return;
      sc[n] += v * (opt.boost && opt.boost === m ? 2 : 1);
      if (v > 0) why[n][tag] = (why[n][tag] || 0) + v;
    };
    const elemBonus = (el, v, tag, m) => nums.forEach((n) => { if (tailWx(n) === el) add(n, v, tag, m); });
    const F = (v) => fold(v, N, zero);

    if (methods.bazi) {
      if (opt.pos !== undefined && c.pillars[opt.pos]) { const pl = c.pillars[opt.pos]; add(F(pl.gi + 1), 1.4, `${pl.label}${pl.gan}`, 'bazi'); add(F(pl.zi + 1), 1.4, `${pl.label}${pl.zhi}`, 'bazi'); }
      c.pillars.forEach((pl, i) => {
        const w = i === 2 ? 1.6 : 1.1;
        add(F(pl.gi + 1), w, `${pl.label}${pl.gan}`, 'bazi');
        add(F(pl.zi + 1), w, `${pl.label}${pl.zhi}`, 'bazi');
        add(F(pl.gi + 1 + pl.zi + 1), w * 0.8, `${pl.label}${pl.gan}${pl.zhi}`, 'bazi');
      });
    }
    if (methods.wuxing) {
      elemBonus(c.yong, 2.2, `用神${c.yong}`, 'wuxing');
      c.xi.forEach((e) => elemBonus(e, 1.3, `喜神${e}`, 'wuxing'));
      c.ji.forEach((e) => nums.forEach((n) => { if (tailWx(n) === e) add(n, -1.2, '', 'wuxing'); }));
      c.missing.forEach((e) => { if (!c.ji.includes(e)) elemBonus(e, 0.6, `補${e}`, 'wuxing'); });
    }
    if (methods.zodiac) {
      if (zero) {
        add(F(c.zodiac.zi + 1), 1.6, `生肖${c.zodiac.name}`, 'zodiac');
      } else {
        zodiacNums(c.zodiac.zi, t.ygzZhi, N).forEach((n) => add(n, 1.8, `生肖${c.zodiac.name}號`, 'zodiac'));
        const mz = ZHI[c.zodiac.zi];
        const lh = ZHI.indexOf(LIUHE[mz]);
        zodiacNums(lh, t.ygzZhi, N).forEach((n) => add(n, 1.3, `六合${SX[lh]}號`, 'zodiac'));
        sanheOf(mz).forEach((z) => { const zi = ZHI.indexOf(z); zodiacNums(zi, t.ygzZhi, N).forEach((n) => add(n, 1.0, `三合${SX[zi]}號`, 'zodiac')); });
        zodiacNums(CHONG(c.zodiac.zi), t.ygzZhi, N).forEach((n) => add(n, -1.0, '', 'zodiac'));
      }
    }
    if (methods.ziwei && c.ziwei && !c.ziwei.error) {
      const zw = c.ziwei;
      [...zw.ming.map((s) => [s, '命宮', 1.6]), ...zw.cai.map((s) => [s, '財帛', 1.8])].forEach(([s, pal, w]) => {
        const idx = STARS.indexOf(s.name) + 1;
        if (idx > 0) { add(F(idx), w, `${pal}${s.name}`, 'ziwei'); add(F(idx * 2), w * 0.6, `${pal}${s.name}`, 'ziwei'); }
        if (STAR_WX[s.name]) elemBonus(STAR_WX[s.name], w * 0.35, `${s.name}屬${STAR_WX[s.name]}`, 'ziwei');
      });
      if (zw.lu) { const idx = STARS.indexOf(zw.lu.star) + 1; if (idx > 0) add(F(idx + 10), 1.2, `${zw.lu.star}化祿`, 'ziwei'); }
    }
    if (methods.yijing) {
      const y = c.yijing;
      if (opt.pos !== undefined) add(F([y.upper, y.lower, y.moving, y.num][opt.pos]), 1.2, ['上卦', '下卦', '動爻', '卦序'][opt.pos] + '定位', 'yijing');
      add(F(y.upper), 1.5, `上卦${y.upName}`, 'yijing');
      add(F(y.lower), 1.5, `下卦${y.loName}`, 'yijing');
      add(F(y.moving), 1.2, `動爻${y.moving}`, 'yijing');
      add(F(y.num), 1.8, `${y.name}卦序${y.num}`, 'yijing');
      if (!zero) { add(F(y.upper * 10 + y.lower), 1.2, `卦數${y.upper}${y.lower}`, 'yijing'); add(F(y.lower * 10 + y.upper), 0.8, `卦數${y.lower}${y.upper}`, 'yijing'); }
      elemBonus(y.upWx, 0.5, `${y.upName}卦屬${y.upWx}`, 'yijing');
    }
    if (methods.qimen && t.qimen) {
      const q = t.qimen;
      if (q.sheng) {
        add(F(q.sheng.num), 2.0, `奇門生門落${q.sheng.gua}宮`, 'qimen');
        elemBonus(q.sheng.wx, 0.7, `生門屬${q.sheng.wx}`, 'qimen');
        if (!zero) add(F(q.sheng.num * 10 + q.ju), 1.0, `生門${q.sheng.num}配${q.ju}局`, 'qimen');
      }
      if (q.wu) add(F(q.wu.num), 1.4, `財星戊落${q.wu.gua}宮`, 'qimen');
      if (q.zf) add(F(q.zf.num), 1.1, `值符落${q.zf.gua}宮`, 'qimen');
      if (q.kai) add(F(q.kai.num), 0.8, `開門落${q.kai.gua}宮`, 'qimen');
      add(F(q.ju), 1.3, `${q.yy}遁${q.ju}局`, 'qimen');
      if (opt.pos !== undefined && q.sheng) add(F([q.sheng.num, q.ju, q.wu ? q.wu.num : 5, q.zf ? q.zf.num : 1][opt.pos]), 1.0, '奇門定位', 'qimen');
      if (c.qimen && c.qimen.sheng) add(F(c.qimen.sheng.num), 1.0, `本命生門${c.qimen.sheng.gua}宮`, 'qimen');
    }
    if (methods.name && c.name && c.name.grids) {
      c.name.grids.forEach((g) => {
        const w = g.k === '總格' ? 1.8 : g.k === '人格' ? 1.6 : 1.1;
        add(F(g.v), w * (g.luck === '凶' ? 0.6 : 1), `${g.k}${g.v}`, 'name');
      });
      elemBonus(c.name.sancai.ren, 0.6, `人格屬${c.name.sancai.ren}`, 'name');
    }
    if (methods.today) {
      const tl = todayLuck(c, t);
      add(F(t.dgi + 1), 1.5, `流日${t.dayGZ[0]}`, 'today');
      add(F(t.dzi + 1), 1.5, `流日${t.dayGZ[1]}`, 'today');
      add(F(t.dd), 1.4, `今日${t.dd}日`, 'today');
      add(F(t.m), 1.0, `今日${t.m}月`, 'today');
      add(F(t.lunarD), 1.2, `農曆${t.lunarDayCn}`, 'today');
      if (!zero) add(F(t.m + t.dd), 0.9, `月日和${t.m + t.dd}`, 'today');
      const fortune = KE[c.me]; // 我剋者為財
      elemBonus(fortune, tl.rel === '財星' ? 1.2 : 0.6, `財星${fortune}`, 'today');
      if (!zero) zodiacNums(t.dzi, t.ygzZhi, N).forEach((n) => add(n, 0.8, `流日${SX[t.dzi]}號`, 'today'));
    }
    if ((methods.hot || methods.cold) && hist && hist.count) {
      const vals = nums.map((n) => hist.count[n] || 0);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
      const rank = nums.slice().sort((a, b) => (hist.count[b] || 0) - (hist.count[a] || 0));
      if (methods.hot) nums.forEach((n) => { const z = ((hist.count[n] || 0) - mean) / sd; if (z > 0) add(n, z * 1.4, `熱門第${rank.indexOf(n) + 1}名`, 'hot'); });
      if (methods.cold && hist.gap) {
        const gs = nums.map((n) => hist.gap[n] || 0); const gm = gs.reduce((a, b) => a + b, 0) / gs.length;
        const gsd = Math.sqrt(gs.reduce((a, b) => a + (b - gm) ** 2, 0) / gs.length) || 1;
        nums.forEach((n) => { const z = ((hist.gap[n] || 0) - gm) / gsd; if (z > 0.3) add(n, z * 1.2, `${hist.gap[n]}期未開`, 'cold'); });
      }
    }
    return { nums, sc, why };
  }

  function topReasons(w, k = 3) {
    return Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, k).map((x) => x[0]);
  }

  // 從分數挑一組
  function pickSet(S, k, rand, temp, avoid, pen = 1.2) {
    const pool = S.nums.slice();
    const out = [];
    for (let i = 0; i < k; i++) {
      const ws = pool.map((n) => Math.exp((S.sc[n] - (avoid && avoid.has(n) ? pen : 0)) / temp));
      let r = rand() * ws.reduce((a, b) => a + b, 0), j = 0;
      while (j < ws.length - 1 && r > ws[j]) { r -= ws[j]; j++; }
      out.push(pool.splice(j, 1)[0]);
    }
    return out;
  }

  const METHOD_LABEL = { qimen: '奇門遁甲', bazi: '八字四柱', wuxing: '五行喜用神', zodiac: '生肖', ziwei: '紫微主星', yijing: '易經本命卦', name: '姓名學', today: '今日流日', hot: '歷史熱門', cold: '歷史冷門' };
  const SET_TITLE = { qimen: '奇門生門組', bazi: '八字本命組', wuxing: '喜用神補運組', zodiac: '生肖貴人組', ziwei: '紫微財星組', yijing: '易經卦象組', name: '姓名吉數組', today: '今日流日組', hot: '熱門追旺組', cold: '冷門回補組' };

  // 產生建議號碼
  // game: {range, pick, zero(數字型), digits, second:{range,pick}}
  function recommend(c, t, game, methods, hist, setCount, seedKey) {
    const rand = rng(hashStr(seedKey));
    const active = Object.keys(methods).filter((k) => methods[k]);
    const sets = [];
    const order = ['all', ...active];
    for (let i = 0; i < setCount; i++) {
      const focus = order[i % order.length];
      const boost = focus === 'all' ? null : focus;
      const title = focus === 'all' ? (i === 0 ? '綜合命理組（全部命理合算）' : '綜合命理組 ' + (Math.floor(i / order.length) + 1)) : SET_TITLE[focus];
      let mainNums, secondNums = null, reasons = {};
      if (game.digits) {
        mainNums = [];
        for (let pos = 0; pos < game.digits; pos++) {
          const S = scoreNumbers(c, t, { N: 10, zero: true, methods, hist: hist && hist.pos ? hist.pos[pos] : null, boost, pos });
          let d;
          if (i === 0) { const sorted = S.nums.slice().sort((a, b) => S.sc[b] - S.sc[a] || a - b); d = sorted.find((x) => !mainNums.includes(x)); }
          else d = pickSet(S, 1, rand, 2.2, new Set(mainNums), 8)[0];
          mainNums.push(d); reasons[pos + ':' + d] = topReasons(S.why[d]);
        }
      } else {
        const S = scoreNumbers(c, t, { N: game.range, methods, hist: hist && hist.main, boost });
        if (i === 0) mainNums = S.nums.slice().sort((a, b) => S.sc[b] - S.sc[a] || a - b).slice(0, game.pick);
        else {
          const used = new Set(); sets.forEach((s) => s.main.forEach((n) => used.add(n)));
          mainNums = pickSet(S, game.pick, rand, 1.3, used, 2.2);
        }
        mainNums.sort((a, b) => a - b);
        mainNums.forEach((n) => (reasons[n] = topReasons(S.why[n])));
        if (game.second) {
          const S2 = scoreNumbers(c, t, { N: game.second.range, methods, hist: hist && hist.second, boost });
          secondNums = i === 0 ? S2.nums.slice().sort((a, b) => S2.sc[b] - S2.sc[a] || a - b).slice(0, 1) : pickSet(S2, 1, rand, 0.9);
          secondNums.forEach((n) => (reasons['二' + n] = topReasons(S2.why[n])));
        }
      }
      sets.push({ title, focus, main: mainNums, second: secondNums, reasons });
    }
    return sets;
  }

  // 刮刮樂幸運票號（0 ～ max）
  function scratch(c, t, methods, max, count, seedKey) {
    const rand = rng(hashStr(seedKey));
    const S = scoreNumbers(c, t, { N: max, methods });
    S.nums.unshift(0); S.sc[0] = methods.wuxing && (c.yong === '土' || c.xi.includes('土')) ? 1.5 : 0.5; S.why[0] = { 零為圓滿: 1 };
    const out = [];
    const sorted = S.nums.slice().sort((a, b) => S.sc[b] - S.sc[a] || a - b);
    out.push(sorted[0]);
    while (out.length < count && out.length < S.nums.length) {
      const n = pickSet(S, 1, rand, 1.4, new Set(out), 50)[0];
      if (!out.includes(n)) out.push(n);
    }
    return out.map((n) => ({ n, why: topReasons(S.why[n]) }));
  }

  window.Fate = { qimen, scratch, QM_DIR, GOOD_DOOR, GOOD_GOD, hexagram, TRI, TRI_WX, LIUHE, SANHE, chart, dayInfo, todayLuck, recommend, scoreNumbers, charInfo, METHOD_LABEL, WX, WX_COLOR, WX_TRAIT, STAR_MEAN, STAR_WX, TRI_SYM, SX, ZHI, GAN, tailWx, relName, KE, SHENG, SHENG_ME, KE_ME, hashStr, rng, zodiacNums };
})();
