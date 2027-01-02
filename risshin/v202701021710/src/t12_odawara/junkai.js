// ======================================================================
// 小田原征伐　「包囲の陣を回る」の段（七月の初め）　docs/toyo15_plan_1108.md の 15
// 史実：八王子城（六月二十三日）・津久井城を落とした前田利家・上杉景勝の北国勢も小田原の囲みに加わった。海には長宗我部元親・九鬼嘉隆の船。
//   かつて秀吉と戦った家康（小牧）、元親（四国）までが、今は秀吉の号令で一つの囲みを作る。
// 遊び：井伊の陣から、前田の陣・上杉の陣・浜の長宗我部の船陣を順に回り、直政の言葉を伝える。各陣で将の一言。
//   （前田・上杉の陣の場所は、遊びのため徳川の陣の北に縮めて置く。）
// 入れ方：b_t12_odawara.js の depthStart の段の並び（城が現れる段の後・七月の官兵衛の段の前）に step(H) を置く。
// ======================================================================
import { allyGroup, enemyGroup, nm } from '../bhelp.js';
import { jinmaku, nobori, kobune, tawara, kagaribi } from '../props.js';
import { sfx } from '../audio.js';
import { isTouch } from '../touch.js';
import { seenSpot } from '../spawn_sight.js';
// 11/30 stall_kick 係（K659）：携帯 mem_budget 240 --mobile 描かずで、この段の始め（195〜205秒）に三つの陣の五十人が一度に立ち本物の兵 264〜269（上限250）。
//   携帯だけ陣の侍・足軽を減らす（将・旗・陣幕は同じ。パソコンは今まで通り）
const TN = (n, t) => (isTouch ? Math.max(2, n - t) : n);
// 12/25 honnin-4（kaito 12/06「任務は本人がやらないと進まない」）：返事は陣のそばに居る間だけ進む。離れたら止まり、戻れば続きから（?honnin4=0 で前）
// 1/01 一コマの山（?k0101y=0 で前）：陣幕三つ・幟四十本・俵と篝を兵と同じ一コマで立て、家ごとの旗の布も初めて描いて 60〜80ms 止まっていた。
//   兵と将は今までどおり段の始めに全員立て、飾りだけを段の初めの一秒に少しずつ立てる（物・数・場所は同じ）
const Y0 = typeof location !== 'undefined' && /[?&]k0101y=0(&|$)/.test(location.search);
function kazariTick(C, ms) {
  const q = C.kazari; if (!q || !q.length) return;
  if (ms < 1e6 && (C.kzN = (C.kzN || 0) + 1) <= 6) return;   // 将の組み上げと同じコマに重ねない
  const t = performance.now();
  do { try { q.shift()(); } catch (e) { console.error(e); } } while (q.length && performance.now() - t < ms);
}
// 1/01 一コマの山の残り（?k0101y2=0 で前）：三つの陣の五十人余り（と北条氏規の供）を段の始めの一コマで組んでいた。陣を一コマに一つずつ立てる（三コマ＝約0.1秒・人数・順・場所は同じ）
const Y2 = !/[?&]k0101y(2)?=0(&|$)/.test(globalThis.location?.search || '');
function jinTick(C, all) {
  const q = C.jin; if (!q) return;
  while (q.length) { q.shift()(); if (!all) return; }
}
const H4_OFF = typeof location !== 'undefined' && /[?&]honnin4=0(&|$)/.test(location.search);
// 1/02 kaito2 フル乙 T12-FUDA-1（K1497 kaito 12/25「達成の印が頻繁に現れると簡単すぎる」）：段の長さの物差し（dan_nagasa・act 一本 830 秒）で札の替わり 23、
//   うちこの段が八つ（「〇〇へ行き…」「〇〇で…返事を聞く」を陣ごとに替え、180〜238 秒の間に 3〜18 秒の札が六つ）。
//   段の札は始めの一枚『包囲の四つの陣を回り、直政の言葉を伝えよ』のまま替えず、どの陣かは印（ピン）と進みの字（伝えた先 N／4）で示す。
//   道・兵・台詞・返事の間は同じ（?k0102tf=0 で前）
const K0102TF = !/[?&]k0102tf=0(&|$)/.test(globalThis.location?.search || '');
const TF_TXT = '包囲の四つの陣を回り、直政の言葉を伝えよ';

