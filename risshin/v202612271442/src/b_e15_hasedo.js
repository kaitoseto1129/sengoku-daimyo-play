// 伊達家編「長谷堂城救援（出羽合戦）」（慶長五年九月〔1600〕・出羽国 山形盆地 長谷堂）。軽い型（light_battle.js）。紙は docs/house_date.md ⑥・docs/fujin/e15_hasedo.md（K647・11/25 Sanae）
//   出所：『貞山公治家記録』（B）・山形市の解説（C）。上杉景勝・直江兼続に攻められた最上義光を、政宗が留守政景の援軍で助けた。関ヶ原の結果が届くと、上杉は退いた。数は推（援軍約3千・上杉約2万。clans_75_1121.md の表は1万対2万・要確認）
//   仕組み「馬印の勢い」（date_uma.js）：はじめは向かい風で勢いが乗らない（上限三割）。関ヶ原の知らせが届いて風が追い風に回ると、勢いが乗って上杉を追う。字・札・釦は足さない
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { withCastle } from './light_castle.js';
import { HASEDO_PLAN } from './castles/hasedo.js';
import { hasedoLand, HASEDO_LAND, HASEDO_CASTLE_AT, HASEDO_TIMESLIP, hasedoPaddy, hasedoView, HASEDO_UESUGI_GUNS, HASEDO_UESUGI_BOWS, HASEDO_SHIMURA, HASEDO_MOGAMI_GOZUME } from './b_u15_hasedo.js';   // K651：上杉編 u15 の長谷堂の地面と城をそのまま使う（同じ戦は一つの戦場に）
// 11/25 K651（kaito「家どうしの同じ戦も一つの戦場に。良い方を元にする」）：前の別の地面（城の無い野と川）をやめ、上杉編 u15 の長谷堂
//   （菅沢山・長谷堂城・道と杉の森）に載せた。伊達の援けは山形の側（東）から来て、城の前で菅沢山から寄せる上杉を受け、
//   関ヶ原の知らせで退く上杉を退き口（u15 の殿の道）まで追う。風は初め向かい（西から東）、知らせの後は追う向き（+z）に回る
import { umaTick as umaT } from './date_uma.js';
import { sideGuard } from './guard_refill.js';
import { wideOf, wideCfg } from './field_wide.js';
import { UX } from './unit_x.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
// K834（12/09 クラウドす）：u15 は広げ済みで e15 だけ前の広さだった。共通の倍（?k824=0・?k824=e15_hasedo で前）。cfg の x,z は wideCfg、
//   地面・深田・遠くの陣・城の置き所は u15 と同じ口（hasedoLand・hasedoPaddy・hasedoView の k）で、馬印の押し出しの所はここで掛ける
const WK = wideOf('e15_hasedo');

