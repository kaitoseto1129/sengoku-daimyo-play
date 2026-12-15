// 武将の3D（12/05 kaito「足軽と侍の3Dはとてもよくなった。武将も全部それにする話だった。戦場の3Dがよければ札にも使えばいい」・K632②・K635②・K726）
//   名のある武将の具足を、コードで組んだ縞の形（kacchu7 の武将＝奥平の具足を板で組んだ形）から、
//   AI（Rodin・有料の枠＝商用可）がメトロポリタン美術館の具足 2001.642（CC0）の写真から作った形（kacchu4.js・K705 の体と同じ骨と立ち姿）へ替える。
//   docs/research/armor_pipeline.md の一番の案（写真→AI で甲冑→Blender で K697 の体へ）の形を、武将ごとに次の三つで分ける：
//   ① 色：AI の絵の縅（赤橙の糸）を武将の縅の色へ、黒漆を武将の漆の色へ塗り替える（具足の表 kacchu_data.js の lac・lace・kozaneColor）。白い糸・金具は手本のまま
//   ② 兜：AI の形の兜と面頬（頭の骨の三角）を外し、武将ごとの今の兜（dressKabuto：鉢・錣・吹返・前立＝信長の鍬形・信玄の諏訪法性・謙信の飯縄・政宗の三日月）を付ける
//   ③ 顔と陣羽織：K705 の体の頭（顔の升＝k718Face・kaoWrap の顔）と陣羽織（K705 の u>1 の三角）を同じ骨で重ねる
//   重さ：AI の形の三段（近 18,273・中・遠）から兜の三角を引き、頭と陣羽織を足す（近で約 2 万＝docs/status/k697/plan.md の武将 32,000 の内）。絵は全員で一枚（色は材質の数だけ）。
//   ?busho3d=0 で前（kacchu7 の武将の形）。
import * as THREE from 'three';
import { K4, loadK4 } from './kacchu4.js';
import { MONC, monCell } from './k697_body.js';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, compressedTex } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';

export const B3_ON = typeof location !== 'undefined' && !/[?&]busho3d=0/.test(location.search);
export const B3 = { ready: false, lod: null, extH: null, extN: null, err: null, n: 0, chest: null };

// 受け口（12/06 立ち上げ係：武将ごとの Rodin の具足は mini〔kaito のアカウントの鍵〕で作る）：武将の名 → 素材の名。
//   作り方は足軽・侍と同じ＝Rodin（その武将の現存の具足の CC0 写真）→ blender -b --python prototype/tools/kacchu4_build.py -- <Rodin の glb>
//   → node prototype/tools/kacchu4_pack.mjs で名を <素材の名> に替えて書く（src/bin/<名>.bin と src/bin/tex/<名>_{col,nrm,orm}.{jpg,astc}.bin。骨と立ち姿は K705 の体と同じ）。
//   表に一行足すだけで、その武将は自分の具足（色はその形の絵のまま・塗り替えない）を着る。読めない時は共通の kacchu4 を色で分けた今の姿。
// 12/06 立ち上げ係「Rodin の具足の時は、信長の前立の金の大きな U 板を細い鍬形に」：鍬形台から細い茎で立ち先が剣に開く鍬形（humans_armor.js kuwaH）
export const B3_CREST = { '織田信長': 'kuwaH' };
// Rodin の具足の色を、その人の色へ（立ち上げ係「三人とも同じ橙茶に見える。絵の色相と明るさを、表の縅と漆の色へ移すだけ」）。
//   色のある画素のうち暗い所＝漆、明るい所＝縅を、それぞれの色の色相へ（明るさは絵のまま・k は漆の明るさの掛け）。白と灰（白い糸・金具）はそのまま。?b3own=old で前
const OWN_COL = { '織田信長': { lac: 0x1a1a1c, lace: 0x2e4468, k: 0.55, kc: 0.42 }, '武田信玄': { lac: 0x9a2216, lace: 0xb0301e, k: 1.1, kc: 1 }, '上杉謙信': { lac: 0x1c2438, lace: 0x2a3c6c, k: 0.7, kc: 0.48 } }   // kc：縅の明るさの掛け（紺は色相だけ移すと明るい青に見えた）;
const SILVER = { '織田信長@南蛮': 1 }, SKIN_DONE = new WeakSet(), FACE_DONE = new WeakSet();
export const B3_ARMOR = {
  '織田信長': 'b3_nobunaga', '武田信玄': 'b3_shingen', '上杉謙信': 'b3_kenshin',
  '織田信長@南蛮': 'b3_nobunaga_nanban',   // 12/06 kaito の写真：銀の南蛮胴。上洛（1568）より後の戦で着る（b3Key）   // 12/06 MacBook：手本は docs/status/k705/b3_armor_1206.md（伊達政宗は座った写真しか無く未）
};
// K754（kaito 12/06「3D のソフトの中で直す」）：柴田勝家は kacchu4 の形を Blender で写真へ寄せた具足（prototype/tools/k754_b3.py・兜と銀の板の立物まで形の中）。
//   （名の無い武将の b3_mumei は外した：作り直すなら k754_b3.py --name b3_mumei --pack で書き、下の行に '名無し' を足す）B3_HELM の人は形の兜を外さず、コードの兜（dressKabuto）を隠す。?k754=0 で前
const K754 = typeof location === 'undefined' || !/[?&]k754=0/.test(location.search);
export const B3_HELM = new Set();
if (K754) { B3_ARMOR['柴田勝家'] = 'b3_shibata'; B3_HELM.add('柴田勝家'); }   // 名の無い武将（b3_mumei・'名無し'）は 12/06 三度作って前の kacchu7 の姿の方が整って見えたので外した（docs/status/kaito_1206/k754/README.md）
// 12/06 武将ごとの具足（kaito「Rodin を待たずに柴田と同じ作り方で一人ずつ」）：kacchu4 の形を Blender で手本へ寄せた（prototype/tools/b3_hito.py・兜と立物まで形の中）。
//   手本と出所は docs/status/k705/b3_hito_1206.md。?b3hito=0 で前（共通の kacchu4 にコードの兜）
const B3SHIRO = typeof location === 'undefined' || !/[?&]b3shiro=0/.test(location.search);
const B3YORU = B3SHIRO && (typeof location === 'undefined' || !/[?&]b3yoru=0/.test(location.search));   // K1206 夜：紺・紫・紅の縅を Blender で現存の色の幅で明るく塗った色の絵（b3_hito.py --shiro --yoru）。?b3yoru=0 で前
const B3HITO = typeof location === 'undefined' || !/[?&]b3hito=0/.test(location.search);
export const B3_HITO = { '徳川家康': 'b3_ieyasu', '羽柴秀吉': 'b3_hideyoshi', '豊臣秀吉': 'b3_hideyoshi', '前田利家': 'b3_toshiie', '伊達政宗': 'b3_masamune',
  '毛利元就': 'b3_motonari', '今川義元': 'b3_yoshimoto', '浅井長政': 'b3_nagamasa', '真田信繁': 'b3_nobushige', '真田幸村': 'b3_nobushige',
  // 12/10 kaito 12/09「コードで書いた甲冑は二度と見たくない」：関ヶ原の五人も kacchu4 の形を Blender で（b3_hito.py・兜と立物まで形の中）。手本 docs/status/k705/b3_hito_1210.md
  '福島正則': 'b3_masanori', '黒田長政': 'b3_nagamasa_k', '井伊直政': 'b3_naomasa', '島左近': 'b3_sakon', '島清興': 'b3_sakon', '石田三成': 'b3_mitsunari' };
