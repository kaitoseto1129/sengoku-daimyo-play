// ======================================================================
// 天王寺の戦い　①の段「原田勢を収める」（0〜3分。b_tennoji.js の prologue から入れる）
// 史実：五月三日、木津を攻めた原田直政の手は楼の岸から出た本願寺勢に崩され、直政は討死。残った者は天王寺砦へ逃げ込んだ。
// 遊び：西（木津の方）から、追われる原田勢の残りが砦の南の門へ駆けて来る。門前へ出て、追う門徒を払い、門の内へ入れる。
//   入れ終わるか、二分半で次の段（籠城）へ。主人公が何もしなくても進む（任務に着いたら必ず何か起きる）。
// 字は出さない：原田の旗（味方の印）と、追う門徒の赤い印、門へ駆ける列で分からせる。
// ======================================================================
import { allyGroup, enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';

const K1211_TN_OFF = typeof location !== 'undefined' && /[?&]k1211tn=0(&|$)/.test(location.search);
// 12/12 18:45 UTC クラウド 天王寺砦の一時間の持ち主（17:12 の [未]：家臣の版の act bot で原田勢の段に南の門の前で四十六秒なにも起きず千八十秒の打ち切り）：
//   原田勢が皆入ると門を閉めていたが、任務（追う門徒を払え）は門徒を払うまで済まないため、門徒が閉じた門の外・本人が内に分かれて誰も斬り合えなかった。
//   任務が済むまで門は閉めず、皆入った後は追う門徒を本人へ向けて寄せる（数・強さは同じ）。?k1212hs=0 で前
const K1212_HS_OFF = typeof location !== 'undefined' && /[?&]k1212hs=0(&|$)/.test(location.search);
export function install(rt, ctx) {
  const F = rt.flags;
  const { march, nudgeMarch, spent, inPoly, SOTO_POLY, T_GATE, dress, IKKO, next } = ctx;
  const t0 = rt.t;
  rt.setPhase('harada');
  // 原田の残りは十人ほど。半ばは手負い（足が遅い）。追う門徒は六人と鉄砲二。本物の兵を増やしすぎない（天王寺は携帯で重い戦）
  // 11/29 06:50 UTC クラウド 天王寺砦の一時間の持ち主（K582 4〜7分・act bot --mobile 533秒：この段が五十五秒の打ち切りまで続いた＝手負いの足で
  //   百三十歩を歩き切れない）：原田勢と追う門徒の出だしを二十八歩、門へ寄せる（人数・道順・台詞は同じ）
  const H = allyGroup(rt, { name: '原田直政の手の残り', anchor: { x: -100, z: -14 }, facing: Math.PI / 2, width: 6, aggro: 4, morale: 55, noRout: true, formation: 'column' },
    [{ type: 'samurai', n: 1, o: { name: '原田の組頭', hat: 'kabuto_m' } }, { type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 1 }]);
  for (const u of H.units) if (Math.random() < 0.5) { u.hp = Math.min(u.hp, u.maxHp * 0.55); u.speed = (u.speed || 3) * 0.85; }
  // 原田直政は五月三日に木津で討死。七日の砦へ来るのは生き残りだけ。
  const HU = H.units.find((u) => u.name === '原田の組頭');
  if (HU) { HU.hp = HU.maxHp * 0.3; HU.speed = (HU.speed || 3) * 0.75; }
  march(H, [[-70, -12], [-24, -18], [-4, -32], [T_GATE.x, T_GATE.z + 2], [T_GATE.x - 4, T_GATE.z - 12]], 'hold', 0);
  // 11/29 07:00 UTC 同（描かずの足跡：列の要が毎秒二m ほどで進み、門の五十歩手前で追う門徒に討たれ切って打ち切りまで続いた）：
  //   追われて逃げる者は走る。列の要を毎秒四m にし、手負いの足の遅れは残す
  H.speed = 4;
  // 原田勢は守備隊の一覧に入っていないため、入城中だけ同じ道詰まりの手当てをする。
  const marchers = [H];
  const P = enemyGroup(rt, { name: '原田勢を追う門徒', anchor: { x: -122, z: -10 }, facing: Math.PI / 2, width: 8, aggro: 22, seekRange: 30, morale: 70, faction: 'honganji', fleeDir: { x: -1, z: -0.4 } },
    dress([{ type: 'samurai', n: 1, o: { hat: 'hachimaki' } }, { type: 'ashigaru', n: 5 }, { type: 'gun', n: 2 }], IKKO));
  P.ai = false; P.guard = false; P.noRing = true;
  march(P, [[-80, -12], [-30, -18], [-6, -30]], 'attack');
  F.harada = H; F.haradaChase = P;
  F.foes.push(P);

  rt.say('織田の使番', '木津攻めは崩れた！　原田様の手の者が、西から砦へ逃げて来る！', 4);
  rt.after(5, () => { if (F.step === 0 && !F.ending && !rt.over && rt.player.u.alive && !rt.G.lord) rt.say('明智光秀', '門を半ば開けよ。原田の者を入れ、追う門徒は門前で払え！', 4); });
  rt.after(14, () => { if (!F.haradaDone && !F.ending && !rt.over && rt.player.u.alive && F.step === 0) { sfx('gun', 0.5); rt.army.play?.('eshout', { x: -90, z: -12 }, 1.2); } });
  rt.after(30, () => { if (!F.haradaDone && !F.ending && !rt.over && rt.player.u.alive && F.step === 0 && !spent(H)) rt.say('原田の足軽', '後ろから門徒が来る！　門を閉めるな、まだ仲間がおる！', 3.5); });
  rt.obj('main', K1211_TN_OFF ? '南の門の前へ出て、逃げて来る原田勢を門の内へ入れよ' : '南の門の前へ出て、原田勢を追う門徒を払え', 'main');
  F.southGate?.userData?.openGate?.();   // 原田勢を入れるため、門を開ける（入れ終えたら閉め直す）
  // 12/11 kaito 紙19「任務と印の不一致」：任務は「追う門徒を払え」なので、行き先の印も追う門徒を指す（原田勢を指すと門の内の奥へ誘った・描かずの通し）。?k1211tn=0 で前
  rt.marker('harada', () => (!K1211_TN_OFF && !spent(P) ? P.center() : spent(H) ? null : H.center()), K1211_TN_OFF ? '逃げて来る原田勢' : '原田勢を追う門徒', { h: 3, guideAlways: true, guidePriority: 400 });
  rt.marker('haradaChase', () => (spent(P) ? null : P.center()), '追う門徒', { red: true, group: P });

  let tick = 0, shut = false;
  const st = {
    update(dt) {
      if (rt.over || F.ending) return;
      // 救援の物語は進めるが、門内で待っただけの本人に救出の手柄を付けない。
      // 半秒より短い応戦も拾い、柵越しや戦えない相手への構えは数えない。
      const me = rt.player.u;
      if (!F.haradaDone && !F.haradaHelp && me.alive && !me.gone && !me.dying && !me.fleeing && !me.woundOut &&
          (me.atk || me.swing || me.guard)) {
        for (const enemy of P.units) {
          if (!enemy.alive || enemy.dying || enemy.gone || enemy.noTarget || enemy.fleeing || enemy.woundOut ||
              Math.hypot(enemy.pos.x - me.pos.x, enemy.pos.z - me.pos.z) > 7 ||
              Math.abs((enemy.pos.y || 0) - (me.pos.y || 0)) > 3 ||
              rt.army.wallBetween?.(me.pos, -1, enemy.pos, false)) continue;
          F.haradaHelp = true;
          break;
        }
      }
      if ((tick -= dt) > 0) return;
      const span = 0.5 - tick;
      tick = 0.5;
      if (F.haradaDone) { if (!shut) st.shut(); return; }
      nudgeMarch(marchers, span);
      let inside = 0, live = 0;
      for (const u of H.units) if (u.alive && !u.dying && !u.gone && !u.woundOut) { live++; if (inPoly(SOTO_POLY, u.pos.x, u.pos.z)) inside++; }
      const el = rt.t - t0;
      rt.objProgress('main', live ? `門の内へ入った原田勢 ${inside}／${live}人` : '');
      // 皆が入った後の間：手負いの手当てと、寄せ手の鉄砲の始まり（何も起きない間を作らない）
      if (live && inside >= live && !F.haradaInSaid) {
        F.haradaInSaid = true;
        rt.say('砦の足軽', '原田の衆は皆入った！　門を閉めよ、閂を掛けよ！', 3.5);
        rt.after(8, () => { if (!F.haradaDone && !F.ending && !rt.over && rt.player.u.alive && F.step === 0) { sfx('volley', 0.7); rt.say('組頭', '寄せ手の鉄砲じゃ！　柵の陰で頭を下げよ！', 3.5); } });
      }
      // 入城後の手当てを待つ間も閉門する。本人や門口の兵が戻るまでは毎回待つ。
      if (!shut && (!live || inside >= live) && (K1211_TN_OFF || K1212_HS_OFF)) st.shut();
      if (!K1211_TN_OFF && !K1212_HS_OFF && !F.haradaChaseLoose && !spent(P) && ((!live || inside >= live) || el > 30)) {
        F.haradaChaseLoose = true;
        P.ai = true; P.noRing = false; P.seekRange = 60; P.aggro = 40;
      }
      // 救出を終えたら籠城へ。全員が入った後に二分近く待たせない。11/17 K361 長さ（n-tennoji）：打ち切りを165→55秒
      // 11/29 07:05 UTC クラウド 天王寺砦の一時間の持ち主（K582 4〜7分・act bot --mobile 2本とも五十五秒の打ち切りで次へ）：打ち切りを五十五→四十二秒
      // 12/05 10:05 UTC クラウド 天王寺砦の一時間の持ち主（act bot --mobile 3本とも段1 が116〜125秒）：打ち切り四十二→三十二秒・皆入って二十→十五秒・半ばで三十五→二十八秒
      // 12/11 kaito 紙17「自分は何もしていないのに任務が勝手に終わる」（描かずの通し：原田勢が自ら門へ歩き、三十二秒の打ち切りで本人の討ち取り0のまま済んだ）：
      //   任務を「追う門徒を払え」にし、追う門徒を払うか、本人が門前で追う門徒と刃を交えてからでないと済まない。?k1211tn=0 で前
      if (!K1211_TN_OFF) {
        const chasers = P.units.filter((u) => u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut).length;
        if (chasers <= 2 && (!live || inside >= Math.ceil(live / 2)) && el > 10 || F.haradaHelp && (!live || inside >= live) && el > 15 || F.haradaHelp && el > 60) st.done(inside);
      } else if ((live && inside >= live && el > 15) || (spent(P) && inside >= Math.ceil(live / 2) && el > 28) || el > 32 || !live) st.done(inside);
    },
    done(inside) {
      if (F.haradaDone) return;
      F.haradaDone = true;
      rt.unmark('harada'); rt.unmark('haradaChase');
      if (inside > 0) {
        if (F.haradaHelp)
          rt.award((t) => t.side.push('木津から逃げた原田勢を砦へ収めた'), '原田勢を砦へ収めた');
        rt.say('原田の侍', 'かたじけない……。原田様は木津で討死。残った手負いの者に手当てを！', 4);
      }
      // 入った者は門の内の守りに加わる（籠城の段の味方の厚み）
      if (!spent(H)) {
        H.noRout = false; H.name = '砦に入った原田勢';
        // 刻限で門の外に残った者も、途中の道を捨てずに歩いて入る。
        // 入城済みなら現在の持ち場で守り、隊の要だけを門内へ飛ばさない。
        const c = H.center();
        if (inPoly(SOTO_POLY, c.x, c.z)) {
          H.ai = false; H.order = 'hold'; H.guard = true; H.guardLeash = 4;
          H.anchor.x = c.x; H.anchor.z = c.z; H.dest = null; H.path = null;
        }
      }
      if (!spent(P)) { P.ai = true; P.noRing = false; }
      rt.after(3, () => {
        if (F.step === 0 && !F.ending && !rt.over && rt.player.u.alive) next();
      });
    },
    // 自分が砦の内に戻り、門口が空いてから閉める。待ち時間で兵を瞬時に移さない。
    shut() {
      const G = F.southGate?.userData;
      if (!G?.closeGate || F.step === 1 || F.breakDone) { shut = true; return; }
      const me = rt.player.u.pos;
      if (!inPoly(SOTO_POLY, me.x, me.z)) return;
      const inDoor = (u) => Math.abs(u.pos.x - T_GATE.x) < 4.2 && Math.abs(u.pos.z - T_GATE.z) < 1.6;
      let busy = false;
      for (const u of rt.army.units) if (u.alive && !u.gone && inDoor(u)) { busy = true; break; }
      if (busy) return;
      shut = true;
      G.closeGate();
      sfx('wood', 0.7);
    },
  };
  return st;
}
