// 名のある武将の討ち死にの決まり（kaito 12/23「実際の戦で死んでいない武将は死なないように。そもそも前にはそこまで出ない。
//   井伊直政のように前に出る人も、死にそうになったら少し後ろに引く」）。全戦共通の部品。battle.js が毎コマ一度呼ぶ。
//   表は docs/specs/busho_shini.md（出典つき）。SHINI に載る将＝その戦で史実に討ち死に・自害した将は、今のまま（戦の筋書き・任務が討つ）。
//   ①載っていない名のある将は、兵・矢玉・落馬では命の三割（UX(u)._shiniFloor）より下がらない（army_combat.js の heroFinishCap・鉄砲・落馬の所で止める）。
//     本人（遊び手）が敵の将を討つ一撃は止めない（任務で本人が討つ将・11/6「敵の名のある将も、本人が命を尽きさせれば倒れる」はそのまま）。
//   ②猛将（moushou_charge.js の MOUSHOU）でない将は、隊の斬り合いの後ろ（二線）から下知する（army_think.js の UX(u)._shiniRear）。
//   ③猛将は先頭で戦うが、命が三割を切ったら近習二人と二十歩ほど退き、十四秒で手当てして（命六割）また前へ。
//   表の無い戦（もしもの戦・各家の編の一部）は触らない。敵の総大将は戦ごとの決まり（taisho.js）に任せる。?shini=0 で前の動き。
import { UX } from './unit_x.js';
import { MOUSHOU } from './moushou_charge.js';

const OFF = typeof location !== 'undefined' && /[?&]shini=0\b/.test(location.search);
const hyp = Math.hypot;
const pure = (n) => String(n || '').replace(/（.*?）/g, '').replace(/^.* /, '').trim();
export const FLOOR = 0.3;

