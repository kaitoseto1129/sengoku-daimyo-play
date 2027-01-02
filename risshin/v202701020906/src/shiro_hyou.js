// 城の部品の表（K1991・kaito 12/30「全ての城と砦ちゃんと史実通りに作って、サイズ、構造、全て」）。持ち主＝クラウド 雲G。
// 城の名（plan.name）→ 史実の数。数の無い欄は今のまま。?shiro=1 の時だけ light_castle.js の withCastle が読む（既定は読まない＝前と同じ）。
// 照らし表と出所：docs/specs/shiro_shijitsu_1230.md。戦のファイルは書き換えず、ここに一行足すだけで城が史実の数になる。
//   hikou：本丸と麓の高さの差（m）。山を縮めない（kaito）。今の地形の差が足りない分だけ、城の下へ山を盛る。
export const SHIRO_HYOU = {
  // 鶴翁山 標高 130m・比高 約 100m（文化遺産オンライン 138474・静岡県 文化財ナビ／比高は tabi-mag sz304。保存管理計画の本文で要照合）
  '高天神城': { hikou: 100 },
  // 月山 標高 184m・本丸の比高 約 160m（tabi-mag sm0194。安来市の資料で要照合）
  '月山富田城': { hikou: 160 },
  // 郡山城跡 標高 390m・比高 190m（安芸高田市 史跡ガイドブック 2022-10-07）
  '吉田郡山城': { hikou: 190 },
  // 春日山 標高 182m・比高 169m（防衛省 新潟地方協力本部 boss32-3.pdf）・城域 東西南北 約 2km（上越市 249151.pdf）
  '春日山城': { hikou: 169 },
  // 七尾城（比高 約 250m・城山 約 300m＝るるぶ・国交省 多言語）はまだ入らない：戦場（半幅 288m）の 6 割が 30m 超の坂に埋まる（docs/specs/shiro_shijitsu_1230.md の 9）
  // 上月城 山頂 標高 190m（兵庫県 西播磨の観光マップ）・比高 100m（攻城団 202。歴史系の頁は 100〜115m）
  '上月城': { hikou: 100 },
  // 長谷堂城 標高 227m・比高 約 85m の独立丘陵（wanderlog の解説。山形市の資料で要照合）
  '長谷堂城': { hikou: 85 },
  // 蒲原城 本丸 標高 約 137〜138m（静岡市 20kanbara.pdf）・麓の旧東海道からの比高 127〜131m（静岡の城 Kanbara-Jo・城旅人 12095 の実測。攻城団は登城口から 90m）
  '蒲原城': { hikou: 127 },
  // 本庄城＝村上城（臥牛山 標高 135m・文化遺産オンライン 216279）・麓の村上の町 約 15m→比高 約 120m（麓は推し・要照合）
  '本庄城': { hikou: 120 },
  // 高尾城 主郭 標高 約 186〜190m の富樫丘陵の先（金沢市 takaojyouatopmf.pdf・現地の案内板）・比高 140m（攻城団 668）
  '高尾城': { hikou: 140 },
  // 高原城 標高 約 200m の台地・谷との差 約 40m（奈文研 全国遺跡報告 7997 の調査報告）
  '高原城': { hikou: 40 },
  // 二俣城 天竜川と二俣川に挟まれた城山・本丸 標高 約 80〜90m・比高 約 40〜44m（東海の城 tenjikuroujin 042405・古城盛衰記・浜松市 hutamatatobayama）
  '二俣城': { hikou: 40 },
  // 下田城（鵜島城）主郭 標高 約 70m の鵜島山頂・麓は海（下田市 公式 下田公園 110769。奈文研の遺跡情報は標高 60m・比高 60m）
  '下田城': { hikou: 70 },
  // 花沢城 標高 約 140〜150m・比高 約 100〜120m（城郭放浪記 hanazawa-jyo＝150m/100m・攻城団 1970＝141m/120m・焼津市の講座 140m）
  '花沢城': { hikou: 100 },
  // 花倉城 山頂 標高 約 297m・比高は出所で 140〜297m に分かれる（攻城団・古城盛衰記・静岡の城）。麓の葉梨 約 50m として約 250m（要照合）
  '花倉城': { hikou: 250 },
  // 朝倉城（土佐）詰 標高 約 111m の山上（高知市 155940.pdf・43832.pdf）・麓からの高さ 約 100m（japancastle Asakura-castle）
  '朝倉城': { hikou: 100 },
};

export const SHIRO_ON = typeof location !== 'undefined' && /[?&]shiro=1(&|$)/.test(location.search || '');

// 尾根の形の山の高さ：外枠の内は L、外は向きごとに揺れる坂の長さで下ろす（withCastle と shiroLift が同じ形を使う）
export function ridgeH(RG, L, x, z) {
  const dx = x - RG.cx, dz = z - RG.cz, u = dx * RG.c + dz * RG.sn, v = -dx * RG.sn + dz * RG.c;
  const du = Math.max(0, Math.abs(u) - RG.Lu), dv = Math.max(0, Math.abs(v) - RG.Lv);
  if (!du && !dv) return L;
  const an = Math.atan2(v, u), w = 1 + 0.22 * Math.sin(an * 5 + 1.7) + 0.12 * Math.sin(an * 11 + 0.4);
  const re = Math.hypot(du / (RG.runU * w), dv / (RG.run * w));
  if (re >= 1) return 0;
  const t = 1 - re; return L * t * t * (3 - 2 * t);
}

