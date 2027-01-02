const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）   // 12/12 F44（K564 記憶：止めた戦をつかむ物を手放す）
import { f96On, f96Sashi } from './f96_hata.js';
import { namedKacchu, namedArmorLook as namedArmorLook0, namedArmorGeometry, eraKey } from './named_kacchu.js';
import { loanWear } from './gusoku_vars.js';
// 名の無い足軽は、人の作り分けごとに御貸具足の漆・威糸・汚れを変える（gusoku_vars.js）
// 豊臣・徳川の戦（units.js が look.noOdaSide にその側の家）では、名のある将の甲冑の表の永楽銭・木瓜の指物と紋も側の家へ（K352・K365：仙石秀久の永楽銭が残っていた）
const ODA_FLAG = /^(oda|eiraku)$|^sashi:(oda|eiraku):/;
const namedArmorLook = (look) => {
  const L = loanWear(namedArmorLook0(look)), sd = look.noOdaSide;
  if (!sd || L === look) return L;
  const flag = typeof L.flag === 'string' && ODA_FLAG.test(L.flag) ? (sd === 'oda' ? 'nobukatsu' : sd === 'tokugawa' ? 'tokugawa' : 'toyotomi') : L.flag;
  const mon = L.mon === 'oda' || L.mon === 'eiraku' ? (sd === 'oda' ? 'oda' : look.mon !== 'oda' && look.mon !== 'eiraku' ? look.mon : sd) : L.mon;
  return flag === L.flag && mon === L.mon ? L : { ...L, flag, mon };
};
import { spearReach } from './weapon_reality.js';
import { takedaHead, takedaShin } from './takeda_kiba.js';
// 見た目の組み立て（lookParts・buildModel）：兵種と家から、頭・胴・手足・得物を選んで一人の形にする
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { faceOf, lodSwap, lodSwapLazy, flagMaterial, umaGeometry, isPlayerFlag, F21SPLIT, F21Mesh, f21Pend, f21PendGeo, f21Hide, K1215FL } from './units_flags.js';
import { HAIR, FACES, headGeometry, geoCache, bodyGeometry, merge, soheiLook, thighGeometry, shinGeometry, armGeometry, MAT, makeWeapon, flagGeo, poseArms, P, at, MK, nanbanMaterial, lazyGeo } from './units_model.js';
import * as THREE from 'three';
import { SH17 } from './sh17.js';
import { S } from './settings.js';
import { enemyFlagGeo } from './units_model.js';
import { enemyFlagKinds, allyFlagKinds } from './textures.js';
import { K1345B, k1345Geo, k1345Kind, K1345_EMPTY, K1345_STAT, K0101Y } from './k1345_buhin.js';