function mark(rt, C) {
  const S = C.stops[C.i];
  rt.unmark('dp');
  if (S) {
    C.at = S.at; C.goal = S.at;
    rt.obj('dp', K0102TF ? TF_TXT : `${S.label}へ行き、直政の言葉を伝える`, 'main', true);
    if (K0102TF) rt.objProgress('dp', `伝えた先 ${C.i}／${C.stops.length}か所`);
    rt.marker('dp', S.at, S.label, { h: 3 });
  }
}

// 小勢の印の十m 内で回す一言（四つ×四秒半＝同じ文は十八秒ごとより後。二十秒の門に掛かる時は黙るだけ）
const RAID_LINES = [
  ['北条の兵', '俵を焼け！　寄せ手の兵糧を断て！'],
  ['長宗我部の兵', '俵へ寄せるな！　ここで返せ！'],
  ['北条の兵', '寄せ手が来たぞ、囲んで討て！'],
  ['長宗我部の兵', '川へ追い落とせ！'],
];
export function step(H) {
  return {
    kind: 'move', key: 'junkai',
    start(rt, C) {
      const F = rt.flags, W = rt.world;
      F.day = -0.5; W.setTime('day');
      rt.unmark('dp');
      C.groups = []; C.i = 0; C.t = 0;
      C.kazari = []; const kz = (f) => { if (Y0) f(); else C.kazari.push(f); };
      // 前田・上杉の陣（八王子から着いた北国勢）と、浜の長宗我部の船陣
      const camp = (P, mon, name, list, look) => {
        kz(() => rt.scene.add(jinmaku(W, P.x + 6, P.z, 10, 8, 4, { mon })));
        for (const [dx, dz] of [[-4, -6], [-4, 6], [8, -8]]) kz(() => rt.scene.add(nobori(W, P.x + dx, P.z + dz, mon, 6)));
        const g = allyGroup(rt, { faction: 'oda', name, anchor: { ...P }, facing: -Math.PI / 2, width: 6, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' }, H.dress(list, look));
        for (const u of g.units) u.invuln = true;
        return g;
      };
      C.jin = [
        () => {
          C.maeda = camp(H.MAEDA_JIN, 'maeda', '前田利家の陣', [{ type: 'busho', n: 1, o: { name: '前田利家', hat: 'kabuto_m', horse: false, invuln: true } }, { type: 'samurai', n: TN(6, 2) }, { type: 'ashigaru', n: TN(10, 6) }], { flag: 'maeda' });
        },
        () => {
          C.uesugi = camp(H.UESUGI_JIN, 'uesugi', '上杉景勝の陣', [{ type: 'busho', n: 1, o: { name: '上杉景勝', hat: 'kabuto_m', horse: false, invuln: true } }, { type: 'samurai', n: TN(6, 2) }, { type: 'ashigaru', n: TN(10, 6) }], { flag: 'uesugi' });
          // 韮山城を開いた北条氏規（氏政の弟）は徳川の陣に身を寄せ、小田原の兄たちに開城を説いた
          C.ujinori = allyGroup(rt, { faction: 'oda', name: '北条氏規の供', anchor: { ...H.UJINORI }, facing: Math.atan2(H.CASTLE.x - H.UJINORI.x, H.CASTLE.z - H.UJINORI.z), width: 3, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
            H.dress([{ type: 'busho', n: 1, o: { name: '北条氏規', hat: 'kabuto_m', horse: false, invuln: true, flag: null } }, { type: 'samurai', n: 2, o: { flag: null } }], H.HOJO));
          for (const u of C.ujinori.units) u.invuln = true;
        },
        () => {
          C.chosokabe = camp(H.BEACH, 'chosokabe', '長宗我部元親の船陣', [{ type: 'busho', n: 1, o: { name: '長宗我部元親', hat: 'kabuto_m', horse: false, invuln: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: TN(8, 4) }], { flag: 'chosokabe' });
        },
      ];
      jinTick(C, !Y2);
      for (const [x, z, r] of [[H.BEACH.x + 4, H.BEACH.z + 14, 0.6], [H.BEACH.x - 10, H.BEACH.z + 18, 0.3], [H.BEACH.x + 16, H.BEACH.z + 10, 0.8]]) {
        kz(() => { const b = kobune(x, Math.max(-1.2, W.heightAt(x, z)) + 0.3, z, r, 9); if (b) rt.scene.add(b); });
      }
      C.stops = [
        { at: H.MAEDA_JIN, label: '前田の陣', lines: [['前田利家', '八王子は一日で落とした。……城の中には、女や子が多かった'], ['前田利家', '早う開けば、もう誰も死なずに済むものを'], ['前田利家', '殿下とは若い頃から共に信長公に仕えた。……遠くまで来たものよ']] },
        { at: H.UJINORI, label: '北条氏規の宿所', lines: [['北条氏規', '韮山は開いた。……今は徳川殿の陣に身を寄せておる'], ['北条氏規', '城の兄者たちへ、開けよと文を書いた。これ以上、北条の者を死なせとうない'], [nm(rt), '北条の一門の方が、城を開けと……']] },
        { at: H.UESUGI_JIN, label: '上杉の陣', lines: [['上杉景勝', '越後から関東まで来たのは、謙信公以来よ'], ['直江兼続', '先代の謙信公は小田原を囲んで落とせなんだ。今度は囲むだけで落ちましょう'], ['上杉景勝', '今は殿下の一手じゃ。……世は変わった']] },
        { at: H.BEACH, label: '浜の船陣', lines: [['長宗我部元親', '四国で殿下と戦うた者が、今は殿下の船で城の海を塞いでおる'], ['九鬼の船頭', '沖は九鬼殿・脇坂殿の船で埋まっておる。北条は海へも出られぬ'], [nm(rt), '殿下はもう一つの軍ではない。日本中を連れてきておる']] },
      ];
      // 11/10 指示書（docs/odawara_spec_1109.md 7:00〜9:30）：馬で包囲の陣を巡る。道の左右に、今まで会った大名の旗が延々と並ぶ。
      //   包囲なのに華やか：兵糧の俵・篝火。旗は家ごとに替えて（字は出さない）
      const FL = ['tokugawa', 'maeda', 'uesugi', 'ukita', 'kobayakawa', 'hachisuka', 'asano', 'kuroda', 'ishida', 'otani', 'hori', 'kuki', 'chosokabe', 'nobukatsu'];
      let k = 0;
      for (let z = -64; z > -168; z -= 7) {
        for (const x of [135, 147.5]) { const fl = FL[k % FL.length]; kz(() => rt.scene.add(nobori(W, x, z, fl, 6.5))); k++; }
      }
      for (const [x, z] of [[174, -70], [177, -128], [133, -112], [134, -140]]) {
        for (const [dx, dz] of [[2, 3], [3, -2], [-2, 4]]) kz(() => rt.scene.add(tawara(W, x + dx, z + dz, 0.4, 4)));
        kz(() => rt.scene.add(kagaribi(W, x + 4, z)));
      }
      // 12/05 04:20 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot でこの段の始めに本人が木戸の前 (121,-65) で味方に挟まれ（二m 内に三人・速さ0.7）、
      //   前田の陣の印へ百二十秒出られなかった。木戸の前に残る味方の新手を、崩れの段（kuzure.js）と同じく岸の東へ下げて控えさせる
      { let k = 0; const KF = H.KIDO_F || { x: 122, z: -64 };
        for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && g.count && Math.hypot(g.center().x - KF.x, g.center().z - KF.z) < 30) {
          g.order = 'move'; g.dest = { x: H.BANK.x + 16 + (k % 2) * 4, z: H.BANK.z - 8 + k * 6 }; g.aggro = 4; g.seekRange = 4; g.focus = null; k++;
          g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
          for (const u of g.units) { u.target = null; u.atk = null; }
        } }
      // 12/05 13:40 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot（POSLOG_X）で、この段の始めに本人が篠曲輪の内 (111〜113,-62) で
      //   味方の組の兵五人（(112〜114,-60〜-65) に立ったまま）と手勢に挟まれ二十秒速さ0、最後は移るボタンで前田の陣へ。曲輪の内に残る味方の組
      //   （本人の組と動かない組は除く）は、木戸の口から本人の通り道（東の木戸と西の口を結ぶ筋）を空けて曲輪の北と南の縁で控えさせる
      { let k = 0;
        for (const g of rt.army.groups) if (g.team === 0 && g.count && !g.isPlayerSquad && !g.fixed && g.units.some((u) => u.alive && u.pos.x > 104 && u.pos.x < 117 && u.pos.z > -72 && u.pos.z < -56)) {
          g.order = 'move'; g.dest = { x: 109 + Math.floor(k / 2) * 2.5, z: k % 2 ? -70 : -58 }; g.focus = null; k++;
          g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
          for (const u of g.units) { u.target = null; u.atk = null; }
        } }
      // 組頭より上は自分の馬で回る（関所5）
      if (rt.player.canRide && !rt.player.mounted) { try { rt.player.toggleMount(); } catch (e) { /* 馬が無い時は歩く */ } }
      // 七月も現在地から歩いて陣を訪ねる。前の段は山王川の岸で達成するので、井伊の陣へ移し直さない。
      rt.banner('包囲の陣', '日本中の大名が、ひとつの城を囲む');
      rt.obj('dp', '包囲の四つの陣を回り、直政の言葉を伝えよ', 'main');
      rt.say('井伊直政', `${nm(rt)}殿、着いたばかりの北国勢と、浜の船陣を回って参れ。囲みを緩めるな、と伝えよ`, 4.4);
      // 遅れて新しい旗がまた豊臣側へ（伊達の参陣。戦にせず、知らせと一言で）
      rt.after(5, () => rt.say('使番', '奥州の伊達政宗殿、遅れて参陣！　殿下にお目通りを願い出ておる', 3.6));
      rt.after(9, () => rt.say(nm(rt), '……まだ増えるのか', 2.4));
      mark(rt, C);
    },
    tick(rt, C, m, ctx, el, dt = 0) {
      H.keep?.(rt);
      jinTick(C);
      kazariTick(C, 3);
      const P = rt.player.u.pos, S = C.stops[C.i];
      if (!S) return true;
      // 12/05 07:30 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot（POSLOG）でこの段の始めに本人が (116,-73) で百秒立ち止まり（速さ0）、
      //   前田の陣・北条氏規が五十秒の打ち切りで済んだ。そばに打って出の段で崩れた篠曲輪の二番手・三番手の逃げ手が一人ずつ残り（名のある逃げ手は bot の的に残る）。
      //   この段は七月で、打って出は四月の事。初めの四十秒、本人から八歩より遠い北条の逃げ手は城へ退いた事にして外す（目の前では消さない）
      if (el < 40 && !((C.fleeSweep ?? -1) > el)) { C.fleeSweep = el + 1;
        // 12/05 08:40 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で、崩れずに残った打って出の組（篠曲輪の侍・三番手 attack）が本人を狙い続け、
        //   本人が木戸の前 (126,-64) で六十秒「前田の陣」へ歩き出せなかった。四月の打って出の残りは、逃げ手でなくても刃を収めて木戸へ退かせ、八歩より遠ければ外す
        const sortieLeft = (g) => g && g.team === 1 && !g.fixed && !g.kaijoColumn && /^篠曲輪の(侍|二番手|三番手)$|^篠曲輪から打って出た北条勢$/.test(g.name || '');
        for (const g of rt.army.groups || []) if (sortieLeft(g) && !g._jkBack) { g._jkBack = true; g.peaceful = true; g.fire = false; g.focus = null; g.aggro = 0; g.seekRange = 0;
          for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; } }
        for (const u of rt.army.units.slice()) if (u.team === 1 && u.alive && !u.gone && (u.fleeing || u.group?.routed || u.group?.order === 'flee' || sortieLeft(u.group)) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 8) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } }
      // 11/18 クラウド小田原の持ち主（18:40 JST）：act bot「15分で12〜13人・斬り合う相手が少なくて退屈」。陣を回る百数十秒は歩くだけで、斬り合いが一度も無かった。
      //   浜の船陣への道で、篠曲輪から山王川を渡って来た北条の小勢（兵糧の俵を狙う）が本人へ打ち掛かる（史実：囲みの間も城兵は小さく打って出た）。
      //   本人の刃で返す相手に、本人へは強く打つ。退けなくても船陣へ着けば段は進み、残りは川の向こうへ退く
      // 12/19 13:50 UTC クラウド小田原の持ち主（K582・台帳 12/19 10:46 の [未]）：(137,-80) に立てた小勢は、本人から見える所なので spawn_hide の walk で西の端 (-139,-188) へ、
      //   popOk を付けると K712 で北 (94,40) へ移され、本人と一度も会わず段の討ち取り0（6本とも）。篠曲輪の内に立てる試しは、七月は徳川の兵が曲輪を守り土塁で詰まった。
      //   川と堀の間・本人の後ろ・囲みの内に立てる試しは、徳川の備（井伊勢・先手・本多の備）に寄る間に五〜十秒で九人討たれた。そこで上杉の陣を出た後、
      //   船陣の東の浜（川を渡り終えて回り込んだ所）の、今の画面に映らない所に立て（popOk・fixed＝その場に居る事が筋）、本人へ寄せる。味方の刃は和らげる。
      //   船陣の返事は小勢が二十八歩に来るまで最長二十五秒待つ。映らない所が十五秒見つからなければ前の通り。?k1219jk=0 で前
      const JK0 = /[?&]k1219jk=0\b/.test(globalThis.location?.search || '');
      // 12/24 09:30 UTC クラウド小田原の一時間の持ち主（K582）：段の三十人分の空き（b_t12_odawara.js k1224jk）を足しても、小勢（十人）が上限 150 で三人に削られて出た（act bot 0739）。
      //   空きは小勢が立つ前に飾りや新手で埋まる。筋書きで本人が討つ組なので、上限を越えても書いた十人を出す（共通の capKeep・岩殿・小谷と同じ手）。?k1224ck=0 で前
      const CK0 = /[?&]k1224ck=0\b/.test(globalThis.location?.search || '');
      let jkFrom = null;
      if (!JK0 && C.i === C.stops.length - 1 && !C.raid && el - (C.jkTry ?? -1) >= 0.5) {
        C.jkTry = el; if (C.jkT0 == null) C.jkT0 = el;
        // 船陣の東の浜（徳川の備が並ぶ川の筋・陣の並びの外）の、今の画面に映らず、船陣から二十〜四十五m・本人から三十m より遠い所
        const W = rt.world, B = H.BEACH; let best = Infinity;
        for (let x = B.x + 12; x <= B.x + 44; x += 8) for (let z = B.z - 28; z <= B.z + 20; z += 8) {
          const d = Math.hypot(x - B.x, z - B.z), dp = Math.hypot(x - P.x, z - P.z);
          if (d < 20 || d > 45 || dp < 30 || Math.abs(d - 30) >= best || W?.walkable?.(x, z) === false || W?.waterDepthAt?.(x, z) > 0.1 || seenSpot(rt, x, z, 6)) continue;
          best = Math.abs(d - 30); jkFrom = { x, z };
        }
      }
      if (C.i === C.stops.length - 1 && !C.raid && (jkFrom || ((JK0 || el - (C.jkT0 ?? el) > 15) && P.z > -112))) {
        const from = jkFrom || { x: 137, z: -80 };
        C.raid = enemyGroup(rt, { faction: 'hojo', name: '川を渡った北条の小勢', anchor: from, facing: Math.atan2(P.x - from.x, P.z - from.z), width: 4, aggro: 14, morale: 85, noRout: true,
          order: 'attack', seekRange: 22, ...(jkFrom ? { fixed: true, noGuard: true, popOk: true } : {}), ...(CK0 ? {} : { capKeep: 10 }) }, H.dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 6 }], { ...H.HOJO, flag: null }));
        if (C.raid) C.raid._odaKeep = true;   // 12/24 出た後も swapFar に抜かせない（H.keep・?k1224sw=0 で前）
        if (jkFrom) {
          // 囲みの内は徳川の備で埋まり、寄る間に味方の備に五〜十秒で討たれた（本人が着く前に九人）。味方の刃は和らげ（takeNonPlayer）、本人の刃で討つ相手にする
          const g = C.raid; g.popOk = true; g._rfNoSleep = true; g._noShed = true; g.speed = 4.2; C.jkWait = true;
          for (const u of g.units) u.takeNonPlayer = 0.15;
        }
        C.raid.dmgMult = 0.55; C.raid.dmgMultPlayer = 0.85; rt.flags.raidG = C.raid; C.raidT = el;
        if (rt.player.u.alive) C.raid.focus = rt.player.u;
        sfx('horagai', 0.4);
        rt.say('長宗我部の兵', '川を渡って来たぞ！　北条の者が俵を狙うておる！', 3.4);
        rt.after(3.8, () => rt.say(nm(rt), '囲みの内へは一人も通さぬ', 2.6));
      }
      // 12/05 04:35 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot 4本中3本、この段の始めに木戸の前 (115〜121,-65) で八十〜百二十秒動けなかった
      //   （前田の陣へ真っ直ぐ南東へ向かい、そばを通る徳川の備の兵に押される・速さ0.7）。木戸の前（十四歩の内）から出る時は、先に山王川の岸（印の手前）を行き先にする（印は前田の陣のまま）
      if (C.i === 0 && !C.viaDone) {
        const KF = H.KIDO_F || { x: 122, z: -64 };
        if (C.viaOn == null) C.viaOn = Math.hypot(P.x - KF.x, P.z - KF.z) < 14;
        // 12/05 13:20 UTC クラウド小田原の持ち主：本人が篠曲輪の内 (112〜115,-64〜-66) にいると、岸への真っ直ぐの線が木戸の南の土塁に当たり
        //   十五〜二十五秒速さ0（act bot 三戦に二度・寄り0〜2）。曲輪の内にいる間は、先に木戸の前（切れ目の真ん中の筋）を行き先にする
        let via = null; const VIA0 = typeof location !== 'undefined' && /[?&]k1224via=0(&|$)/.test(location.search);
        if (C.viaOn && P.x < KF.x - 3.5 && P.x > 102 && Math.abs(P.z - KF.z) < 9) via = KF;
        // 12/24 11:15 UTC クラウド小田原の一時間の持ち主（K175）：act bot 1105「218秒・印『山王川の岸』に着いて6秒なにも起きない」。岸の印は六m 内で次へ移る作りで、
        //   十m で着いて止まると印が変わらなかった。着いた事にする輪を十m に（他の印と同じ）。?k1224via=0 で前
        else if (C.viaOn && Math.hypot(P.x - H.BANK.x, P.z - H.BANK.z) > (VIA0 ? 6 : 10)) via = H.BANK;
        else C.viaDone = true;
        C.at = via || S.at; C.goal = C.at;
        if (C.viaMark !== C.at) {
          C.viaMark = C.at;
          rt.marker('dp', C.at, via === KF ? '篠曲輪の木戸の前' : via === H.BANK ? '山王川の岸' : S.label, { h: 3 });
        }
      }
      // 12/05 08:35 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で、この段の始めに本人が篠曲輪の木戸の前 (121,-65) で百二十秒走っても動けなかった（速さ0.7・岸を行き先にしても同じ）。
      //   二十秒で四m も動けず、行き先から二十m より遠ければ、K667 の押した時だけ移るボタンで今の陣の手前へ（一つの段に一度）
      { const target = C.at || S.at, distance = Math.hypot(P.x - target.x, P.z - target.z);
        if (C.stuckTarget !== target || C.stuckBest == null || distance < C.stuckBest - 4) { C.stuckTarget = target; C.stuckBest = distance; C.stuckT = el; C.warpAsked = false; }
        else if (!C.warpAsked && el - C.stuckT > 20 && Math.hypot(P.x - S.at.x, P.z - S.at.z) >= 14 && H.warp) {
          C.warpAsked = true;
          const dx = P.x - S.at.x, dz = P.z - S.at.z, L = Math.hypot(dx, dz) || 1, x = S.at.x + dx / L * 8, z = S.at.z + dz / L * 8;
          H.warp(rt, x, z, Math.atan2(-dx, -dz), `${S.label}へ移る`, { must: true });
        } }
      // 各陣へ着いて将の言葉を聞いてから次へ進む。
      if (C.stopT0 === undefined || C.stopI !== C.i) { C.stopI = C.i; C.stopT0 = el; }
      // 11/18 テ四：act bot が浜の道（111,-64）で塞がれ、船陣の10m に寄れず 1200 秒止まって負けた。90秒寄れなければ 38m まで寄れば着いた事にする。
      // 11/19 06:45 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（178秒から前田の陣の印のまま千三百秒）＝四十二m にも寄れなかった。
      //   百五十秒寄れなければ、使番が先に伝えた事にして返事を聞く（どこにいても段を止めない）。返事を聞き始めた後は、離れても次へ進む（12/25 honnin-4：離れている間は返事を止める）
      // 遠くで待つだけでは伝えた事にせず、詰まった時は上の移動を選べる。
      // 氏規の陣は戦場の端にあり、周囲の兵に阻まれて十四歩まで寄れないことがある。
      let near = C.talk || Math.hypot(P.x - S.at.x, P.z - S.at.z) < (S.label === '北条氏規の宿所' ? 20 : 14);
      // 11/18 19:25 UTC クラウド小田原の持ち主：act bot の段ごとの討ち取り＝陣を回る段は二本とも0（馬で船陣へ着き、返事の八秒で段が済み、小勢は川へ退いた）。
      //   船陣の者は俵を守る間は話さない。小勢が二人以下になるか、出て五十秒までは、その小勢を討つのが先（印も小勢へ）
      let raidLive = 0, closestRaid = null, closestRaidDist = Infinity;
      if (C.raid) for (const u of C.raid.units) {
        if (!u.alive || u.gone) continue;
        raidLive++;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        if (d < closestRaidDist) { closestRaidDist = d; closestRaid = u; }
      }
      // 11/28 13:30 UTC クラウド小田原の持ち主：中学生 bot（携帯）443秒「印『浜の船陣』に着いて6秒なにも起きない」＝小勢の場を一度抜けて印が船陣へ戻った後、
      //   四十五m 内へ戻ると小勢の場がまた立ち、印は船陣のまま返事も止まっていた。印を船陣へ戻した後は小勢の場へ戻さない
      // 12/05 04:10 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で小勢の印が西の浜 (95,24)→(119,-32) にあり（K712 で百二十m 先に立って歩いて来る）、bot が五十秒追った。
      //   小勢が本人の二十八歩の内に来るまでは印は船陣のまま（小勢は本人を的に寄って来る）。寄り合った後に二十八歩より離れたら小勢の場は済み
      const raidOn = C.raid && !C.raidDone && raidLive > 2 && el - C.raidT < (C.jkWait ? 75 : 50) && Math.hypot(P.x - S.at.x, P.z - S.at.z) < 45 && closestRaidDist <= 28;
      // 12/19 k1219jk：船陣に着いても、篠曲輪から寄せる小勢が二十八歩の外なら、最長二十五秒は返事を始めない（小勢は本人を的に寄って来る）
      if (C.jkWait && near && !C.talk && !raidOn && C.raid && !C.raidDone && raidLive > 2 && closestRaidDist > 28) {
        if (C.jkNearT == null) { C.jkNearT = el; rt.say('長宗我部の兵', '川の方が騒がしい……北条の者が渡って来るぞ', 3); }
        if (el - C.jkNearT < 25) near = false;
      }
      if (raidOn && !C.talk) {
        // 11/19 03:20 UTC クラウド小田原の持ち主：act bot 393秒「印『北条の小勢』に着いて6秒なにも起きない」＝印が組の真ん中（散った兵の間の空き地）にあった。
        //   印と行き先は、本人に一番近い生きた小勢の兵に置く。着けば必ず斬り合いになる
        C.raidNearest = closestRaid;
        if (!C.raidObj) { C.raidObj = true; rt.obj('dp', '俵を狙う北条の小勢を討て', 'main', true); rt.marker('dp', () => C.raidNearest?.pos || C.raid.center(), '北条の小勢', { h: 3 }); }
        const rc = closestRaid.pos; C.goal = rc; C.arr = true;
        // 11/19 cloud-21：中学生 bot 404秒、印「北条の小勢」に着いて六秒、小勢が寄って来なかった（俵へ向かう兵が本人を的にしていない）。
        //   印の五歩内に着けば近い三人が本人へ斬り掛かり、十二歩より遠い者しか残らなければ小勢は川へ退く（段は船陣へ戻る）
        { const me = rt.player.u; const dR = Math.hypot(rc.x - me.pos.x, rc.z - me.pos.z);
          if (dR < 5 && me.alive && el - (C.raidTargetT ?? -1) >= 0.5) {
            C.raidTargetT = el;
            let a = null, b = null, c = null, da = Infinity, db = Infinity, dc = Infinity;
            for (const u of C.raid.units) {
              if (!u.alive || u.gone) continue;
              const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
              if (d < da) { c = b; dc = db; b = a; db = da; a = u; da = d; }
              else if (d < db) { c = b; dc = db; b = u; db = d; }
              else if (d < dc) { c = u; dc = d; }
            }
            for (const u of [a, b, c]) if (u && u.target !== me) { u.target = me; u.atk = null; u.watch = null; }
          }
          // 11/21 22:40 UTC クラウド小田原の持ち主：章の通し 300秒「印『北条の小勢』に着いても台詞も敵の寄せも無い」（忍城の持ち主より）。印の十m 内にいる間は
          //   四秒半ごとに一言（四つを順に・同じ文は十八秒より空ける。台詞の門は同じ文を二十秒に一度）
          if (dR < 10 && me.alive && el - (C.raidSay ?? -9) > 4.5) { C.raidSay = el; const L = RAID_LINES[(C.raidIx = ((C.raidIx ?? -1) + 1) % RAID_LINES.length)]; rt.say(L[0], L[1], 3); }
        }   // 移る段の頭（depthBot）は着くまで敵を見ない。小勢を討つ間は着いた扱いで近い敵へ
        rt.objProgress('dp', `残り ${raidLive}人`);
        return false;
      }
      if (C.raidObj && !C.raidDone) { C.raidDone = true; C.goal = S.at; C.arr = false; rt.obj('dp', K0102TF ? TF_TXT : `${S.label}へ行き、直政の言葉を伝える`, 'main', true); if (K0102TF) rt.objProgress('dp', `伝えた先 ${C.i}／${C.stops.length}か所`); rt.marker('dp', S.at, S.label, { h: 3 }); }
      if (!C.talk && near) {
        C.talk = true; C.tt = el; C.reply = 0;
        // その場の返事は使番を待たず、到着と同時に任務へ反映する。
        if (!K0102TF) rt.obj('dp', `${S.label}で直政の言葉を伝え、返事を聞く`, 'main', true);
        sfx('obj', 0.6);
      }
      // 着く輪（14m・氏規は20m）より十歩広く取る（周りの兵に少し押されても返事は止めない）
      if (C.talk && !H4_OFF && Math.hypot(P.x - S.at.x, P.z - S.at.z) > (S.label === '北条氏規の宿所' ? 30 : 24)) C.tt += dt;
      else if (C.talk) {
        // 11/29 09:20 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot 2本で陣を回る段 133〜141秒・戦 860秒。返事の間を 4.2→3.6秒、
        //   最後の返事が出て一秒半で次の陣の印を出す（最後の一言は歩きながら読める。前は出てから四秒余り立ち止まった）
        if (C.reply < S.lines.length && el - C.tt >= C.reply * 3.6) {
          const [who, text] = S.lines[C.reply++];
          rt.say(who, text, 4);
          rt.objProgress('dp', `返事 ${C.reply}／${S.lines.length}・伝えた先 ${C.i + 1}／${C.stops.length}か所`);
        }
        // 最後の返事が終われば次の陣へ。最後の船陣でも余分な六秒を待たせない。
        if (near && C.reply === S.lines.length && el - C.tt > (S.lines.length - 1) * 3.6 + 1.5) {
          C.talk = false; C.i++; C.t = el; C.warpAsked = false; C.stuckP = null; mark(rt, C);
          if (C.i === C.stops.length) return true;
        }
      } else rt.objProgress('dp', `伝え終えた先 ${C.i}／${C.stops.length}か所`);
      return false;
    },
    end(rt, C) {
      jinTick(C || {}, true);
      kazariTick(C || {}, 1e9);
      // 船陣で言葉を伝え終えても残った小勢は、川の向こうへ退く（その場で消さない）
      if (C?.raid) {
        const g = C.raid; g.order = 'move'; g.dest = { x: 118, z: -66 }; g.speed = 3; g.onArrive = null; g.aggro = 0; g.seekRange = 0; g.focus = null; g.peaceful = true; g.noAI = true; g.ai = false;
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; }
        // 12/05 04:25 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で退いたはずの小勢が次の浜の道の段で attack のまま本人に絡み（(123,-41)・七十秒）、
        //   行きの道が百八十秒になった。退かせた後、十・二十・三十秒に、本人から二十歩より遠い者は城へ入った事にして外す（目の前では消さない）
        for (const t of [10, 20, 30]) rt.after(t, () => { const me = rt.player.u.pos; for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 20) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } });
      }
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}
