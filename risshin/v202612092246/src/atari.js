// ======================================================================
// 当たり（renraku 12/09 kaito「誰々が誰と戦うとかあるよね　それも全戦でちゃんとカバーして。例えば黒田と細川は石田隊、福島と宇喜多がちゃんと戦ってるとか」）
//   戦ごとの「誰が誰とぶつかったか」（史料・布陣図。docs/fujin/<戦>.md の「当たり」の段）を表 ATARI に持ち、全戦共通で
//   ① 斬り合いに出た組（号令 attack）は、表の相手の組が 140m 内にいれば、その組の兵を的（g.focus）にして寄る（ほかの備へ流れない・真ん中で混ざらない）
//   ② 遠い持ち場で構える組（fujin_leash.js の留め）は、表の相手の組の方へ構える（atariFoeNear）
//   目の前 3.5m の敵には今まで通り応戦する（army_think の focus の決まり）。筋書きが的を指した組・自分の組・退く組は触らない。
//   表の無い戦は何もしない。兵の数・強さは変えない。止める：?atari=0（全戦の前）
// ======================================================================
export const ATARI_ON = typeof location === 'undefined' || !/[?&]atari=0(&|$)/.test(location.search);

// 一行＝[東（または攻め手）の名の型, 西（または守り手）の名の型]。組の名・布陣の表の行の名・列の名で照らす。両向き（西の組は東の組を相手に取る）
export const ATARI = {
  // 関ヶ原（関原軍記大成・布陣図。docs/fujin/k06_sekigahara.md「当たり」）
  k06_sekigahara: [
    [/黒田|細川|加藤|竹中|田中|生駒/, /石田|島左近|蒲生|織田信高/],
    [/福島|可児/, /宇喜多|明石/],
    [/井伊|松平/, /宇喜多|明石|島津/],
    [/本多/, /島津|宇喜多/],
    [/藤堂|京極/, /大谷|平塚|戸田|木下/],
    [/寺沢|織田長益|織田有楽|古田|筒井/, /小西/],
    [/小早川|脇坂|朽木|小川|赤座|松尾山/, /大谷|平塚|戸田|木下/],
    [/浅野|池田|山内|有馬/, /毛利|吉川|長宗我部|長束|安国寺/],
  ],
  // 姉川（信長公記 巻三：東の野村＝織田と浅井、西の三田村＝徳川と朝倉の二正面。稲葉・氏家・安藤は浅井の横を突く。docs/fujin/anegawa.md「当たり」）
  anegawa: [
    [/坂井|池田|柴田|森|佐久間|木下|滝川|信長|織田の|織田 /, /浅井|磯野|阿閉|新庄|遠藤|長政/],
    [/稲葉|氏家|安藤/, /浅井|磯野|阿閉|新庄|遠藤|長政/],
    [/徳川|酒井|本多|石川|榊原|家康|丹羽/, /朝倉|前波|景健/],
  ],
  // 山崎（太閤記・通説：山崎の町の前で高山・中川と斎藤・阿閉・伊勢、淀川沿いで池田・加藤と津田、天王山で秀長・黒田と松田・並河。docs/fujin/t01_yamazaki.md「当たり」）
  t01_yamazaki: [
    [/高山|中川|堀秀政/, /斎藤|阿閉|伊勢|御牧/],
    [/池田|加藤/, /津田/],
    [/秀長|黒田/, /松田|並河/],
  ],
  // 賤ヶ岳（太閤記・通説：大岩山で中川と佐久間盛政、賤ヶ岳で桑山・丹羽と佐久間、秀吉の追い討ちは佐久間・拝郷・柴田の殿の毛受へ。docs/fujin/t02_shizugatake.md「当たり」）
  t02_shizugatake: [
    [/中川/, /佐久間|拝郷/],
    [/桑山|丹羽/, /佐久間|拝郷/],
    [/羽柴|秀吉/, /佐久間|拝郷|柴田|毛受/],
  ],
};

const tableOf = (rt) => { const id = rt.def && (rt.def.key || rt.def.id); return id && ATARI[id] || null; };
const textOf = (g) => { if (g._atTx === undefined) { const r = g._fjR; g._atTx = [g.name, r && r.name, r && r.row, r && r.lead].filter(Boolean).join(' '); } return g._atTx; };
// その組の相手の型の並び（無ければ null）。組ごとに一度だけ作る
export function atariFoes(rt, g) {
  if (g._atFo !== undefined && g._atFoT === rt) return g._atFo;
  const T = tableOf(rt); let out = null;
  if (T) { const tx = textOf(g); for (const [a, b] of T) { if (a.test(tx)) (out ||= []).push(b); else if (b.test(tx)) (out ||= []).push(a); } }
  g._atFo = out; g._atFoT = rt;
  return out;
}
export const atariIsFoe = (rt, g, o) => { const L = atariFoes(rt, g); if (!L || !o || o.team === g.team) return false; const tx = textOf(o); return L.some((re) => re.test(tx)); };

const live = (g) => g && g.units && !g.routed && !g.civ && g.team !== undefined && g.team <= 1 && g.count > 0;
function centerOf(g) {
  let x = 0, z = 0, n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
  return n > 1 ? { x: x / n, z: z / n, n } : null;
}
// 点 h から R m 内で一番近い、g の表の相手の組（{ g, c, d }）
export function atariFoeNear(rt, g, h, R) {
  if (!ATARI_ON || !atariFoes(rt, g)) return null;
  let best = null, bd = R;
  for (const o of rt.army.groups) {
    if (!live(o) || o.team === g.team || !atariIsFoe(rt, g, o)) continue;
    const c = centerOf(o); if (!c) continue;
    const d = Math.hypot(c.x - h.x, c.z - h.z); if (d < bd) { bd = d; best = { g: o, c, d }; }
  }
  return best;
}

const R_SEEK = 140;
export function atariTick(rt, dt) {
  if (!ATARI_ON || !tableOf(rt)) return;
  const F = rt.flags;
  if ((F._atT = (F._atT || 0) - dt) > 0) return;
  F._atT = 1;
  for (const g of rt.army.groups) {
    if (!live(g) || g.isPlayerSquad || g.noAI || g.scriptWatch || g.focusOnly) continue;
    if (g.focus && g.focus !== g._atU) continue;   // 筋書きが的を指した組は触らない
    const mine = g.focus && g.focus === g._atU;
    if (g.order !== 'attack' || g.marching || !atariFoes(rt, g)) { if (mine) { g.focus = null; g._atU = null; } continue; }
    const c = centerOf(g); if (!c) continue;
    const f = atariFoeNear(rt, g, c, R_SEEK);
    if (!f) { if (mine) { g.focus = null; g._atU = null; } continue; }
    // 的：相手の組の兵のうち、こちらの組の真ん中に一番近い者（一秒ごとに選び直す）
    let tu = null, td = Infinity;
    for (const u of f.g.units) { if (!u.alive || u.gone || u.fleeing || u.noTarget || u.opened) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < td) { td = d; tu = u; } }
    if (!tu) continue;
    g.focus = g._atU = tu;
  }
}