// 12/11 関ヶ原の残り（kaito 12/11「関ヶ原の武将たちの甲冑はできたのかな」）：同じ b3_hito.py で Blender の塗り。手本と出所 docs/status/k705/b3_hito_1211.md
//   形（.bin）は同じ立物の人の物を使い回し（B3_KATA）、絵（_s_col・_s_orm・_y_col）だけを人ごとに持つ。塗り直した絵だけなので ?b3shiro=0 では前の姿
// 12/15 kaito「時代によって甲冑変えないとね。秀吉の甲冑が時代によって変わったり、徳川家康もそうだし」：武将の具足を戦の年で替える（b3Key の ERA）。
//   家康：大高城の兵糧入れ・桶狭間の頃（1572 より前）は金陀美具足（久能山東照宮・重文）、それより後は歯朶具足。
//   秀吉：組頭の頃（1573 より前）は織田の部将の共通の姿、長浜城主から賤ヶ岳・小牧（1573〜1584）は馬藺の後立の具足、関白より後（1585〜）は銀伊予札白糸威胴丸具足と一の谷形の兜。
//   表と出所は docs/busho_nendai_1215.md。?b3era2=0 で前
const B3ERA2 = typeof location === 'undefined' || !/[?&]b3era2=0/.test(location.search);
//   信長：稲生・桶狭間の頃（1561 より前）は軽い具足（黒漆の板に紺糸の素懸・立物なし）、美濃攻め（1561〜1567）は紺糸威胴丸、上洛より後（1568〜）は南蛮胴（12/06 のまま）
const ERA = { '織田信長': [[0, 1561, '@若']], '徳川家康': [[0, 1572, '@金陀美']], '羽柴秀吉': [[1585, 9999, '@天下']], '豊臣秀吉': [[1585, 9999, '@天下']] };
export const B3_KATA = { b3_hideie: 'b3_yoshimoto', b3_hideaki: 'b3_yoshimoto', b3_yukinaga: 'b3_yoshimoto', b3_tadayoshi: 'b3_yoshimoto',
  b3_toyohisa: 'b3_motonari', b3_yasuharu: 'b3_motonari', b3_takatomo: 'b3_yoshimoto', b3_hirotaka: 'b3_yoshimoto', b3_tamehiro: 'b3_yoshimoto', b3_katsushige: 'b3_yoshimoto', b3_yorikatsu: 'b3_yoshimoto',
  b3_mitsuhide: 'b3_sakon', b3_nobutsuna: 'b3_yoshimoto', b3_toshimasu: 'b3_yoshimoto', b3_tsuneoki: 'b3_yoshimoto', b3_nagayoshi: 'b3_yoshimoto',
  b3_ieyasu_kinda: 'b3_yoshimoto', b3_hideyoshi_tenka: 'b3_nagamasa_k', b3_nobunaga_utsuke: 'b3_yoshimoto' };   // 12/15 年代の具足（docs/busho_nendai_1215.md）   // 12/14 光秀：伝光秀所用 紅糸縅本小札二枚胴具足（井伊美術館）の塗り・三鈷剣の前立は左近と同じ形
