// 長宗我部家編（H3・K647・docs/house_chosokabe.md）の戦の共通の部品。軽い型（light_battle.js）の上に「一領具足の呼び集め」を載せる。
//   中富川（b_c04_nakatomi.js の callUp）と同じ作りを、表に書くだけで使えるようにした写し（中富川は触らない）。
//   使い方：chosoBattle({ ...lightBattle の表, fields: [{ at, far }], steps: [..., { kind: 'move', call: true, at: 法螺の台, ... }, ...], callSay: [話し手, 揃った時, 遅れた時] })
//   ① 戦の前、畦（fields）に鉢巻の一領具足がしゃがんで待つ（字は出さない） ② call の段で台に着くと法螺と鬨で立ち、本人の後ろへ走って味方に入る
//   ③ 着くまで late 秒を過ぎると、遠い畦（far の大きい物）から一つずつ田に残る（一つは必ず来る・負けではない）
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { allyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { sfx } from './audio.js';
// 12/12 F08（1.11「遠くの角ばった兵」）：伏せた一領具足は、骨の人の枠から外れると部品の体（箱の人形）で田に屈んでいた（一宮 c06：80m に 3 人）。長島の伏兵と同じく屈んだまま焼いた束で描く（形・色・数は同じ）。?f08fuse=0 で前
//   12/12 司令塔の絞り：?f08fuse=0＝切／既定（=1）＝骨の人で描かれていない時だけ束／?f08fuse=2＝12/12 の形
const F08_FUSE = (() => { const m = typeof location !== 'undefined' && /[?&]f08fuse=([012])(&|$)/.exec(location.search); return !m || m[1] === '1' ? 'soft' : m[1] === '2'; })();   // 12/12 司令塔の判断：既定＝soft（入り）・=0 で前・=2 で 12/12 以前の束の形

export { uS, uA, uG, uB, busho };
export const CHOSO = { flag: 'chosokabe', armor: 0x2a2622 };
export const ICHIRYO = (n) => ({ type: 'ashigaru', n, o: { hat: 'hachimaki' } });   // 一領具足の野の姿：鉢巻に槍

function callTick(rt, dt, S, ci, n) {
  const F = rt.flags, FIELDS = S.fields, look = S.allyLook || CHOSO, hora = S.steps[ci].at;
  if (!F.ckShadow && rt.player?.u) {
    F.ckShadow = FIELDS.map((f, i) => allyGroup(rt, {
      name: '田の一領具足', flag: look.flag, anchor: { ...f.at }, facing: Math.atan2(hora.x - f.at.x, hora.z - f.at.z), fullStrength: true, noRout: true,
      aggro: 0, seekRange: 0, morale: 92, dmgMult: 0.4, fixed: true, noAI: true, order: 'hold', ambush: true,
    }, dress([ICHIRYO(f.n || (i < 2 ? 7 : 6))], look)));
    for (const g of F.ckShadow) for (const u of g.units) { u._crouch = true; u.perch = { x: u.pos.x, y: rt.world.heightAt(u.pos.x, u.pos.z), z: u.pos.z }; u.perchVat = F08_FUSE; }
  }
  if (F.step === n - 1 && !F.ckCalled && F.dp?.i >= ci) F.ckT = (F.ckT || 0) + (dt || 0);
  if (F.step >= n && !F.ckCalled) callUp(rt, S);
}

function callUp(rt, S) {
  const F = rt.flags, FIELDS = S.fields, late = S.late ?? 26, step = S.lateStep ?? 12;
  F.ckCalled = true;
  const gone = Math.min(FIELDS.length - 1, Math.ceil(Math.max(0, (F.ckT || 0) - late) / step));   // 一つは必ず残る
  const P = rt.player?.u?.pos || S.spawn;
  let n = 0;
  (F.ckShadow || []).forEach((g, i) => {
    if (!g || !g.count) return;
    if (FIELDS[i].far >= FIELDS.length - gone) { for (const u of g.units) u._crouch = true; return; }   // 遅れた：その畦は田に戻った
    n++;
    rt.after(0.4 + i * 0.5, () => {
      g.ambush = false; for (const u of g.units) { u._crouch = false; u.perch = null; }
      g.noAI = false; g.fixed = false; g.order = 'hold'; g.aggro = 14; g.seekRange = 40; g.speed = Math.max(g.speed || 0, 3.4);
      g.anchor = { x: P.x + (i % 2 ? 8 : -8) + (i > 1 ? (i % 2 ? 6 : -6) : 0), z: P.z + (i > 1 ? -8 : -4) };
      (F.allies || (F.allies = [])).push(g);
    });
  });
  F.ckCalledN = n;
  sfx('hora', 1); rt.after(1.2, () => sfx('hora', 0.8)); rt.after(2.4, () => sfx('toki', 0.9));
  const [who, good, bad] = S.callSay || ['組頭', '集まったぞ！　鍬を置いて槍を取れ！', '……遅い。集まった者だけで行く'];
  rt.say(who, n >= Math.min(3, FIELDS.length) ? good : bad, 3);
}

// K720 二回目：横から現れる別働隊（流れの「田の中から別働隊」「林から別働隊」「別尾根へ兵を回す」）。S.flanks=[{ during:段の番号（rest を数えない・1から）, at:伏せる所, to:攻める所, n:人数, say:[話し手,台詞] }]
//   その段の前の段が終わると、at の畦や林にしゃがんで待っていた鉢巻の一領具足が、法螺と鬨で立ち、to の敵の側面へ走って味方に入る
export function flankTick(rt, S) {
  const F = rt.flags, look = S.allyLook || CHOSO;
  (S.flanks || []).forEach((fl, i) => {
    if (F['flk' + i] || !rt.player?.u) return;
    // 12/15 kaito「突然兵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：伏せた別働隊は開戦の時から畦・林にしゃがませて置き、段が来たら立たせる。?k1214edge=0 で前
    const pre = F['flkG' + i];
    if (F.step < (fl.during || 1) - 1) {
      if (!pre && !FLK_OLD) { const g0 = mkFlank(); if (g0) F['flkG' + i] = g0; }
      return;
    }
    F['flk' + i] = 1;
    const g = pre && pre.count ? pre : pre ? null : mkFlank();
    if (!g) return;
    rt.after(fl.delay ?? 4, () => {
      if (!g.count) return;
      g.ambush = false; for (const u of g.units) { u._crouch = false; u.perch = null; }
      g.noAI = false; g.fixed = false; g.order = 'hold'; g.aggro = 22; g.seekRange = 70; g.speed = Math.max(g.speed || 0, 3.6); g.anchor = { ...fl.to };
      (F.allies || (F.allies = [])).push(g);
      sfx('toki', 0.9);
      if (fl.say) rt.say(fl.say[0], fl.say[1], 3.2);
    });
    function mkFlank() {
    const g = allyGroup(rt, { name: fl.name || '横へ回る一領具足', flag: look.flag, anchor: { ...fl.at }, facing: Math.atan2(fl.to.x - fl.at.x, fl.to.z - fl.at.z), fullStrength: true, noRout: true,
      aggro: 0, seekRange: 0, morale: 92, dmgMult: 0.5, fixed: true, noAI: true, order: 'hold', ambush: true }, dress([ICHIRYO(fl.n || 8)], look));
    if (!g) return null;
    for (const u of g.units) { u._crouch = true; u.perch = { x: u.pos.x, y: rt.world.heightAt(u.pos.x, u.pos.z), z: u.pos.z }; u.perchVat = F08_FUSE; }
    return g;
    }
  });
}
const FLK_OLD = typeof location !== 'undefined' && /[?&]k1214edge=0/.test(location.search);

export function chosoBattle(S) {
  S = { allyLook: CHOSO, allyDmg: 0.35, friendsSend: 3, minutes: 6, ...S };
  const ci = S.steps.findIndex((s) => s.call);
  if (S.flanks?.length) { const own0 = S.update; S.update = (rt, dt) => { flankTick(rt, S); own0?.call(S, rt, dt); }; }
  if (ci >= 0 && S.fields?.length) {
    const n = S.steps.slice(0, ci + 1).filter((s) => s.kind !== 'rest').length, own = S.update;
    S.update = (rt, dt) => { callTick(rt, dt, S, ci, n); own?.call(S, rt, dt); };
  }
  return lightBattle(S);
}