// その戦で史実に討ち死に（自害・落城の死を含む）した名のある将。ここに名の無い将は、その戦を生き延びた。出典は docs/specs/busho_shini.md
export const SHINI = {
  // 織田家編
  inou: ['林美作守', '林通具', '佐々孫介'],
  okehazama: ['今川義元', '井伊直盛', '松井宗信', '由比正信', '山田新右衛門', '久野元宗', '蒲原氏徳'],
  moribe: ['長井甲斐守', '長井衛安', '日比野下野守', '日比野清実', '足立六兵衛', '神戸将監'],
  sunomata: [], inabayama: [], mitsukuri: [], okawachi: [], kanegasaki: [],
  anegawa: ['浅井政澄', '真柄直隆', '真柄直澄', '真柄隆基', '遠藤直経', '坂井尚恒', '弓削家澄', '今村氏直'],
  nodafukushima: [],
  shiga: ['森可成', '織田信治', '青地茂綱', '道家清十郎', '道家助十郎', '尾藤源内', '尾藤又八', '肥田彦左衛門'],
  hieizan: [],
  mikatagahara: ['平手汎秀', '本多忠真', '夏目吉信', '鳥居忠広', '成瀬正義', '中根正照', '青木貞治', '松平康純', '米津政信'],
  tonezaka: ['山崎吉家', '朝倉道景', '朝倉景行', '斎藤龍興', '河合吉統', '詫美越後守'],
  odani: ['浅井長政', '浅井久政', '赤尾清綱', '浅井政元'],
  nagashima: ['織田信広', '織田秀成', '織田信次', '織田長利', '織田信成', '津田大隅守', '津田半左衛門', '津田又十郎', '津田市介', '津田孫十郎',
    '坂井越中守', '山田三左衛門', '和田新介', '中島豊後守', '関小十郎衛門', '中条将監', '飯尾隠岐守', '横井雅楽助', '佐藤六左衛門', '市橋伝左衛門',
    '塚本小大膳', '伊藤三丞', '水野監物', '平手久秀'],
  shitaragahara: ['山県昌景', '馬場信春', '内藤昌豊', '土屋昌次', '土屋昌続', '原昌胤', '真田信綱', '真田昌輝', '甘利信康', '三枝守友', '米倉重継',
    '高坂昌澄', '望月信永', '安中景繁', '和田業繁', '横田康景'],
  echizen: ['下間頼照', '下間頼俊', '杉浦玄任', '西光寺真敬'],
  echizen_ikko: [],
  iwamura: [],
  tennoji: ['塙直政', '塙安弘', '蓑浦無右衛門'],
  saika: [], tedorigawa: [],
  shigisan: ['松永久秀', '松永久通'],
  kizugawa: [],
  miki: ['別所長治', '別所吉親', '別所友之', '別所三太夫', '別所甚太夫'],
  arioka: [], iga: [],
  tottori: ['吉川経家', '奈佐日本之介', '森下道誉', '中村春続'],
  takato: ['仁科盛信', '諏訪勝右衛門', '小山田昌成', '小山田大学'],
  tano: ['武田勝頼', '武田信勝', '北条夫人', '土屋昌恒', '小宮山友晴', '安倍宗貞', '跡部勝資', '長坂光堅'],
  honnoji: ['織田信長', '森蘭丸', '森成利', '森坊丸', '森力丸', '高橋虎松', '菅屋角蔵', '矢代勝介', '織田信忠', '村井貞勝', '斎藤利治', '菅屋長頼', '福富秀勝', '団忠正', '猪子兵介'],
  // 豊臣家編
  t01_yamazaki: ['伊勢貞興', '御牧兼顕', '松田政近', '諏訪盛直', '津田信春'],
  t02_shizugatake: ['中川清秀', '毛受勝照', '拝郷家嘉', '石川兵助', '石川一光'],
  t03_komaki: [],
  t03b_nagakute: ['池田恒興', '池田元助', '森長可'],
  t04a_sengokubori: [], t04_negoro: [], t04b_ota: [], t05_ichinomiya: [],
  t06_hetsugi: ['長宗我部信親', '十河存保', '戸次統常'],
  t07_ganjaku: ['熊井越中守', '芥田悪六兵衛'],
  t08_nejirozaka: ['島津忠隣', '猿渡信光'],
  t09_yamanaka: ['松田康長', '間宮康俊', '一柳直末'],
  t10_oshi: [],
  t11_hachioji: ['中山勘解由', '中山家範', '近藤出羽守', '近藤綱秀', '金子家重', '狩野一庵'],
  t12_odawara: [],
  // 徳川家編
  k01_fushimi: ['鳥居元忠', '松平家忠', '内藤家長', '内藤元長', '松平近正', '上林竹庵', '深尾清十郎'],
  k02_kawada: [], k03_gifu: [],
  k04_kuisegawa: ['野一色頼母', '野一色助義'],
  k05_ueda: [],
  k06_sekigahara: ['大谷吉継', '平塚為広', '戸田勝成', '島津豊久', '島左近', '長寿院盛淳', '木下頼継'],
  k07_sawayama: ['石田正澄', '石田正継', '石田朝成', '宇多頼忠', '石田一族'],
  k08_osaka_kizu: [], k09_imafuku: [], k10_shigino: ['井上頼次', '穴澤盛秀'], k11_sanadamaru: [],
  k12_kashii: ['塙団右衛門', '塙直之', '淡輪重政'],
  k13_domyoji: ['後藤又兵衛', '後藤基次', '薄田兼相', '神保相茂'],
  k14_yao_wakae: ['木村重成', '山口弘定', '内藤忠豊', '藤堂高刑', '藤堂氏勝', '桑名吉成'],
  k15_tennoji_okayama: ['真田信繁', '真田幸村', '本多忠朝', '小笠原秀政', '小笠原忠脩', '御宿政友', '木村宗明', '大谷吉治'],
  // 長篠編・関ヶ原・大坂の単独の筋書き（同じ戦の別の id）
  nagashinojo: [], sune: ['鳥居強右衛門'], tobinosu: ['河窪信実', '三枝守友', '三枝昌貞', '五味高重'], suwahara: [],
  sekigahara: ['大谷吉継', '平塚為広', '戸田勝成', '島津豊久', '島左近', '長寿院盛淳', '木下頼継'],
  sanadamaru: [], domyoji: ['後藤又兵衛', '後藤基次', '薄田兼相', '神保相茂'],
};
const SETS = {};
const setOf = (id) => SETS[id] || (SETS[id] = SHINI[id] ? new Set(SHINI[id]) : null);
export const diedIn = (id, name) => !!setOf(id)?.has(pure(name));

