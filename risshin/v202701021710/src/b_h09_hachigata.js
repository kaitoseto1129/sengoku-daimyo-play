// 北条家編 十三戦目「鉢形城の戦い」（天正十八年〔1590〕五月〜六月十四日・武蔵国 鉢形城）。軽い型（light_battle.js）・K647（docs/house_hojo.md ②'）
//   史実：北条氏邦の守る鉢形城を、前田利家・上杉景勝・真田昌幸らの北国勢が囲んだ。城は一月ほど持ちこたえたが、
//   氏邦は城兵の命と引き換えに開いた（『北条五代記』B・寄居町の解説 C。細部は推）。
//   狼煙の網（hojo_noroshi.js）：西の山の台に火を上げると、秩父の地侍が搦手の外に出る（網はもう小田原へは届かない。地侍の加勢は推）
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { noroshi } from './hojo_noroshi.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { HACHIGATA_PLAN, K0102KD } from './castles/hachigata.js';   // K657② 鉢形城を戦場に（11/25 クラウドす）

// 12/25 JPjoy K1325・K1344（試し遊び：15.8→16.4秒に「搦手から打って出た城兵 二」約二十人が、本人の 11〜14m の見ている野に急に現れた）：
//   布陣の表（fujin_place.js）は敵の装束を覚える十五秒まで立たず、その時に城方の備（搦手から打って出た城兵・本丸・外曲輪。どの備に兵が入るかは回で替わる）が
//   氏邦の脇に作られる。作る刻・順・人数は変えず、作った同じ刻（描く前）に霧の奥（本人から 90m 以上）へ置き、持ち場まで自分の足で駆けて来させる。?k1325h09=0 で前
//   （始めから立てる形は、本物の兵の枠を先に取って「北条氏邦の本丸 一」が 20→2人になり、重さも増えたのでやめた）
const K1325H09 = !(typeof location !== 'undefined' && /[?&]k1325h09=0(&|$)/.test(location.search));
//   出て来る所：持ち場の横（西＝搦手の方・東）から城の側（北）を 10m 刻みで見て、本人から 78m 以上・カメラから 74m 以上（雨の霧は 64m＝どちらを向いても
//   映らない）・歩ける・持ち場との間に塀や柵が無い所のうち、持ち場に一番近い所（寄せ手の来る南は使わない）
const H09_ANG = [180, 0, 202.5, 337.5, 225, 315].map((d) => d * Math.PI / 180);   // 0＝東・180＝西・270＝北（z の負）
function h09Spot(rt, st) {
  const P = rt.player.u.pos, C = rt.camera?.position || P, W = rt.world, lim = (W.def?.moveLim || 176) - 6;
  for (let k = 20; k <= 160; k += 10) for (const a of H09_ANG) {
    const q = { x: st.x + Math.cos(a) * k, z: st.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || Math.hypot(q.x - P.x, q.z - P.z) < 78 || Math.hypot(q.x - C.x, q.z - C.z) < 74) continue;
    if (W.walkable?.(q.x, q.z) === false || W.waterDepthAt?.(q.x, q.z) > 0.25 || rt.army.wallBetween?.(st, -1, q)) continue;
    return q;
  }
  return null;
}
// 01/02 RS0102-44：置き直しは戦の一刻の後（飛びの守り warp_guard.js が元の所を覚えた後）なので、次のコマに守りが「一息で飛んだ」と見て三組三十人を元の所（本人から 70m）へ戻し、
//   そこから 14m/秒で霧の奥へ滑らせていた。描く前に置いた兵なので、守りの覚えを捨てて新しい所から覚え直させる。?k0102ok=0 で前
const K0102OK = !/[?&]k0102ok=0(&|$)/.test(globalThis.location?.search || '');
// 10〜30秒の間に布陣の表から作られた味方の兵だけを移す。後から足された兵も、同じ組のずれで移す。描いた後は動かさない（済んだ兵は seen に入れる）
function h09Hide(rt, seen) {
  const me = rt.player?.u; if (!me || rt.t > 30) return;
  for (const u of rt.army.units) {
    if (seen.has(u)) continue;
    const g = u.group;
    if (!g || !g._fjR || u.team !== me.team || g.isPlayerSquad || u.isStruct) { if (rt.t < 10) seen.add(u); continue; }
    seen.add(u);
    if (rt.t < 10 || !u.alive) continue;
    if (g._h09d === undefined) {
      const st = { x: g.anchor.x, z: g.anchor.z }, q = h09Spot(rt, st);
      g._h09d = q ? { x: q.x - st.x, z: q.z - st.z } : null;
      if (!q) continue;
      const face = g.facing, order = g.order;
      g.anchor.x = q.x; g.anchor.z = q.z; g.speed = Math.max(g.speed || 0, 3.8); g.keepMoveOrder = true; g.order = 'move'; g.dest = { x: st.x, z: st.z }; g.path = null;
      g.onArrive = (gg) => { gg.order = order; gg.anchor.x = st.x; gg.anchor.z = st.z; gg.dest = null; gg.facing = face; gg.onArrive = null; gg.keepMoveOrder = false; };
    }
    if (!g._h09d) continue;
    u.pos.x += g._h09d.x; u.pos.z += g._h09d.z;
    if (rt.world.heightAt) u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
    if (u.mesh) u.mesh.position.copy(u.pos);
    if (K0102OK) { u._wg = null; u._cpx = u._cpz = undefined; }
  }
}