if (B3SHIRO && B3ERA2) Object.assign(B3_HITO, { '徳川家康@金陀美': 'b3_ieyasu_kinda', '松平元康': 'b3_ieyasu_kinda', '松平家康': 'b3_ieyasu_kinda', '羽柴秀吉@天下': 'b3_hideyoshi_tenka', '織田信長@若': 'b3_nobunaga_utsuke', '豊臣秀吉@天下': 'b3_hideyoshi_tenka' });
if (B3SHIRO) Object.assign(B3_HITO, { '本多忠勝': 'b3_tadakatsu', '明智光秀': 'b3_mitsuhide', '黒田官兵衛': 'b3_kanbei', '黒田孝高': 'b3_kanbei', '黒田如水': 'b3_kanbei', '蒲生氏郷': 'b3_ujisato', '蒲生賦秀': 'b3_ujisato', '高山右近': 'b3_ukon', '高山重友': 'b3_ukon', '真田信綱': 'b3_nobutsuna', '前田利益': 'b3_toshimasu', '前田慶次': 'b3_toshimasu', '池田恒興': 'b3_tsuneoki', '森長可': 'b3_nagayoshi', '島津義弘': 'b3_yoshihiro', '宇喜多秀家': 'b3_hideie', '大谷吉継': 'b3_yoshitsugu', '小早川秀秋': 'b3_hideaki',
  '小西行長': 'b3_yukinaga', '藤堂高虎': 'b3_takatora', '細川忠興': 'b3_tadaoki', '加藤嘉明': 'b3_yoshiaki', '松平忠吉': 'b3_tadayoshi',
  // 12/11 二の手：関ヶ原の定義に出る残りの七人（同じ家・同じ時代の型で推した。docs/status/k705/b3_hito_1211.md）
  '島津豊久': 'b3_toyohisa', '脇坂安治': 'b3_yasuharu', '京極高知': 'b3_takatomo', '寺沢広高': 'b3_hirotaka', '平塚為広': 'b3_tamehiro', '戸田勝成': 'b3_katsushige', '平岡頼勝': 'b3_yorikatsu',
  // 12/12 kaito E3「宇喜多勢の武将も全員、関ヶ原の具足」：宇喜多の先手・明石全登は主家の秀家の塗り（同じ家・同じ年の当世具足で推した）
  '明石全登': 'b3_hideie' });
// 12/14 kaito「本多忠勝とか、実際の甲冑があるじゃん」：忠勝は信繁の形を借りず、本人の形（b3_hito.py の kazuno_t：重文の写真どおり高い鹿角に三本の枝・肩から大数珠）。Rodin で直に作った形は縁が欠けて劣ったので使わない（docs/status/k705/b3_tadakatsu_1214.md）
if (B3HITO) for (const [nm, f] of Object.entries(B3_HITO)) if (!B3_ARMOR[nm]) { B3_ARMOR[nm] = f; B3_HELM.add(nm); }
const STRIP = new WeakMap();   // 12/14：兜を外した段の並びも素材ごとに一つ（家の型を借りる人で使い回す）
const ownLod = (nm, raw, hi) => B3_HELM.has(nm) ? raw.map((g, i) => { const lg = sub(g, Array.from(g.index.array), g.attributes.position.count); lg.userData.k705 = i; lg.userData.b3 = i; return lg; }) : (STRIP.get(raw) || (STRIP.set(raw, stripHead(raw, hi)), STRIP.get(raw)));
// 12/14 kaito「関ヶ原じゃなくて、武将の見た目は全部 3D でできたのかな？」：表（B3_ARMOR）に無い名のある武将（約千人）は、共通の kacchu4 を色で分けた姿だった。
//   決まり（自分の具足が無ければ同じ家・同じ時代の具足を手本に推す）の通り、その人の家（隊の faction）の主の Rodin・Blender の具足を借り、
//   兜は形から外してその人の兜（dressKabuto の鉢・立物）、色はその人の漆と縅（具足の表）へ塗り替える。形と絵は家ごとに一つを使い回す（人ごとに増えるのは材質だけ）。
//   家の主の無い家（上杉・六角・斎藤・朝倉・芦名・長宗我部・三好・本願寺・一向）は、関ヶ原の 12/11 と同じく同じ時代の型（今川義元の具足）を借りる。?b3ie=0 で前
export const B3IE = typeof location === 'undefined' || !/[?&]b3ie=0/.test(location.search);
//   型は Blender で塗り直した絵（b3_hito の _y・_s）の具足だけ。信長・信玄・謙信の具足は Rodin の生の絵（橙と白の斑）で、人の色へ塗り替えると肌色の斑に見えた（12/14 の写真）。
//   織田は織田の部将の頃から仕えた秀吉の具足、武田は武田の家臣の真田の具足、赤備えは赤備えを継いだ井伊の具足、上杉は同じ時代の型
const IE_KATA = { oda: 'b3_hideyoshi', nobukatsu: 'b3_hideyoshi', imagawa: 'b3_yoshimoto', mori: 'b3_motonari', azai: 'b3_nagamasa', shimazu: 'b3_yoshihiro',
  date: 'b3_masamune', tokugawa: 'b3_ieyasu', takeda: 'b3_nobushige', akazonae: 'b3_naomasa' };