// 尾根の形を決める：曲輪の点の主の向きに伸ばし、急さ 0.5→0.6→0.75 で戦場の半分より多くが 30m 超に埋まらない形を探す。
//   gh＝地面の格子の半幅・ml＝戦の動ける広さ。入らない時は null と訳を返す
export function ridgeFit(pts, lift, gh, ml) {
  const n = pts.length; let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x / n; cz += z / n; }
  let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of pts) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
  const th = 0.5 * Math.atan2(2 * sxz, sxx - szz), c = Math.cos(th), sn = Math.sin(th);
  let Lu = 0, Lv = 0; for (const [x, z] of pts) { Lu = Math.max(Lu, Math.abs((x - cx) * c + (z - cz) * sn)); Lv = Math.max(Lv, Math.abs(-(x - cx) * sn + (z - cz) * c)); }
  Lu *= 1.05; Lv *= 1.05;
  const gh2 = Math.max(260, gh), room = gh2 + 438 - Math.max(Math.abs(cx), Math.abs(cz)), m9 = ml * 0.9;
  let RG = null, buried = 81;
  for (const k of [0.5, 0.6, 0.75]) {
    const run = Math.max(10, Math.min(lift / k, room - Lv)), runU = Math.max(10, Math.min(run * 2, room - Lu));
    RG = { cx, cz, c, sn, Lu, Lv, run, runU }; buried = 0;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (ridgeH(RG, lift, -m9 + i * m9 / 4, -m9 + j * m9 / 4) > 30) buried++;
    if (buried <= 40) break;
  }
  const ext = Math.ceil(Math.max(Math.abs(cx), Math.abs(cz)) + Math.max(RG.Lu + RG.runU, RG.Lv + RG.run) + 12 - gh2);
  const ok = lift / RG.run <= 0.76 && buried <= 40;
  return { RG, ok, buried, steep: lift / RG.run, ext, gh2 };
}

// 二段目の読み口（buildCastlePlan と heightOf を直に呼ぶ戦のため・雲E の頼み）：
//   const S = shiroLift(PLAN, base, { world: WORLD_DEF });   // ?shiro=1 で表に行がある時だけ物を返す。無ければ null（前と同じ）
//   if (S) { PLAN = S.plan; base = S.base; }                  // 曲輪の数の段を同じ量だけ上げ、下地に尾根の山を足す
//   heightOf(PLAN, base, …)・buildCastlePlan(rt, PLAN, { baseFn: base, … }) は今のまま呼ぶ。
//   world を渡すと、地面の格子（groundHalf）と遠景の地面（farExt・farLift）を山の裾まで延ばす。
//   関数の段（level: (baseFn) => …）は baseFn に山が入るので、そのまま上がる。櫓・門・本陣の高さを別に数で持つ戦は、S.add を足す事。
export function shiroLift(plan, base, o = {}) {
  const row = (o.force || SHIRO_ON) && plan && SHIRO_HYOU[plan.name];
  if (!row || !row.hikou) return null;
  const pts = plan.kuruwa.flatMap((k) => k.poly || []);
  if (!pts.length) return null;
  const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n;
  const lvOf = (k) => typeof k.level === 'function' ? k.level(base) : (k.level || 0);
  const lvTop = Math.max(...plan.kuruwa.map(lvOf));
  const R = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));
  const fr = Math.min(250, R * 2.2); let foot = Infinity;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; foot = Math.min(foot, base(cx + Math.cos(a) * fr, cz + Math.sin(a) * fr)); }
  const add = row.hikou - (lvTop - foot);
  const probe = (v) => { if (globalThis.__shiroProbe) globalThis.__shiroProbe.push({ name: plan.name, 二段目: true, ...v }); };
  if (!(add > 0)) { probe({ add: +add.toFixed(1), 入らない: '足りている' }); return null; }
  const W = o.world || {}, gh = W.groundHalf || 180, ml = Math.min(W.moveLim || 1e9, gh);
  const F = ridgeFit(pts, add, gh, ml);
  if (!F.ok) { probe({ 入らない: true, 急さ: +F.steep.toFixed(2), 埋まる: F.buried + '/81' }); return null; }
  const RG = F.RG, lifted = (x, z) => base(x, z) + ridgeH(RG, add, x, z);
  if (o.world) {
    if (F.ext > 150) W.farExt = Math.min(450, Math.max(W.farExt || 150, F.ext));
    const need = Math.ceil(Math.max(Math.abs(RG.cx), Math.abs(RG.cz)) + Math.max(RG.Lu + RG.runU, RG.Lv + RG.run) + 12);
    if (need > gh) W.groundHalf = Math.max(gh, Math.min(260, need));
    const prev = W.farLift, cl = (v) => Math.max(-(W.groundHalf || 180), Math.min(W.groundHalf || 180, v));
    W.farLift = (x, z, oo) => (prev ? prev(x, z, oo) || 0 : 0) + ridgeH(RG, add, x, z) - ridgeH(RG, add, cl(x), cl(z));
  }
  probe({ hikou: row.hikou, add: +add.toFixed(1), foot: +foot.toFixed(1), 急さ: +F.steep.toFixed(2) });
  const P = { ...plan, kuruwa: plan.kuruwa.map((k) => typeof k.level === 'function' ? k : { ...k, level: (k.level || 0) + add }) };
  return { plan: P, base: lifted, add, RG, hill: (x, z) => ridgeH(RG, add, x, z) };
}