function namedBusho(u) {
  return u && u.alive && !u.isPlayer && !u.isStruct && u.type !== 'dummy' && !u.civ && !u.isCourier && !!u.name && (u.type === 'busho' || u.isLord || u.isTaisho || u.isOfficer);
}

// 12/29 K1756-44（文句表 1-5-4「大将の最期が字だけで画面に写らない」21戦・紙 docs/specs/k1756_m1_1229.md）：その戦で討ち死にした将も、本人の見えない所（画面の外・五十m より先）で
//   兵どうしの斬り合いに倒れ、静かな野に「〇〇 討ち死に」の字だけが出た。見えない間は兵・矢玉では命の一割五分より下がらない（本人の一撃と、戦の筋書きが討つ時は今のまま）。
//   見えたら縛りを外す＝最期は目の前で。下限に着いてから MISE 秒たっても見に来なければ、前のとおり倒れる（戦は止めない）。カメラは動かさず、字も足さない。?k1756m=0 で前
const K1756M = typeof location === 'undefined' || !/[?&]k1756m=0(&|$)/.test(location.search);
const MISE = 120, MISE_F = 0.15;
const K1756D = typeof location === 'undefined' || !/[?&]k1756d=0(&|$)/.test(location.search);
// 侍の型で出る討ち死にの将（志賀の青地茂綱・道家兄弟）も同じ。名を見るのは一人一度
const SKIP = new WeakSet();
function miseName(u, set) { if (UX(u)._shini === 2 || u.alive && !u.isPlayer && !u.civ && set.has(pure(u.name))) return true; SKIP.add(u); return false; }
function miseTick(rt, u, P) {
  const M = rt._miseT || (rt._miseT = new Map());
  let o = M.get(u); if (!o) M.set(u, o = { t: null, on: false });
  const d = hyp(u.pos.x - P.pos.x, u.pos.z - P.pos.z), seen = !u.offscreen && d < 50;
  if (o.t == null && u.hp <= u.maxHp * (MISE_F + 0.02)) o.t = rt.t;
  // 12/29 夜 m1：筋書きが討つと決めた将（k708 の印）は縛らない。縛ると本物の一撃が当たっても命一割五分で止まり、「〇〇の討死を待つ」段が最長 120 秒延びた（志賀の町口・同じ種 15 本中 5 本で 70〜155 秒）。?k1756d=0 で前
  const hold = !seen && !(K1756D && u._k708DoomAt != null) && !(o.t != null && rt.t - o.t > MISE);
  if (hold === o.on) return;
  if (hold) { if (UX(u)._shiniFloor > 0) return; o.on = true; UX(u)._shiniFloor = MISE_F; } else { o.on = false; UX(u)._shiniFloor = 0; }
}