const HOJO = { flag: 'hojo', armor: 0x2a2f3a };
const HOKKOKU = { flag: 'toyotomi', armor: 0x3a2a1e };
const SPAWN = { x: 0, z: 30 };
const OTE = { x: 0, z: 50 };          // 大手の門の前（寄せ手は南から）
const BEACON = { x: -80, z: -10 };    // 西の山の狼煙台
const SHIYORI = { x: 30, z: 110 };    // 上杉の仕寄り（竹束の陣）
// 12/08 K834 クラウドホ三：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、狼煙の網・川・丘・道・林と地の広さはここで通す。?k824=0 で前
const W = wideOf('h09_hachigata');
const WP = (L) => L.map(([x, z]) => [x * W, z * W]);
const WV = (p) => ({ ...p, x: p.x * W, z: p.z * W });
const N = noroshi({
  beacon: WV(BEACON), beaconStep: 2,
  far: [WV({ x: -220, z: -80 }), WV({ x: -320, z: 30 })],
  reliefFrom: WV({ x: -140, z: 120 }), reliefTo: WV({ x: 10, z: 80 }), reliefFace: Math.PI / 2,
  relief: { name: '秩父の地侍', list: [busho('秩父の組頭'), uS(3), uA(14)], say: ['秩父の組頭', '秩父の衆じゃ！　寄せ手の脇を突け！'], foeSay: ['前田の侍', '西の山から地侍が出た！'] },
});

