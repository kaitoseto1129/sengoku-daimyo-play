// 島津家編 12戦目「高原城の戦い」（天正四年（1576）八月　日向国 高原城）。軽い型（light_battle.js）・K647（docs/house_shimazu.md ⑥）
//   史実：島津義久・義弘が、伊東方の高原城を囲み、水の手を断って開城させた。これを境に伊東の崩れが始まる（『上井覚兼日記』A・小林市の解説 C）。城将の名・兵数は推。
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import * as THREE from 'three';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { TAKAHARU_PLAN } from './castles/takaharu.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { nobori } from './props.js';
import { troops, move as goTo } from './toyo15/kit.js';

const W = wideOf('s12_takahara');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、配列の地形と城の置き所はここで通す
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const FOE = { flag: 'ito', armor: 0x2a2a30 };
const SPAWN = { x: 0, z: 70 };

// 11/26 クラウドさ K655：城と霧島が場に無く「どの戦か当てられない」（窓口の目視）。山城（castles/takaharu.js）と、城の奥（西南）に霧島の峰と薄い噴煙を足す。
//   霧島の峰は遠くの山並みの奥の層（world_sky.js の mountainProfile）を一所だけ高くする＝描く回数は増えない。噴煙は板（スプライト）四枚をカメラから峰の向きへ置く。
//   天正のころの霧島の噴火の記録（御鉢・新燃岳）の年は諸説あり、この日の噴煙は推。
const KIRI_A = Math.PI + 0.52, KIRI_W = 0.46;   // 霧島の向き（+z が南の戦の座標で、城の奥の西南）・裾の広さ（角度）
function kirishimaProfile(a, layer) {
  if (layer !== 2) return undefined;
  let d = a - KIRI_A; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  const t = Math.abs(d) / KIRI_W;
  if (t >= 1) return undefined;
  // 高千穂の峰：裾は長く反り、頂は御鉢の火口で少し平ら。北（左）の肩に韓国岳の低い峰（推）
  const cone = 118 * Math.pow(1 - Math.min(1, Math.max(0, t - 0.03) / 0.97), 2.1);
  const kara = d < 0 ? 64 * Math.max(0, 1 - Math.abs(d + 0.3) / 0.12) ** 1.4 : 0;
  return 52 + Math.max(cone - (t < 0.03 ? 4 : 0), kara);
}
const KIRI_SMOKE = [[0, 176, 16], [7, 196, 26], [16, 218, 36], [27, 238, 46]];   // 峰の頂から立つ噴煙の板：[風下へのずれ, 高さ, 大きさ]（440m 先の値）
function kirishimaSmoke(rt) {
  const M = rt.world?.mountains; if (!M) return;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(214,210,202,0.8)'); gr.addColorStop(0.6, 'rgba(196,192,184,0.32)'); gr.addColorStop(1, 'rgba(186,182,176,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, transparent: true, depthWrite: false, opacity: 0.5 });
  const sx = Math.sin(KIRI_A), sz = Math.cos(KIRI_A), T = new THREE.Vector3();
  // 峰は遠くの山並み（描く遠さ 150m の外・本人の所を中心に動く）。噴煙は描く遠さの内（135m）に、描く時のカメラから峰の頂と同じ向きへ縮めて置く
  //   （止めた時の写真のカメラでも合うよう、毎コマの更新でなく描く直前に置く）
  for (const [dr, h, sc] of KIRI_SMOKE) {
    const s = new THREE.Sprite(mat); s.renderOrder = -1; s.frustumCulled = false; s.name = '霧島の噴煙'; s.userData.noFreeze = true;
    s.onBeforeRender = (r, sc0, cam) => {
      T.set(M.position.x + sx * 440 + dr * sz, h, M.position.z + sz * 440 - dr * sx).sub(cam.position);
      const k = 135 / T.length();
      s.position.copy(cam.position).addScaledVector(T, k); s.scale.setScalar(sc * k); s.updateMatrix(); s.matrixWorld.copy(s.matrix);
    };
    rt.scene.add(s);
  }
}
// K717 見せ場（12/24 クラウドさ）：「遠方に敵援軍の旗が現れ、援軍が着く前に落とせという時間の圧」が台詞だけで、東の丘に旗も兵も見えなかった
//   （段の後詰の二組は東の谷の段に入った時に 110m 先へ湧くだけ）。伊東の援軍の本隊（侍二・足軽十六＝本物の兵・戦わない・討たれない）と、
//   伊東の幟六本（同じ家の兵が持つ＝orphan_flags の決まり）を、木戸破りの段に入った時に東の果て（霧の外）へ出して東の丘へ歩かせる。
//   谷で後詰を止めた後も丘に旗が立ち続け、本丸の段でさらに城へ寄って来る。勝てば東へ退く。?k1224s12=0 で前
const K1224S12 = !/[?&]k1224s12=0(&|$)/.test(globalThis.location?.search || '');
//   この戦の霧は九十m ほど（見通し 80m）。旗が見えるよう、止まる所は本人の持ち場から八十m 内に置く：丘＝東の谷の持ち場の三十六m 先・二の曲輪から八十m、
//   城へ寄る所＝本丸の前から七十m の東の麓
const COL_FAR = { x: 300, z: 44 }, COL_HILL = { x: 100, z: 2 }, COL_NEAR = { x: 52, z: -46 }, COL_BACK = { x: 320, z: 60 };
function columnSet(rt) {
  const F = rt.flags;
  const g = F.s12Col = troops(rt, false, '伊東の援軍の本隊', COL_FAR, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 16 }], FOE, { aggro: 0, seek: 0, faction: 'ito', facing: -Math.PI / 2, width: 6 });
  g.peaceful = true; g.fire = false; g.civ = true; g.keepOnWin = true; g.noRout = true; g.stay = true;
  for (const u of g.units) { u.noTarget = true; u.invuln = true; }
  // 幟は兵の脇に立て、近い同じ家の兵が持って歩く（地に刺したまま残さない）
  g.units.forEach((u, i) => { if (i % 3 === 1) rt.scene.add(nobori(rt.world, u.pos.x + 0.3, u.pos.z, 'ito', 6.5)); });
  F.s12ColTo = null;
}
function columnTick(rt) {
  const F = rt.flags;
  // 段は済んだ数（F.step）と、今の段の表の番号（F.dp.i・途中から始めた時もこちらは合う）の両方で見る：木戸破り＝済4・表7、本丸＝済9・表12
  const st = F.step || 0, di = F.dp?.on ? F.dp.i : -1;
  const to = F.ending ? COL_BACK : st >= 9 || di >= 12 ? COL_NEAR : st >= 4 || di >= 7 ? COL_HILL : null;
  if (!to) return;
  // 援軍の組は木戸破りの段に入った時に霧の外（本人から三百m 余り）へ出す。読み込みの時から置くと、開戦の所でも十八人と幟の分だけ重かった（重さの帳 三角 +31%）
  if (!F.s12Col) { try { columnSet(rt); } catch (e) { console.warn(e); F.s12Col = { units: [] }; } }
  const g = F.s12Col;
  if (F.s12ColTo !== to) { F.s12ColTo = to; if (g.units.length) { goTo(g, to); g.marching = true; } }
  // 援軍は戦わない：近くの島津の兵に構えて足踏みしないよう、一人ずつ行き先へ歩かせる（着けば城の向き＝西を向いて立つ）
  const n = g.units.length, Q = F.s12ColQ || (F.s12ColQ = []);
  g.units.forEach((u, i) => {
    if (!u.alive) return;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    const q = Q[i] || (Q[i] = { x: 0, z: 0 });
    q.x = to.x + (i % 6 - 2.5) * 1.8; q.z = to.z + (Math.floor(i / 6) - (n / 12)) * 2.2;
    u.moveTo = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8 ? q : null;
  });
  g.facing = F.ending ? Math.PI / 2 : -Math.PI / 2;
}
function scene(rt) {
  try { kirishimaSmoke(rt); } catch (e) { /* 小道具が無くても戦は続ける */ }
}