const IE_ETC = 'b3_yoshimoto';
// その人が借りる素材の名（表にある人・年で具足を外した人〔秀吉の若い頃＝共通の姿〕は null）
export function b3IeKata(nm, u) {
  if (!B3IE || !nm || nm.includes('@') || B3_ARMOR[nm] || B3_YOUNG[nm]) return null;
  return IE_KATA[u?.group?.faction] || IE_ETC;
}
// 借りる人の色：絵の暗い所＝漆・明るい所＝縅を、その人の色の色相へ（OWN_COL と同じ。暗い漆・暗い縅は明るさの掛けを下げる＝黒が灰に浮かない）
const LUM = (h) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
export function b3IeCol(lac, lace) { const a = LUM(lac), b = LUM(lace); return { lac, lace, k: a < 0.02 ? 0.55 : a < 0.08 ? 0.8 : 1.05, kc: b < 0.03 ? 0.45 : b < 0.12 ? 0.75 : 1 }; }
B3.own = new Map();   // 武将の名 → { lod, mat }
// 12/15 1.12 の記憶の関所（桶狭間 1610MB）：携帯（MEM_TIGHT）は、1024 角に縮めて先に ASTC にした絵（<名>_p.astc.bin・tools/b3_astc.py）を読む。
//   前は jpg を解いた生の絵（ImageBitmap・一枚 4MB）が WebContent と GPU に残っていた。無い名・ASTC の読めない機械は今まで通り。?b3p=0 で前
const B3P = typeof location === 'undefined' || !/[?&]b3p=0/.test(location.search);
async function texOf(name, srgb, small) {
  const tp = MEM_TIGHT && B3P ? await compressedTex(name + '_p', { srgb, anisotropy: 4 }).catch(() => null) : null;
  if (tp) return tp;
  const t = await compressedTex(name, { srgb, anisotropy: 4 }).catch(() => null);
  if (t) return t;
  const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!r.ok) throw new Error('絵が無い ' + name);
  const bmp = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(bmp); x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; x.needsUpdate = true;
  return x;
}
// 12/06 Rodin の具足の「橙と白の斑」（立ち上げ係）：絵と UV は合っていた（docs/status/k705/b3_uvchk_1206.jpg）。暗い色を 0.45 で持ち上げる照りと空の照り返し 2.4 が
//   漆の暗い所と白い糸・布の差を潰し、橙と白の斑に見えた → 照りを弱める（?b3own=old で前の値）
const B3OWN_OLD = typeof location !== 'undefined' && /[?&]b3own=old/.test(location.search);
const B3OWN_E = B3OWN_OLD ? '0.45' : '0.12', B3OWN_ENV = B3OWN_OLD ? 2.4 : 1.3;
// 12/14（kaito「武将の見た目は全部 3D でできたのかな」）：形と絵は素材の名ごとに一度だけ読み、同じ素材を着る人（家の型を借りる人・B3_KATA の人）で使い回す
const KATA_LOAD = new Map();
function loadKata(name) {
  if (KATA_LOAD.has(name)) return KATA_LOAD.get(name);
  const p = (async () => {
    const kata = B3_KATA[name] || name;   // 12/11：形を使い回す人
    const buf = await assetBytes(kata);
    const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
    const g = await new GLTFLoader().parseAsync(ab, '');
    const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
    ms.sort((a, b) => (a.name < b.name ? -1 : 1));
    if (!ms.length) throw new Error('形が無い');
    const sm = MEM_TIGHT ? 1024 : 0;
    // K1206（kaito「名のある武将の甲冑が全部白っぽい」）：b3_hito の人は白い糸と灰の漆を残さず塗り直した絵（Blender・b3_hito.py --shiro）を読む。?b3shiro=0 で前
    const sn = B3SHIRO && Object.values(B3_HITO).includes(name) ? name + '_s' : name;
    const [col, nrm, orm] = await Promise.all([texOf((B3YORU && sn !== name ? name + '_y' : sn) + '_col', true, sm), texOf(kata + '_nrm', false, sm), texOf(sn + '_orm', false, 1024)]);
    return { raw: ms.map((m) => m.geometry), col, nrm, orm };
  })();
  KATA_LOAD.set(name, p); p.catch(() => KATA_LOAD.delete(name));
  return p;
}
async function loadOwn(nm, name, oc = null) {   // oc：家の型を借りる人の色（漆・縅。b3WantOwn の第三の引数）
  try {
    const { raw, col, nrm, orm } = await loadKata(name);
    const mat = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
    mat.envMapIntensity = B3OWN_ENV; mat.aoMapIntensity = 0.55;
    // 12/06：Rodin の絵は影が焼き込まれて暗く、夜の戦で縅の色が沈む（共通の b3Material と同じ弱い照りを、絵の色のまま足す）
    const OC = !B3OWN_OLD && (oc || OWN_COL[nm]), lin = (h) => new THREE.Color(h);
    const OU = OC ? { uOLac: { value: lin(OC.lac) }, uOLace: { value: lin(OC.lace) }, uOK: { value: OC.k }, uOKc: { value: OC.kc }, uOAll: { value: oc ? 1 : 0 } } : null;
    mat.onBeforeCompile = (sh) => {
      if (OU) { Object.assign(sh.uniforms, OU); sh.fragmentShader = 'uniform vec3 uOLac, uOLace; uniform float uOK, uOKc, uOAll;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)), mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
    float sat = (mx - mn) / max(mx, 1e-3), wc = smoothstep(0.12, 0.3, sat) * smoothstep(0.01, 0.04, mx);
    // 12/14 家の型を借りる人（uOAll）：型の主の色（銅・茶の色の薄い糸と板）が残って、その人の色が読めなかった→ 金具の明るい所（金・銀）の外は全部その人の漆と縅へ
    wc = max(wc, uOAll * smoothstep(0.004, 0.02, mx) * (1.0 - smoothstep(0.42, 0.62, lum) * smoothstep(0.25, 0.5, sat)));
    vec3 la = uOLac / max(dot(uOLac, vec3(0.2126, 0.7152, 0.0722)), 1e-3) * lum * uOK, lc = mix(uOLace / max(dot(uOLace, vec3(0.2126, 0.7152, 0.0722)), 1e-3), vec3(1.0), 0.3) * lum * uOKc;
    diffuseColor.rgb = mix(c, mix(la, lc, smoothstep(0.1, 0.22, lum)), wc); }`); }
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 c = diffuseColor.rgb; totalEmissiveRadiance += c * ${B3OWN_E} * (1.0 - smoothstep(0.12, 0.35, dot(c, vec3(0.2126, 0.7152, 0.0722)))); }`);
    };
    // 12/06 立ち上げ係「信長の南蛮胴の銀が、白・灰・茶のまだらな布切れに見える」：Rodin の絵そのものが薄茶・桃・白の斑（磨いた銀の色ではない）。
    //   明るい所（胴・袖・草摺の板）を、斑を均した磨いた銀（色みを抜き・明るさの揺れを三割に・金属 0.6・粗さ 0.3）へ。暗い所（縅・革）は色みを抜いた黒へ。?b3own=old で前
    //   暗い所（脚の鎖・縅）は明るさの揺れを四分の一に（12/06 姉川で格子の柄が浮いた）
    if (!B3OWN_OLD && SILVER[nm]) {
      const pre = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, r) => { pre(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float b3W = 0.0;
  { vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); b3W = smoothstep(0.05, 0.14, lum);
    vec3 sv = vec3(0.44, 0.47, 0.52) * (0.9 + 0.2 * smoothstep(0.05, 0.5, lum));   // 姉川の明るい側で桃色の白いプラスチックに見えた→地を暗く冷たい色みに・金属を上げて空を映す
    diffuseColor.rgb = mix(sv * 0.42, sv, b3W); b3W = max(b3W, 0.75); }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix(metalnessFactor, 0.65, b3W);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.26, b3W);').replace('#include <tonemapping_fragment>', '  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.86, 0.94, 1.12), b3W * 0.9);   // 篝火の照り（world_common.js fire-fill が opaque の前に橙を足す）と暖かい空を映した銀が桃色に見えた→全部の照りの後で色みを抜き冷たい銀へ\n#include <tonemapping_fragment>'); };
      mat.envMapIntensity = 2.0;   // 金属 0.95 では夜の暗い空を映して黒い漆に見えた→ 0.6・地の銀を明るく
    }
    if (typeof location !== 'undefined' && /[?&]b3green=1/.test(location.search)) { mat.emissive.setRGB(0, 1, 0); mat.emissiveIntensity = 1; }   // 調べ：Rodin の具足の面だけを緑に
    mat.customProgramCacheKey = () => 'busho3d_own' + (OU ? 'c' : '') + (!B3OWN_OLD && SILVER[nm] ? 's' : '');
    B3.own.set(nm, { raw, lod: null, mat, kata: name });
  } catch (e) { (B3.ownErr || (B3.ownErr = {}))[nm] = String(e).slice(0, 120); }
}
let loading = null;
export function loadB3() {
  if (!B3_ON) return Promise.resolve();
  if (!loading) loading = loadK4();   // 武将ごとの具足は、その武将を着せる時に初めて読む（b3WantOwn・出ない戦で携帯に読ませない）
  return loading;
}
// 12/06 kaito：信長は戦の年で具足を替える（1568 より後は銀の南蛮胴、桶狭間などの前は今の具足）
// 12/08 kaito 12/04「長篠（1575）の羽柴秀吉が豊臣の甲冑」：秀吉の b3_hideyoshi は晩年（豊臣）の具足。本能寺（1582）より前の戦では着せず、
//   kacchu_era.js の織田家の部将の頃の姿（共通の kacchu4・黒漆・立物なし）にする。年の無い場（登用・オンライン）は今のまま。?b3era=0 で前
const B3ERA = typeof location === 'undefined' || !/[?&]b3era=0/.test(location.search);
// kaito_play_1211 二十六（桶狭間の前田が金ぴか）：b3_toshiie は後の金小札の具足。桶狭間（1560）は勘当の身の若武者なので、本能寺より前は秀吉と同じ織田の部将の姿に
const B3_YOUNG = { '羽柴秀吉': 1582, '豊臣秀吉': 1582, '前田利家': 1582 };
if (B3ERA2) B3_YOUNG['羽柴秀吉'] = B3_YOUNG['豊臣秀吉'] = 1573;   // 12/15：長浜城主（1573）からは大将の馬藺の後立の具足（豊臣の銀の具足は 1585 から）
export function b3Key(nm) {
  const y = globalThis.__battleYear || 0;
  if (B3ERA && y && B3_YOUNG[nm] && y < B3_YOUNG[nm]) return nm + '@若';
  if (B3ERA2 && y && ERA[nm]) for (const [a, b, sfx] of ERA[nm]) if (y >= a && y < b && B3_ARMOR[nm + sfx]) return nm + sfx;
  return nm === '織田信長' && y >= 1568 ? nm + '@南蛮' : nm;
}
// 12/06：その武将に自分の具足（B3_ARMOR）があれば裏で読む。読めるまでは共通の kacchu4 を着せ、読めたら k705_bushou.js の onBeforeRender が替える
const OWN_ASKED = new Set();
export function b3WantOwn(nm, kata = null, oc = null) {   // kata・oc：家の型を借りる人（鍵は '家|名'・b3IeKata・b3IeCol）
  if (!(kata || B3_ARMOR[nm]) || OWN_ASKED.has(nm)) return;
  OWN_ASKED.add(nm);
  loadOwn(nm, kata || B3_ARMOR[nm], oc).then(() => { const o = B3.own.get(nm); if (o && !o.lod && B3.hiBone != null) o.lod = ownLod(nm, o.raw, B3.hiBone); });
}
// 兜と面頬（頭の骨が一番の頂点を持つ三角）を外した段の並び
function stripHead(lods, hi) {
  return lods.map((g, i) => {
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index.array, keep = [];
    const head = new Uint8Array(g.attributes.position.count);
    for (let v = 0; v < head.length; v++) head[v] = domJoint(SI, SW, v) === hi ? 1 : 0;
    for (let t = 0; t < I.length; t += 3) if (!(head[I[t]] || head[I[t + 1]] || head[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
    const lg = sub(g, keep, head.length); lg.userData.k705 = i; lg.userData.b3 = i;
    return lg;
  });
}

function domJoint(SI, SW, v) {
  let b = -1, w = -1;
  for (let k = 0; k < 4; k++) { const x = SW.getComponent(v, k); if (x > w) { w = x; b = SI.getComponent(v, k); } }
  return b;
}
function sub(base, keep, n) {
  const g = new THREE.BufferGeometry();
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
  return g;
}
// K705 の形と kacchu4 の形が読めた後に一度だけ：段ごとの三角の並びを作る（頂点は使い回し・三角を選ぶだけ）
export function prepB3(K705) {
  if (B3.ready || !B3_ON || !K4.ready || !K705.lod) return B3.ready;
  try {
    const hi = K705.names.indexOf('Head'), ni = K705.names.indexOf('Neck');
    if (hi < 0) throw new Error('頭の骨が無い');
    // ② AI の形から兜と面頬（頭の骨が一番の頂点を持つ三角）を外す
    B3.lod = stripHead(K4.lod, hi);
    B3.hiBone = hi; for (const [nm, o] of B3.own) if (!o.lod) o.lod = ownLod(nm, o.raw, hi);
    // ④ 胴の正面（家紋を描く所）：胸の板の骨（Spine1・立ち姿で y 1.25〜1.4）の真ん中の縦の筋の、前（立ち姿の -z）の面。量った値は B3.chest
    { const g = K4.lod[0], P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, s2 = K705.names.indexOf('Spine1'), ys = [];
      for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.07 && domJoint(SI, SW, v) === s2) ys.push(P.getY(v));
      if (s2 >= 0 && ys.length > 20) { ys.sort((a, b) => a - b); const yc = ys[ys.length >> 1]; let z = 1e9;
        for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.05 && Math.abs(P.getY(v) - yc) < 0.04 && domJoint(SI, SW, v) === s2) z = Math.min(z, P.getZ(v));
        if (z < 1) B3.chest = { y: yc, z: z - 0.006, bone: s2 }; } }
    // ③ K705 の体から頭と首（顔の升）と陣羽織（u>1）だけを選ぶ
    const base = K705.lod[0], SI = base.attributes.skinIndex, SW = base.attributes.skinWeight, UV = base.attributes.uv, nV = base.attributes.position.count;
    const hd = new Uint8Array(nV);
    for (let v = 0; v < nV; v++) { const j = domJoint(SI, SW, v); hd[v] = j === hi || j === ni ? 1 : 0; }
    B3.extN = []; B3.extH = [];
    for (let i = 0; i < K705.lod.length; i++) {
      const I = K705.lod[i].index.array, kn = [], kh = [];
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (UV.getX(a) >= 1 && UV.getX(b) >= 1 && UV.getX(c) >= 1) { kh.push(a, b, c); continue; }
        if (UV.getX(a) < 1 && hd[a] && hd[b] && hd[c]) { kn.push(a, b, c); kh.push(a, b, c); }
      }
      const gn = sub(base, kn, nV), gh = sub(base, kh, nV); gn.userData.k705 = gh.userData.k705 = i;
      B3.extN.push(gn); B3.extH.push(gh);
    }
    B3.ready = true;
  } catch (e) { B3.err = String(e && e.stack || e).slice(0, 300); console.warn('武将の3D（busho3d）を作れませんでした', e); }
  return B3.ready;
}

