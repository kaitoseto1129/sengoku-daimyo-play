// ======================================================================
// 雑賀攻め・小雑賀川　武将の持ち場（docs/generals_oda_1108.md の 22：織田 必須＝明智・滝川・丹羽・佐久間／雑賀 必須＝鈴木孫一・土橋守重）
// 史実：信長公記巻十の雑賀御陣は、山手（佐久間・羽柴・荒木・堀ら）と浜手（滝川・明智・丹羽・細川・筒井ら）に分けて攻めた。
//   この川岸は山手の局地なので、浜手の明智・滝川・丹羽は南の浜手の陣（画面の奥）に旗と備付きで置く（目の前に並べない）。
//   孫一・土橋本人の川岸所在は確かでない。対岸の控えは名の不明な組として置き、本人の名札を出さない（critic60/saika の史実の項）。
// どの将も討てず、持ち場を離れない（局地の兵や任務の数には入れない）。人数は将一人に数人ずつの軽い備え。
// ======================================================================
import { allyGroup, enemyGroup } from '../bhelp.js';
import { nobori } from '../props.js';
import { drainSteps } from '../setup_steps.js';

export function place(...a) { return drainSteps(placeK(...a)); }
export function* placeK(rt, ctx) {
  const { dress, SAIKA, WEST, EAST } = ctx;
  const W = rt.world, out = [];
  const ally = (name, flag, x, z) => {
    const g = allyGroup(rt, { name: name + 'の備え', fixed: true, noHunt: true, fullStrength: true, noRetinue: true, anchor: { x, z }, facing: WEST, width: 5, order: 'hold', guard: true, guardLeash: 3, aggro: 3, noRout: true },
      // 11/18 K358③ クラウド k365-cloud-50：川から150m 奥の浜手の陣は、渡河の段では幟と将しか見えない。足軽四人（育って十人ほど）を外し、
      //   本物の兵の枠（250人）を川を渡る堀の先手へ回す。将・供二人・幟二本は残す（供回りの足し lord_retinue も止める＝noRetinue）
      dress([{ type: 'busho', n: 1, o: { name, invuln: true, horse: true, noRetinue: true } }, { type: 'samurai', n: 2 }], { flag }));
    for (const u of g.units) u.noTarget = true;
    rt.scene.add(nobori(W, x + 6, z - 4, flag, 6), nobori(W, x + 6, z + 4, flag, 6));
    out.push(g);
  };
  // 浜手の三将（南の浜手へ向かう陣。川岸の東、奥）
  yield 1; ally('明智光秀', 'akechi', 132, 58);
  ally('滝川一益', 'takigawa', 146, 76);
  ally('丹羽長秀', 'sujikai', 120, 84);
  const foe = (name, x, z, list) => {
    const g = enemyGroup(rt, { faction: 'saika', name: name + 'の陣', fixed: true, noHunt: true, anchor: { x, z }, facing: EAST, width: 5, order: 'hold', guard: true, guardLeash: 3, aggro: 4, seekRange: 6, noRout: true, fleeDir: { x: -1, z: 0 } },
      dress(list, SAIKA));
    for (const u of g.units) { u.noTarget = true; if (u.name) u.invuln = true; }
    g.noWake = true;
    out.push(g);
  };
  // 対岸の控え。兵・旗・持ち場は保ち、名のある本人を川岸へ戻さない。
  // 12/05 20:50 UTC 雑賀の持ち主：(-96,46) は西岸の段々の丘の東の急な麓（急さ 0.65〜0.74）で、鉄砲衆が斜面に立っていた。麓の外の平ら (-86,46) へ十m 東に寄せる
  yield 1; foe('川下の雑賀衆', -86, 46, [{ type: 'busho', n: 1, o: { invuln: true } }, { type: 'gun', n: 4 }, { type: 'samurai', n: 1 }]);
  foe('川上の雑賀衆', -100, -52, [{ type: 'busho', n: 1, o: { invuln: true } }, { type: 'gun', n: 3 }, { type: 'ashigaru', n: 2 }]);
  return out;
}