// 12/31 K1756-61 クラウド kyou7：城は実寸のまま（at 0,0）で段の座標だけ 1.6 倍したため、開城の段の「城の曲輪の内」(0,30) が大手門 (0,42) の外 (0,48) に、
//   「大手の城門」(0,46) が門から 32m 外 (0,74) に出ていた。二つの行き先だけ城の実寸の所へ戻す。?k1231hg=0 で前
const HGW = /[?&]k1231hg=0(&|$)/.test(globalThis.location?.search || '') ? 1 : W;
export const h09_hachigata = withCastle(lightBattle(wideCfg(W, {
  id: 'h09_hachigata',
  date: '天正十八年（1590）六月　夏・雨　武蔵国 鉢形城',
  intro: '氏邦様の鉢形城を、前田と上杉の北国勢が囲む。支城は一つずつ落ちていく。',
  history: '天正十八年（1590）、北条氏邦の守る鉢形城を、前田利家・上杉景勝・真田昌幸らの北国勢が囲んだ。城は一月ほど持ちこたえたが、氏邦は城兵の命と引き換えに城を開いた。',
  sides: { a: { name: '北条氏邦の軍', mon: 'hojo', faction: 'hojo' }, b: { name: '前田利家・上杉景勝らの北国勢', mon: 'toyotomi', faction: 'toyotomi' } },
  force: { a: 3000, b: 35000 },
  allyLook: HOJO, foeLook: HOKKOKU,
  allyDmg: 0.35,
  friendsSend: 2,
  minutes: 6,
  stepLimit: 75,   // K721：一戦が十八分に延びた（act bot 1076秒）ので段の上限を75秒に
  playerTaken: 0.45,   // 信長で出陣の試し（act bot の一回目）でも倒れ切らないように（h02 より寄せが厚い戦が多い）
  // 12/17 クラウドへ：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /上杉の新手|前田の先手|後詰を断つ上杉の別手|真田の別手|真田の新手/,
    still: (name) => /北条氏邦の旗本|林の乱破|狼煙番|真田の乱破|車山の大筒の番/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1591, time: 'day', overcast: true, rain: 0.4, fogFar: 360,
    river: WP([[-220, -40], [-100, -36], [0, -44], [100, -38], [220, -42]]), riverW: 20, riverDepth: 0.8,
    hills: [[0, 0, 50, 10], [-80, -10, 40, 16], [100, 80, 60, 10]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: WP([[0, 190], [30, 110], [0, 50], [0, 20]]), w: 3 }, { pts: WP([[0, 20], [-80, -10]]), w: 2 }],
    groves: [{ x: -90, z: 60, r: 30, n: 30, kind: 'sugi' }, { x: 100, z: 20, r: 28, n: 28 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W) } : {}),
    trees: 480, tufts: 1800,
  },
  allies: [
    { name: '北条氏邦の旗本', at: { x: OTE.x, z: OTE.z - 16 }, fixed: true, list: [busho('北条氏邦'), uS(4), uA(6)] },
    { name: '大手の足軽', at: { x: OTE.x - 10, z: OTE.z - 2 }, list: [uS(2), uA(12)] },
    { name: '大手の鉄砲衆', at: { x: OTE.x + 12, z: OTE.z - 4 }, list: [uS(1), uG(8)] },
    { name: '狼煙番', at: { x: BEACON.x + 4, z: BEACON.z + 4 }, list: [uS(1), uA(5)] },
  ],
  steps: [
    // K721（11/26）要件書の流れ（支城が一つずつ消える・戦ってから降伏を選ぶ）：①豊臣軍の包囲 ②川側を守る ③敵の砲撃・鉄砲 ④城兵が打って出る ⑤包囲線を一部崩す ⑥敵がさらに増える ⑦兵糧・負傷者が増える ⑧開城交渉 ⑨武器を置く ⑩城門を開く
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛15（北条五代）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('雨の鉢形城', '北国勢の旗が城を囲み、氏邦は一月を耐える')), dur: 12, heal: 0, say: [
      ['北条氏邦', '見よ、荒川の向こうまで豊臣の旗が埋めておる。鉢形は囲まれた', 3.4],
      ['組頭', '小田原への狼煙は、もう応えぬ。じゃが秩父の衆はまだおる。まず大手と川側を守れ', 3.4]] },
    { kind: 'hold', at: OTE, label: '大手の門', obj: '荒川と大手の川側を守り、前田の寄せ手を受け止める', r: 16, dur: 60, title: '大手', sub: '前田の兵が竹束を押して寄せる',
      say: [['前田の侍', '大手を破れ！', 3]],
      waves: [
        { t: 3, foes: [{ name: '前田の先手', from: { x: OTE.x - 4, z: OTE.z + 44 }, list: [{ type: 'samurai', n: 1, o: { name: '前田の組頭 山崎' } }, uS(3), uA(16)] }] },
        { t: 32, say: ['見張り', '鉄砲が来る！'], foes: [{ name: '前田の鉄砲', from: { x: OTE.x + 26, z: OTE.z + 40 }, list: [uS(1), uG(8)] }] }],
      reward: '大手で前田の寄せ手を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: OTE.x + -16, z: OTE.z + -12 }, obj: '門の脇の堀で、竹束を押し大筒と鉄砲を撃ちかける前田の足軽を討て', limit: 90,
      say: [['組頭', '竹束を押す前田の足軽じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '竹束を押す前田の足軽', from: { x: OTE.x + -24, z: OTE.z + -22 }, list: [uS(2), uA(10)] }],
      reward: '竹束を押す前田の足軽を破った' },
    { kind: 'hold', at: BEACON, label: '狼煙台', obj: '西の山の狼煙台のそばに立ち、守って火を上げる', r: 12, dur: 80, title: '狼煙台', sub: '真田の乱破が台を狙う',
      say: [['北条氏邦', '狼煙台へ行け！　秩父の衆を呼べ', 3]],
      waves: [
        { t: 6, say: ['真田の乱破', '狼煙を上げさせるな！'], foes: [{ name: '真田の乱破', from: { x: BEACON.x - 10, z: BEACON.z + 34 }, list: [uS(1), uA(8)] }] },
        { t: 36, foes: [{ name: '林の乱破', from: { x: BEACON.x - 36, z: BEACON.z - 10 }, list: [uS(1), uA(7)] }] }],
      reward: '狼煙台を守り、火を上げた' },
    { kind: 'hold', at: OTE, label: '大手の門', obj: '大手へ戻り、上杉の大寄せを受け止める', r: 16, dur: 40, title: '大寄せ', sub: '上杉景勝の兵が寄せる',
      say: [['北条氏邦', '凌げ！　秩父の衆が来る！', 3]],
      waves: [
        { t: 4, foes: [{ name: '上杉景勝の手', from: { x: OTE.x - 10, z: OTE.z + 44 }, list: [uS(3), uA(14)] }] },
        { t: 22, foes: [{ name: '上杉の新手', from: { x: OTE.x + 16, z: OTE.z + 46 }, list: [uS(2), uA(12)] }] }],
      reward: '大手で上杉の大寄せを受け止めた' },
    { kind: 'fight', at: SHIYORI, limit: 140, obj: '城兵が打って出て、上杉の仕寄りの陣の包囲線を崩す', title: '打って出', sub: '竹束の陣を崩せば、城は時を稼げる',
      say: [['北条氏邦', '打って出よ！　仕寄りを焼け！', 3]],
      foes: [{ name: '上杉の仕寄り', from: { x: SHIYORI.x, z: SHIYORI.z + 10 }, list: [busho('上杉の侍大将', { mustLive: false, invuln: false }), uS(3), uA(16)] }],
      // K652⑥ 逸話の段：寄せ手は城の東の車山に大筒を上げて城の中へ撃ち込み、城兵を驚かせた（寄居町の伝え C・『関八州古戦録』B。本多忠勝・平岩親吉の手とも）。本人は仕寄りの脇の大筒の番を斬って、筒を黙らせる
      later: [{ t: 18, say: ['見張り', '車山に大筒じゃ！　城の中へ撃ち込んでおる！'], foes: [{ name: '車山の大筒の番', from: { x: SHIYORI.x + 24, z: SHIYORI.z + 6 }, list: [{ type: 'samurai', n: 1, o: { name: '本多の大筒奉行' } }, uS(1), uG(4)] }] },
        { t: 24, say: ['北条氏邦', 'あの筒の番を斬れ！　筒を黙らせよ！'], foes: [] }],
      reward: '上杉の仕寄りを崩した' },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SHIYORI.x + 16, z: SHIYORI.z + -12 }, obj: '仕寄りの後ろで、竹束を守る上杉の鉄砲を討て', limit: 90,
      say: [['組頭', '竹束を守る上杉の鉄砲じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '竹束を守る上杉の鉄砲', from: { x: SHIYORI.x + 24, z: SHIYORI.z + -22 }, list: [uS(2), uA(8), uG(3)] }],
      reward: '竹束を守る上杉の鉄砲を破った' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [
      ['使番', '西の山に真田の別手が上がった！　狼煙台の尾根を取りに来まする', 3.2],
      ['北条氏邦', '尾根を取られれば城の中が丸見えじゃ。追い落とせ', 3.2]] },
    { kind: 'fight', at: { x: BEACON.x + 10, z: BEACON.z + 26 }, limit: 140, obj: '西の山の尾根に上がった真田の別手を追い落とす', title: '西の尾根', sub: '真田の兵が尾根に柵を立てる',
      say: [['組頭', '柵が立つ前じゃ。駆け上がれ！', 3]],
      foes: [{ name: '真田の別手', from: { x: BEACON.x + 4, z: BEACON.z + 40 }, list: [{ type: 'samurai', n: 1, o: { name: '真田の組頭' } }, uS(3), uA(14), uG(4)] }],
      later: [{ t: 30, say: ['真田の侍', '尾根を渡すな！'], foes: [{ name: '真田の新手', from: { x: BEACON.x - 26, z: BEACON.z + 30 }, list: [uS(2), uA(10)] }] }],
      reward: '西の尾根から真田の別手を追い落とした' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: { x: BEACON.x + 10, z: BEACON.z + 26 }.x + -14, z: { x: BEACON.x + 10, z: BEACON.z + 26 }.z + 14 }, obj: '尾根の下で、後詰を断つ上杉の別手を払え', limit: 90,
      say: [['組頭', '後詰を断つ上杉の別手じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '後詰を断つ上杉の別手', from: { x: { x: BEACON.x + 10, z: BEACON.z + 26 }.x + -22, z: { x: BEACON.x + 10, z: BEACON.z + 26 }.z + 4 }, list: [uS(2), uA(10)] }],
      reward: '後詰を断つ上杉の別手を破った' },
    { kind: 'hold', at: OTE, label: '大手の門', obj: '大手へ戻り、さらに増えた前田と上杉の最後の大寄せを受け止める', r: 16, dur: 45, title: '最後の寄せ', sub: '寄せ手が一度に寄せる',
      say: [['北条氏邦', 'これを受け切れば、寄せ手も無理には攻めぬ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '前田の寄せ', from: { x: OTE.x - 10, z: OTE.z + 42 }, list: [uS(3), uA(16)] }] },
        { t: 22, say: ['見張り', '上杉の旗じゃ！'], foes: [{ name: '上杉の寄せ', from: { x: OTE.x + 30, z: OTE.z + 40 }, list: [busho('上杉の侍大将', { mustLive: false, invuln: false }), uS(2), uA(12)] }] }],
      reward: '大手で最後の大寄せを受け切った' },
    { kind: 'rest', dur: 10, heal: 0.2, say: [
      ['使番', '城の兵糧が底を突きまする。手負いの兵が曲輪に溢れておりまする', 3.4],
      ['北条氏邦', '戦える限りは戦った。これ以上は、兵と町の者を死なせるだけじゃ', 3.4]] },
    { kind: 'move', at: { x: OTE.x, z: (OTE.z - (K0102KD && HGW !== 1 ? 15 : 20)) / HGW }, label: '開城の談判', obj: '城の曲輪の内で、開城の談判に控える', r: K0102KD && HGW !== 1 ? 6 : 10,   /* 01/02 角馬出の堀（z 30）の手前、三の曲輪の床の真ん中に控える */ max: 100,
      say: [['前田利家', '城兵の命は助ける。城を明け渡されよ', 3.4], ['北条氏邦', '……よかろう。兵の命と引き換えに、城を開く', 3.4]] },
    { kind: 'move', at: { x: OTE.x, z: (OTE.z - 4) / HGW }, label: '大手の門', obj: '武器を置き、大手の城門を開ける', r: 8, max: 100,
      say: [['組頭', '槍を置け。門を開けよ。生きて帰るのも手柄じゃ', 3.2]] },
  ],
  setup: K1325H09 ? function (rt) {
    const r = N.setup?.call(this, rt);
    // 兵は段取り（def.update）の後の fujinTick で作られるので、戦の一刻の一番後（描く前）で見る
    const up = rt.update, seen = new WeakSet();
    rt.update = function (...a) { const v = up.apply(this, a); h09Hide(this, seen); return v; };
    return r;
  } : N.setup, update: N.update,
  win: {
    banner: '鉢形の開城', sub: '一月持ちこたえた後、氏邦は城兵の命と引き換えに城を開いた', award: '鉢形城を最後まで守った',
    say: [['北条氏邦', '城兵の命は助かる。それでよい', 3.2], /* 12/25 K494：氏邦は前田利家の預かりに */ ['北条氏邦', 'わしは前田殿に預けられる。加賀へ行く事になろう', 3.4],
      ['組頭', '車山の大筒には肝を冷やしたわ', 3],
      ['組頭', '狼煙は上がった。じゃが、もう小田原は応えなんだ', 3.2]],
  },
// 01/02 RS0102-26：鉢形は本人（北条）が守る城。城の持ち主が敵の側（team: 1）のままだと、共通の K826 が三の曲輪の塀の裏に「塀の裏の城方の鉄砲衆」（敵）を据え、
//   本人の背へ撃っていた（開戦 20 秒に三組 十二人）。小田原 h02・h04・碓氷 h13 と同じく本人の側（0）に。?rs26own=0 で前
})), { plan: HACHIGATA_PLAN, at: { x: 0, z: 0 }, lift: 0, team: typeof location !== 'undefined' && /[?&]rs26own=0(&|$)/.test(location.search) ? 1 : 0, life: false });
// 12/25 K1325：開城（段10〜11）の後の逆寄せが「前田利家・上杉景勝らの北国勢の侍大将を討て」では話が逆に見える。
//   城が開いた事をまだ知らずに寄せて来る残りの手、と呼ぶ（逆寄せの任務の一行・名札・台詞に使う def.k780Foe。k780_jikan.js）
h09_hachigata.k780Foe = '開城を知らぬ寄せ手';
// 12/31 K1756-61（長の決め）：自動の遊び手が敵から走って逃げ続け、息が切れたまま討てず、戦が 1141〜1344 秒に延びて見えた。命が六割より多い間は歩いて間合いを外し、
//   囲まれていても目の前の一人を突く（伏見・三木・関ヶ原⑩と同じ口。自動の遊び手の手だけ・遊ぶ人・敵・任務は同じ・?k1756wr=0 で前）
if (!/[?&]k1756wr=0(&|$)/.test(globalThis.location?.search || '')) {
  h09_hachigata.botWalkRetreat = h09_hachigata.botMobStrike = (b) => b.player.u.hp > b.player.u.maxHp * 0.6;
}
export default h09_hachigata;
import { waboku } from './k1225_waboku.js';
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(h09_hachigata, { card: ['鉢形の開城', '一月持ちこたえた後、氏邦は城兵の命と引き換えに城を開いた'] });