// ① 武将ごとの色の材質（絵・法線・ORM は kacchu4 の一枚を使い回す。描き方は一つ）
const MATS = new Map();
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const LW = new THREE.Vector3(0.2126, 0.7152, 0.0722);
export function b3Material(sp) {
  const key = sp.lac + '|' + sp.lace;
  let m = MATS.get(key);
  if (m) return m;
  m = K4.mat.clone();
  // ③ 夜でも縅の色と漆の照りが分かるように：金属は一割（絵の金属は漆まで金属と見ていて、色を沈めた）・漆は艶（粗さを下げる）・空の照り返しを強く
  m.metalness = 0.1; m.roughness = 0.6; m.envMapIntensity = 2.4;
  const lc = lin(sp.lace), ac = lin(sp.lac);
  const lL = Math.max(1e-4, LW.dot(new THREE.Vector3(lc.r, lc.g, lc.b))), aL = Math.max(1e-4, LW.dot(new THREE.Vector3(ac.r, ac.g, ac.b)));
  // 縅：絵の赤橙の糸（明るさの中央 0.13）を武将の縅の色へ（絵の糸の陰と筋は残す）。黒い縅の武将は糸を暗くしすぎない（糸目が読める下限）
  // 漆：絵の黒漆（明るさの中央 0.023）を武将の漆へ。黒漆の武将はほぼそのまま、朱漆（信玄の赤備え）は朱へ
  const U = { uB3Lace: { value: new THREE.Vector3(lc.r, lc.g, lc.b).multiplyScalar(Math.max(0.02, lL) / lL / 0.13) },
    uB3Lac: { value: new THREE.Vector3(ac.r, ac.g, ac.b).multiplyScalar(Math.max(0.012, aL) / aL / 0.023) },
    uB3LacOn: { value: aL > 0.03 || Math.max(ac.r, ac.g, ac.b) - Math.min(ac.r, ac.g, ac.b) > 0.04 ? 1 : 0.5 }   /* 色のある漆（朱は明るさが低くても色で見る）*/, uB3White: { value: lL > 0.25 ? 0 : 0.85 } };   // 白糸の武将は白のまま
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uB3Lace; uniform vec3 uB3Lac; uniform float uB3LacOn; uniform float uB3White; vec3 b3Col;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
        float sat = (mx - mn) / max(mx, 1e-3) * smoothstep(0.025, 0.09, mx), lum = dot(c, vec3(0.2126, 0.7152, 0.0722));   // 暗い所の色合いは当てにならない（黒漆の茶の揺れ）
        float red = step(c.g, c.r) * step(c.b * 0.9, c.g);
        float wl = smoothstep(0.32, 0.55, sat) * red * smoothstep(0.01, 0.03, mx);
        // 色のある漆（朱・金）の武将は、黒漆だけでなく小札の板（明るさ 0.25 まで・色の薄い所）も漆の色へ
        float wa = uB3LacOn > 0.9 ? (1.0 - smoothstep(0.22, 0.36, lum)) * (1.0 - smoothstep(0.45, 0.65, sat)) * (1.0 - wl) * 0.95
                                  : (1.0 - smoothstep(0.045, 0.09, lum)) * (1.0 - wl) * uB3LacOn;
        // 白い糸（手本の白糸の縅）も武将の縅へ（金具の銀は明るさ 0.6 より上で残す）
        float ww = (1.0 - smoothstep(0.12, 0.3, sat)) * smoothstep(0.12, 0.25, lum) * (1.0 - smoothstep(0.55, 0.75, lum)) * uB3White;
        c = mix(c, uB3Lace * max(lum * 0.3, 0.05), ww);
        c = mix(c, uB3Lace * max(lum, uB3LacOn > 0.9 ? 0.08 : 0.06), wl);
        c = mix(c, uB3LacOn > 0.9 ? uB3Lac * 0.034 * clamp(lum / 0.04, 0.9, 2.0) : uB3Lac * lum, wa);
        diffuseColor.rgb = c; b3Col = c * (1.0 - smoothstep(0.1, 0.3, dot(c, vec3(0.2126, 0.7152, 0.0722)))); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += b3Col * 0.3;   // ③ 夜の戦でも縅と漆の色が沈まない弱い照り（影の中でも色が読める）');
  };
  m.customProgramCacheKey = () => 'busho3d';
  MATS.set(key, m);
  return m;
}