const DATE = { flag: 'date', armor: 0x1c1a18 };
const FOE = { flag: 'ashina', armor: 0x24323a };
const SPAWN = { x: 90, z: -10 };       // 山形の側（東）から来た伊達の援け
const WIND = [1, 0.1];                 // 向かい風（西から東へ吹く・伊達は西へ進む）
const WOUT = [0.1, 1];                 // 知らせの後の追い風（退く上杉を追う +z の向き）
const FRONT = { x: 10, z: -44 };       // 長谷堂城の手前（菅沢山から寄せる上杉を受ける所）
const GOAL = { x: 14, z: 64 };         // 上杉の退き口（u15 の退く道の口の先）
const FUKADA = { x: -6, z: -20 };      // 長谷堂城の前の深田（K652②）
const SHINGARI = { x: 20, z: 96 };     // 退く上杉の殿（前田利益・水原親憲の鉄砲・K652②）
// 12/08 K823 クラウド（15分設計 M1〜M10 の順）：段を足した K674 の二つ（手前の道・深田の畦）が退き口の後ろに付いていて、上杉を追った後に城の前へ戻る順だった
//   （act bot は退き口の後の「手前の道」で敵が政宗の本陣へ流れ、追って段の場を外れて負け）。段は作り直さず並べ替える：手前の受け→手前の道→深田→畦→（知らせ）馬印→殿の槍→荷駄→殿の鉄砲→遅れた組→辻。
//   荷駄の段は退く道の脇（退き口の先）へ移す。?e15old=1 で前の並び
// 12/24 K718：関ヶ原の知らせを運ぶ使番の騎馬（開戦の時から旗本の脇に一騎・兵の数は一人増えるだけ・支度で作るので戦の中で形を作らない）
function e15HyoSetup(rt) {
  const F = rt.flags, A = rt.army, a0 = F.allies?.[0];
  if (!A) return;
  const at = a0?.anchor ? { x: a0.anchor.x + 6, z: a0.anchor.z - 4 } : { x: (SPAWN.x + 8) * WK, z: SPAWN.z * WK };
  const g = A.addGroup({ team: 0, faction: 'date', name: '使番', order: 'hold', formation: 'column', anchor: { ...at }, facing: -Math.PI / 2, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.isRunner = true; g.noEngage = true;
  const [u] = A.spawn(g, [{ type: 'cavalry', n: 1, o: { x: at.x, z: at.z, heading: -Math.PI / 2, flag: null, horo: 0xb3261c } }]) || [];   // 母衣は赤（脇の母衣衆の白と分ける＝遠くからの知らせの一騎と見える）
  if (u) { u.noTarget = true; u.speed = Math.max(u.speed || 0, 8); g.speed = 9; rt._e15hyoG = g; rt._e15hyoHome = at; }
}
function e15Hyo(rt, F) {
  const g = rt._e15hyoG, D = F.dp; if (!g || !g.count || !D?.on) return;
  const P = rt.player.u.pos, i = D.i;
  if (i >= 4 && i <= 6 && !F._e15hyoBack) {
    if (i === 6 && F._e15hyoT == null) F._e15hyoT = rt.t;
    if (i === 6 && rt.t - F._e15hyoT > 6) { F._e15hyoBack = true; g.order = 'move'; g.dest = { ...rt._e15hyoHome }; return; }
    F._e15hyo = true;
    if ((F._e15hyoN = (F._e15hyoN || 0) - 1) > 0) return; F._e15hyoN = 15;   // 行き先は四分の一秒ごとに本人の脇（四m）へ
    const u = g.units.find((x) => x.alive); if (!u) return;
    const dx = u.pos.x - P.x, dz = u.pos.z - P.z, L = Math.hypot(dx, dz) || 1;
    g.order = 'move'; g.dest = { x: P.x + dx / L * 4, z: P.z + dz / L * 4 };
  }
}
const E15HYO_OFF = typeof location !== 'undefined' && /[?&]e15hyo=0\b/.test(location.search);
const E15OLD = typeof location !== 'undefined' && /[?&]e15old=1\b/.test(location.search);
// 12/25 クラウドし（K718 e15 長谷堂 ⑨最上軍が追撃 ⑩伊達隊は側面を守る）：知らせの後も最上の後詰と城兵は退き口の手前に立ったままで、追うのは本人の組だけだった→
//   殿の槍の段（D.i 7）から、最上の後詰・志村の城兵は退いて行く上杉の群れの後ろ（本人の三十m より先）へ駆けて追い、留守・成実の手は本人の左右二十m に出て外を向いて脇を固める。
//   最上は斬り合いに寄らず追うだけ（段の敵は本人が討つ）。fixed＝馬印に付いて来る手（date_uma.js）に引かれない。?e15tsui=0 で前
const E15TSUI = !E15OLD && !(typeof location !== 'undefined' && /[?&]e15tsui=0\b/.test(location.search));
function e15Tsui(rt, F) {
  const D = F.dp, P = rt.player?.u; if (!E15TSUI || !D?.on || D.i < 7 || !P?.alive || F.ending) return;
  if ((F._e15tsN = (F._e15tsN || 0) - 1) > 0) return; F._e15tsN = 30;   // 一・五秒ごと
  if (!F._e15tsSay) { F._e15tsSay = true; rt.after(1.5, () => rt.say('留守政景', '追いは最上殿に任せよ。伊達の者は横を固めよ。脇から直江の鉄砲が来るぞ', 3.4), true); }
  const al = F.allies || [], lim = (rt.world?.moveLim || 220 * WK) - 12, cl = (v) => Math.max(-lim, Math.min(lim, v));
  // 退いて行く上杉（崩れて北へ逃げる組）の真ん中。本人の三十m より先の物だけ
  let sx = 0, sz = 0, n = 0;
  for (const q of rt.army.groups) if (q.team !== P.team && q.count && (q.routed || q.order === 'flee')) { const c = q.center?.(); if (c && c.z > P.pos.z + 30) { sx += c.x; sz += c.z; n++; } }
  const tx = n ? sx / n : P.pos.x, tz = Math.max(n ? sz / n - 10 : 0, P.pos.z + 40);
  [[4, -8], [5, 8]].forEach(([k, dx]) => {
    const a = al[k]; if (!a || !a.count || a.routed) return;
    a.fixed = true; a.noAI = false; a.stay = false; a.noEngage = true; a.calm = false; a.speed = Math.max(a.speed || 0, 4.4);
    const d = { x: cl(tx + dx), z: cl(tz) }; a.anchor = { ...d }; a.order = 'move'; a.dest = d; a.facing = 0;
  });
  [[1, -20], [2, 20]].forEach(([k, dx]) => {
    const a = al[k]; if (!a || !a.count || a.routed) return;
    const d = { x: cl(P.pos.x + dx), z: cl(P.pos.z + 4) }, c = a.center?.();
    a.fixed = true; a.noAI = false; a.stay = false; a.speed = Math.max(a.speed || 0, 4.4); a.anchor = { ...d }; a.facing = dx < 0 ? -Math.PI / 2 : Math.PI / 2;
    if (!c || Math.hypot(c.x - d.x, c.z - d.z) > 6) { a.order = 'move'; a.dest = { ...d }; } else { a.order = 'hold'; a.dest = null; }
  });
}
// 12/25 16 UTC クラウドし（K718 e15 長谷堂 ⑤城方が打って出る ⑥直江軍が押し返す）：深田の段は志村光安の「城の者、打って出よ」の台詞だけで、
//   志村の城兵は開戦の時から本人の後ろに付いて歩き、大手口から一度も打って出ず、深田の上杉とも斬り合わなかった→深田の段まで城兵は大手口の外に控え、
//   段に入ったら深田の上杉勢へ駆けて斬りかかる（相 deru）。支度の時から菅沢山の裾に控えていた直江の押し返しの手が手前の道の段のうちに深田の南の裾まで下りて控え、深田の段の三秒目から寄せ、二十二秒の後
//   （または城兵が六割を割ったら）城兵へ打ちかかり、城兵は大手口へ押し戻される（相 osu）。押し返しの手は城兵を大手口まで追って、菅沢山の裾へ引き上げる（兵は消さない・相 hiku）。
//   深田と畦の二つの段のうちに打って出て押し戻され、畦の段の後は城兵は前のとおり馬印に付いて来る。?e15deru=0 で前
const E15DERU = !E15OLD && !(typeof location !== 'undefined' && /[?&]e15deru=0\b/.test(location.search));
const OSU_AT = { x: FUKADA.x - 14, z: FUKADA.z - 62 };   // 直江の押し返しの手が控える菅沢山の裾（深田の南）
const OSU_MAE = { x: FUKADA.x - 14, z: FUKADA.z - 30 };  // 手前の道の段のうちに下りて来て控え直す所
function e15DeruSetup(rt) {
  const A = rt.army; if (!A) return;
  const at = { x: OSU_AT.x * WK, z: OSU_AT.z * WK }, fac = (A.groups || []).find((q) => q.team === 1)?.faction || 'uesugi';
  const g = A.addGroup({ team: 1, faction: fac, name: '直江の押し返しの手', order: 'hold', formation: 'line', anchor: { ...at }, facing: 0, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.noEngage = true; g.fixed = true; g.stay = true;
  for (const u of A.spawn(g, [{ type: 'samurai', n: 2, o: { x: at.x, z: at.z, heading: 0 } }, { type: 'ashigaru', n: 10, o: { x: at.x, z: at.z, heading: 0 } }]) || []) u.noTarget = true;   // 控える間は狙いの的にしない（本人が寄って斬り合いを始めない）
  rt._e15osuG = g; rt._e15osuHome = at;
}
function e15Deru(rt, F, dt) {
  const D = F.dp, S = F.allies?.[5], P = rt.player?.u; if (!E15DERU || !D?.on || !S || !P) return;
  const home = rt._e15shiroHome || (rt._e15shiroHome = S.center?.() ? { x: S.anchor?.x ?? S.center().x, z: S.anchor?.z ?? S.center().z } : null); if (!home) return;
  const O = rt._e15osuG, cen = (g) => g?.center?.();
  if (D.i === 2 && O?.count && !rt._e15osuMae) { rt._e15osuMae = true; const d = { x: OSU_MAE.x * WK, z: OSU_MAE.z * WK }; O.stay = false; O.anchor = { ...d }; O.order = 'move'; O.dest = d; }   // 手前の道の段のうちに深田の南の裾まで下りて控える
  if (D.i < 3) { if (S.count) { S.fixed = true; S.stay = true; S.order = 'hold'; S.dest = null; S.anchor = { ...home }; S.facing = Math.PI; } return; }
  const E = F.e15deru || (F.e15deru = { ph: 'deru', t0: rt.t, n0: S.count || 1 });
  if (D.i > 4 && E.ph !== 'owari') { E.ph = 'owari'; S.fixed = false; S.stay = false; S.noEngage = false; if (O?.count) { O.noEngage = true; O.noAI = true; O.order = 'move'; O.dest = { ...rt._e15osuHome }; } return; }
  if (E.ph === 'owari') return;
  if ((E.n = (E.n || 0) - 1) > 0) return; E.n = 10;   // 半秒ごと
  const el = rt.t - E.t0;
  // 打ちかかる先は今の段の敵の組（深田・畦の段）の、大手口に一番近いもの
  let fu = null, fd = 1e9; for (const q of D.cur?.groups || []) { const c = q.count && q.center?.(); if (!c) continue; const d = Math.hypot(c.x - home.x, c.z - home.z); if (d < fd) { fd = d; fu = q; } }
  if (E.ph === 'deru') {
    if (!E.say) { E.say = true; rt.say('志村光安', '大手の門を開けよ！　城の者、打って出よ！', 3.2); }
    const c = cen(fu) || { x: (FUKADA.x - 6) * WK, z: FUKADA.z * WK };
    S.fixed = true; S.stay = false; S.noAI = false; S.noEngage = false; S.speed = Math.max(S.speed || 0, 4.6); S.anchor = { x: c.x, z: c.z }; S.order = 'move'; S.dest = { x: c.x, z: c.z };
    if (el > 3 && O?.count) { O.stay = false; O.noAI = true; O.noEngage = true; O.speed = Math.max(O.speed || 0, 4.4); const d = { x: c.x - 6, z: c.z - 18 }; O.anchor = { ...d }; O.order = 'move'; O.dest = d; }   // 菅沢山の裾から深田の南へ寄せて来る
    if (el > 22 || S.count < E.n0 * 0.6) { E.ph = 'osu'; E.t1 = rt.t; rt.say('直江兼続', '城兵が出たぞ。押し戻せ！　門へ追い込め！', 3.2); }
    return;
  }
  const cs = cen(S), dHome = cs ? Math.hypot(cs.x - home.x, cs.z - home.z) : 0;
  if (E.ph === 'osu') {
    if (!E.say2 && rt.t - E.t1 > 3) { E.say2 = true; rt.say('志村光安', '直江の新手じゃ！　門へ退け、城を空けるな！', 3.2); }
    S.noEngage = true; S.anchor = { ...home }; S.order = 'move'; S.dest = { ...home }; S.facing = Math.PI;
    if (O?.count && cs) { if (!E.tg) { E.tg = true; for (const u of O.units) u.noTarget = false; } O.noAI = true; O.noEngage = false; O.aggro = 30; O.seekRange = 24; O.speed = Math.max(O.speed || 0, 4.4); const d = { x: cs.x, z: cs.z - 6 }; O.anchor = { ...d }; O.order = 'move'; O.dest = d; }
    if (dHome < 8 || rt.t - E.t1 > 24) { E.ph = 'hiku'; S.order = 'hold'; S.dest = null; S.noEngage = false;
      if (O?.count) { O.noEngage = true; O.noAI = true; O.order = 'move'; O.dest = { ...rt._e15osuHome }; O.anchor = { ...rt._e15osuHome }; for (const u of O.units) { u.target = null; u.noTarget = true; } } }
  }
}
function e15Steps(S) {
  if (E15OLD) return S;
  const michi = { ...S[6], foes: S[6].foes.map((f) => ({ ...f, hunt: true })) };   // 手前の道の上杉の足軽は本人へ懸かる（東の政宗の旗本へ流れない）
  const nida = { ...S[8], at: { x: GOAL.x + 16, z: GOAL.z + 20 }, foes: S[8].foes.map((f) => ({ ...f, from: { x: GOAL.x + 28, z: GOAL.z + 8 } })) };
  // 深田の畦の持ち場は前の (-26,0) が長谷堂城の大手曲輪の塀の内で、上杉と塀越しに組み合って動けなくなった（描かずの通し）→ 城の東の塀の外の田の畦へ
  const AZE = { x: FUKADA.x + 4, z: FUKADA.z + 22 };
  const aze = { ...S[7], at: AZE, waves: [{ ...S[7].waves[0], foes: S[7].waves[0].foes.map((f) => ({ ...f, from: { x: AZE.x - 6, z: AZE.z - 12 } })) },
    { ...S[7].waves[1], foes: S[7].waves[1].foes.map((f) => ({ ...f, from: { x: AZE.x + 14, z: AZE.z - 30 } })) }] };
  // 深田の上杉勢と鉄砲の出所は、長谷堂城の大手曲輪の南の塀ぎわ（-20,-30・-28,-14）から深田の南へ（追った act bot が大手の口から塀の内へ入り、出られず止まった）
  const fukada = { ...S[2], foes: [{ ...S[2].foes[0], from: { x: FUKADA.x - 6, z: FUKADA.z - 18 } }, { ...S[2].foes[1], from: { x: FUKADA.x + 4, z: FUKADA.z - 24 } }] };
  // 知らせの後の斬り合いの段（馬印・荷駄・殿の鉄砲・遅れた組）の上杉も本人へ懸かる（後ろの政宗の旗本〔東の山形の側・動かない〕へ流れ、追った act bot が段の場を外れて負けた）
  const hunt = (s) => ({ ...s, foes: s.foes.map((f) => ({ ...f, hunt: true })) });
  return [S[0], S[1], michi, fukada, aze, S[3], { ...S[4], limit: 110, foes: S[4].foes.map((f, k) => k === 0 ? { ...f, hunt: true } : f) }, S[5], { ...hunt(nida), limit: 110 }, hunt(S[9]), { ...hunt(S[10]), limit: 110 }, { ...S[11], limit: 110 }];   // 最後の二つは殿の先・道の辻と場が遠い（刻限七十秒では着く前に切れた）
}
// 12/26 JPjoy K1325 不具合2（道の辻の段）：本物の兵の上限で追手の組は二人ずつになり、「四人より少ない組は崩れる」の決まりですぐ背を向けるか、本人へ着く前に
//   味方に討たれて、先に辻へ着いて待つ本人には相手が来ず「持ち場の務めを果たせず」で負けた（やり直しても生きた追手が居ない）。この段の追手は本人を狙って寄せ、
//   崩れず、とどめは本人の手でだけ付く（味方は手傷まで・busho_shini.js と同じ命の下限）。出し方・兵の数・守る秒・勝ち負けの決めは同じ。段が替われば元へ戻す。?g1226e15t=0 で前
const E15TJ = !(typeof location !== 'undefined' && /[?&]g1226e15t=0\b/.test(location.search));
const TSUIGEKI = '引き返す上杉の手';
function e15Tsuji(rt) {
  const D = rt.flags.dp, C = D?.on ? D.cur : null, P = rt.player?.u;
  const now = E15TJ && C && !rt.over ? C.groups.filter((g) => g?.name?.startsWith(TSUIGEKI)) : [];
  for (const g of rt._e15tj || []) if (!now.includes(g)) { g._k1433 = false; g.focus = null; g.focusOnly = g.focusMeFirst = false; for (const u of g.units) UX(u)._shiniFloor = 0; }   // 段が済んだ組は元へ
  rt._e15tj = now;
  for (const g of now) {
    if (!g.count || g.routed) continue;
    g._k1433 = true; g.noRout = true;   // _k1433：b_depth の「四人より少ない組・刻の過ぎた組は崩す」を掛けない
    // 本人だけを狙う（途中の味方に掛かって止まらない）。行軍の号令のままだと遠くで足が止まったので寄せの号令へ
    g.focus = P?.alive ? P : null; g.focusOnly = !!g.focus; g.focusMeFirst = true; g.focusMeRange = 999;
    if (g.focus && g.order !== 'attack') g.order = 'attack';
    for (const u of g.units) UX(u)._shiniFloor = 0.15;
  }
  // 二人以下の組は b_depth が「尽きた」と数えるので、刻限の切りが掛からず段が止まる。刻限（段の limit）が来たら同じ打ち切りの印を立てる（した事の決めは b_depth のまま）
  if (now.some((g) => g.count && !g.routed) && C.s.limit != null && rt.t - C.t0 - (C.back || 0) > C.s.limit && rt.canFailMission()) C.timeout = true;
}
// 12/26 JPjoy K1325 不具合3：直江兼続はこの戦で死んでいないのに、味方に討たれて「直江兼続 討ち死に」と出た。討てない将（mustLive）にして、
//   手傷を負ったら一呼吸の後、馬で退き口の向き（知らせの後の上杉の退く向き WOUT）へ駆け去る。消さない（戦場の端で画の外の時だけ共通の逃げる兵の道で外れる）。?g1226naoe=0 で前
const E15NAOE = !(typeof location !== 'undefined' && /[?&]g1226naoe=0\b/.test(location.search));
function e15Naoe(rt) {
  if (!E15NAOE || (rt._e15naoN = (rt._e15naoN || 0) - 1) > 0) return; rt._e15naoN = 6;
  let u = rt._e15nao;
  // 厚みの新手（三の手）が同じ名の将を出し直すので（units.js oneOfName が前の一人を下げる）、今戦場に居る方を見る
  if (!u || u.gone || !u.alive) { u = rt._e15nao = rt.army.units.find((q) => q.name === '直江兼続' && q.alive && !q.gone && q.team !== rt.player.u.team) || null; if (!u) return; }
  if (!(u.woundOut || u.group?.routed)) return;
  rt._e15naoAt ??= rt.t + 1.5;
  if (rt.t < rt._e15naoAt) return;
  u.fleeing = true; u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.fleeT ??= rt.army.time;
  u.moraleFleeDir ||= { x: WOUT[0], z: WOUT[1] };
}
// 段の敵の組の名（退かせる時に左右の遠くの備と分ける）
const E15FOES = ['遠くの備', '上杉の鉄砲', '上杉の弓衆', '上杉の先手', '上杉の二の手', '上杉の足軽', '深田の上杉', '直江兼続の本隊', '前田利益の手', '水原親憲の鉄砲', '荷駄の上杉の兵', '殿の鉄砲の列', '殿の槍', '遅れた上杉の組', '引き返す上杉の手'];
const umaTick = (rt, dt) => umaT(rt, dt, { wIn: WIND, wOut: WOUT, cap0: 0.3, windStep: E15OLD ? 2 : 4 });   // 知らせ（風の変わり）は馬印の段から（並べ替えの後は四つ目の任務の後）   // K652②：深田の段を足したので、知らせ（風の変わり）は二つ目の段の後

export const e15_hasedo = withCastle(lightBattle(wideCfg(WK, {
  id: 'e15_hasedo',
  date: '慶長五年（1600）九月　秋・晴れ　出羽国 山形盆地 長谷堂',
  intro: '関ヶ原の年の秋。上杉に攻められた最上義光を助けるため、政宗は援軍を山形盆地へ送った。',
  history: '慶長五年（1600）九月、上杉景勝の将・直江兼続は最上義光の長谷堂城を攻めた。伊達政宗は留守政景らを援軍に送ったが、関ヶ原で西軍が敗れた知らせが届くと、上杉は退き、最上と伊達の軍が追った（『貞山公治家記録』）。数は諸説ある。',
  sides: { a: { name: '伊達の軍', mon: 'date', faction: 'date' }, b: { name: '上杉の軍（直江兼続）', mon: 'ashina', faction: 'ashina' } },
  force: { a: 3000, b: 20000 },
  allyLook: DATE, foeLook: FOE,
  playerTaken: 0.45,   // 11/25 K651：長谷堂の地面（城の前の田と道）で act bot の一回目（信長で出陣）が上杉の先手に89秒で倒れた → 0.55→0.45（c07 と同じ手）
  thick: true,
  allyDmg: 0.22,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  setup(rt) { hasedoPaddy(rt, WK); hasedoView(rt, 1, WK); if (!E15OLD && !E15HYO_OFF) e15HyoSetup(rt); if (E15DERU) e15DeruSetup(rt); },   // 12/24 K718：関ヶ原の知らせを運ぶ使番の騎馬を旗本の脇に
  //   11/25 せ K657②：城の前の深田の水面（u15 と同じ）・K661：遠くの陣も u15 と同じ（上杉が敵の側）
  world: { ...hasedoLand(WK), sky: { ...(HASEDO_LAND.sky || {}), wind: WIND, windStrength: 0.9, overcast: 0.3, mist: 0.2 } },   // 地面は u15・風は馬印の勢いの仕組み（date_uma.js）の分だけ

  allyFace0: true,   // K711②：味方の備の向きは前のまま（light_battle.js faceOf）
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '留守政景の手', at: { x: SPAWN.x - 8, z: SPAWN.z - 14 }, list: [busho('留守政景'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 8, z: SPAWN.z + 14 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(6)] },
    // K718⑬（11/27 せ）：紙の「主役は最上軍」②最上軍と合流 ⑤城方が打って出る ⑨最上軍が追撃。今まで最上の兵が一人もいなかった。
    //   旗は u15 と同じ一文字（最上の二つ引両が手元の紋に無いため）。山形の側の後詰と、大手口（城の -28）の外へ打って出た城兵（志村光安・塀の内に置くと上杉が塀越しに詰まる）
    //   K661：後詰と城兵は u15 の山形街道・麓の田の敵と同じ所・同じ数（b_u15_hasedo.js の HASEDO_MOGAMI_GOZUME・HASEDO_SHIMURA）
    { name: '最上義光の後詰', flag: 'ichimonji', at: { ...HASEDO_MOGAMI_GOZUME.at }, list: [busho('最上義光'), ...HASEDO_MOGAMI_GOZUME.list()] },
    { name: '志村光安の城兵', flag: 'ichimonji', at: { ...HASEDO_SHIMURA.at }, list: [busho('志村光安'), ...HASEDO_SHIMURA.list()] },
  ],
  // 11/27 せ：K674 で段を足した後、act bot が三回とも1080秒の打ち切りで失敗（直す前も同じ）→ 深田の畦に上限を付け、後ろの段の上限を詰めた
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 924秒＝長すぎ（どの段も上限まで）→上限の無い段は九十秒・九十秒を越える上限を九十秒に（寄せの数は同じ）
  steps: e15Steps([
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('長谷堂の救援', '直江の大軍が最上の城を囲み、伊達の援軍が向かう')), dur: 15, heal: 0, say: [
      ['留守政景', '殿の名代で、山形の最上殿を助けに参りました。上杉は二万、手強うございます', 3.4],
      ['伊達政宗', '政景、無理はするな。最上の城が持てばよい', 3.2], /* 12/25 K494：母 義姫の書状 */ ['伊達政宗', '母上からも文が来た。山形を見捨てるな、と', 3.2],
      ['最上義光', '伊達の援け、かたじけない。長谷堂は上杉に囲まれておる。共に先手の横を突こうぞ', 3.4]] },
    { kind: 'hold', at: FRONT, label: '長谷堂の手前', obj: '長谷堂の手前で、上杉の先手を受け止める', r: 16, dur: 60,
      title: '長谷堂の手前', sub: '向かい風の中、上杉の先手が寄せる',
      say: [['組頭', '風が向かいじゃ！　田の畦を外すな！', 3.2]],
      waves: [
        // K661：u15 の本人の脇の上杉の鉄砲衆十挺・弓衆八張が、菅沢山の陣の同じ所から寄せる（前は上杉に弓が一張も無かった）
        { t: 4, say: ['見張り', '菅沢山から上杉の鉄砲と弓が下りて来る！'], foes: [{ name: '上杉の鉄砲衆', from: { ...HASEDO_UESUGI_GUNS.at }, list: HASEDO_UESUGI_GUNS.list() },
          { name: '上杉の弓衆', from: { ...HASEDO_UESUGI_BOWS.at }, list: HASEDO_UESUGI_BOWS.list() }] },
        // K652（11/25 Sanae）：寄せの刻は段の始めから数える。山形の側から長谷堂の手前まで八十余m あり、信長で出陣（旗本百人を連れて歩く）の act bot は
        //   着く前の野で上杉の先手に囲まれて79秒・89秒で倒れた（一太刀も振れず）。先手は本人が持ち場に着く頃（二十二秒）に寄せる。持ちこたえる刻（dur）は変えない
        { t: 22, say: ['上杉の侍', '最上も伊達も、まとめて討て！'], foes: [{ name: '上杉の先手', from: { x: FRONT.x - 6, z: FRONT.z - 40 }, list: [uS(3), uA(16)] }] },
        { t: 46, say: ['組頭', '新手じゃ！　押されるな！'], foes: [{ name: '上杉の二の手', from: { x: FRONT.x + 14, z: FRONT.z - 38 }, list: [uS(3), uA(14)] }] }],
      reward: '長谷堂の手前を持ちこたえた' },
    // K652②（11/25 Sanae・10分）：長谷堂城の前は深田で、上杉勢は城へ寄せあぐね、何度も押し引きした（『最上義光物語』B・山形市の解説 C）
    { kind: 'fight', at: FUKADA, limit: 90, obj: '城の前の深田で、城へ寄せる上杉の二の手を押し返す', title: '深田', sub: '城の前の田は深い。上杉は足を取られる',
      say: [['留守政景', '上杉が城の前の深田へ入った。足の止まった所を突け', 3.2], ['志村光安', '城の者、打って出よ！　援けが来たぞ！', 3], ['組頭', '田に入りすぎるな。畦から突け', 3]],
      foes: [{ name: '深田の上杉勢', from: { x: FUKADA.x - 14, z: FUKADA.z - 10 }, list: [uS(3), uA(15)] }, { name: '深田の上杉の鉄砲', from: { x: FUKADA.x - 22, z: FUKADA.z + 6 }, list: [uS(1), uG(5)] }],
      reward: '城の前の深田で上杉の二の手を押し返した' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'fight', at: GOAL, limit: 90, obj: '関ヶ原の知らせが届いた。馬印を押し出して、退く上杉勢の側面を突く', title: '上杉の退き', sub: '関ヶ原の知らせで、上杉が退き始める',
      say: [['使番', '申し上げます！　関ヶ原にて西軍、敗北！　東軍の勝ちにござる！', 3.4], ['直江兼続', '……関ヶ原が負けたか。全軍、退け！', 3], ['伊達成実', '殿、上杉が退き始めました。最上勢が追います、我らは側面を', 3.2]],
      foes: [{ name: '直江兼続の本隊', from: { x: GOAL.x - 4, z: GOAL.z + 10 }, list: [busho('直江兼続', { mustLive: E15NAOE, invuln: false }), uS(5), uA(22)] },
        { name: '上杉の鉄砲', from: { x: GOAL.x + 14, z: GOAL.z + 16 }, list: [uS(1), uG(6)] }],
      reward: '退く上杉勢を追い落とした' },
    // K652②：直江兼続は自ら殿に立ち、前田利益（慶次）・水原親憲の鉄砲で追う最上・伊達の兵を何度も押し返した（『上杉家御年譜』B・『最上義光物語』B）
    { kind: 'hold', at: GOAL, label: '退き口', obj: '取って返す上杉の殿の槍を、退き口で受け止める', r: 16, dur: 60, limit: 90,
      title: '上杉の殿', sub: '退く上杉が、殿で取って返す',
      say: [['最上義光', '追え！　上杉を一人も山形に残すな！', 3], ['伊達成実', '殿が取って返したぞ！　前田慶次の手じゃ、侮るな', 3.2]],
      waves: [{ t: 6, say: ['前田利益', '追うて来る者は、皆この槍の錆じゃ！'], foes: [{ name: '前田利益の手', from: { x: GOAL.x - 6, z: GOAL.z + 40 }, list: [busho('前田利益'), uS(3), uA(12)] }] },
        { t: 30, say: ['組頭', '鉄砲の列じゃ！　伏せよ！'], foes: [{ name: '水原親憲の鉄砲', from: { x: GOAL.x + 18, z: GOAL.z + 38 }, list: [uS(1), uA(4), uG(7)] }] }],
      reward: '上杉の殿の取って返しを受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: FUKADA.x + 30, z: FUKADA.z - 10 }, obj: '長谷堂の手前の道で、寄せて来る上杉の足軽を討つ', max: 100, limit: 90,
      say: [['組頭', '上杉の足軽を止めよ', 3.2]],
      foes: [{ name: '上杉の足軽', from: { x: FUKADA.x + 42, z: FUKADA.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '長谷堂の手前の道を守った' },
    { kind: 'hold', at: { x: FUKADA.x - 20, z: FUKADA.z + 20 }, label: '深田の畦で、', obj: '深田の畦で、横から突く上杉の鉄砲を受け止める', r: 16, dur: 45, limit: 60,   // 11/27 せ：上限が無く、城の塀の脇で着けない act bot が420秒詰まり1080秒の打ち切りになった
      say: [['見張り', '鉄砲が横から来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '上杉の鉄砲', from: { x: FUKADA.x - 8, z: FUKADA.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '上杉の鉄砲', from: { x: FUKADA.x - 34, z: FUKADA.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '深田の畦を守った' },
    { kind: 'fight', at: { x: FUKADA.x + 30, z: FUKADA.z + 40 }, obj: '退く上杉の列の脇で、荷駄を守る上杉の兵を討つ', max: 100, limit: 70,
      say: [['組頭', '荷駄の守りを崩せ', 3.2]],
      foes: [{ name: '荷駄の上杉の兵', from: { x: FUKADA.x + 42, z: FUKADA.z + 28 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '退く列の脇の荷駄を押さえた' },
    { kind: 'fight', at: SHINGARI, limit: 80, obj: '殿の鉄砲の列を崩し、上杉を山形から追い出す', title: '殿の鉄砲', sub: '殿の鉄砲を崩せば、上杉は退くしかない',
      say: [['伊達政宗', '鉄砲の列の横へ回れ。正面から行けば撃たれるだけじゃ', 3.2]],
      foes: [{ name: '殿の鉄砲の列', from: { x: SHINGARI.x - 4, z: SHINGARI.z + 8 }, list: [uS(2), uA(8), uG(6)] }, { name: '殿の槍', from: { x: SHINGARI.x + 12, z: SHINGARI.z + 4 }, list: [uS(2), uA(10)] }],
      reward: '殿の鉄砲の列を崩した' },
    // K674（11/26・一戦10任務）：史実の流れの続きの段
    fightS({ x: SHINGARI.x - 20, z: SHINGARI.z + 20 }, '退く上杉の列の後ろで、遅れた足軽の組を討つ', '遅れた組', '列から遅れた上杉の組が道に残る', [['組頭', '列から遅れた者がおる。逃がすな', 3]],
      [foe('遅れた上杉の組', SHINGARI.x - 30, SHINGARI.z + 40, [uS(2), uA(10)])], { reward: '遅れた上杉の組を討った', limit: 70 }),
    holdS({ x: GOAL.x + 20, z: GOAL.z + 10 }, '道の辻', '道の辻で、引き返して来る上杉の追手を受け止める', '道の辻', '上杉の殿が引き返す', [['伊達政宗', '辻で止めよ。深追いはするな', 3]],
      [wave(2, '上杉の侍', '山形を目指せ！　最後の一押しじゃ！', [foe('引き返す上杉の手', GOAL.x + 30, GOAL.z + 40, [uS(2), uA(12)])])], { dur: 45, limit: 70, reward: '道の辻で追手を受け止めた' }),
  ]),
  // 12/08 K823 クラウド（設計 M8「馬印を押し出せ」）：知らせ（風の変わり）の後は政宗の旗本（馬印）も山形の側の陣から退き口の手前へ押し出す。
  //   前は旗本が東の陣に据わったままで、退く上杉の群れがそちらへ流れ、追った act bot が荷駄・殿の段の場から百m 離れて負けた。?e15old=1 で前
  update: (rt, dt) => {
    umaTick(rt, dt);
    const F = rt.flags, g = F.allies?.[0];
    // 12/24 05 UTC クラウドし（K718 e15 長谷堂「戦っている最中に『関ヶ原で西軍敗北』の知らせ。一通の知らせで戦場全体の目的が変わる」）：
    //   前は知らせの段の初めに「使番」の台詞が出るだけで、知らせを運ぶ者は誰も来なかった→開戦の時から政宗の旗本の脇に控える母衣の使番の騎馬が、
    //   深田の畦の段の初めに本人の所へ駆け出し、知らせの段の初めまで本人の脇に付き、知らせを告げて六秒の後に旗本へ駆け戻る（e15Hyo）。?e15hyo=0 で前
    if (!E15OLD && !E15HYO_OFF) e15Hyo(rt, F);
    e15Tsui(rt, F);
    e15Deru(rt, F, dt);
    e15Tsuji(rt);
    e15Naoe(rt);
    // 12/08 K823 クラウド（act bot が殿の鉄砲・荷駄の段で囲まれ撃たれて倒れた）：敵は弱めず本人側で。段の始めに命を九割まで・深手で囲まれ撃たれる時は近くの味方の組が脇へ寄る
    if (!E15OLD) { const D = F.dp; if (D?.on && D.i !== F._k823StepI) { F._k823StepI = D.i; const st = D.steps?.[D.i], u = rt.player.u; if ((st?.kind === 'fight' || st?.kind === 'hold') && u?.alive && u.hp < u.maxHp * 0.9) u.hp = u.maxHp * 0.9; }
      sideGuard(rt, { shot: true, key: '_k823SG', hp: 0.6, nearN: 2, nearR: 4, R: 60, cd: 12 });
      // 上杉は退いていく：知らせの後（殿の槍の段 D.i 7 から）、段が替わる時に前の段の寄せの残り（段の敵の名の組とその新手。左右の遠くの備は外す）を北の退き口の先へ退かせる
      //   （残ったまま次の段の敵に重なり、act bot が八十人余りに囲まれ命一割で退いて時切れ負けになった）
      const D2 = F.dp;
      if (D2?.on && D2.i >= 7 && D2.i !== F._e15outI) { F._e15outI = D2.i;
        for (const q of rt.army.groups) if (q.team !== rt.player.u.team && q.count && !q.routed && E15FOES.some((n) => (q.name || '').startsWith(n)) && !(D2.cur?.groups || []).includes(q)) {
          q.noRout = false; q.morale = 0; q.routed = true; q.order = 'flee'; if (q.fleeDir) { q.fleeDir.x = 0; q.fleeDir.z = 1; } else q.fleeDir = { x: 0, z: 1 }; for (const u of q.units) { u.fleeing = true; u.target = null; } } } }
    // 崩れて逃げる討てない将（殿の前田利益）は狙いの的から外す（追っても討てず、追った act bot が東の山形の側まで離れて負けた）
    if (!E15OLD && (F._e15nt = (F._e15nt || 0) - dt) <= 0) { F._e15nt = 1; const me = rt.player?.u; for (const u of rt.army.units) if (u.alive && u.name && u.invuln && me && u.team !== me.team && (u.fleeing || u.group?.routed)) u.noTarget = true; }
    if (E15OLD || !F.windT || F._e15push || !g || !g.count) return;
    F._e15push = true;
    // 政宗の旗本・留守・成実・鉄砲衆・最上の後詰（allies の 0〜4）を退き口の手前に並べて押し出す（東の山形の側に残すと、群れがそちらへ流れた）
    [[18, -14], [4, -20], [30, -6], [22, -26], [-8, -12]].forEach(([dx, dz], k) => {
      const a = F.allies?.[k]; if (!a || !a.count) return;
      const p = { x: (GOAL.x + dx) * WK, z: (GOAL.z + dz) * WK };
      a.fixed = false; a.noAI = false; a.stay = false; a.anchor = { ...p }; a.order = 'move'; a.dest = { ...p };
    });
  },
  win: {
    banner: '長谷堂、救援の勝ち', sub: '関ヶ原の一通の知らせが、東北の戦を終わらせた。上杉は山形から退いた', award: '長谷堂で最上を救った',
    say: [['留守政景', '上杉は引きました。最上殿も無事にございます', 3.2],
      ['伊達政宗', '天下の風が変わったのじゃ……', 3.2]],
  },
})), { plan: HASEDO_PLAN, at: { x: HASEDO_CASTLE_AT.x * WK, z: HASEDO_CASTLE_AT.z * WK }, lift: 0, team: 0, life: false });   // 最上の城（伊達の味方）
e15_hasedo.camPull = 1.6;
// 12/08 K823 クラウド：伊達は城を助ける側（城攻めではない）。K826 の塀の裏の城方の撃ち手が上杉の陣の柵を城の塀とみなして本人の脇に上杉の鉄砲衆を据え、
//   act bot が塀越しで斬れない撃ち手を追って長谷堂城の西の塀に張り付き、馬印の段で一人も討てず時切れ負けになっていた（描かずの通し 483秒）。?e15k826=1 で前
if (!(typeof location !== 'undefined' && /[?&]e15k826=1\b/.test(location.search))) e15_hasedo.noAutoWallGuns = true;
// 12/08 K823 クラウド：関ヶ原の知らせ（風の変わり）の後は上杉の全軍が退く。陣立ての表の敵の備を本人の近くで本物に立てない
//   （知らせの後の荷駄の段で、本物になった『遠くの備』二十余りが本人について回って囲み、百五十秒斬り合っても段が進まず時切れ負けになった）。遠景の軍勢の絵はそのまま
{ const d0 = e15_hasedo.depthReal; e15_hasedo.depthReal = (rt) => (E15OLD || !rt.flags.windT) && (typeof d0 === 'function' ? d0(rt) !== false : d0 !== false); }
e15_hasedo.timeslip = HASEDO_TIMESLIP;   // K657② 深田の絵（u15 と同じ）
export default e15_hasedo;
deepDef('e15_hasedo', e15_hasedo);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