// 見た目の値から形の鍵を作る（同じ見た目の兵は形を共有する）
function lookKey(look) {
  const named = namedKacchu(look);
  // 空の鞘と納刀中の拵え、上帯・下緒・鞘の反りを同じ形の置き場へ混ぜない。
  const sayaKey = (S.quality === 'high' && look.emptySaya && look.weapon === 'sword' ? '|抜刀' : '')
    + (S.quality === 'high' && look.sayaOval ? '|鞘断面:' + look.sayaOval : '')
    + (S.quality === 'high' && look.tsukaOval ? '|柄断面:' + look.tsukaOval : '')
    + (S.quality === 'high' && (look.uwaobi || look.sayaCord || look.sayaSori)
      ? '|拵え:' + [look.uwaobi || 0, !!look.sayaCord, look.sayaSori || 0].join('/') : '');
  // 右脇で合わせる胴丸を、一周つながる既存の胴と別の共有形にする。
  const opening = (look.doOpening ? '|胴の合わせ:' + look.doOpening : '') + (look.sodeStyle ? '|袖の形:' + look.sodeStyle : '')
    + (look.shikoroStyle ? '|錣の形:' + look.shikoroStyle : '')
    + (look.bowlHeight ? '|鉢の高さ:' + look.bowlHeight : '')
    // 比叡山の信長・光秀の天辺の穴と高紐を、指定のない共有形で塞ぐ・省くことを防ぐ。
    + (look.tehenHole ? '|天辺の穴あり' : '')
    + (look.takahimo ? '|高紐あり' : '')
    + (look.sodeCrownFit ? '|冠板に結着' : '')
    + (look.honkozane ? '|本小札の重なり' : '')
    // 篠垂なしの復元を、同じ鉢・立物の通常の具足と取り違えない。
    + (look.shinodare === false ? '|篠垂なし' : '')
    + (look.fukigaeshiBadge === false ? '|吹返しの丸飾りなし' : '')
    + (look.helmetCord ? '|兜の緒あり' + (look.helmetRope ? ':' + look.helmetRope : '') : '')
    // 足軽大将の胸板だけ金の桶側胴（手本 docs/ashigaru_ref_1101 の ref5・6）
    + (look.munaitaGold ? '|胸板の金' + (look.munaitaGold === 2 ? '溜' : '') : '')
    // 十二間や実測長の草摺を、通常の七間の形と取り違えない。
    + (look.kusazuriCount != null ? '|草摺の間数:' + look.kusazuriCount : '')
    + (look.kusazuriLength ? '|草摺の長さ:' + look.kusazuriLength : '')
    // 比叡山の勝家・信盛の段付き草摺を、遠景の一枚板と共有しない。
    + (look.kusazuriStepped ? '|遠景も段付き草摺' : '');
  // 同じ兜でも戦ごとの色々威を混ぜない。配色が同じ形は引き続き共有する。
  const bands = '|色々威:' + [look.doLaceBands, look.sodeLaceBands].map(list =>
    list ? list.map(([top, color]) => `${top}:${color}`).join(',') : '').join('/');
  // 手取川の伝来具足の指定も形の区別に含める。共有済みの汎用形へ戻さない。
  // 利家の金小札、長近の紺糸の錣、謙信の二重錣も、それぞれの指定で共有する。
  // 雑賀の堀の桃形鉢の矧ぎ目と大袖の裏包も区別する。
  // 部位の鍵だけでは、先に借りた全身・頭の形が使われて細部が消える。
  const tailoring = '|仕立て:' + [look.sujiPlates || 0, look.kusazuriLaceRows || 0, look.sodeShape || '', look.kusazuriColor ?? '', look.kusazuriFinish || '', look.kusazuriFur || 0, look.kozaneFinish || '', look.shikoroLace ?? '', look.doubleShikoro ? 1 : 0, look.swordMount || '', look.swordMount && look.weapon === 'sword' ? 1 : 0, look.momonariHagi ? 1 : 0, look.sodeLining ?? ''].join('/');
  // 雑賀の忍緒・錣・袖・草摺の菱縫・高紐・脇板・錣と大袖と草摺の耳糸も形の違いに含め、他の戦の装備と混ぜない。
  return [look.detail85 ? 1 : 0, look.kosode ? 1 : 0, look.bankCloth ? '岸の小袖' : '', look.obi ?? '', look.nanban || 0, look.takedaRed ? 1 : 0, look.armor, look.lace, look.hat, look.hatColor ?? '', look.helm ?? '', look.doKebiki ? 1 : 0, look.shikoroStyle || '', look.goldKozane ? 1 : 0, look.domaru ? 1 : 0, look.wakiita ? 1 : 0, look.takahimo ?? '', look.kurijime ?? '', look.yurugi ? 1 : 0, look.sodeMimiito ?? '', look.sodeStyle ?? '', look.sodeHishinui ?? '', look.kusazuriMimiito ?? '', look.kusazuriSugake ? 1 : 0, look.doSugake ? 1 : 0, look.doStyle || '', look.kote ?? '', look.sode ? 1 : 0, look.haori || 0, look.pole ? 1 : 0, look.saya ? 1 : 0, look.menpo || 0, look.menpoStyle || '', look.horo || 0, look.longHoro === 'round' ? 2 : look.longHoro ? 1 : 0, look.trim || 0, look.shoulderMark || 0, look.left || '', look.cloth || 0, look.tier, (look.vi || 0) % 6, look.mon || '', look.haoriMon || '', look.haoriMonCol || 0xe6dfcf, look.tenugui ? 1 : 0, look.kasaDrape === false ? 0 : 1, look.dirt ?? '', look.weapon === 'bow' ? 'b' : '', look.sohei ? 's' + look.soheiV + '/' + (look.kato || 0) + '/' + (look.kesa || 0) + (look.haramaki ? 'h' : '') : ''].join('|') + (named ? '|名将:' + [named.bowl, named.crest, named.fur || 0, named.skinDo || 0, named.juzu || 0, named.shikoroRows || 0, named.fukigaeshiRows || 0, named.backOpening ? 1 : 0, named.rightOpening ? 1 : 0, named.shinobi ?? '', named.shikoroHishinui ?? '', named.shikoroMimiito ?? '', named.shikoroStyle ?? '', look.kusazuriHishinui ?? ''].join('/') : '') + bands + tailoring + opening + sayaKey;
}
function tierOf(look) { return look.tier ?? (look.haori ? 2 : look.hat && look.hat.startsWith('kabuto') ? 1 : 0); }
// 12/05 F20（重い五戦の続き）：顔と兜（陣笠）の形は、遠くの軽い兵の頭（headWithHat）を作る時に写す元。GPU へ送った後に CPU の配列を手放すと、
//   後から出る兵の頭を作る時に戦の更新の途中で GPU から読み戻して描き終わりを待っていた（高遠で一戦に四回）。顔と兜の形は CPU の配列を持ったままにする
//   （main.js の keepCpu。高遠66秒で顔 47 個・3.5MB／兜 69 個・1.8MB のうち、送って手放していたのは顔 1・兜 7 だけ＝増える記憶は 1MB 足らず）。?apx の nohhkeep で前の通り
function keepHead(g) {
  if (!g || !g.isBufferGeometry || g.userData.hhKeep || (typeof window !== 'undefined' && window.__apx?.nohhkeep)) return g;
  g.userData.hhKeep = 1;
  for (const k in g.attributes) g.attributes[k].keepCpu = true;
  if (g.index) g.index.keepCpu = true;
  return g;
}
const hatOf = (key, look, hi) => keepHead(takedaHead(namedArmorGeometry(key, look, hi, 'head'), look));
function headOf(look, hi) {
  const T = look.tier;
  // 画質「低」の遠い形（9m より先）は、顔の作りの違いを一つの形にそろえる（肌と髪の色は元のまま）。
  //   顔の違いごとに束が分かれ、頭だけで三十回ほど描いていた。名のある顔（字の名・形の値）は元のまま
  const plain = !hi && false && (look.face == null || typeof look.face === 'number');
  const F = plain ? FACES[0] : faceOf(look);
  const skin = look.skin || 0xb58c68;
  const hair = (plain ? faceOf(look).hair : F.hair) || look.hair || HAIR.black;
  const fkey = plain ? 'f0' : typeof look.face === 'string' ? look.face : 'f' + ((look.face | 0) % FACES.length);
  const F2 = { ...F, neck: [0.95, 1.1, 1.2, 1.25][T] };
  const hdirt = look.dirt ?? [0.7, 0.45, 0.3, 0.15][T];
  // 僧兵（humans.js が monk を付ける）：剃った頭で髷がなく、耳は裹頭の中（布から突き出ないよう形にしない）
  if (look.monk) { F2.monk = 1; F2.t = (F.t || 0) % 3; }   // 髭も剃る（顔の模様は剃り跡・無精髭だけ）
  // 笠の陰は軽い顔にも残す。笠なしの頭と分けて形を共有する。
  F2.hatShade = look.hat === 'jingasa' || look.hat === 'jingasa_n';
  return keepHead(headGeometry(fkey + '|' + T + (look.monk ? '|m' : '') + (F2.hatShade ? '|笠' : ''), F2, skin, hair, hi, hdirt));
}
// 軽い形の頭：顔と、頭に付く物（陣笠・鉢巻・兜・面頬）を一つの形に（首を振っても、倒れても、笠が頭から離れないよう）
function headWithHat(key, look, hi) {
  const ck = 'hh|' + key + '|' + (typeof look.face === 'string' ? look.face : look.face | 0) + '|' + (look.skin || 0) + '|' + (look.hair || 0) + (hi ? '|H' : '|L') + eraKey(look);
  if (geoCache.has(ck)) return geoCache.get(ck);
  const face = headOf(look, hi), hat = hatOf(key, look, hi);
  const g = hat ? merge([face.clone(), hat.clone()]) : face;
  geoCache.set(ck, g);
  return g;
}
const koteOf = (look) => look.kote ?? (look.tier >= 1 ? 3 : [3, 3, 1, 3, 0, 3][(look.vi || 0) % 6]);
// 骨の入った人（humans.js）に着せる部品。どれも本編の兵と同じ形・同じ材質で、部位ごとに分けてある
// 胴まわり・草摺・袖・兜は立ち姿の体の座標、腕と脚の部品は関節を原点に下（-y）へ伸びる座標
// hi：false なら遠く用の軽い形（humans.js が遠くの兵に使う）
export function lookParts(look0, hi = true) {
  look0 = soheiLook(look0);
  const look = namedArmorLook({ ...look0, tier: tierOf(look0) });
  const key = lookKey(look);
  const kote = koteOf(look);
  const F = faceOf(look);
  return {
    look, key, F, skin: look.skin || 0xb58c68, hair: F.hair || look.hair || HAIR.black,
    torso: namedArmorGeometry(key, look, hi, 'torso'), hips: bodyGeometry(key, look, hi, 'hips'), haori: namedArmorGeometry(key, look, hi, 'haori'), back: bodyGeometry(key, look, hi, 'back'), koshi: bodyGeometry(key, look, hi, 'koshi'), pole: look.sohei ? null : bodyGeometry(key, look, hi, 'pole'),
    sodeP: bodyGeometry(key, look, hi, 'sodeP'), sodeN: bodyGeometry(key, look, hi, 'sodeN'), head: hatOf(key, look, hi),
    face: headOf(look, hi),
    thigh: thighGeometry(look, hi, 'armor'), leg: takedaShin(shinGeometry(look, hi, 'leg'), look), foot: shinGeometry(look, hi, 'foot'),
    upperP: armGeometry(look, 1, kote & 2, hi, 'upper'), foreP: armGeometry(look, 1, kote & 2, hi, 'fore'), handP: armGeometry(look, 1, kote & 2, hi, 'hand'),
    upperN: armGeometry(look, -1, kote & 1, hi, 'upper'), foreN: armGeometry(look, -1, kote & 1, hi, 'fore'), handN: armGeometry(look, -1, kote & 1, hi, 'hand'),
  };
}
// F21（12/11・重さ k06「useHuman の山」）：lookParts と同じ中身で、部品の形だけ「初めて触られた時」に作る（姿・鍵・顔の型は初めから）。
//   骨入りの体（K697・K705）の兵は部品の形を一つも使わないのに、人を作るたびに全部（二十ほど）を作っていた。形の置き場（geoCache）は古い物から外すので、
//   同じ姿でも外れていれば毎回作り直しになり、一人 4〜20ms の山になっていた（humans_runtime.js buildHuman・?f21lazy=0 で前）
export function lookPartsLazy(look0, hi = true) {
  look0 = soheiLook(look0);
  const look = namedArmorLook({ ...look0, tier: tierOf(look0) });
  const key = lookKey(look);
  const kote = koteOf(look);
  const F = faceOf(look);
  const out = { look, key, F, skin: look.skin || 0xb58c68, hair: F.hair || look.hair || HAIR.black };
  const fix = (name, v) => Object.defineProperty(out, name, { value: v, enumerable: true, writable: true, configurable: true });
  const lazy = (name, f) => Object.defineProperty(out, name, { enumerable: true, configurable: true, get() { const v = f(); fix(name, v); return v; }, set(v) { fix(name, v); } });
  lazy('torso', () => namedArmorGeometry(key, look, hi, 'torso')); lazy('hips', () => bodyGeometry(key, look, hi, 'hips')); lazy('haori', () => namedArmorGeometry(key, look, hi, 'haori'));
  lazy('back', () => bodyGeometry(key, look, hi, 'back')); lazy('koshi', () => bodyGeometry(key, look, hi, 'koshi')); lazy('pole', () => look.sohei ? null : bodyGeometry(key, look, hi, 'pole'));
  lazy('sodeP', () => bodyGeometry(key, look, hi, 'sodeP')); lazy('sodeN', () => bodyGeometry(key, look, hi, 'sodeN')); lazy('head', () => hatOf(key, look, hi));
  lazy('face', () => headOf(look, hi));
  lazy('thigh', () => thighGeometry(look, hi, 'armor')); lazy('leg', () => takedaShin(shinGeometry(look, hi, 'leg'), look)); lazy('foot', () => shinGeometry(look, hi, 'foot'));
  lazy('upperP', () => armGeometry(look, 1, kote & 2, hi, 'upper')); lazy('foreP', () => armGeometry(look, 1, kote & 2, hi, 'fore')); lazy('handP', () => armGeometry(look, 1, kote & 2, hi, 'hand'));
  lazy('upperN', () => armGeometry(look, -1, kote & 1, hi, 'upper')); lazy('foreN', () => armGeometry(look, -1, kote & 1, hi, 'fore')); lazy('handN', () => armGeometry(look, -1, kote & 1, hi, 'hand'));
  return out;
}
// lookParts と同じ形を、一つずつ作る手順に分けて返す（形は共有の置き場へ入る。humans.js が数コマに分けて前もって作る）
export function lookPartSteps(look0, hi = true) {
  look0 = soheiLook(look0);
  const look = namedArmorLook({ ...look0, tier: tierOf(look0) });
  const key = lookKey(look);
  const kote = koteOf(look);
  const steps = [
    () => namedArmorGeometry(key, look, hi, 'torso'), () => bodyGeometry(key, look, hi, 'hips'), () => namedArmorGeometry(key, look, hi, 'haori'),
    () => bodyGeometry(key, look, hi, 'back'), () => bodyGeometry(key, look, hi, 'koshi'), () => bodyGeometry(key, look, hi, 'sodeP'), () => bodyGeometry(key, look, hi, 'sodeN'),
    () => hatOf(key, look, hi), () => headOf(look, hi),
    () => thighGeometry(look, hi, 'armor'), () => takedaShin(shinGeometry(look, hi, 'leg'), look), () => shinGeometry(look, hi, 'foot'),
  ];
  if (!look.sohei) steps.push(() => bodyGeometry(key, look, hi, 'pole'));
  for (const sd of [1, -1]) for (const part of ['upper', 'fore', 'hand']) steps.push(() => armGeometry(look, sd, kote & (sd > 0 ? 2 : 1), hi, part));
  return steps;
}