// ④ 胴の正面の家紋（12/06 立ち上げ係「胴の正面に家紋を」・武者絵の手本）：胸の骨に硬く付けた一枚の板（三角 2）。絵は陣羽織の背の紋と同じ升（MONC）・金の色
const MONM = new Map();
function monMat(cell) {
  let m = MONM.get(cell);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: 0xc8a04a, metalness: 0.75, roughness: 0.35, alphaMap: MONC.tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= 1.0 - texture2D( alphaMap, vAlphaMapUv ).g;'); };
  m.customProgramCacheKey = () => 'b3mon';
  MONM.set(cell, m);
  return m;
}
export function b3Mon(h, sk, bind, mon) {
  if (!B3.chest || !mon || mon === 'none') return null;
  const cell = monCell(mon);
  if (cell < 0) return null;
  const { y, z, bone } = B3.chest, r = 0.075, cx = cell % 8, cy = Math.floor(cell / 8);
  const pos = [-r, y - r, z, r, y - r, z, r, y + r, z, -r, y + r, z];
  const uv = [[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([a, b]) => [(cx + 0.5 + a * 0.43) / 8, (cy + 0.5 + b * 0.43) / 8]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0], 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y, z), 0.2);
  const m = new THREE.SkinnedMesh(g, monMat(cell));
  m.name = 'k705b3mon'; m.bind(sk, bind); m.frustumCulled = false; m.userData.k697 = true; m.userData.k705 = true;
  h.model.add(m); h.parts.k705b3mon = m;
  return m;
}
// ① 前立（12/06 立ち上げ係「金の照りのある細い形を、鉢の上で顔に掛からない位置へ」）：立物の板（kbCrest の印）を全部まとめた箱の根元を軸に 1.35 倍し、
//   箱の高さの二割だけ上へ（大きくした板が眉庇から顔へ下りない）。材質は照りのある金（毛＝諏訪法性の白熊は今のまま）
const GOLD = new THREE.MeshStandardMaterial({ color: 0xe0b048, metalness: 0.85, roughness: 0.32, emissive: 0x6a4810, emissiveIntensity: 0.7, envMapIntensity: 2.2, side: THREE.DoubleSide });
const _bx = new THREE.Box3(), _b1 = new THREE.Box3(), _b2 = new THREE.Box3(), _v = new THREE.Vector3();
export function b3After(h) {
  const kb = h.parts.kabuto, nm = typeof h.u?.look?.face === 'string' ? h.u.look.face.slice(2) : '';
  const cs = kb ? kb.children.filter((c) => c.userData.kbCrest && !c.userData.kbFur && !c.userData.b3s && c.geometry) : [];
  if (cs.length) {
    // 12/06 四回目（立ち上げ係「前立が兜から浮いて平たい板が頭の上に載って見える」）：持ち上げを止めて根元（眉庇の上の受け）に付けたまま、
    //   幅を兜の幅の 1〜1.5 倍に収め、板の薄い向きだけ 2.5 倍の厚みにする
    _bx.makeEmpty();
    for (const c of cs) { const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); _bx.union(_b1.copy(g.boundingBox).applyMatrix4(c.matrix)); }
    _b2.makeEmpty();
    for (const c of kb.children) if (!c.userData.kbCrest && c.geometry && c.visible) { const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); _b2.union(_b1.copy(g.boundingBox).applyMatrix4(c.matrix)); }
    const sz = _bx.getSize(new THREE.Vector3()), kw = _b2.isEmpty() ? sz.x : _b2.max.x - _b2.min.x;
    const k = Math.max(Math.min(1.35, 1.5 * kw / Math.max(sz.x, 1e-4)), Math.min(1, kw / Math.max(sz.x, 1e-4)));
    const thin = sz.x <= sz.y && sz.x <= sz.z ? 0 : sz.y <= sz.z ? 1 : 2, S = [k, k, k]; S[thin] *= 2.5;
    _bx.getCenter(_v); _v.y = _bx.min.y;
    const M = new THREE.Matrix4().makeTranslation(_v.x, _v.y, _v.z).multiply(new THREE.Matrix4().makeScale(...S)).multiply(new THREE.Matrix4().makeTranslation(-_v.x, -_v.y, -_v.z));
    for (const c of cs) { c.matrix.premultiply(M); c.matrixWorldNeedsUpdate = true; c.userData.b3s = true; c.material = GOLD; }
  }
  // 12/06 六回目（立ち上げ係「コードでの描き足しはここで止める。顔・白毛は前の形に戻す」）：顔の升・白熊・頭巾・立ち姿の描き足しは外した
  //   前立は眉庇の上の受けに付けたまま。寄りの兜の細かい形への替え（humans_armor.js crestLod）で外れないよう、前立は画面の外の判定で消さない
  for (const c of cs) c.frustumCulled = false;
  // 12/06 立ち上げ係「顔が橙の人形」：武将の3D の顔（K705 の頭）は、前の作り（kacchu7 の武将の顔）より青みが抜けて橙に寄っていた（姉川の寄りの肌の中ほど 前 89,55,41 ／ 今 99,64,22）。
  //   顔の升の肌の掛け（k718 の uKSkin・名ごとの材質）だけを、前の作りの肌の色みへ寄せる（形・描き足しは増やさない）。?b3own=old で前
  const hm = h.parts.k705, U = hm?.material?.userData?.k718U;
  if (!B3OWN_OLD && U?.uKSkin && !SKIN_DONE.has(U)) { SKIN_DONE.add(U); U.uKSkin.value.multiply(new THREE.Vector3(0.78, 1.0, 1.5)); }
  //   篝火の照り（world_common.js fire-fill）は肌の掛けの後に橙を足す。顔の升（絵の (0,0)〜(0.5,0.5)）だけ、全部の照りの後で色みを四割抜く
  const fm = hm?.material;
  if (!B3OWN_OLD && fm && !FACE_DONE.has(fm) && fm.onBeforeCompile) {
    FACE_DONE.add(fm); const pre = fm.onBeforeCompile, key = fm.customProgramCacheKey;
    fm.onBeforeCompile = function (sh, r) { pre.call(this, sh, r); if (sh.fragmentShader.includes('vMapUv')) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', '  if (vMapUv.x < 0.5 && vMapUv.y < 0.5) { float l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(l) * vec3(1.12, 0.98, 0.86), 0.4); }\n#include <tonemapping_fragment>'); };
    fm.customProgramCacheKey = () => (key ? key.call(fm) : '') + '|b3kao'; fm.needsUpdate = true;
  }   // 姉川の明るい側でも橙に見えた→赤を下げ緑と青を上げて足軽の肌の色みへ
}