export const s12_takahara = withCastle(lightBattle(wideCfg(W, {
  id: "s12_takahara",
  date: "天正四年（1576）八月　日向国 高原城",
  intro: "日向の山城、高原城。島津の兵は水の手の沢を押さえ、城を渇かせる。あなたは沢を守る足軽。",
  history: "天正四年（1576）八月、島津義久・義弘は、伊東方の高原城を囲んだ。島津勢は城の水の手を断ち、城兵は水に困って開城した。この城を失った伊東義祐は力を落とし、日向の伊東の崩れが始まった。城将の名・兵数は諸説ある（『上井覚兼日記』A・小林市の解説 C）。",
  sides: { a: { name: "島津義久・義弘の軍", mon: 'shimazu', faction: 'shimazu' }, b: { name: "高原城の伊東方", mon: "ito", faction: "ito" } },
  force: { a: 8000, b: 4000 },
  thick: true, playerTaken: 0.3,   // K652②（11/25）：10分の戦に延ばした（act bot が受けの段で倒れた＝0.45→0.38）＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: FOE,
  allyDmg: 0.38, foeDmg: 0.5, friendsSend: 2, minutes: 5,
  setup: scene,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: {
    seed: 1576, time: "day", fogFar: 300,
    hills: [[0, -50, 60, 16], [-80, 10, 40, 8], [80, 10, 40, 8]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, 150], [0, 70], [-10, 24], [0, -16], [0, -60]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    groves: [{ x: -70, z: 40, r: 26, n: 26 }, { x: 70, z: 40, r: 26, n: 26 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 320, tufts: 1300,
    sky: { mountainProfile: kirishimaProfile },
  },
  allies: [
    { name: "島津義弘の旗本", at: { x: SPAWN.x + -8, z: SPAWN.z + 4 }, list: [busho("島津義弘"), uS(4), uA(10)] },
    { name: "鉄砲衆", at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, list: [uS(1), uG(8)] },
    { name: "槍衆", at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(3), uA(14)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('水を断つ', '高原城を囲む島津は、まず水の手を狙う')), dur: 10, heal: 0, say: [["島津義弘", "高原城は山の上。まず城を囲み、水の手を押さえる。伊東の援軍が来る前に落とす", 3.8], ["組頭", "沢を押さえよ。城から水を汲みに出る者を一人も通すな", 3.2]] },
    { kind: 'move', at: { x: 0, z: 24 }, label: "水の手の沢", obj: "水の手の沢まで進み、城を囲む", r: 12, max: 90,
      say: [["島津義弘", "沢へ急げ。城の水は、あそこから来る", 3]] },
    { kind: 'hold', at: { x: 0, z: 24 }, label: "水の手の沢", obj: "沢を守り、打って出た城兵を押し返す", r: 16, dur: 55, title: "水の手", sub: "沢を押さえる",
      say: [["組頭", "ここを取られるな。一日で城は渇く", 3]],
      waves: [{ t: 6, say: ["城兵", "水を取れ！　沢へ出ろ！"], foes: [{ name: "水を取りに出る城兵", from: { x: 0, z: 6 }, list: [uS(2), uA(10)] }] }, { t: 24, say: ["城兵", "皆で出るぞ！　押し破れ！"], foes: [{ name: "城兵の大勢", from: { x: -8, z: 2 }, list: [uS(3), uA(12), uG(3)] }] }],
      reward: "水の手の沢を守り抜いた" },
    { kind: 'rest', dur: 8, heal: 0.4, say: [["島津義弘", "城兵を押し返した。ここから城を攻める。伊東の援軍が来る前に落とすぞ", 3.4]] },
    // K717（11/26 kaito 島津編・高原城）：包囲→打って出る→城門前→別働隊の側面→木戸破り→一の曲輪→遠くに援軍の旗（時間の圧）→二の曲輪→本丸前の逆寄せ→制圧
    fightS({ x: 0, z: -20 }, '城門の前の柵を破り、城門の前を確保する', '麓の柵', '柵の内に城兵', [['島津義弘', '柵を破り、門の前を取れ', 3]],
      [foe('麓の柵の兵', 0, -32, [uS(2), uA(12)])], { later: [wave(26, '城兵', '柵を守れ！', [foe('麓の柵の鉄砲', 16, -36, [uS(1), uG(4)])])], reward: '城門の前を確保した' }),
    fightS({ x: -40, z: 0 }, '別働隊として西の付け城へ回り、側面を突く', '西の付け城', '別働隊が城の側面へ回る', [['島津義弘', '別働隊は西へ回れ。城の側面を突く', 3]],
      [foe('付け城の伊東の兵', -46, -14, [uS(2), uA(12)])], { later: [wave(28, '城兵', '付け城を守れ！', [foe('付け城の弓', -60, 0, [uS(1), uB(6)])])], reward: '西の付け城を取った' }),
    restS([['組頭', '傷を縛れ。次は木戸じゃ', 3]], 0.5),
    fightS({ x: 0, z: -56 }, '木戸を破り、城門の兵を破る', '木戸破り', '城門の木戸を打ち破る', [['城兵', '木戸を持たせよ！', 3], ['島津義弘', '掛矢を持て！　木戸を打ち破れ！', 3]],
      [foe('城門の兵', 0, -66, [uS(2), uA(8), uB(2)])], { max: 130, limit: 100, reward: '高原城の木戸を破った' }),
    fightS({ x: -10, z: -50 }, '一の曲輪へ攻め込み、伊東の兵を破る', '一の曲輪', '曲輪の内に城兵', [['組頭', '曲輪へ入れ。逃げ道を塞げ', 3]],
      [foe('一の曲輪の兵', -4, -62, [uS(2), uA(9), uB(2)])], { max: 100, limit: 90, reward: '一の曲輪を取った' }),
    // 見せ場：遠くに敵援軍の旗が現れる＝援軍が着く前に落とす（時間の圧）
    holdS({ x: 40, z: 0 }, '東の谷', '遠くに現れた伊東の援軍を、着く前に東の谷で止める', '伊東の後詰', '佐土原から援軍の旗が近づく', [['見張り', '東の丘に旗じゃ！　伊東の後詰が見えたぞ！', 3.2], ['島津義弘', '援軍が着く前に城を落とせ。谷で足を止めさせよ', 3.4]],
      [wave(0, '伊東の侍', '高原を助けよ！', [foe('伊東の後詰', 70, 30, [uS(2), uA(12)])]), wave(24, '伊東の侍', '横から回れ！', [foe('伊東の後詰の二', 76, -10, [uS(2), uA(10)])])], { reward: '伊東の援軍を谷で止めた', limit: K1224S12 ? 130 : 90 }),   // 12/24 クラウドさ：城の一の曲輪から谷まで百m 余り・九十秒では着いて守る前に切れた（act bot --mobile 三本中三本が段7で負け）
    { kind: 'fight', at: { x: 14, z: -8 }, obj: '二の曲輪の堀を越え、打って出る城兵を破る', max: 100, limit: 90,
      say: [['組頭', '二の曲輪じゃ。堀を越えて押せ', 3.2]],
      foes: [{ name: '二の曲輪の城兵', from: { x: 26, z: -20 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '二の曲輪を取った' },
    holdS({ x: 0, z: -52 }, '本丸の前', '本丸の前で、城兵の逆寄せを受ける', '逆寄せ', '本丸の兵が最後の逆寄せに出る', [['組頭', '本丸から打って出てくる！　構えよ！', 3]],
      [wave(2, '城兵', '殿をお守りせよ！　押し返せ！', [foe('本丸の逆寄せ', 0, -76, [uS(2), uA(12)])]), wave(24, '城兵', '横から突け！', [foe('本丸の逆寄せの二', 16, -70, [uS(2), uA(8)])])], { dur: 40, limit: 70, reward: '本丸の逆寄せを受けきった' }),
    { kind: 'fight', at: { x: 0, z: -58 }, obj: "本丸を制圧し、高原城を落とす", title: "高原城", sub: "本丸", max: 130, limit: 100,
      say: [...(K1224S12 ? [['見張り', '東の丘の旗が下りて来る！　援軍が城へ寄るぞ', 3.2], ['島津義弘', '着く前に本丸を落とせ！', 2.8]] : []), ["城兵", "もう水が無い……それでも退くな！", 3]],
      foes: [{ name: "本丸の兵", from: { x: 0, z: -70 }, list: [busho('福永丹波', { horse: false }), uS(2), uA(7)] }],
      reward: "高原城を制圧した" },
  ],
  ...(K1224S12 ? { update(rt) { columnTick(rt); } } : {}),
  win: {
    banner: "高原城 落ちる", sub: "援軍が着く前に、山城を落とした", award: "水の手を断って高原城を落とした",
    say: [['組頭', '伊東の四十八の城の一つが、今日欠けた', 3.2], /* 12/25 K494：伊東四十八城 */ ["島津義弘", "伊東の崩れが始まる。日向が動くぞ", 3.2]],
  },
})), { plan: TAKAHARU_PLAN, at: { x: 0, z: -50 * W }, lift: 10, team: 1, life: false });
// K1486（kaito 12/25「矢印の方へ行ってもクリアできない」）：一の曲輪を取った後の段（東の谷）は、行き先が城の外なのに矢印が直線で指し、
//   曲輪の柵の内で止まった。曲輪の中に居て行き先が外の時は、大手の門を内から順に指す。?try=1 の時だけ（&k1486=0 で前）
const CZ = -50 * W, IN = { x0: -32, x1: 32, z0: CZ - 24, z1: CZ + 26 }, gatePin = {};
const inCastle = (x, z) => x > IN.x0 && x < IN.x1 && z > IN.z0 && z < IN.z1;
if (!s12_takahara.missionPin) {
  s12_takahara.missionPinFallback = true;
  s12_takahara.missionPin = (rt) => {
    const C = rt.flags.dp?.cur, p = rt.player?.u?.pos;
    if (!C?.at || !p || rt.flags.ending || globalThis.__k71off?.('k1486') !== false) return undefined;
    if (!inCastle(p.x, p.z) || inCastle(C.at.x, C.at.z)) return undefined;
    // 本丸 → 二の曲輪 → 三の曲輪の順の門（castles/takaharu.js の [-2,-6]・[-3,12]・[5,26]）。門の正面に来るまでは内側の点、来たら外の点を指す
    const [gx, gz] = p.z < CZ - 6 ? [-2, -6] : p.z < CZ + 12 ? [-3, 12] : [5, 26];
    gatePin.x = gx; gatePin.z = CZ + gz + (Math.abs(p.x - gx) > 3 ? -4 : 5);
    return gatePin;
  };
}
export default s12_takahara;
deepDef('s12_takahara', s12_takahara);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