// K073（重い）：手足・体の向き（rotation.x/y/z）を毎コマ全員に入れ直すと、値が同じでも四元数を組み直していた（setFromEuler）。
//   同じ値の入れ直しは何もしない（四元数は rotation と常に揃っているので、見た目は同じ）。違う値・NaN は今までどおり
if (!THREE.Euler.prototype.__sameSet) {
  const EP = THREE.Euler.prototype;
  Object.defineProperty(EP, 'x', { get() { return this._x; }, set(v) { if (this._x !== v) { this._x = v; this._onChangeCallback(); } }, configurable: true });
  Object.defineProperty(EP, 'y', { get() { return this._y; }, set(v) { if (this._y !== v) { this._y = v; this._onChangeCallback(); } }, configurable: true });
  Object.defineProperty(EP, 'z', { get() { return this._z; }, set(v) { if (this._z !== v) { this._z = v; this._onChangeCallback(); } }, configurable: true });
  EP.__sameSet = 1;
}
// 兵の根元の行列の更新：隠れた兵（遠くの軽い兵の形で描く者など）は、子の部品の行列を辿らない。
//   見えた時は、隠れていた印（matrixWorldNeedsUpdate）から子まで直る。行列を強いて直す呼び出し（true）は今までどおり全部辿る
const UNIT_PARTS = ['body', 'legL', 'legR', 'flag', 'blob'];
const _umw = THREE.Object3D.prototype.updateMatrixWorld;
const _uwm = THREE.Object3D.prototype.updateWorldMatrix;
function unitWorldMatrix(parents, children) {
  this.updateMatrix();
  _uwm.call(this, parents, children);
}
// 兵の体は作りの左右が逆で、武器を持つ手（u.hand・骨の人の右手）が体の左に来ていた（kaito 11/3 夕 AV 3「槍と馬上の武者が左利き」）。
//   根の行列だけを左右に映して右利きに見せる（骨の人・VAT・影・当たりの行列は根の行列から求めるので一緒に映る）。
//   字のある旗（背の指物・幟）は unmirror で映し返して字を正しく読ませる。位置・向き（u.pos・u.heading）と動きの計算は変えない
const _upd = THREE.Object3D.prototype.updateMatrix;
// 12/19 F58（重さ d07・?f58mm=1・既定は切）：兵の根と映し返した旗の行列は、毎コマ二度（unitMW・visibleUnitMatrixWorld）作り直していた（三方ヶ原の一コマの compose の約四割）。
//   位置・向き・大きさが前に作った時と同じで、行列も前に作ったままなら、作り直さない（同じ値＝絵は同じ）。その時は世界の行列を直す印も立てない（hidden_skip.js の force 2 と組）
const F58MM = typeof location !== 'undefined' && /[?&]f58mm=1\b/.test(location.search);
function mirrorMatrix() {
  const e = this.matrix.elements;
  if (F58MM || (typeof window !== 'undefined' && window.__apx && window.__apx.f58mm)) {
    const p = this.position, q = this.quaternion, s = this.scale; let c = this._mmTRS;
    if (c && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z &&
      c[10] === e[0] && c[11] === e[5] && c[12] === e[12] && c[13] === e[13] && c[14] === e[14]) return;   // 行列は前のまま＝世界の行列を直す印も立てない（親が動けば hidden_skip.js が掛け直す）
    _upd.call(this); e[0] = -e[0]; e[1] = -e[1]; e[2] = -e[2];
    if (!c) c = this._mmTRS = new Float64Array(15);
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; c[10] = e[0]; c[11] = e[5]; c[12] = e[12]; c[13] = e[13]; c[14] = e[14];
    return;
  }
  _upd.call(this); e[0] = -e[0]; e[1] = -e[1]; e[2] = -e[2];
}
export function unmirror(o) { if (o && o.updateMatrix !== mirrorMatrix) { o.updateMatrix = mirrorMatrix; o.updateMatrix(); } return o; }
function unitMW(force) {
  // 骨のある人に替えた時の手足・隠れた旗・影の板は、参照だけ残して場面から外す。
  // 再び見せる時だけ戻す。旗を背骨や鞍へ移した場合は、その親を尊重する。
  const u = this._unit;
  if (u) for (const key of UNIT_PARTS) {
    const part = u[key];
    if (!part) continue;
    if (!part.visible && part.parent === this) this.remove(part);
    else if (part.visible && !part.parent) this.add(part);
  }
  this.updateMatrix();
  if (force === true) { _umw.call(this, true); return; }
  if (!this.visible) { this.matrixWorldNeedsUpdate = true; return; }
  _umw.call(this, force);
  // 12/12 F17（1.11 旗と竿・?sh17tw=1・既定は切）：軽い形の兵は、背の竿が胴の形（u.body）に入っていて胴と一緒に傾く・振り向く（army_anim.js の lean・見回し 最大 0.9）のに、
  //   背の布（u.flag）は根の子のままで回らず、竿から離れて見えた。胴の回り（胴の原点のまわりの回転だけ）を布にも掛ける（位置と向きだけ・形と色は同じ）
  if (SH17.on && u && u.flag && u.body && u.flag.parent === this && u.body.parent === this && u.body.visible && u.flag.visible && !u.vatOn) {
    const bp = u.body.position; _fbD.makeTranslation(bp.x, bp.y, bp.z).multiply(_fbR.makeRotationFromQuaternion(u.body.quaternion)).multiply(_fbT.makeTranslation(-bp.x, -bp.y, -bp.z));
    u.flag.matrixWorld.multiplyMatrices(this.matrixWorld, _fbD).multiply(u.flag.matrix);
    for (const ch of u.flag.children) ch.updateMatrixWorld(true);
  }
}
const _fbD = new THREE.Matrix4(), _fbR = new THREE.Matrix4(), _fbT = new THREE.Matrix4();
// 軽い形を作ったことのある姿（形の鍵・顔・肌・髪）。同じ姿の兵は、形の置き場から取るだけで軽い
const BUILT = new Set();
// 親に対して動かない部品は、作る時だけ位置・向き・大きさを行列へ写す。
function fixedPart(part) { part.updateMatrix(); part.matrixAutoUpdate = false; return part; }
const builtSig = (look, key) => key + '#' + (typeof look.face === 'string' ? look.face : look.face | 0) + '#' + (look.skin || 0) + '#' + (look.hair || 0);
// buildModel と同じ下ごしらえをした姿（u.look に入る形）
export function finalLook(look0) { look0 = soheiLook(look0); return namedArmorLook({ ...look0, tier: tierOf(look0) }); }
// この姿の軽い形が、もう作ってあるか
export function modelBuilt(look0) { const look = finalLook(look0); return BUILT.has(builtSig(look, lookKey(look))); }
// 12/19 K365 F56（K564 続けて遊ぶ記憶・?f56leak=1 で入・既定は切）：細かい形の作り直しの口（lazyGeo の _make）を buildModel の中で作ると、
//   V8 は buildModel の中の変数をまとめた入れ物（body・head・兵 u…）ごと掴む。形は戦をまたいで geoCache に残るので、前の戦の兵と Battle が残っていた。
//   作り直しの口は key と look だけを掴む小さな関数で作る（作る形は同じ）
const F56LEAK = typeof location !== 'undefined' && !/[?&]f(56|18)leak=0(&|$)/.test(location.search);   // 12/19 F18：?f18leak=1 でも入る
const f56BodyMake = (key, look) => () => namedArmorGeometry(key, look, true, 'nohead');
const f56HeadMake = (key, look) => () => headWithHat(key, look, true);
// K1345：部品の体を K697 の形（立ち姿・馬上は座り姿で一度だけ骨で曲げた写し）へ替える。頭・腿・脛・腕の部品は描かない（K697 の体に入っている）
function k1345Dress(u, look, body, head, legL, legR, shinL, shinR, armR, armL) {
  const K = k1345Kind(look, u); if (!K) { K1345_STAT.notReady++; return; }   // K：形の選び（k1345_buhin.js）
  const sit = !!(u && u.mounted);
  const near = k1345Geo(K, 0, sit), far = k1345Geo(K, k1345Far(K), sit);
  if (!near) return;
  body.material = K.mat;
  lodSwap(body, near, far || near, 6);
  for (const m of [head, legL, legR, shinL, shinR, armR, armL]) { m.onBeforeRender = THREE.Object3D.prototype.onBeforeRender; m.userData.lod = null; m.geometry = K1345_EMPTY; m.castShadow = false; }
  body.userData.k1345 = K; K1345_STAT.used++;
}
// 馬に乗せる・降ろす時（units.js setMounted）：立ち姿と座り姿を替える
export function k1345Ride(u, on) {
  const K = u && u.body && u.body.userData.k1345; if (!K || !K.lod) return;
  const near = k1345Geo(K, 0, !!on), far = k1345Geo(K, k1345Far(K), !!on);
  if (near) lodSwap(u.body, near, far || near, 6);
}
// 重さ（12/23 重さの帳で三角が増えた）：一番細かい形（K697S は 3万2千の三角）は 6m の内だけ。外は三角 3500 以下の一番細かい形（K697・小袖＝3000・K697S＝3362）
function k1345Far(K) {
  for (let i = 1; i < K.lod.length; i++) { const g = K.lod[i]; if ((g.index ? g.index.count : g.attributes.position.count) / 3 <= 3500) return i; }
  return K.lod.length - 1;
}
// 12/27 軽くする案26（docs/specs/gouri_light_1227.md の 26 の下）?root1227=1（切るのは ?gouri26=0）：K697 を着る兵は、下の k1345Dress が部品の形（頭・腿・脛・腕、遠近の二つがある時は胴も）を
//   その場で捨てるのに、先に全部作っていた（兵の作りの 86%）。着せ替えが必ず通る兵は、捨てる部品を初めから空の形で作る（出来上がる体・数・順は同じ）。
//   返り：0＝前の道・1＝頭と手足だけ飛ばす・2＝胴も飛ばす（着せ替えの lodSwap が遠近の表ごと書き替える時だけ）
// 1/01（一コマの山・全戦共通・?k0101y=0 で前）：途中で出る将・人夫の一人目が捨てる部品（具足・兜・頭・腕）を組んで 40〜70ms 止まっていたので、全戦の既定に
const GOURI26 = typeof location !== 'undefined' && (K0101Y || /[?&]root1227=1(&|$)/.test(location.search || '')) && !/[?&]gouri26=0(&|$)/.test(location.search || '');
function gouri26Skip(u, look) {
  const K = k1345Kind(look, u); if (!K) return 0;
  const sit = !!(u && u.mounted), near = k1345Geo(K, 0, sit); if (!near) return 0;
  const far = k1345Geo(K, k1345Far(K), sit);
  K1345_STAT.skip = (K1345_STAT.skip || 0) + 1;
  return far && far !== near ? 2 : 1;
}
export function buildModel(u, look, pend) {
  // F21（?f21split=1）：pend＝戦の途中の湧き。胴・頭・脚・脛・腕の形は次のコマで入れる（units_flags.js f21Pend）。旗の無い時は前と同じ道
  const PD = !!pend && F21SPLIT;
  const root = new THREE.Group();
  root.updateMatrixWorld = unitMW;
  root.updateWorldMatrix = unitWorldMatrix;
  root.updateMatrix = mirrorMatrix;
  root.matrixAutoUpdate = false;
  root._unit = u;
  look = soheiLook(look);
  const T = tierOf(look);
  look = namedArmorLook({ ...look, tier: T });
  const key = lookKey(look);
  BUILT.add(builtSig(look, key));
  const mat = look.nanban && !look.kosode ? nanbanMaterial() : MAT;
  const SK = GOURI26 && !(typeof window !== 'undefined' && window.__apx?.gouri26off) && K1345B && !PD && (mat === MAT || look.nanban) ? gouri26Skip(u, look) : 0;   // 案26：下の k1345Dress と同じ条件
  const bodyHi = () => lazyGeo(namedArmorGeometry(key, look, true, 'nohead'), F56LEAK ? f56BodyMake(key, look) : () => namedArmorGeometry(key, look, true, 'nohead'));
  const body = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK === 2 ? K1345_EMPTY : namedArmorGeometry(key, look, false, 'nohead'), mat);
  body.userData.lookKey = key;
  if (PD) f21Pend(body, () => lodSwapLazy(body, bodyHi, namedArmorGeometry(key, look, false, 'nohead')));
  else if (SK !== 2) lodSwapLazy(body, bodyHi, body.geometry);
  body.castShadow = true;
  root.add(body);
  // 顔と首（肌と髪の色、顔の形で作り分ける）。笠・兜は頭の形に入れる（首の動きについて行く）
  const headHi = () => lazyGeo(headWithHat(key, look, true), F56LEAK ? f56HeadMake(key, look) : () => headWithHat(key, look, true));
  const head = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : headWithHat(key, look, false), mat);
  if (PD) f21Pend(head, () => lodSwapLazy(head, headHi, headWithHat(key, look, false)));
  else if (!SK) lodSwapLazy(head, headHi, head.geometry);
  head.castShadow = true;
  body.add(head);
  const legL = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : thighGeometry(look, true), mat);
  const legR = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : thighGeometry(look, true), mat);
  if (PD) { for (const leg of [legL, legR]) f21Pend(leg, () => lodSwap(leg, thighGeometry(look, true), thighGeometry(look, false), 12)); }
  else if (!SK) { lodSwap(legL, legL.geometry, thighGeometry(look, false), 12); lodSwap(legR, legR.geometry, thighGeometry(look, false), 12); }
  legL.position.set(0.11, 0.74, 0);
  legR.position.set(-0.11, 0.74, 0);
  const shinL = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : takedaShin(shinGeometry(look, true), look), mat), shinR = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : takedaShin(shinGeometry(look, true), look), mat);
  if (PD) { for (const shin of [shinL, shinR]) f21Pend(shin, () => lodSwap(shin, takedaShin(shinGeometry(look, true), look), takedaShin(shinGeometry(look, false), look), 12)); }
  else if (!SK) { lodSwap(shinL, shinL.geometry, takedaShin(shinGeometry(look, false), look), 12); lodSwap(shinR, shinR.geometry, takedaShin(shinGeometry(look, false), look), 12); }
  shinL.position.set(0, -0.4, 0.01); shinR.position.set(0, -0.4, 0.01);
  legL.add(shinL); legR.add(shinR);
  legL.castShadow = legR.castShadow = shinL.castShadow = shinR.castShadow = true;
  root.add(legL, legR);
  const wpn = makeWeapon(look.weapon, look.weaponExtra || 0, look.spear, look.swordMount);
  if (look.weapon === 'gun') {
    u.gunRainCover ??= !!wpn.userData.rainCover;
    if (wpn.userData.rainCover) wpn.userData.rainCover.visible = u.gunRainCover;
  }
  const hand = new THREE.Group();
  hand.rotation.order = 'YXZ';   // 左右に向けてから上下（刀の振り・槍の払いが素直になる）
  hand.position.set(look.weapon === 'bow' ? -0.3 : 0.3, 1.08, 0.18);
  hand.add(wpn);
  // 馬印は大将本人に背負わせず、同じ隊の馬印持ちの右手に持たせる。竿と旗の形・材質は共有。
  u.standardFlag = null; u.standardFlagMat = null; u.standardFlagFaded = false;
  if (look.standard) {
    const yose = f96On() || look.standard.startsWith('yose_') || look.standard === 'furin' || look.standard === 'takeda';   // 12/27 F96（?f96hata=1）：手持ちの幟は皆、寄せ幟の大きさ（3.7×0.53m）へ
    const wide = !f96On() && look.standard === 'furin';
    const narrow = !f96On() && (look.standard === 'hachisuka' || look.standard === 'yose_hachisuka');
    const pole = fixedPart(new THREE.Mesh(standardPole(yose, wide, narrow), mat));
    const cloth = new THREE.Mesh(u.team === 1 ? enemyFlagGeo : flagGeo, flagMaterial(look.standard, look.flagBoost, u.team === 1));
    cloth.castShadow = true;
    cloth.position.set(0, yose ? 2.25 : 1.85, 0); cloth.scale.set(yose ? (wide ? 3 : 1.83) : 1.5, yose ? 5.14 : 1.8, yose ? 1.8 : 1.3);
    cloth.scale.x *= 0.8;
    if (narrow) cloth.scale.x *= 0.65;
    // 手持ちの大きな幟も、近い指物と同じ視界の確保に使う。
    u.standardFlag = cloth;
    wpn.add(pole, cloth);
    // 幟の柄は縦向き。落とす時の長さと向きを武器の仕組みへ渡す。
    wpn.userData.standard = true;
    wpn.userData.tip = yose ? 4.15 : 2.55;
    wpn.userData.butt = -1.05;
  }
  root.add(hand);
  let flag = null;
  if (look.flag) {
    if (!F44CF || typeof look.flag === 'string') (u.team === 1 ? enemyFlagKinds : allyFlagKinds).add(look.flag);   // 12/12 F44（?f44cf=1）：旗の種の表へは字だけ（天王寺・岡山で指物の形そのもの〔Mesh→兵→組→戦〕が入り、止めた戦をつかんだ）
    flag = new THREE.Mesh(u.team === 1 ? enemyFlagGeo : flagGeo, flagMaterial(look.flag, look.flagBoost, u.team === 1 ? true : u.team === 0 && !enemyFlagKinds.has(look.flag) ? 'ally' : false, isPlayerFlag(look.flag) ? look.mon : null));
    flag.castShadow = true;
    flag.position.set(0, 2.36, -0.24);
    if (isPlayerFlag(look.flag)) {
      flag.position.y += .26;
      // 母衣のある身分でも布と竿が背の袋に埋まらない。
      if (look.horo) flag.position.z = -.65;
    }
    flag.scale.setScalar(look.flagScale || 1);
    // 旗の形で兵種が読めるように：槍組の隊旗は細長い長旗、鉄砲の小旗は横に広い四角、騎馬は細く長い（吹流しに寄せる）。下の端の高さは変えない
    if (!look.hero) {
      const s = look.flagScale || 1, ty = u && u.type;
      const sh = ty === 'cavalry' ? [0.6, 1.25] : ty === 'gun' && s < 2.3 ? [1.2, 0.78] : (ty === 'ashigaru' || ty === 'gun') && s >= 2.3 ? [0.72, 1.5] : (ty === 'ashigaru' || ty === 'gun') && s >= 1.8 ? [0.78, 1.12] : null;   // 2.3 以上の鉄砲は幟の帯（K292・noboriBand）。11/14 クラウドせ：帯の幟は細く高く（0.6×2.6m・頭の上 1.5〜4.1m）、引きの写真でも兵の頭の上に色の林が立つ
      if (sh) { flag.scale.set(s * sh[0], s * sh[1], s); flag.position.y += 0.36 * s * (sh[1] - 1); }
    }
    if (look.flagShape) {
      const sh = look.flagShape === 1 ? [0.75, 1.15] : [1.15, 0.85];
      const oldY = flag.scale.y;
      flag.scale.x *= sh[0]; flag.scale.y *= sh[1];
      flag.position.y += 0.36 * (flag.scale.y - oldY);
    }
    if (look.flag === 'hachisuka' || look.flag === 'yose_hachisuka') flag.scale.x *= 0.65;
    // 12/15 kaito「旗が小さい」：足軽の指物の布は長さ一〜一・五m（『雑兵物語』・各地の博物館の伝来の指物の寸法の幅）。布の長さが 1m に届かない兵（侍・弓・騎馬の小旗で 0.5〜0.7m）は
    //   1m まで縦横そろえて大きくする（下の端の高さは変えない・形は増やさない）。?k1215fl=0 で前
    if (K1215FL && !look.hero && flag.scale.y * 0.72 < 1) { const k = 1 / (flag.scale.y * 0.72), oy = flag.scale.y; flag.scale.x *= k; flag.scale.y *= k; flag.position.y += 0.36 * (flag.scale.y - oy); }
    f96Sashi(u, look, flag);   // 12/27 F96（K1226c・?f96hata=1・既定は切）：背の指物・幟の布を身分ごとの一つの表の大きさへ（束で描く兵の布の控えもここの行列から作られる）
    // 本人の指物：旗の上に横手（横の竿）と竿の先の飾り
    if (look.hero) {
      const bar = fixedPart(new THREE.Mesh(heroFlagBar(), mat));
      flag.add(bar);
    }
    root.add(unmirror(flag));
  }
  // 馬印（城主から）：背に高く掲げる
  let uma = null;
  // 本人の馬印は馬印持ち（組の徒）が背負う（battle.js の makeSquad）。本人の背には付けない（母衣・指物と重なる）
  if (look.uma && !look.hero) { uma = new THREE.Mesh(umaGeometry(look.uma), mat); uma.position.set(0, 0, -0.26); uma.castShadow = true; root.add(fixedPart(uma)); }
  // 腕（胴の子にして、胴の上下や傾きについて行かせる）。籠手は両腕・左だけ・なし
  const kote = koteOf(look);
  // K564（11/21 クラウド29）：腕の近くの細かい形も、胴・頭と同じく近くで初めて要った時に作る（遠い兵の分まで先に作らない。形は同じ）
  const armR = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : armGeometry(look, 1, kote & 2, false), mat), armL = new (PD ? F21Mesh : THREE.Mesh)(PD ? f21PendGeo() : SK ? K1345_EMPTY : armGeometry(look, -1, kote & 1, false), mat);
  if (PD) { f21Pend(armR, () => lodSwapLazy(armR, () => armGeometry(look, 1, kote & 2, true), armGeometry(look, 1, kote & 2, false))); f21Pend(armL, () => lodSwapLazy(armL, () => armGeometry(look, -1, kote & 1, true), armGeometry(look, -1, kote & 1, false))); }
  else if (!SK) { lodSwapLazy(armR, () => armGeometry(look, 1, kote & 2, true), armR.geometry); lodSwapLazy(armL, () => armGeometry(look, -1, kote & 1, true), armL.geometry); }
  armR.position.set(0.27, 1.37, 0); armL.position.set(-0.27, 1.37, 0);
  armR.castShadow = armL.castShadow = true;
  body.add(armR, armL);
  // K1345（12/23 kaito「角ばった陣笠・平らな顔・板の胴の古い体は二度と見たくない」）：部品の体（胴・頭・腿・脛・腕）を、足軽 K697 の 3D の形を Blender で焼いた形へ（k1345_buhin.js）。
  //   足軽＝K697・侍と兜の人＝K697S・小袖と僧＝K697T の形（絵の顔のまま）。得物・指物・馬印・馬はそのまま。?k1345b=0 で前
  if (K1345B && !PD && (mat === MAT || look.nanban)) k1345Dress(u, look, body, head, legL, legR, shinL, shinR, armR, armL);
  u.mesh = root; u.body = body; u.head = head; u.legL = legL; u.legR = legR; u.shinL = shinL; u.shinR = shinR; u.hand = hand; u.wpn = wpn; u.flag = flag; u.uma = uma;
  u.armR = armR; u.armL = armL; u.lookWeapon = look.weapon; u.look = look;
  if (look.weapon === 'spear' && !u.isPlayer) u.reach = spearReach(u);
  poseArms(u);
  if (PD) { u._f21p = { root, p: [body, head, legL, legR, shinL, shinR, armR, armL] }; f21Hide(root); }
  return root;
}
function standardPole(tall = false, wide = false, narrow = false) {
  const width = (tall ? wide ? 1.1 : 0.68 : 0.55) * 0.8 * (narrow ? 0.65 : 1);
  const key = 'standardPole' + (tall ? wide ? '字旗' : '幟' : '') + (narrow ? '細' : '');
  if (!geoCache.has(key)) geoCache.set(key, merge([
    P(at(new THREE.CylinderGeometry(0.018, 0.021, tall ? 5.2 : 3.2, 6), 0, tall ? 1.55 : 0.65, 0), 0x3a2c1c, { mk: MK.wood }),
    P(at(new THREE.CylinderGeometry(0.009, 0.009, width, 5), width / 2, tall ? 4.1 : 2.5, 0, 0, 0, Math.PI / 2), 0x3a2c1c, { mk: MK.wood }),
    ...[0.04, width * 0.5, width - 0.04].map(x => P(at(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 4), x, tall ? 4.07 : 2.47, 0), 0x78684c, { mk: MK.cloth })),
    // 縦の乳も五つ残す。筒の口を開け、竿を包む布の輪にする。
    ...[0.08, 0.28, 0.48, 0.68, 0.88].map(t => P(at(new THREE.CylinderGeometry(0.027, 0.027, 0.07, 5, 1, true), 0, (tall ? 4.1 : 2.5) - t * (tall ? 3.7 : 1.3), 0), 0x78684c, { mk: MK.cloth })),
  ]));
  return geoCache.get(key);
}
function heroFlagBar() {
  const k = 'herobar';
  if (geoCache.has(k)) return geoCache.get(k);
  const g = merge([
    P(at(new THREE.CylinderGeometry(0.009, 0.011, 1.5, 5), 0, -0.36, 0), 0x897044, { reg: 'wood', swap: true }),
    P(at(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 5), 0.18, 0.365, 0, 0, 0, Math.PI / 2), 0x2a1c12, { mk: MK.lac }),
    P(at(new THREE.ConeGeometry(0.018, 0.06, 6), 0, 0.41, 0), 0xa8893f, { mk: MK.gold }),
  ]);
  geoCache.set(k, g);
  return g;
}

export { lookKey, headOf };
