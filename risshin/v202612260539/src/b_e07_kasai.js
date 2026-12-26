// 伊達家編「葛西・大崎一揆の戦い」（天正十八年〜十九年〔1590〜91〕・陸奥国 大崎・葛西領）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e07_kasai.md
//   史実：秀吉の奥州仕置で葛西・大崎の旧領に木村氏が入り、一揆が起きた。政宗は鎮圧に出たが、一揆を煽ったと疑われた（関与は諸説・『伊達治家記録』B・宮城県の解説 C）。数は推
//   仕組み「馬印の勢い」（date_uma.js）が裏目に出る：勢いが乗りすぎる（押し込みすぎ）と、味方が深追いして刃が鈍る。馬印を抑えて、暴れる側を静める。字・札・釦は足さない
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { allyGroup } from './bhelp.js';
import { umaTick as umaT } from './date_uma.js';
import { withCastle } from './light_castle.js';
import { palisade, kabukimon, nobori, yagura, village } from './props.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import { inViewSpot } from './spawn_sight.js';   // 12/25 クラウドし：林で外すのは画面に映っていない兵だけ（12/25 一番の禁止）   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

// 12/08 K834 クラウドる：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、丘・道・林・城の置き所・scene と地の広さ（groundHalf・moveLim）はここで通す。?k824=0 で前
const W7 = wideOf('e07_kasai');