export function bushoShiniTick(rt, dt, id = '') {
  if (OFF) return;
  const A = rt.army, P = rt.player?.u, def = rt.def;
  if (!A || !P || rt.over || def?.noShini || def?.dojo || def?.town) return;
  const set = setOf(id); if (!set) return;
  if ((rt._shiniT = (rt._shiniT || 0) - dt) > 0) return;
  rt._shiniT = 0.5;
  const now = A.time;
  for (const g of A.groups) {
    if (!g.units || g.civ || g.people) continue;
    for (const u of g.units) {
      if (!namedBusho(u) && !(K1756M && u.type === 'samurai' && u.name && !SKIP.has(u) && miseName(u, set))) continue;
      if (UX(u)._shini === undefined) {
        const nm = pure(u.name);
        // 史実で討ち死にした将・筋書きが手傷や最期を自分で書く将・敵の総大将は今のまま
        const keep = set.has(nm) || u.lastStand || u.onWound || u.allyOk || (u.isTaisho && u.team !== P.team);
        UX(u)._shini = keep ? 0 : 1;
        if (keep) { if (K1756M && set.has(nm) && !u.onWound && !u.isLord) UX(u)._shini = 2; continue; }
        UX(u)._shiniFloor = Math.max(UX(u)._shiniFloor || 0, FLOOR);
        UX(u)._shiniMou = MOUSHOU.test(nm);
        if (!UX(u)._shiniMou) UX(u)._shiniRear = true;
        UX(u)._shiniHp = u.hp; UX(u)._shiniHpT = now;
      }
      if (!UX(u)._shini) continue;
      if (UX(u)._shini === 2) { miseTick(rt, u, P); continue; }
      // 手当て：八秒続けて傷を受けなければ、一秒に命の二分を六割まで戻す（下限に張り付いたまま戦い続けない）
      if (u.hp < UX(u)._shiniHp - 0.01) UX(u)._shiniHpT = now;
      else if (now - UX(u)._shiniHpT > 8 && u.hp < u.maxHp * 0.6) u.hp = Math.min(u.maxHp * 0.6, u.hp + u.maxHp * 0.04);
      UX(u)._shiniHp = u.hp;
      // 猛将の退き：命が三割を切ったら、近習二人と二十歩ほど後ろへ。十四秒で手当てを済ませて前へ戻る
      if (UX(u)._shiniMou) mouBack(A, g, u, now);
    }
  }
}

function mouBack(A, g, u, now) {
  if (UX(u)._shiniBackT) {
    if (now < UX(u)._shiniBackT && u.rearWound) return;
    UX(u)._shiniBackT = 0; UX(u)._shiniCd = now + 20;
    if (u.alive && !u.fleeing) { u.hp = Math.max(u.hp, u.maxHp * 0.6); UX(u)._shiniHpT = now; }
    return;
  }
  if (u.hp >= u.maxHp * (FLOOR + 0.02) || u.rearWound || u.woundOut || u.fleeing || g.routed || (UX(u)._shiniCd || 0) > now || u.climb || u.perch) return;
  const f = g.forward ? g.forward() : { x: Math.sin(u.heading), z: Math.cos(u.heading) };
  const lim = (A.world?.def?.moveLim || 176) - 0.5;
  let to = null;
  for (const d of [20, 12]) {
    const p = { x: Math.max(-lim, Math.min(lim, u.pos.x - f.x * d)), z: Math.max(-lim, Math.min(lim, u.pos.z - f.z * d)) };
    if (A.wallBetween && A.wallBetween(u.pos, -1, p)) continue;
    if (A.world?.heightAt && Math.abs(A.world.heightAt(p.x, p.z) - u.pos.y) > 4) continue;
    to = p; break;
  }
  if (!to) return;
  u.rearWound = { to, t: now + 14 }; UX(u)._shiniBackT = now + 14;
  u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
  // 近習：同じ隊の名の無い元気な者の近い二人が左右に付く
  let a = null, b = null, da = 10, db = 10;
  for (const o of g.units) {
    if (o === u || !o.alive || o.name || o.isPlayer || o.fleeing || o.escort || o.rearWound || o.woundOut || o.downed || o.type === 'porter' || o.hp < o.maxHp * 0.5) continue;
    const d = hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < da) { b = a; db = da; a = o; da = d; } else if (d < db) { b = o; db = d; }
  }
  if (a) { a.escort = { u, s: 1 }; a.aiT = 0; }
  if (b) { b.escort = { u, s: -1 }; b.aiT = 0; }
  (A._shiniLog || (A._shiniLog = [])).push({ n: u.name, t: Math.round(now), back: 1 });
}