const DATE = { flag: 'date', armor: 0x1c1a18 };
const IKKI = { flag: 'ashina', armor: 0x3a342c };
const SPAWN = { x: 150, z: 10 };
const WIND = [0.6, -0.2];
const MURA = { x: 40, z: 0 };       // 村
const SHIRO = { x: -80, z: -10 };   // 宮崎城
const SAKU = { x: -10, z: 14 };      // 一揆が道に組んだ柵（K652②）
const ATO = { x: -104, z: 30 };     // 佐沼から来る一揆の後詰を受ける所（K652②）
const SANUMA = { x: -146, z: 4 };   // 佐沼城の大手（K652②）
const KIMURA = { x: -126, z: -22 }; // 一揆に囲まれた木村吉清の手（K652⑥）
// K718/K655 11/27 クラウドか：場に城が一つも無く、曇りの野と林だけだった→宮崎城（SHIRO の北の丘の裾・大手は南の伊達を向く）と佐沼城の柵・門・櫓・村の家並みを足す
const MIYA = { x: -84, z: -52 };
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
// 宮崎城（加美町宮崎の城跡・笹谷の山城。一揆勢が籠もり、伊達勢が攻め落とした）。手本：加美町の解説（C）・同じ頃の奥州の土の城の型（土塁と柵・空堀・館）。
//   天守・石垣は出さない。曲輪の広さは推。+z が伊達の寄せる側。段の行き先（SHIRO・門の前）は城の外に残す
const MIYAZAKI_PLAN = {
  mon: 'ashina', name: '宮崎城', type: 'yamajiro', year: 1590, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 4,
  kuruwa: [
    { id: 'ni', name: '二の丸', level: -2, wall: 'saku', hp: 600, kind: 'ni', capacity: 80, fallbackTo: 'hon', defenseValue: .6,
      poly: rect(-20, 20, 2, 20), gapAt: [[0, 20], [-12, 20], [12, 20], [-20, 10], [20, 10], [0, 2], [-10, 2], [10, 2]], gapW: 8 },
    { id: 'hon', name: '本丸', level: 0, wall: 'dobei', hp: 900, kind: 'hon', capacity: 90, fallbackTo: null, defenseValue: 1,
      poly: rect(-14, 14, -22, -2), gapAt: [[0, -2], [-8, -2], [8, -2], [-14, -12], [14, -12]], gapW: 7 },
  ],
  koguchi: [{ id: 'ote', name: '大手門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [0, 20], rot: 0, w: 5, role: 'ote', maxFlow: 7, fireResistance: .35 }],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, 34], [0, 20], [0, 2], [0, -2], [0, -10]] }],
  hori: [{ kind: 'karabori', pts: [[-20, 24], [-5, 24]], w: 3, deep: 2.5 }, { kind: 'karabori', pts: [[5, 24], [20, 24]], w: 3, deep: 2.5 }],
  yagura: [{ id: 'ote', kind: 'monomi', at: [16, 16], rot: 0 }, { id: 'ote2', kind: 'monomi', at: [-16, 16], rot: 0 }, { id: 'hon', kind: 'monomi', at: [10, -18], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [0, -14], w: 10, d: 6, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
// 宮崎城の一揆の幟・佐沼城（一揆の最後の城）の柵と大手の門と櫓と幟・一揆の籠もる村の家並み
function scene(rt) {
  const W = rt.world;
  const mu = { x: MURA.x * W7, z: MURA.z * W7 }, sa = { x: SANUMA.x * W7, z: SANUMA.z * W7 }, mi = { x: MIYA.x * W7, z: MIYA.z * W7 };
  try { for (const [dx, dz] of [[-6, 22], [6, 22], [-18, 4], [18, 4], [-6, -6], [6, -6]]) rt.scene.add(nobori(W, mi.x + dx, mi.z + dz, 'ashina', 5.5)); } catch (e) { /* 幟が無くても戦は続ける */ }
  try {
    const x0 = sa.x - 28, x1 = sa.x - 10, z0 = sa.z - 14, z1 = sa.z + 14;
    for (const seg of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, sa.z - 3], [x1, sa.z + 3, x1, z1]]) rt.scene.add(palisade(W, seg, { solid: false, h: 2.8 }));
    rt.scene.add(kabukimon(W, x1, sa.z, 5.2, -Math.PI / 2, { doors: false }));
    for (const [dx, dz] of [[x1 - sa.x - 2, -9], [x1 - sa.x - 2, 9]]) rt.scene.add(yagura(W, sa.x + dx, sa.z + dz, { kind: 'ro', rot: -Math.PI / 2 }));
    for (const [dx, dz] of [[-14, -6], [-14, 6], [-24, 0], [-20, 10]]) rt.scene.add(nobori(W, sa.x + dx, sa.z + dz, 'ashina', 5.5));
  } catch (e) { /* 佐沼城が無くても戦は続ける */ }
  try { rt.scene.add(village(W, mu.x - 6, mu.z - 26, { n: 5, r: 14, fields: 4, smoke: 1, seed: 1590 })); } catch (e) { /* 村が無くても戦は続ける */ }
  if (!E07HAYASHI_OFF) try { rt.scene.add(village(W, MURA2.x * W7, MURA2.z * W7, { n: 4, r: 12, fields: 2, smoke: 1, seed: 1591 })); } catch (e) { /* 村が無くても戦は続ける */ }   // 12/25 K718⑥ 林の西の村
}
const base = (rt, dt) => umaT(rt, dt, { wIn: WIND, wOut: WIND, cap0: 0.6, windStep: 99 });
// 裏目：勢いが五割を超えると（押し込みすぎ）、付いてくる備の刃が鈍り、旗が荒れる。勢いは五割に抑えて戦うのが良い
const umaTick = (rt, dt) => {
  base(rt, dt);
  const F = rt.flags;
  if (F.ending || (F.mo || 0) <= 0.5) return;
  for (const g of F.allies || []) if (g && g.count && !g.fixed && g !== F.umaG) g.dmgMult = Math.min(g.dmgMult || 0.3, 0.14);
  F.ura = (F.ura || 0) + dt;
};

// 12/24 クラウドし（K718 紙⑩ ⑨「秀吉側の使者が来る」・見せ場「戦には勝つ。その直後『米沢を離れよ』と命じられる」）：
//   前は最後の段で「秀吉の使者」の台詞が出るだけで、使者は誰も来なかった→開戦の時から佐沼城の南の野（都から来る道の側・始めの所から四百m 余り先で見えない）に、
//   豊臣の桐の指物・金の母衣の使者の騎馬二騎を控えさせ（支度で作る・戦の中で形を作らない・兵は二人増えるだけ）、佐沼城の段の初めに本人の所へ馬を進め、
//   戦う間は本人の十四m 手前で待ち、一揆を静めた後の段で本人の脇（四m）へ寄って告げる。?e07shisha=0 で前
const E07SHISHA_OFF = typeof location !== 'undefined' && /[?&]e07shisha=0\b/.test(location.search);
function e07ShishaSetup(rt) {
  const A = rt.army; if (!A) return;
  const at = { x: (SANUMA.x + 20) * W7, z: (SANUMA.z + 70) * W7 };
  const g = A.addGroup({ team: 0, faction: 'toyotomi', name: '秀吉の使者', order: 'hold', formation: 'column', anchor: { ...at }, facing: 0, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.isRunner = true; g.noEngage = true;
  const us = A.spawn(g, [{ type: 'cavalry', n: 2, o: { x: at.x, z: at.z, heading: 0, flag: 'toyotomi', horo: 0xc9a227 } }]) || [];
  for (const u of us) { u.noTarget = true; u.keepReal = true; u.speed = Math.max(u.speed || 0, 10); }   // keepReal：遠い兵の間引き（depth_reserve pruneFar）で外さない
  if (us.length) { g.speed = 10; rt._e07shG = g; }
}
function e07Shisha(rt, F) {
  const g = rt._e07shG, D = F.dp; if (!g || !g.count || !D?.on || !rt.player?.u) return;
  const s = (e07_kasai.lightSteps || [])[D.i]; if (!s) return;   // 段の表（D.steps は共通の形に包まれて obj・say を持たない）
  const go = s.obj === '佐沼城の大手に籠もる一揆勢を静める' || s.say?.[0]?.[0] === '秀吉の使者';
  if (!go && !F._e07sh) return;
  F._e07sh = true;
  if ((F._e07shN = (F._e07shN || 0) - 1) > 0) return; F._e07shN = 15;   // 行き先は四分の一秒ごと
  const P = rt.player.u.pos, u = g.units.find((x) => x.alive); if (!u) return;
  const near = s.say?.[0]?.[0] === '秀吉の使者' ? 4 : 14;
  const dx = u.pos.x - P.x, dz = u.pos.z - P.z, L = Math.hypot(dx, dz) || 1;
  for (const v of g.units) if (v.alive) v._catchRun = L > near + 6 ? 10 : 0;   // 遠い兵の「かかれまでは歩み」（kakare.js）に縛られず、馬を駆けさせて追い付く
  if (L <= near + 1) return;
  // 持ち場（anchor）を行き先へ置き直して待たせる：隊の歩み（g.anchorSpeed）に縛られず、二騎とも自分の駆けで行き先へ寄る
  g.order = 'hold'; g.anchor = { x: P.x + dx / L * near, z: P.z + dz / L * near }; g.dest = null;
}

// 12/25 クラウドし（K718 紙⑩ ⑦「蒲生勢とも合流」）：前は木村父子の救い出しの段で「政宗と蒲生氏郷が救い出した」と書くだけで、蒲生の兵は一人も来ず、
//   佐沼城まで伊達だけで進んでいた→支度の時に木村の囲みの北（始めの所から三百m 余り先・見えない）へ蒲生氏郷の手（氏郷・侍二・足軽十・鶴の指物）を控えさせ、
//   救い出しの段の初めに北から歩いて寄せ、本人が囲みを破った後に着いて本人の後ろの備に加わり（F.allies・馬印の勢いで付いてくる）佐沼城まで並んで進む。
//   囲みを破るのは本人の仕事のまま（蒲生は加わるまで狙わず狙われず・斬り合わない K1497）。蒲生の刃は伊達の備より鈍い（0.2）。兵は十三人増えるだけ。?e07gamo=0 で前
const E07GAMO_OFF = typeof location !== 'undefined' && /[?&]e07gamo=0\b/.test(location.search);
const GAMO_GO = '一揆に囲まれた木村の手へ斬り込み、囲みを破る';
function e07GamoSetup(rt) {
  if (!rt.army) return;
  const at = { x: (KIMURA.x - 20) * W7, z: (KIMURA.z - 80) * W7 };
  const g = allyGroup(rt, { name: '蒲生氏郷の手', faction: 'gamo', flag: 'sashi:tsuru:#ece6d6:#201f1c', anchor: { ...at }, facing: 0, fixed: true, noAI: true, noRout: true, order: 'hold', aggro: 0, seekRange: 0, morale: 95, dmgMult: 0.2 },
    [busho('蒲生氏郷'), uS(2), uA(10)]);
  g.noEngage = true; g.noSleepFar = true;   // 遠い組の眠らせ（real_focus sleepFarFor）で十三人が六人に減っていた
  for (const u of g.units) { u.noTarget = true; u.keepReal = true; }   // 加わるまで狙われず、遠い兵の間引きで外さない
  rt._e07gmG = g;
}
function e07Gamo(rt, F) {
  const g = rt._e07gmG, D = F.dp; if (!g || !g.count || !D?.on || !rt.player?.u || F._e07gmJ) return;
  const L = e07_kasai.lightSteps || [];
  const J = L.findIndex((x) => x.obj === GAMO_GO);
  if (J < 0 || D.i < J) return;
  if ((F._e07gmN = (F._e07gmN || 0) - 1) > 0) return; F._e07gmN = 15;   // 四分の一秒ごと
  const P = rt.player.u.pos, c = g.center(); if (!c) return;
  if (!F._e07gm) {
    F._e07gm = true;
    g.fixed = false; g.noAI = false; g.order = 'hold'; g.dest = null; g.noGlide = true;   // 持ち場の滑り（glideHold）で寄せが止まらないよう
    rt.after(2.2, () => rt.say('見張り', '北に鶴の旗！　蒲生の手が寄せてくるぞ', 3), true);
  }
  // 救い出しの段の間は囲みの北二十m へ歩いて寄せる。段が済めば本人の方へ。本人の三十m 内へ来たら加わる
  const dest = D.i === J ? { x: KIMURA.x * W7, z: (KIMURA.z - 20) * W7 } : { x: P.x - 6, z: P.z - 10 };
  const dd = Math.hypot(c.x - dest.x, c.z - dest.z), dp = Math.hypot(c.x - P.x, c.z - P.z);
  g.anchor = dest;
  const run = D.i > J && dd > 24;   // 段が済んだ後に遅れていれば駆けて追い付く（隊の歩み g.speed にも縛られない）
  if (g._e07sp == null) g._e07sp = g.speed || 0;
  g.speed = run ? Math.max(g._e07sp, 9) : g._e07sp;
  for (const v of g.units) if (v.alive) v._catchRun = run ? 9 : 0;
  if (D.i === J || dp > 30) return;
  // 加わる：本人の後ろの備（馬印の勢いで付いてくる）
  F._e07gmJ = true;
  g.noGlide = false; g.noEngage = false; g.speed = g._e07sp; for (const u of g.units) { u.noTarget = false; u._catchRun = 0; }
  g.order = 'hold'; g.aggro = 12; g.seekRange = 18; g.dmgMult = 0.2;
  (F.allies || (F.allies = [])).push(g);
  rt.after(0.6, () => rt.say('蒲生氏郷', '伊達殿、遅れ申した。木村は無事か', 3), true);
  rt.after(3.8, () => rt.say('伊達政宗', '囲みは破った。蒲生殿、佐沼へは並んで参ろう', 3), true);
  rt.after(7.2, () => rt.say('片倉景綱', '殿、蒲生は殿の振る舞いを見ておりまする。馬印は静かに', 3.2), true);
}

// 12/25 クラウドし（K718 紙⑩ ⑤「一揆勢が林へ逃げる」⑥「別の村で再戦」）：前は宮崎城の一揆勢が最後の一人まで城の前で斬り合い、林へ逃げる者は無く、
//   佐沼の後詰の段の田の手もどこから来たか分からなかった→宮崎城の段で城の一揆勢（城の手と鉄砲）が四割五分まで減ったら、残りが崩れて南の林へ駆け込み（林の中で消える）、
//   佐沼への道の段の二の手は、林の西の村（家四軒）に集まり直した一揆として村の前から寄せる。段・印は増やさない（K1497）。?e07hayashi=0 で前
const E07HAYASHI_OFF = typeof location !== 'undefined' && /[?&]e07hayashi=0\b/.test(location.search);
const HAYASHI = { x: -78, z: 52 };    // 宮崎城の南の林
const MURA2 = { x: -126, z: 82 };     // 林の西の村（一揆が集まり直す）
const HAYASHI_GO = '馬印を急がせず、宮崎城の一揆勢を静める';
const HAYASHI_NAMES = new Set(['宮崎城の一揆勢', '一揆の鉄砲']);
const E07HYMIRU_OFF = typeof location !== 'undefined' && /[?&]e07hymiru=0\b/.test(location.search);
function e07Hayashi(rt, F) {
  const D = F.dp; if (!D?.on || F._e07hyE || !rt.army) return;
  if ((F._e07hyN = (F._e07hyN || 0) - 1) > 0) return; F._e07hyN = 15;   // 四分の一秒ごと
  const L = e07_kasai.lightSteps || [], J = L.findIndex((x) => x.obj === HAYASHI_GO);
  if (J < 0 || D.i < J) return;
  const gs = rt.army.groups.filter((g) => g.team === 1 && HAYASHI_NAMES.has(g.name) && g.count);
  const n = gs.reduce((t, g) => t + g.count, 0), H = { x: HAYASHI.x * W7, z: HAYASHI.z * W7 };
  if (!F._e07hy) {
    if (D.i === J) {   // 段の間は四割五分まで減るのを待つ。刻切れで段が済んだ時は、残った者をそのまま林へ逃がす
      F._e07hyM = Math.max(F._e07hyM || 0, n);
      if (F._e07hyM < 8 || n > F._e07hyM * 0.45) return;
    } else if (!n) { F._e07hyE = true; return; }
    F._e07hy = rt.t;
    for (const g of gs) {
      g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.dest = null; g.path = null; g.focus = null; g.fire = false;
      const c = g.center(), dx = H.x - c.x, dz = H.z - c.z, l = Math.hypot(dx, dz) || 1; g.fleeDir = { x: dx / l, z: dz / l };
      for (const u of g.units) if (u.alive && !u.isPlayer) { u.routIn = Math.random() * 0.6; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.keepReal = true; }
    }
    rt.after(0.4, () => rt.say('一揆の頭', '城はもう持たぬ！　林へ散れ！　村で落ち合え！', 3), true);
    rt.after(3.4, () => rt.say('組頭', '一揆が南の林へ逃げ込むぞ！', 2.8), true);
    rt.after(6.4, () => rt.say('片倉景綱', '殿、林を追うてはなりませぬ。林は一揆の庭にござる', 3.2), true);
  }
  // 走る向きを兵ごとに林へ据え直し、林に着いた者（四十秒で着かぬ者も）は木の間に消える
  let left = 0;
  for (const g of gs) for (const u of g.units.slice()) {
    if (!u.alive || u.isPlayer) continue;
    const dx = H.x - u.pos.x, dz = H.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
    // 12/25 クラウドし（kaito 12/25 一番の禁止「映っている兵が消える」）：前は林に着くか四十秒で、画面に映っていても外していた→映っていない者だけ外す
    //   （映っている者は林の中で走り続け、カメラが余所を向くか霧の奥になった時に外す）。?e07hymiru=0 で前
    if ((d < 9 || rt.t - F._e07hy > 40) && (E07HYMIRU_OFF || !inViewSpot(rt, u.pos.x, u.pos.z, 1.5))) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } continue; }
    u.moraleFleeDir = { x: dx / d, z: dz / d }; left++;
  }
  if (!left) F._e07hyE = true;
}

export const e07_kasai = withCastle(lightBattle(wideCfg(W7, {
  id: 'e07_kasai',
  date: '天正十八年（1590）十月　秋・曇り　陸奥国 葛西・大崎領',
  intro: '奥州仕置の後、葛西・大崎の旧領で一揆が起きた。政宗は鎮めに出るが、都では「政宗が煽った」と囁かれている。',
  history: '天正十八年（1590）、豊臣秀吉の奥州仕置の後、葛西・大崎の旧領で木村氏に対する一揆が起きた。政宗は鎮圧に出たが、一揆を煽ったと疑われた。関与の有無には諸説がある（『伊達治家記録』）。勢いのままに押し込めば、裏目に出る戦である。',
  sides: { a: { name: '伊達政宗の軍', mon: 'date', faction: 'date' }, b: { name: '葛西・大崎の一揆勢', mon: 'ashina', faction: 'ashina' } },
  force: { a: 3000, b: 5000 },
  allyLook: DATE, foeLook: IKKI,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.3,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1590, time: 'day', fogFar: 380, autumn: 0.7, sky: { wind: WIND, windStrength: 0.9, overcast: 0.6, mist: 0.2 },
    hills: [[SHIRO.x - 20, SHIRO.z, 40, 12], [150, -100, 60, 9], [0, 130, 60, 8]].map(([x, z, r, h]) => [x * W7, z * W7, r * W7, h]),
    paths: [{ pts: [[150, 10], [90, 6], [40, 0], [-30, -6], [-80, -10]].map(([x, z]) => [x * W7, z * W7]), w: 3 }],
    groves: [{ x: 70, z: 60, r: 34 * W7, n: Math.round(30 * W7) }, { x: 70, z: -60, r: 30 * W7, n: Math.round(26 * W7) }].concat(E07HAYASHI_OFF ? [] : [{ x: HAYASHI.x, z: HAYASHI.z, r: 20 * W7, n: Math.round(26 * W7) }]),   // 12/25 K718⑤ 一揆の逃げ込む林
    trees: Math.round(340 * W7), tufts: Math.round(2200 * W7),
    ...(W7 > 1 ? { groundHalf: Math.round(180 * W7), moveLim: Math.round(162 * W7) } : {}),
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 10, z: SPAWN.z - 12 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 12 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(8)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 1080秒の戦の上限で〔失〕（村の入口の受けが上限無しで241秒・どの段も上限まで）→上限の無い段は九十秒・各段の上限を詰めた（寄せの数は同じ）
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('一揆の火の手', '葛西と大崎の旧領で一揆が起き、政宗が鎮めに出る')), dur: 12, heal: 0, say: [
      ['片倉景綱', '殿、都の目がございます。一揆を煽ったと疑われてはなりませぬ', 3.4],
      ['伊達政宗', '分かっておる。旗は急がず進める。村を焼くな', 3.4]] },
    { kind: 'hold', at: MURA, label: '村の入口', obj: '村の入口で、打って出た一揆勢を受け止める', r: 16, dur: 60,
      title: '葛西・大崎', sub: '曇りの村道に、一揆の鬨の声が上がる',
      say: [['組頭', '百姓も多い！　槍の穂先を揃えて受けよ！', 3]],
      waves: [
        { t: 6, say: ['一揆の頭', '伊達も敵じゃ！　一歩も通すな！'], foes: [{ name: '一揆の先手', from: { x: MURA.x - 38, z: MURA.z }, list: [uS(2), uA(12)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　固まれ！'], foes: [{ name: '一揆の二の手', from: { x: MURA.x - 34, z: MURA.z + 16 }, list: [uS(2), uA(10)] }] }],
      reward: '一揆の先手を受け止めた' },
    // K652②（11/25 Sanae・10分）：一揆勢は道に柵を組み、城と村に籠もった（『貞山公治家記録』B）
    { kind: 'fight', at: SAKU, limit: 90, obj: '一揆が道に組んだ柵を払う', title: '道の柵', sub: '村道を、一揆の柵が塞ぐ',
      say: [['組頭', '柵の陰に鉄砲がおるぞ！　固まって押せ！', 3.2]],
      foes: [{ name: '柵の一揆勢', from: { x: SAKU.x - 12, z: SAKU.z - 6 }, list: [uS(2), uA(14)] }, { name: '柵の鉄砲', from: { x: SAKU.x - 18, z: SAKU.z + 10 }, list: [uS(1), uG(4)] }],
      reward: '道の柵を払った' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'fight', at: SHIRO, limit: 100, obj: '馬印を急がせず、宮崎城の一揆勢を静める', title: '宮崎城', sub: '押し込みすぎれば、味方が鈍る',
      say: [['片倉景綱', '殿、馬印を出しすぎてはなりませぬ。味方が付いてこられぬ', 3.2], ['伊達成実', '深追いは禁物じゃ！', 3]],
      foes: [{ name: '宮崎城の一揆勢', from: { x: SHIRO.x - 6, z: SHIRO.z }, list: [busho('一揆の頭', { mustLive: false, invuln: false }), uS(4), uA(18)] },
        { name: '一揆の鉄砲', from: { x: SHIRO.x - 12, z: SHIRO.z + 16 }, list: [uS(1), uG(6)] }],
      reward: '宮崎城の一揆勢を静めた' },
    // K652②：宮崎城が落ちると、一揆勢は佐沼城に集まった。伊達勢は佐沼城を攻めた（『貞山公治家記録』B）
    { kind: 'hold', at: ATO, label: '佐沼への道', obj: '佐沼城から出て来た一揆の後詰を、道で受け止める', r: 16, dur: 60, limit: 80,
      title: '佐沼の後詰', sub: '一揆は佐沼城に集まっている',
      say: [['伊達成実', '佐沼から一揆が出て来たぞ！　道を塞がせるな', 3.2]],
      waves: [{ t: 6, say: ['一揆の頭', '佐沼を落とさせるな！'], foes: [{ name: '佐沼の一揆の手', from: { x: ATO.x - 36, z: ATO.z }, list: [uS(2), uA(14)] }] },
        E07HAYASHI_OFF ? { t: 30, say: ['組頭', '横の田からも来る！'], foes: [{ name: '田の一揆勢', from: { x: ATO.x - 10, z: ATO.z + 36 }, list: [uS(1), uA(12), uG(3)] }] }
          : { t: 30, say: ['組頭', '林へ逃げた一揆が、南の村で集まり直したぞ！　村から来る！'], foes: [{ name: '村に集まった一揆勢', from: { x: MURA2.x + 10, z: MURA2.z - 14 }, list: [uS(1), uA(12), uG(3)] }] }],   // 12/25 K718⑥ 別の村で再戦
      reward: '佐沼から出た一揆の後詰を受け止めた' },
    // K652⑥（11/26 クラウドわ）逸話の段：一揆に囲まれた木村吉清・清久の父子を、政宗と蒲生氏郷が救い出した（天正十八年十一月・『伊達治家記録』B）。本人が囲みを斬り破る所は推
    { kind: 'fight', at: KIMURA, limit: 80, obj: '一揆に囲まれた木村の手へ斬り込み、囲みを破る', title: '木村父子の救い出し', sub: '新しい領主の木村が、一揆に囲まれている',
      say: [['木村吉清', '伊達殿か！　かたじけない、囲みが解けぬ！', 3], ['伊達政宗', '疑いを晴らすは、この槍じゃ。囲みを破れ！', 3.2], ['組頭', '木村の旗を守れ！　一揆を寄せるな！', 3]],
      foes: [{ name: '木村を囲む一揆勢', from: { x: KIMURA.x - 10, z: KIMURA.z - 8 }, list: [uS(2), uA(10)] }],
      reward: '木村父子の囲みを斬り破った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SAKU.x - 30, z: SAKU.z - 14 }, obj: '村の外れの田で、鎌と槍の一揆の百姓を追い散らす', max: 100, limit: 70,
      say: [['組頭', '百姓じゃが容赦はするな', 3.2]],
      foes: [{ name: '一揆の百姓', from: { x: SAKU.x - 18, z: SAKU.z - 26 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '村の外れの一揆を追い散らした' },
    { kind: 'hold', at: { x: SAKU.x + 20, z: SAKU.z + 20 }, label: '柵の道で、火', obj: '柵の道で、火を掛けに来る一揆の手を受け止める', r: 16, dur: 45, limit: 80,   // 11/27 クラウドか：上限が無く act bot がこの段で380秒止まり1080秒の失敗。ほかの受けの段と同じ110秒に
      say: [['見張り', '火を掛けに来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '火を掛ける一揆', from: { x: SAKU.x + 32, z: SAKU.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '火を掛ける一揆', from: { x: SAKU.x + 6, z: SAKU.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '柵の道を守った' },
    { kind: 'fight', at: { x: MIYA.x, z: MIYA.z + 28 }, obj: '宮崎城の門で、籠る一揆の侍を討つ', max: 100, limit: 70,
      say: [['伊達政宗', '門を破れ', 3.2]],
      foes: [{ name: '宮崎城の一揆の侍', from: { x: MIYA.x + 6, z: MIYA.z + 34 }, list: [uS(2), uA(9), uB(2)] }],   // 11/27 クラウドか：門の段が城の無い南の野（-80,34）だった→大手門の前へ
      reward: '宮崎城の門を破った' },
    { kind: 'fight', at: SANUMA, limit: 100, obj: '佐沼城の大手に籠もる一揆勢を静める', title: '佐沼城', sub: '一揆の最後の城',
      say: [['片倉景綱', '佐沼が一揆の最後の拠り所。ここを静めれば、葛西も大崎も静まりまする', 3.4]],
      foes: [{ name: '佐沼城の一揆勢', from: { x: SANUMA.x + 8, z: SANUMA.z }, list: [uS(3), uA(16)] }, { name: '佐沼の鉄砲', from: { x: SANUMA.x - 6, z: SANUMA.z + 16 }, list: [uS(1), uG(5)] }],
      reward: '佐沼城の一揆勢を静めた' },
    // K718（11/26）流れ⑨⑩：勝った直後、秀吉の使者が来て「米沢を離れよ」と転封を告げる（勝って領地を失う）
    { kind: 'rest', dur: 18, heal: 0, say: [
      ['秀吉の使者', '関白殿下の仰せじゃ。一揆の騒ぎは伊達の仕業との疑いあり。米沢・長井・信夫・伊達の旧領を召し上げ、葛西・大崎の地へ移られよ', 4],
      ['伊達成実', '勝ったばかりで、旧領を取り上げられるのか……', 3.2],
      ['伊達政宗', '……承った。米沢を離れる', 3.2]] },
  ],
  setup: (rt) => { scene(rt); if (!E07SHISHA_OFF) e07ShishaSetup(rt); if (!E07GAMO_OFF) e07GamoSetup(rt); },   // 12/24 K718⑨：秀吉の使者の騎馬
  update: (rt, dt) => { umaTick(rt, dt); if (!E07SHISHA_OFF) e07Shisha(rt, rt.flags); if (!E07GAMO_OFF) e07Gamo(rt, rt.flags); if (!E07HAYASHI_OFF) e07Hayashi(rt, rt.flags); },
  win: {
    banner: '勝って、米沢を失う', sub: '一揆は静まった。だが秀吉の使者は、米沢を離れて岩出山へ移れと命じた', award: '馬印を抑えて、一揆を静めた',
    say: [['伊達成実', '一揆勢、降ってまいります', 3.2],
      ['伊達政宗', '……都へ釈明に行かねばならぬな', 3.4], /* 12/25 K494：鶺鴒の花押・金の磔柱（『伊達治家記録』ほか） */ ['伊達政宗', '一揆へ宛てた書状が出たなら、こう申す。わしの花押の鶺鴒には、針で目を開けてある、と', 4.6], ['伊達成実', '殿は金箔の磔柱を行列の先に立てて、都へ上るおつもりじゃ', 3.8]],
  },
})), { plan: MIYAZAKI_PLAN, at: { x: MIYA.x * W7, z: MIYA.z * W7 }, lift: 4, team: 1, life: false });
e07_kasai.camPull = 1.6;
export default e07_kasai;
deepDef('e07_kasai', e07_kasai);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
