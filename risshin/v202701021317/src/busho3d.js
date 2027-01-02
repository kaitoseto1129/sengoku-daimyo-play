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
import { c2Body } from './k1756c2.js';
import { k1886Jinbaori } from './k1886_jinbaori.js';
import { K4, loadK4 } from './kacchu4.js';
import { MONC, monCell, K697_B3OWN } from './k697_body.js';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, binaryBytes, compressedTex, astcCan, textureAtMost } from './bin_assets.js';
import { B3_TEX_VAR } from './b3_tex_same.js';
import { MEM_TIGHT } from './settings.js';
import { hideKinoshita } from './person_label.js';

export const B3_ON = typeof location !== 'undefined' && !/[?&]busho3d=0/.test(location.search);
export const B3 = { ready: false, lod: null, extH: null, extN: null, extJ: null, extE: null, extF: null, extT: null, extTJ: null, extTN: null, extNK: null, extTNK: null, err: null, n: 0, chest: null };

// 受け口（12/06 立ち上げ係：武将ごとの Rodin の具足は mini〔kaito のアカウントの鍵〕で作る）：武将の名 → 素材の名。
//   作り方は足軽・侍と同じ＝Rodin（その武将の現存の具足の CC0 写真）→ blender -b --python prototype/tools/kacchu4_build.py -- <Rodin の glb>
//   → node prototype/tools/kacchu4_pack.mjs で名を <素材の名> に替えて書く（src/bin/<名>.bin と src/bin/tex/<名>_{col,nrm,orm}.{jpg,astc}.bin。骨と立ち姿は K705 の体と同じ）。
//   表に一行足すだけで、その武将は自分の具足（色はその形の絵のまま・塗り替えない）を着る。読めない時は共通の kacchu4 を色で分けた今の姿。
// 12/06 立ち上げ係「Rodin の具足の時は、信長の前立の金の大きな U 板を細い鍬形に」：鍬形台から細い茎で立ち先が剣に開く鍬形（humans_armor.js kuwaH）
export const B3_CREST = { '織田信長': 'kuwaH' };
// Rodin の具足の色を、その人の色へ（立ち上げ係「三人とも同じ橙茶に見える。絵の色相と明るさを、表の縅と漆の色へ移すだけ」）。
//   色のある画素のうち暗い所＝漆、明るい所＝縅を、それぞれの色の色相へ（明るさは絵のまま・k は漆の明るさの掛け）。白と灰（白い糸・金具）はそのまま。?b3own=old で前
const OWN_COL = { '織田信長': { lac: 0x1a1a1c, lace: 0x2e4468, k: 0.55, kc: 0.42 }, '武田信玄': { lac: 0x9a2216, lace: 0xb0301e, k: 1.1, kc: 1 }, '上杉謙信': { lac: 0x1c2438, lace: 0x2a3c6c, k: 0.7, kc: 0.48 } }   // kc：縅の明るさの掛け（紺は色相だけ移すと明るい青に見えた）;
// K1911（12/31）：顔の色を四割灰色へ寄せていたので、源八（彩度 0.59）より白く平たく見えた（0.42〜0.44）。寄せをやめる。?k1911iro=0 で前
const K1911_IRO0 = typeof location !== 'undefined' && /[?&]k1911iro=0(&|$)/.test(location.search);
const SILVER = { '織田信長@南蛮': 1 }, SKIN_DONE = new WeakSet(), FACE_DONE = new WeakSet();
// v1（12/30・武将の顔が白塗りの面に見える・全戦共通）：K705 の顔の絵の肌は明るく橙で、名の無い侍には K744（k705_kao.js）が日焼けの掛けを入れたが、
//   名のある武将は別の道（k718）を通るので届かず、代わりに青を足し（×0.78,1.0,1.5）灰へ四割寄せて橙を隠していた＝白い面。橙は光でなく絵の色なので（夜の本能寺・雨の桶狭間でも同じ）、
//   数は一つ：並んで立つ兵の顔の色へ揃える掛け B3_HADA.d、灰へは寄せない（g=0）。暗くなる分は照り返し（B3_KAO_FILL）で返す。紙 docs/specs/k_busho_kaoiro_1230.md。?v1hada=0 で前
const V1HADA = typeof location === 'undefined' || !/[?&]v1hada=0(&|$)/.test(location.search);
export const B3_HADA = { d: { value: new THREE.Vector3(0.61, 0.75, 1.12) }, g: { value: 0 } };
// K1428：武将の顔の照り返しの強さ（日の光の何割が地面から顔へ返るか）。?b3kf=0 で前（足さない）・?b3kf=0.4 のように数でも試せる
export const B3_KAO_FILL = { value: (() => { const m = typeof location !== 'undefined' && /[?&]b3kf=([0-9.]+)/.exec(location.search); return m ? Math.min(1, +m[1] || 0) : V1HADA ? 0.55 : 0.45; })() };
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
const K1223S = typeof location === 'undefined' || !/[?&]k1223s=0/.test(location.search);   // 12/23 kaito が選んだ柴田の手本（docs/kaito_refs_all/shibata_katsuie_1223.jpg）：筒の脇立・金の前立・紺と白の胴（tools/k754_b3.py --k1223 --edge --pack23 の後 b3_decim.py）
const K1223E = typeof location === 'undefined' || !/[?&]k1223e=0/.test(location.search);   // 12/23 柴田の具足の縁の鋸の歯と尖った破片を Blender の中で消した形（tools/k754_b3.py --edge --packgeo の後 b3_decim.py・三角は前以下）
const K1219SB = typeof location === 'undefined' || !/[?&]k1219sb=0/.test(location.search);   // 12/19 柴田の胴と大袖の塗り直し（Blender の絵）
const B3YORU = B3SHIRO && (typeof location === 'undefined' || !/[?&]b3yoru=0/.test(location.search));   // K1206 夜：紺・紫・紅の縅を Blender で現存の色の幅で明るく塗った色の絵（b3_hito.py --shiro --yoru）。?b3yoru=0 で前
const B3HITO = typeof location === 'undefined' || !/[?&]b3hito=0/.test(location.search);
export const B3_HITO = { '徳川家康': 'b3_ieyasu', '羽柴秀吉': 'b3_hideyoshi', '豊臣秀吉': 'b3_hideyoshi', '前田利家': 'b3_toshiie', '伊達政宗': 'b3_masamune',
  '毛利元就': 'b3_motonari', '今川義元': 'b3_yoshimoto', '浅井長政': 'b3_nagamasa', '真田信繁': 'b3_nobushige', '真田幸村': 'b3_nobushige',
  // 12/10 kaito 12/09「コードで書いた甲冑は二度と見たくない」：関ヶ原の五人も kacchu4 の形を Blender で（b3_hito.py・兜と立物まで形の中）。手本 docs/status/k705/b3_hito_1210.md
  '福島正則': 'b3_masanori', '黒田長政': 'b3_nagamasa_k', '井伊直政': 'b3_naomasa', '島左近': 'b3_sakon', '島清興': 'b3_sakon', '石田三成': 'b3_mitsunari' };
// 12/17 関ヶ原の武将を手本の写真どおりに仕上げた版（b3_hito.py の _h）。重さの帳を通すまで ?b3seki=1 の陰
// 12/22 K1304 kaito「大谷とか前作ったやつ良かったじゃん」「本田も」「小早川も」：kaito の手本で作った関ヶ原の版を既定に。?b3seki=0 で前
const B3SEKI = typeof location === 'undefined' || !/[?&]b3seki=0/.test(location.search);
// 12/24 K1428 重さ：面頬の面を外した形の人（tools/b3_kao.py）に重ねる頭と首は、中と遠の段（携帯 8m・PC 15m より先）では兜と𩊱の外に見える所だけ（下の extNK・extTNK）。?b3kk=0 で前（どの段も頭と首の全部）
const B3KK = typeof location === 'undefined' || !/[?&]b3kk=0/.test(location.search);
const SEKI_H = { '福島正則': 'b3_masanori_h', '石田三成': 'b3_mitsunari_h', '島左近': 'b3_sakon_h', '島清興': 'b3_sakon_h', '本多忠勝': 'b3_tadakatsu_h', '大谷吉継': 'b3_yoshitsugu_h', '黒田長政': 'b3_nagamasa_h', '徳川家康': 'b3_ieyasu_h', '加藤嘉明': 'b3_yoshiaki_h', '小早川秀秋': 'b3_hideaki_h', '藤堂高虎': 'b3_takatora_h', '明石全登': 'b3_akashi_h', '細川忠興': 'b3_tadaoki_h', '宇喜多秀家': 'b3_hideie_h' };
export const B3_HAORI = new Set([]);   // 12/18 小早川の陣羽織は具足の形の中（b3_hito.py の jinbaori）へ移した   // 12/18 kaito の手本 k04/k05：具足の上に陣羽織を着る人
export const B3_TEKKO = new Set(['b3_hideie_h', 'b3_takatora_h', 'b3_akashi_h', 'b3_tadaoki_h', 'b3_hideaki_h', 'b3_ieyasu_h', 'b3_yoshiaki_h', 'b3_masanori_h', 'b3_mitsunari_h', 'b3_sakon_h', 'b3_tadakatsu_h', 'b3_yoshitsugu_h']);
export const B3_NOMON = new Set(B3SEKI ? Object.values(SEKI_H) : []);   // 手本の胸に紋が無い人
// 12/11 関ヶ原の残り（kaito 12/11「関ヶ原の武将たちの甲冑はできたのかな」）：同じ b3_hito.py で Blender の塗り。手本と出所 docs/status/k705/b3_hito_1211.md
//   形（.bin）は同じ立物の人の物を使い回し（B3_KATA）、絵（_s_col・_s_orm・_y_col）だけを人ごとに持つ。塗り直した絵だけなので ?b3shiro=0 では前の姿
// 12/15 kaito「時代によって甲冑変えないとね。秀吉の甲冑が時代によって変わったり、徳川家康もそうだし」：武将の具足を戦の年で替える（b3Key の ERA）。
//   家康：大高城の兵糧入れ・桶狭間の頃（1572 より前）は金陀美具足（久能山東照宮・重文）、それより後は歯朶具足。
//   秀吉：組頭の頃（1573 より前）は織田の部将の共通の姿、長浜城主から賤ヶ岳・小牧（1573〜1584）は馬藺の後立の具足、関白より後（1585〜）は銀伊予札白糸威胴丸具足と一の谷形の兜。
//   表と出所は docs/busho_nendai_1215.md。?b3era2=0 で前
const B3ERA2 = typeof location === 'undefined' || !/[?&]b3era2=0/.test(location.search);
// 12/20 kaito「買ったのに入っていない物、もっとないの？」：12/17 に買った Samurai Warriors（Fab）の体 C と兜 Lv2 で作った具足（B3_SW）を既定に。
//   今の版と並べて撮ると、SW は大袖・草摺・臑当・面頬・腰の刀まで本物の具足の比率で、赤備えも一色の朱に揃う（写真 reports/sw_1220）。携帯の増えは形 1.3MB と ASTC 0.6MB／人。?b3sw=0 で前
// 12/20 夜 kaito「本当の高さの甲冑はすごい変だったから、それは直してほしい。兜が変だった」「3D の見た目は変えたくない、甲冑の武将のね」：SW の体（兜 Lv2 に立物を写した形）は既定から外し、
//   Rodin・kacchu4 の今の見た目へ戻す。SW 版は ?b3sw=1 の陰（年代の具足は今の版の絵で出る・信長のうつけは SW の時だけ）
const B3SW = typeof location !== 'undefined' && /[?&]b3sw=1/.test(location.search);
const ERA = { '徳川家康': [[0, 1572, '@金陀美']], '羽柴秀吉': [[1585, 9999, '@天下']], '豊臣秀吉': [[1585, 9999, '@天下']], ...(B3SW ? { '織田信長': [[0, 1561, '@若']] } : {}) };   // 12/20 信長：うつけの頃（稲生・桶狭間）は軽い黒漆に紺糸（SW の体だけ）
export const B3_KATA = { b3_hideie: 'b3_yoshimoto', b3_hideaki: 'b3_yoshimoto', b3_yukinaga: 'b3_yoshimoto', b3_tadayoshi: 'b3_yoshimoto',
  b3_toyohisa: 'b3_motonari', b3_yasuharu: 'b3_motonari', b3_takatomo: 'b3_yoshimoto', b3_hirotaka: 'b3_yoshimoto', b3_tamehiro: 'b3_yoshimoto', b3_katsushige: 'b3_yoshimoto', b3_yorikatsu: 'b3_yoshimoto',
  b3_mitsuhide: 'b3_sakon', b3_nobutsuna: 'b3_yoshimoto', b3_toshimasu: 'b3_yoshimoto', b3_tsuneoki: 'b3_yoshimoto', b3_nagayoshi: 'b3_yoshimoto',
  b3_ieyasu_kinda: 'b3_yoshimoto', b3_hideyoshi_tenka: 'b3_nagamasa_k' };   // 12/15 年代の具足（docs/busho_nendai_1215.md）   // 12/14 光秀：伝光秀所用 紅糸縅本小札二枚胴具足（井伊美術館）の塗り・三鈷剣の前立は左近と同じ形
if (B3SHIRO && B3ERA2) Object.assign(B3_HITO, { '徳川家康@金陀美': 'b3_ieyasu_kinda', '松平元康': 'b3_ieyasu_kinda', '松平家康': 'b3_ieyasu_kinda', '羽柴秀吉@天下': 'b3_hideyoshi_tenka', '豊臣秀吉@天下': 'b3_hideyoshi_tenka', ...(B3SW ? { '織田信長@若': 'b3_nobunaga_utsuke' } : {}) });
if (B3SHIRO) Object.assign(B3_HITO, { '本多忠勝': 'b3_tadakatsu', '明智光秀': 'b3_mitsuhide', '黒田官兵衛': 'b3_kanbei', '黒田孝高': 'b3_kanbei', '黒田如水': 'b3_kanbei', '蒲生氏郷': 'b3_ujisato', '蒲生賦秀': 'b3_ujisato', '高山右近': 'b3_ukon', '高山重友': 'b3_ukon', '真田信綱': 'b3_nobutsuna', '前田利益': 'b3_toshimasu', '前田慶次': 'b3_toshimasu', '池田恒興': 'b3_tsuneoki', '森長可': 'b3_nagayoshi', '島津義弘': 'b3_yoshihiro', '宇喜多秀家': 'b3_hideie', '大谷吉継': 'b3_yoshitsugu', '小早川秀秋': 'b3_hideaki',
  '小西行長': 'b3_yukinaga', '藤堂高虎': 'b3_takatora', '細川忠興': 'b3_tadaoki', '加藤嘉明': 'b3_yoshiaki', '松平忠吉': 'b3_tadayoshi',
  // 12/11 二の手：関ヶ原の定義に出る残りの七人（同じ家・同じ時代の型で推した。docs/status/k705/b3_hito_1211.md）
  '島津豊久': 'b3_toyohisa', '脇坂安治': 'b3_yasuharu', '京極高知': 'b3_takatomo', '寺沢広高': 'b3_hirotaka', '平塚為広': 'b3_tamehiro', '戸田勝成': 'b3_katsushige', '平岡頼勝': 'b3_yorikatsu',
  // 12/12 kaito E3「宇喜多勢の武将も全員、関ヶ原の具足」：宇喜多の先手・明石全登は主家の秀家の塗り（同じ家・同じ年の当世具足で推した）
  '明石全登': 'b3_hideie' });
if (B3SEKI) Object.assign(B3_HITO, SEKI_H);
if (B3SEKI) for (const n of Object.keys(SEKI_H)) K697_B3OWN.add(n);
// 12/23 kaito が選んだ手本の写真（docs/kaito_refs_all/<名>_1223）に寄せた十人：関ヶ原の _h と同じ作り（tools/b3_hito.py の _h23・宇喜多の形の作りに人ごとの鉢・立物・塗り）。?b3k1223=0 で前
const B3K1223 = typeof location === 'undefined' || !/[?&]b3k1223=0/.test(location.search);
export const K1223_H = { '堀秀政': 'b3_hori_h', '真田信繁': 'b3_nobushige_h', '真田幸村': 'b3_nobushige_h', '馬場信春': 'b3_baba_h', '馬場信房': 'b3_baba_h', '明智光秀': 'b3_mitsuhide_h',
  '織田信忠': 'b3_nobutada_h', '小早川隆景': 'b3_takakage_h', '長宗我部信親': 'b3_nobuchika_h', '長宗我部元親': 'b3_motochika_h', '片倉景綱': 'b3_kagetsuna_h', '片倉小十郎': 'b3_kagetsuna_h', '池田恒興': 'b3_tsuneoki_h' };
// 12/24 kaito「腕が変だね」（docs/kaito_refs_all/shibata_arm_bug_1224.png）：柴田を関ヶ原の福島と同じ作り（破片を消し、段の板・籠手・手甲を Blender で掛け直す。tools/b3_hito.py の b3_shibata_h）へ。?k1224s=0 で前
const K1224S = typeof location === 'undefined' || !/[?&]k1224s=0/.test(location.search);
if (K1224S) K1223_H['柴田勝家'] = 'b3_shibata_h';
// K1625（12/27 クラウド F95）：磯野員昌は色の塗り替えの使い回し（b3_g33＋借りた鍬形の形）から、手本（docs/busho_armor_refs/磯野員昌.jpg＝金小札の具足・金の鍬形・黒漆の臑当）に Blender で寄せた自分の形と絵（tools/b3_hito.py の b3_isono_h）へ。?f95isono=1 で入・既定は切
if (typeof location !== 'undefined' && /[?&]f95isono=1(&|$)/.test(location.search)) K1223_H['磯野員昌'] = 'b3_isono_h';
// 12/23 kaito「秀吉は三つ」：〜1569 は名のある将の具足を着せない（足軽の藤吉郎）・1570〜1589 瓢箪の前立の具足・1590〜 馬藺の後立の具足（手本 toyotomi_hideyoshi_1570／1590_1223）
export const K1223_HIDE = { '羽柴秀吉@瓢箪': 'b3_hideyoshi70_h', '豊臣秀吉@瓢箪': 'b3_hideyoshi70_h', '木下藤吉郎@瓢箪': 'b3_hideyoshi70_h', '藤吉郎@瓢箪': 'b3_hideyoshi70_h', '木下秀吉@瓢箪': 'b3_hideyoshi70_h', '羽柴秀吉@馬藺': 'b3_hideyoshi90_h', '豊臣秀吉@馬藺': 'b3_hideyoshi90_h' };
if (B3K1223 && B3ERA2) { Object.assign(B3_HITO, K1223_HIDE); for (const k of Object.values(K1223_HIDE)) { B3_TEKKO.add(k); B3_NOMON.add(k); }
  ERA['羽柴秀吉'] = ERA['豊臣秀吉'] = [[1570, 1590, '@瓢箪'], [1590, 9999, '@馬藺']]; ERA['木下藤吉郎'] = ERA['藤吉郎'] = ERA['木下秀吉'] = [[1570, 9999, '@瓢箪']]; }
if (B3K1223 && K1224S) B3_ARMOR['柴田勝家'] = 'b3_shibata_h';
if (B3K1223) { Object.assign(B3_HITO, K1223_H); for (const n of Object.keys(K1223_H)) K697_B3OWN.add(n); for (const k of Object.values(K1223_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); } }
// 12/24 kaito 手本の一覧を見ての直し（docs/status/kacchu_tehon_naoshi_1224.md・作りは 12/23 と同じ tools/b3_hito.py の _h23）。?b3k1224=0 で前
//   森可成：茶の鉄の頭形の兜に鉄の黒い大きな三角の立物・黒漆の小札の胴・茶の地に黒の鶴丸の佩楯。
//   前波新八（朝倉・鼠の糸）・遠藤直経（浅井・茶の糸）・津田の名の将（織田・紺の糸）：普通の当世具足（黒漆の桶側胴・立物の無い頭形兜・素懸威）。形は一つ（b3_tosei_h）で、糸の色の絵だけ家ごと。
//   津田信澄（信長の甥・一門の将）と津田監物（根来の僧兵の長）は「織田家の中の位の侍」でないので前のまま（docs/status/k705/b3_hito_1224.md）
const B3K1224 = typeof location === 'undefined' || !/[?&]b3k1224=0/.test(location.search);
export const K1224_H = { '森可成': 'b3_yoshinari_h', '前波新八': 'b3_tosei_k_h', '遠藤直経': 'b3_tosei_c_h',
  ...Object.fromEntries(['津田藤三郎', '津田信春', '津田孫十郎', '津田大隅守', '津田市介', '津田又十郎', '津田半左衛門', '津田掃部', '津田長門守', '津田左馬丞', '津田秀政', '津田清幽'].map((n) => [n, 'b3_tosei_h'])) };
if (B3K1224) { Object.assign(B3_HITO, K1224_H); B3_KATA.b3_tosei_c_h = B3_KATA.b3_tosei_k_h = 'b3_tosei_h';
  for (const n of Object.keys(K1224_H)) K697_B3OWN.add(n); for (const k of Object.values(K1224_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); } }
// 12/24 夜 kaito「塗り替えの使い回し77人」に「誰」（K1443）：関ヶ原・天王寺・長篠の十人を、借りた形の塗り替え（b3_gNN ほか）から手本の現存品の具足へ（tools/b3_hito.py の _h23・手本と出所 docs/status/kacchu_hanzumi_1224.md）。?b3k1224k=0 で前
const B3K1224K = typeof location === 'undefined' || !/[?&]b3k1224k=0/.test(location.search);
export const K1224K_H = { '島津義弘': 'b3_yoshihiro_h', '島津義珍': 'b3_yoshihiro_h', '小西行長': 'b3_yukinaga_h', '吉川広家': 'b3_hiroie_h', '後藤又兵衛': 'b3_matabei_h', '長宗我部盛親': 'b3_morichika_h',
  '細川藤孝': 'b3_fujitaka_h', '鈴木孫一': 'b3_magoichi_h', '雑賀孫一': 'b3_magoichi_h', '真田信綱': 'b3_nobutsuna_h', '武田信豊': 'b3_nobutoyo_h', '奥平信昌': 'b3_nobumasa_h' };
if (B3K1224K) { Object.assign(B3_HITO, K1224K_H); for (const n of Object.keys(K1224K_H)) K697_B3OWN.add(n); for (const k of Object.values(K1224K_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); } }
// 12/14 kaito「本多忠勝とか、実際の甲冑があるじゃん」：忠勝は信繁の形を借りず、本人の形（b3_hito.py の kazuno_t：重文の写真どおり高い鹿角に三本の枝・肩から大数珠）。Rodin で直に作った形は縁が欠けて劣ったので使わない（docs/status/k705/b3_tadakatsu_1214.md）
// 12/16 kaito「黒田長政と福島、細川の甲冑みたい」：三人とも kacchu4 の同じ体の塗り替えで、脚・胴が同じ型だった→ 人ごとに体ごと別の具足（Rodin）。
//   MET の CC0 の具足（黒田 894743・福島 25586・細川 22082）の上半身に MET 25640 の立ち姿の脚をつなぎ、兜の立物（一の谷の板・大水牛の角・山鳥の尾）を描き足した一枚から Rodin が作り、
//   b3_armor_build.py で今の骨へ。兜と立物は形の中（B3_HELM）。手本と出所は docs/status/k705/b3_armor_1206.md。?b3r=0 で前（b3_hito の塗り替え）
export const B3_RODIN = { '黒田長政': 'b3_kuroda_r', '福島正則': 'b3_fukushima_r', '細川忠興': 'b3_hosokawa_r',
  '長宗我部盛親': 'b3_chosokabe_r' };   // 12/16 夕〜 kaito「戦に登場する武将全員3Dのモデル甲冑に」：関ヶ原の順に一人ずつ（一覧 docs/status/busho_armor_all_1216.md）
// 12/17 夜 型（tools/b3_kata_hyo.py の men）：kacchu4 の具足の面頬を付けた型の素材。K705 の顔は面頬を突き抜けて目と口が肌色に出た→ 顔と頭を重ねず手と足だけ（extF）
const B3_PBR = new Set([...Object.values(SEKI_H), 'b3_nagamasa_k', ...(B3K1223 ? [...Object.values(K1223_H), ...Object.values(K1223_HIDE)] : []), ...(B3K1224 ? Object.values(K1224_H) : [])]);
export const B3_MEN = new Set([...Object.values(SEKI_H), ...(B3K1223 ? [...Object.values(K1223_H), ...Object.values(K1223_HIDE)] : []), ...(B3K1224 ? Object.values(K1224_H) : []), 'b3_nagamasa_k', 'b3_masanori', 'b3_mitsunari', 'b3_sakon', 'b3_tadakatsu', 'b3_yoshitsugu']);   // 12/17 夜：前の作りの具足に元の kacchu4 の面頬を残した六人（K705 の顔を隠す）。井伊は前の版（素顔）
// 12/23 池田恒興（肖像画）：黒い籠手を形に持つ人（B3_TEKKO）のうち、面頬を着けず顔を出す人（b3_hito.py nomen）。自分の具足が読めたら K705 の頭と首を重ねる（B3.extTN・読めるまでは共通の具足の面頬のまま）
export const B3_KAO = new Set(B3K1223 ? ['b3_tsuneoki_h'] : []);
export const B3_MASK = new Set();   // 面頬まで形の中の人：K705 の顔と首を重ねない（陣羽織だけ。k705_bushou.js dressB3）
// 12/26 K1304 山内一豊（関ヶ原・小田原・河田）：高知城歴史博物館「枇杷耳形脇立 山内一豊所用」の金の枇杷の葉の脇立・黒漆の頭形兜・縹糸（b3_hito.py の mimi_h・docs/status/k705/b3_kazutoyo_1226.md）。?k1304y=0 で前（共通の具足にコードの兜）
const K1304Y = typeof location === 'undefined' || !/[?&]k1304y=0(&|$)/.test(location.search);
export const K1304Y_H = { '山内一豊': 'b3_kazutoyo_h' };
if (K1304Y) { Object.assign(B3_HITO, K1304Y_H); for (const n of Object.keys(K1304Y_H)) K697_B3OWN.add(n); for (const k of Object.values(K1304Y_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); B3_PBR.add(k); B3_MEN.add(k); } }
// 12/26 K1321 直江兼続（12/30 し：claude/blissful-rubin-jwjro3 の ✕ を今の main へ当て直し）：上杉神社稽照殿の金小札浅葱糸威二枚胴具足（銀の瑞雲に金の「愛」の前立・b3_hito.py の ai_h）。直江兼続の出る戦だけで形と絵を読む。顔を出す・照りは形の絵から。?k1321=0 で前（借りた形の塗り替え）
const K1321 = typeof location === 'undefined' || !/[?&]k1321=0(&|$)/.test(location.search);
export const K1321_H = { '直江兼続': 'b3_kanetsugu_h' };
if (K1321) { Object.assign(B3_HITO, K1321_H); for (const n of Object.keys(K1321_H)) K697_B3OWN.add(n); for (const k of Object.values(K1321_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); B3_PBR.add(k); B3_MEN.add(k); } }
// 12/28 K1304 関ヶ原の将で表に名の無かった六人（本人所用の現存品は 12/28 に探して見つからず＝docs/status/k705/b3_tosei6_1228.md）：共通の具足にコードの兜で立っていた→
//   同じ時代・同じ身分の「普通の当世具足」（b3_tosei_h＝黒漆の桶側胴・立物の無い頭形兜・素懸威。12/24 の形）を名で引く。糸は前の復元案（kacchu_data.js）に近い方＝紺か茶。形も絵も足さない。?k1304t=0 で前
const K1304T = typeof location === 'undefined' || !/[?&]k1304t=0(&|$)/.test(location.search);
export const K1304T_H = { '赤座直保': 'b3_tosei_h', '金森長近': 'b3_tosei_h', '筒井定次': 'b3_tosei_h', '竹中重門': 'b3_tosei_h', '蒲生郷舎': 'b3_tosei_c_h', '木下頼継': 'b3_tosei_c_h' };
if (K1304T && B3K1224) { Object.assign(B3_HITO, K1304T_H); for (const n of Object.keys(K1304T_H)) K697_B3OWN.add(n); }
// 12/30 クラウド v1（K1756-127）八尾・若江の内藤長秋と山口弘定：本人所用の現存品は見つからず（docs/generals_look_1108/尾藤知宣_増田盛次_山口弘定.md）、名の無い侍と同じ共通の具足で見分けられなかった→
//   上の六人と同じ「普通の当世具足」を名で引く。内藤は紺の糸・山口は前の色（朽葉）に近い茶の糸。形も絵も足さない。
//   顔の白さを B3_HADA で直したので既定で入り。?v1kata=0 で前
const V1KATA = typeof location === 'undefined' || !/[?&]v1kata=0(&|$)/.test(location.search);
export const V1_H = { '内藤長秋': 'b3_tosei_h', '山口弘定': 'b3_tosei_c_h' };
if (V1KATA && B3K1224) { Object.assign(B3_HITO, V1_H); for (const n of Object.keys(V1_H)) K697_B3OWN.add(n); }
// K1304-a（1/01 雲JP32）：関ヶ原の将の残り二人。手本は六人と同じ「同じ時代・同じ身分の当世具足」（紙 docs/specs/k1304a_futari_1230.md）。?k1304t2=0 で前
const K1304T2 = typeof location === 'undefined' || !/[?&]k1304t2=0(&|$)/.test(location.search);
export const K1304T2_H = { '田中吉政': 'b3_tosei_h', '可児才蔵': 'b3_tosei_c_h', '奥平貞治': 'b3_tosei_c_h' };   // 奥平貞治（RS0102-02）：同じ戦の木下頼継と同じ形＝読む物は増えない
if (K1304T && K1304T2 && B3K1224) { Object.assign(B3_HITO, K1304T2_H); for (const n of Object.keys(K1304T2_H)) K697_B3OWN.add(n); }
// K1756-80（1/02 kaito2 フル三）三木・大村の別所三太夫と別所甚太夫：本人所用の現存品は見つからず、借りた型（今川の形の塗り替え）が二人とも同じ黒で、並の騎馬の侍とも見分けにくかった→
//   上の人たちと同じ「同じ時代・同じ身分の普通の当世具足」を名で引く。三太夫は鼠の糸・甚太夫は茶の糸（推した。紙 docs/specs/k1756_80_miki_futari_0102.md）。形も絵も足さない。?k0102mk=0 で前
const K0102MK = typeof location === 'undefined' || !/[?&]k0102mk=0(&|$)/.test(location.search);
export const K0102MK_H = { '別所三太夫': 'b3_tosei_k_h', '別所甚太夫': 'b3_tosei_c_h' };
if (K0102MK && B3K1224) { Object.assign(B3_HITO, K0102MK_H); for (const n of Object.keys(K0102MK_H)) K697_B3OWN.add(n); }
// K1756-80b（1/02 kaito2 フル三）：甚太夫は筋兜の当世具足（黒の筋兜・立物なし・黒漆の桶側胴・白糸の素懸威。形は立物が無く顔の出る筋兜の b3_nobutsuna_h を使い回し、絵だけ Blender の b3_hito.py で塗った）。
//   三太夫は頭形兜（鼠の糸）のまま＝兜の鉢の形と糸の色で二人を見分ける。本人所用の現存品は見つからず推した（紙 docs/specs/k1756_80b_kabuto_0102.md）。?k0102kb=0 で前（二人とも頭形兜）
const K0102KB = typeof location === 'undefined' || !/[?&]k0102kb=0(&|$)/.test(location.search);
if (K0102MK && K0102KB && B3K1224 && B3K1224K) { B3_HITO['別所甚太夫'] = 'b3_bessho_j_h'; B3_KATA.b3_bessho_j_h = 'b3_nobutsuna_h'; B3_TEKKO.add('b3_bessho_j_h'); B3_NOMON.add('b3_bessho_j_h'); B3_KAO.add('b3_bessho_j_h'); }
// K1756-80b の続き（1/02 kaito2 フル七）：三太夫の頭形兜に金の鍬形（Blender の b3_hito.py の今ある作り kuwa_h で焼いた形 b3_bessho_san_h・糸は鼠のまま）＝遊びの距離（8m）でも立物の影で二人が分かれる。推した（同じ紙）。?k0102sn=0 で前（立物なし）
const K0102SN = typeof location === 'undefined' || !/[?&]k0102sn=0(&|$)/.test(location.search);
if (K0102MK && K0102KB && K0102SN && B3K1224 && B3K1224K) B3_HITO['別所三太夫'] = 'b3_bessho_san_h';
// 12/28 K1321 松平忠直（真田丸・天王寺岡山）：長曽祢利光作 緋威鉄五枚胴具足（井伊美術館寄託・大坂陣所用と伝える）＝黒い鉄の筋兜に黒の鹿角の脇立・黒い鉄の胴・緋の糸（b3_hito.py の sanada_h・docs/status/k705/b3_tadanao_1228.md）。?k1321t=0 で前（共通の具足にコードの鹿角の兜）
const K1321T = typeof location === 'undefined' || !/[?&]k1321t=0(&|$)/.test(location.search);
export const K1321T_H = { '松平忠直': 'b3_tadanao_h' };
if (K1321T) { Object.assign(B3_HITO, K1321T_H); for (const n of Object.keys(K1321T_H)) K697_B3OWN.add(n); for (const k of Object.values(K1321T_H)) { B3_TEKKO.add(k); B3_NOMON.add(k); B3_PBR.add(k); B3_MEN.add(k); } }
// 12/26 K076 大谷吉治（天王寺・岡山。吉継の子）：kaito 11/12「大谷吉治＝父 吉継の頭巾と具足」。3D の表に名が無く、共通の具足にコードの頭巾で立っていた→ 父の形（b3_yoshitsugu_h＝白い頭巾・黒漆黒糸の二枚胴）を名で引く。形も絵も足さない（重さ 0）。?k076y=0 で前。紙 docs/specs/k076_yoshiharu_1226.md
const K076Y = typeof location === 'undefined' || !/[?&]k076y=0(&|$)/.test(location.search);
if (K076Y && B3_HITO['大谷吉継']) { B3_HITO['大谷吉治'] = B3_HITO['大谷吉継']; K697_B3OWN.add('大谷吉治'); }
// 12/16 夜 kaito「全然ダメ」「井伊直政はめっちゃ良かった」：Rodin の体ごとの具足はやめ、井伊と同じ kacchu4 の塗り替え＋立物（b3_hito.py）へ戻す。?b3r=1 で Rodin の形を見る
// 12/26 K1527 kaito「ドライブから送られてきてると思う、それ用いて素材使って武将の部分は取り入れて」：Drive の四人の具足（同じ物が置き場にある）を ?try=1 で着せる。?k1527=0 で前（b3_hito の塗り替え）
const K1527 = typeof location !== 'undefined' && !/[?&]k1527=0(&|$)/.test(location.search) && /[?&](try|k1527|b3r)=1(&|$)/.test(location.search);
export const B3_K1527 = new Set(K1527 ? Object.values(B3_RODIN) : []);   // 兜を頭の大きさへ合わせ、面頬だけを外した形（tools/b3_r_naoshi.py・Blender）：K705 の頭と首を重ねて顔を出す（中と遠の段は見える所だけ＝extNK。k705_bushou.js dressB3）
if (K1527) for (const [nm, f] of Object.entries(B3_RODIN)) { B3_ARMOR[nm] = f; B3_HELM.add(nm); B3_NOMON.add(f); }   // 胸の紋の板は手本の写真に無いので足さない
if (B3HITO) for (const [nm, f] of Object.entries(B3_HITO)) if (!B3_ARMOR[nm]) { B3_ARMOR[nm] = f; B3_HELM.add(nm); }
// 12/16 夜（kaito「戦に登場する武将全員3Dのモデル甲冑に」・メイン「井伊と同じ作り方で手本に寄せて」）：残りの名のある武将 91 人。手本の写真 docs/busho_armor_refs/<名>.jpg から
//   鉢・板・威の色と立物を一行ずつ決め（tools/b3_gen_1216.py）、b3_hito.py --kata で色の絵（<鍵>_y_col）だけを人ごとに書く。形・凹凸・照りは同じ立物の人の物。?b3gen=0 で前（コードの具足）
const B3_GEN = {"長宗我部盛親":["b3_g01","b3_k_zunari"],"後藤又兵衛":["b3_g02","b3_yoshimoto"],"長寿院盛淳":["b3_g03","b3_k_nichirin_l"],"吉川広家":["b3_g04","b3_k_kuwa_l"],"池田輝政":["b3_g05","b3_k_momo"],"小川祐忠":["b3_g06","b3_k_kuwa_ken"],"浅野幸長":["b3_g07","b3_ujisato"],"朽木元綱":["b3_g08","b3_k_kuwa_ken"],"佐久間信盛":["b3_g09","b3_k_kuwa_ken"],"佐久間信栄":["b3_g10","b3_k_kuwa_l"],"伊賀伊賀守":["b3_g11","b3_k_kuwa_l"],"松永久秀":["b3_g12","b3_yoshimoto"],"丹羽長秀":["b3_g13","b3_ujisato"],"滝川一益":["b3_g14","b3_yoshimoto"],"細川藤孝":["b3_g15","b3_k_kuwa_l"],"荒木村重":["b3_g16","b3_nobushige"],"三好康長":["b3_g17","b3_yoshimoto"],"下間頼廉":["b3_g18","b3_yoshimoto"],"鈴木孫一":["b3_g19","b3_mitsunari"],"蜂屋頼隆":["b3_g20","b3_k_kuwa_l"],"安藤守就":["b3_g21","b3_yoshimoto"],"稲葉良通":["b3_g22","b3_takatora"],"雑賀孫一":["b3_g23","b3_yoshimoto"],"原田直政":["b3_g24","b3_mitsunari"],"塙直政":["b3_g25","b3_masamune"],"真柄十郎左衛門":["b3_g26","b3_masanori"],"木下藤吉郎":["b3_g27","b3_masanori"],"稲葉一鉄":["b3_g22","b3_takatora"],"榊原康政":["b3_g30","b3_sakon"],"酒井忠次":["b3_g31","b3_nobushige"],"石川数正":["b3_g32","b3_nobushige"],"磯野員昌":["b3_g33","b3_k_kuwa_l"],"遠藤直経":["b3_g34","b3_sakon"],"朝倉景健":["b3_g35","b3_yoshimoto"],"阿閉貞征":["b3_g36","b3_yoshiaki"],"真柄直隆":["b3_g37","b3_yoshimoto"],"坂井政尚":["b3_g38","b3_yoshimoto"],"浅井政澄":["b3_g39","b3_k_kuwa_l"],"氏家卜全":["b3_g40","b3_yoshimoto"],"前波新八":["b3_g41","b3_yoshimoto"],"新庄直頼":["b3_g42","b3_k_kuwa_l"],"真柄直澄":["b3_g43","b3_k_kuwa_l"],"森可成":["b3_g44","b3_naomasa"],"藤吉郎":["b3_g45","b3_k_kuwa_l"],"小山田昌行":["b3_g46","b3_yoshimoto"],"武田勝頼":["b3_g47","b3_k_kuwa_l"],"山県昌景":["b3_g48","b3_naomasa"],"武田信豊":["b3_g49","b3_naomasa"],"奥平信昌":["b3_g50","b3_takatora"],"中川金右衛門":["b3_g51","b3_yoshimoto"],"山田新右衛門":["b3_g52","b3_masamune"],"佐久間大学":["b3_g53","b3_k_kuwa_l"],"服部小平太":["b3_g54","b3_k_kuwa_l"],"木下雅楽助":["b3_g55","b3_k_kuwa_l"],"松井宗信":["b3_g56","b3_k_kuwa_l"],"毛利新介":["b3_g57","b3_masamune"],"井伊直盛":["b3_g58","b3_naomasa"],"由比正信":["b3_g59","b3_k_kuwa_l"],"松平元康":["b3_g60","b3_yoshimoto"],"千秋季忠":["b3_g61","b3_k_kuwa_l"],"佐々政次":["b3_g62","b3_sakon"],"岡部元信":["b3_g63","b3_masanori"],"簗田政綱":["b3_g64","b3_nagamasa_k"],"織田信忠":["b3_g65","b3_nagamasa_k"],"村井貞勝":["b3_g66","b3_yoshimoto"],"菅屋長頼":["b3_g67","b3_ujisato"],"福富秀勝":["b3_g68","b3_yoshiaki"],"斎藤利三":["b3_g69","b3_yoshiaki"],"明智秀満":["b3_g70","b3_takatora"],"溝尾茂朝":["b3_g71","b3_k_kuwa_l"],"斎藤利治":["b3_g72","b3_masanori"],"高橋虎松":["b3_g73","b3_masamune"],"菅屋角蔵":["b3_g74","b3_ujisato"],"矢代勝介":["b3_g75","b3_takatora"],"森蘭丸":["b3_g76","b3_yoshimoto"],"森坊丸":["b3_g77","b3_yoshimoto"],"森力丸":["b3_g78","b3_yoshimoto"],"森成利":["b3_g76","b3_yoshimoto"],"柴田源左衛門":["b3_g80","b3_yoshimoto"],"中川清秀":["b3_g81","b3_yoshimoto"],"羽柴秀長":["b3_g82","b3_yoshimoto"],"並河易家":["b3_g83","b3_k_kuwa_l"],"加藤光泰":["b3_g84","b3_yoshimoto"],"御牧兼顕":["b3_g85","b3_k_kuwa_l"],"松田政近":["b3_g86","b3_naomasa"],"津田信春":["b3_g87","b3_mitsunari"],"池田元助":["b3_g88","b3_masanori"],"伊勢貞興":["b3_g89","b3_yoshimoto"],"中村一氏":["b3_g90","b3_yoshimoto"],"織田信孝":["b3_g91","b3_mitsunari"],"堀秀政":["b3_g92","b3_masanori"]};
const GENK = new Set();
// 12/21 K1304 kaito「織田豊臣徳川の戦全てに出陣してる武将全員3dにしてね」：手本の写真に寄せた 91 人の塗りを既定に。?b3gen=0 で前（家の主の具足を借りる姿）
const B3GENON = typeof location === 'undefined' || !/[?&]b3gen=0/.test(location.search);
if (B3HITO && B3GENON) for (const [nm, [k, kt]] of Object.entries(B3_GEN)) if (!B3_ARMOR[nm]) { B3_ARMOR[nm] = k; B3_HELM.add(nm); B3_KATA[k] = kt; GENK.add(k); }
// 12/24 司令塔「半の武将を手本（docs/busho_armor_refs/<名>.jpg）に一人ずつ寄せる」：関ヶ原の二の手の六人は立物の無い・違う形を借りていた →
//   手本の立物を持つ今ある形へ借り先を替え（脇坂・戸田・島津豊久・京極＝金の大鍬形／寺沢＝水牛の脇立）、絵は Blender（b3_hito.py の K1224）で塗り直した。新しい .bin は足さない。?k1224s=0 で前の形
const K1224SD = typeof location === 'undefined' || !/[?&]k1224s=0(&|$)/.test(location.search);   // 12/25：main に同じ名の旗（柴田勝家）が入ったので、定数の名だけ替えた（?k1224s=0 は同じ）
// 12/24 kaito「1590 年までの前田利家はこれ（maeda_toshiie_armor_1585_1224）で、桶狭間の時は足軽」：年で着替える（家康と同じ形）。
//   〜1560＝足軽の身なり（@若・将の具足を着せない）／1561〜1589＝茶黒の鉄の胴に朱の文字の具足（形は立物の無い b3_yoshimoto を借り、絵は Blender の b3_hito.py）／1590〜＝金小札の具足（b3_toshiie）。?k1224t=0 で前（〜1581 は @若）
const K1224T = B3HITO && (typeof location === 'undefined' || !/[?&]k1224t=0(&|$)/.test(location.search));
if (K1224T) { B3_ARMOR['前田利家@鉄'] = B3_HITO['前田利家@鉄'] = 'b3_toshiie_tetsu'; B3_HELM.add('前田利家@鉄'); B3_KATA.b3_toshiie_tetsu = 'b3_yoshimoto'; ERA['前田利家'] = [[1561, 1590, '@鉄']]; }
// 1/02 K1996（?k1996t=1・既定は切）：上の利家は形が借り物で、鉢の前に鉤が立ち、獅子の前立も鉢の朱の筋も胴の文字も無かった→ 手本の写真へ Blender で寄せた形と色の絵（tools/k1996_toshiie.py）。凹凸と粗さの絵は前の物を読む（TEX_KARI）
const K1996T = K1224T && typeof location !== 'undefined' && /[?&]k1996t=1(&|$)/.test(location.search);
const TEX_KARI = { b3_toshiie_t_nrm: 'b3_yoshimoto_nrm', b3_toshiie_t_s_orm: 'b3_toshiie_tetsu_s_orm' };
if (K1996T) B3_ARMOR['前田利家@鉄'] = B3_HITO['前田利家@鉄'] = 'b3_toshiie_t';
if (K1224SD && B3_KATA.b3_g31) B3_KATA.b3_g31 = 'b3_sakon';
if (K1224SD && B3_KATA.b3_g58) B3_KATA.b3_g58 = 'b3_mitsunari';   // 12/24 kaito の手本（ii_naomori_armor_1224）：天衝でなく金の丸い前立 → 日輪の前立の形へ
if (K1224SD && B3_KATA.b3_g63) B3_KATA.b3_g63 = 'b3_k_kuwa_l';   // 12/24 kaito の手本（okabe_motonobu_ref_imagawa_ukiyoe_1224）：頭より大きい水牛の脇立でなく金の鍬形（義元の龍の前立は付けず一段質素）。三角は +1495（井伊直盛の替えで桶狭間は差し引き約 +500）
if (K1224SD && B3_KATA.b3_g32) B3_KATA.b3_g32 = 'b3_k_kuwa_l';   // 12/24 kaito の手本（ishikawa_kazumasa_armor_1224）：鹿角でなく金の鍬形 → 鍬形の形へ（三角は減る）   // 12/24 kaito の手本（sakai_tadatsugu_armor_1224）：鹿角でなく高い黒の剣形の前立 → 剣の立物の形へ（三角は減る）
if (K1224SD) Object.assign(B3_KATA, { b3_yasuharu: 'b3_k_kuwa_l', b3_katsushige: 'b3_k_kuwa_l', b3_toyohisa: 'b3_k_kuwa_l', b3_takatomo: 'b3_k_kuwa_l', b3_hirotaka: 'b3_masanori' });   // 平岡は形を替えない（頭形は三角が増える）。六人の合計の三角は前より 396 少ない（LOD0）
// 12/23 kaito が選んだ手本（docs/kaito_refs_all/<名>_1223.jpg・index.md の同じ名の行）：織田・武田の七人と信長の二領を、関ヶ原の _h と同じ作り（kacchu4 の形を Blender の b3_hito.py で・立物と鉢は形の中）で。
//   信長は戦の年で着替える：1575 までは黒漆の具足（白黒の縞の立物と白い毛）、1576（安土の頃）からは銀の南蛮胴（b3Key）。?k1223=0 で前
const K1223 = B3HITO && (typeof location === 'undefined' || !/[?&]k1223=0/.test(location.search));
// 12/24：関ヶ原の家康の胸の葵紋は既定は切（?k1223aoi=1 で入り）。重さの関所（mini・旧と交互）で関ヶ原の一コマ95% が三度続けて +13〜16%（3回・5回・9回の真ん中）で落ちた。
//   この束が関ヶ原で触れるのは家康の胸の紋の板だけなので、原因が分かるまで main の関ヶ原は前のまま（紋なし）にする
const K1223AOI = typeof location !== 'undefined' && /[?&]k1223aoi=1(&|$)/.test(location.search);
const K1223_N = { '織田信長': 'b3_nobunaga_h', '織田信長@南蛮': 'b3_nobunaga_nanban_h', '丹羽長秀': 'b3_niwa_h', '滝川一益': 'b3_takigawa_h', '佐久間信盛': 'b3_sakuma_h',
  '武田信玄': 'b3_shingen_h', '武田勝頼': 'b3_katsuyori_h', '山県昌景': 'b3_yamagata_h', '今川義元': 'b3_yoshimoto_h',   // 12/24 kaito の手本の直し（docs/status/kacchu_tehon_naoshi_1224.md）：今川＝朱の威・金の大鍬形と龍、山県＝U の字の金の大鍬形・赤と白の段の胴
  '徳川家康@金陀美': 'b3_ieyasu_kinda_h', '松平元康': 'b3_ieyasu_kinda_h', '松平家康': 'b3_ieyasu_kinda_h', '徳川家康@天正': 'b3_ieyasu81_h' };   // 家康：1580 までは金陀美具足（tokugawa_ieyasu_1580_1223）・1600 からは歯朶具足（SEKI_H の b3_ieyasu_h に胸の三つ葉葵）
if (K1223) {
  for (const [nm, f] of Object.entries(K1223_N)) { B3_ARMOR[nm] = B3_HITO[nm] = f; B3_HELM.add(nm); K697_B3OWN.add(nm); B3_PBR.add(f); if (f !== 'b3_sakuma_h' && f !== 'b3_yamagata_h') { B3_MEN.add(f); B3_TEKKO.add(f); } else B3_MASK.add(nm);   /* 佐久間・山県は手本どおり面頬なしの素顔 */ B3_NOMON.add(f); }
  delete OWN_COL['織田信長']; delete OWN_COL['武田信玄']; delete SILVER['織田信長@南蛮'];
  ERA['徳川家康'][0][1] = 1581; ERA['徳川家康'].push([1581, 1600, '@天正']);   /* 12/23 kaito「1580から関ヶ原以前」（小牧・小田原）：黒の頭形に金の丸い葵の前立・黒の陣羽織に銀の襟・紺糸の胴（tokugawa_ieyasu_1581_1223.jpg） */ if (K1223AOI) B3_NOMON.delete('b3_ieyasu_h');   // 12/23 kaito「1580年まで」は金陀美・「関ヶ原以降」の手本は胸に金の三つ葉葵   // 手本の色で塗った絵：Rodin の絵の塗り替えと銀の上書きはしない
  B3_KAO.add('b3_ieyasu81_h');   // 12/24 K1437：この形は顔の手当て済み（tools/b3_kao.py＝面頬の面を外し兜を眉の高さへ・asset.extras.kao）。池田恒興と同じく、自分の具足が読めたら K705 の頭と首を重ねて顔を出す（extTN）。K1428 の顔の枝が入る前でも後でも同じに見える
  for (const k of ['b3_nobunaga_h', 'b3_nobunaga_nanban_h', 'b3_niwa_h', 'b3_takigawa_h', 'b3_shingen_h', 'b3_katsuyori_h', 'b3_ieyasu_kinda_h', 'b3_nobutada_h']) B3_KAO.add(k);   // 12/25 K1418・K1437（手本どおりに・形の切れ端の根を直して焼き直した八領）：どれも顔の手当て済み（asset.extras.kao）。上の家康 1581 と同じく K705 の頭と首を重ねて顔を出す（佐久間・山県は素顔の表 B3_MASK のまま。今川義元は kaito 12/24 の言葉「黒い面頬」のとおり面頬を残す＝入れない。歯朶の家康も面頬のまま）
}
// 12/26 K1318（kaito 12/22「被り物がおかしい、修正して」＝登用の上杉謙信）：謙信だけコードの兜（鉢が顔へ沈む・錣が黒い頭巾・34cm の金の塊の前立）が残っていた→ Blender で寄せた形（b3_hito.py の izuna_h：
//   黒漆の筋兜に金の飯綱権現の前立・兜の下に白い行人包・紺糸の威）。兜と立物は形の中（B3_HELM）・顔は K705 の頭を重ねて出す（B3_KAO）。?k1318=0 で前
const K1318 = typeof location === 'undefined' || !/[?&]k1318=0(&|$)/.test(location.search);
export const K1318_H = { '上杉謙信': 'b3_kenshin_h' };
if (K1318) { for (const [nm, f] of Object.entries(K1318_H)) { B3_ARMOR[nm] = B3_HITO[nm] = f; B3_HELM.add(nm); K697_B3OWN.add(nm); B3_PBR.add(f); B3_TEKKO.add(f); B3_NOMON.add(f); B3_KAO.add(f); } delete OWN_COL['上杉謙信']; }
if (B3K1224K) for (const k of ['b3_nobutsuna_h', 'b3_nobutoyo_h']) B3_KAO.add(k);   // 12/26 K1605：12/24 夜の十領（K1224K_H）のうち面頬の無い二人（真田信綱・武田信豊）は、顔の手当て（tools/b3_kao.py＝面頬の面を外す・asset.extras.kao）は済んでいるのに顔を出す表に名が無く、K705 の頭を重ねないので兜の中が空だった（戦の中の正面の写真：眉庇の下に錣の裏が見える）。上の八領と同じく頭と首を重ねて顔を出す（残りの八人は面頬を残す形＝B3_OOI。?b3k1224k=0 で前の形）
// K1440：関ヶ原の五人は手本の立物を持つ今ある形へ借り先を替える（絵と組なので同じ旗。?try=1 で入・?k1440=0 で前）
if (typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1440') : true)) Object.assign(B3_KATA, { b3_yasuharu: 'b3_k_kuwa_l', b3_katsushige: 'b3_k_kuwa_l', b3_toyohisa: 'b3_k_kuwa_l', b3_takatomo: 'b3_k_kuwa_l', b3_hirotaka: 'b3_masanori' });
// K1711（あいみ 12/27「羽柴秀吉の顔をリアルに・甲冑も服装も細かいところ全部」）：会話の場面（戦の年が無い時）の秀吉は、名の塗り替えの b3_hideyoshi（紫と黒の光沢・破れて重なった面）に兵と同じ顔を重ねていた。
//   Blender で直した形（tools/k1711_hideyoshi.py：赤糸威の大袖・茶糸の胴・青い錦の籠手と佩楯・五七の桐・馬藺の後立・彫り直した顔と髭）へ。顔も形の中なので K705 の頭は重ねない（B3_MEN＋B3_OOI）。
//   戦の中の年で着替える二領（@瓢箪・@馬藺）・家の型を借りる人・豊臣の他の人の b3_hideyoshi は触らない。?k1711=0 で前
export const K1711 = B3HITO && B3ERA2 && B3K1223 && (typeof location === 'undefined' || !/[?&]k1711=0(&|$)/.test(location.search));
if (K1711) { const f = 'b3_hideyoshi81_k'; for (const nm of ['羽柴秀吉', '豊臣秀吉']) { B3_ARMOR[nm] = f; B3_HELM.add(nm); K697_B3OWN.add(nm); delete OWN_COL[nm]; delete SILVER[nm]; } B3_PBR.add(f); B3_MEN.add(f); B3_NOMON.add(f); }
for (const [k, kt] of Object.entries(B3_KATA)) if (B3_MEN.has(kt)) B3_MEN.add(k);   // 面頬のある形を借りる人も K705 の顔を隠す
// 12/24 K1428 kaito「武将たちの顔が真っ暗なのが良くない」：量ると、面頬の形（B3_MEN）は顔の前が黒い板（面頬の面＋穴を埋めた黒い升）で、体の頭を描いていないので灯りを足しても黒いままだった。
//   形の方を Blender で直した（tools/b3_kao.py：面頬の面を外し、眉庇の縁が眉の高さへ来るまで兜を上げる。全部の形に一度に）。その形が読めたら、井伊直政（kaito 12/16「めっちゃ良かった」＝素顔）と同じく K705 の頭と首を重ねる。
//   顔を覆うのが手本の人（大谷吉継の白い頭巾）だけは前のまま（形も触っていない）。読めるまでは共通の具足の面頬のまま
const B3_OOI = new Set(['b3_hideyoshi81_k', 'b3_yoshitsugu_h', 'b3_yoshitsugu', 'b3_yoshimoto_h', 'b3_ieyasu_h', 'b3_yoshihiro_h', 'b3_yukinaga_h', 'b3_matabei_h', 'b3_nobumasa_h', 'b3_hiroie_h', 'b3_morichika_h', 'b3_magoichi_h', 'b3_fujitaka_h']);   // 顔を覆うのが手本の人＝面頬を残し、体の頭と首を重ねない。12/25：今川義元（kaito 12/24 の手本の言葉「黒い面頬」）と家康の歯朶具足（kaito の手本の写真＝白い髭の黒い面頬。kacchu-b が K1418・K1437 で焼き直した形）を足す。手本どおりに面頬を残す人が増えたらここに足す（tools/b3_kao_guard.mjs がこの表を読む）・tools/b3_kao.py の KEEP にも
export const b3Kao = (key) => B3_KAO.has(key) || (B3_MEN.has(key) && !B3_OOI.has(B3_KATA[key] || key));
// 12/17 メイン「SW 版のほうが体が人らしいので全武将を移す。既定は今の版のまま ?b3sw=1 の下で」：買った Samurai Warriors（Fab Standard）の体 C と兜 Lv2 を今の骨へ（tools/sw_build.py）、
//   人ごとの立物と色（tools/sw_people.py）。鍵（b3_<人>）→ 形（b3_sw_<型>[_m 面頬][_d 漆の立物]）。絵は b3_sw_<人>_col と全員で一つの b3_sw_nrm・b3_sw_orm
export const B3_SW = {"b3_ieyasu":"b3_sw_ieyasu_m","b3_hideyoshi":"b3_sw_hideyoshi_m","b3_toshiie":"b3_sw_toshiie_m","b3_masamune":"b3_sw_masamune_m","b3_motonari":"b3_sw_motonari_m","b3_yoshimoto":"b3_sw_yoshimoto_m","b3_nagamasa":"b3_sw_nagamasa_m","b3_nobushige":"b3_sw_nobushige_m_d","b3_masanori":"b3_sw_masanori_m","b3_nagamasa_k":"b3_sw_nagamasa_k_m_d","b3_naomasa":"b3_sw_naomasa_m","b3_sakon":"b3_sw_sakon_m","b3_mitsunari":"b3_sw_mitsunari_m","b3_mitsuhide":"b3_sw_sakon_m","b3_kanbei":"b3_sw_kanbei_m_d","b3_ujisato":"b3_sw_ujisato_m","b3_ukon":"b3_sw_ukon_m","b3_nobutsuna":"b3_sw_yoshimoto_m","b3_toshimasu":"b3_sw_yoshimoto_m","b3_tsuneoki":"b3_sw_yoshimoto_m","b3_nagayoshi":"b3_sw_yoshimoto_m","b3_tadakatsu":"b3_sw_tadakatsu_m_d","b3_yoshihiro":"b3_sw_yoshihiro_m","b3_hideie":"b3_sw_yoshimoto_m","b3_yoshitsugu":"b3_sw_yoshitsugu_d","b3_hideaki":"b3_sw_yoshimoto_m","b3_yukinaga":"b3_sw_yoshimoto_m","b3_takatora":"b3_sw_takatora_m_d","b3_tadaoki":"b3_sw_tadaoki_m_d","b3_yoshiaki":"b3_sw_yoshiaki_m","b3_tadayoshi":"b3_sw_yoshimoto_m","b3_toyohisa":"b3_sw_motonari_m","b3_yasuharu":"b3_sw_motonari_m","b3_takatomo":"b3_sw_yoshimoto_m","b3_hirotaka":"b3_sw_yoshimoto_m","b3_tamehiro":"b3_sw_yoshimoto_m","b3_katsushige":"b3_sw_yoshimoto_m","b3_yorikatsu":"b3_sw_yoshimoto_m","b3_g01":"b3_sw_k_zunari_m_d","b3_g02":"b3_sw_yoshimoto_m","b3_g03":"b3_sw_k_nichirin_l_m","b3_g04":"b3_sw_k_kuwa_l_m","b3_g05":"b3_sw_k_momo_m_d","b3_g06":"b3_sw_k_kuwa_ken_m","b3_g07":"b3_sw_ujisato_m_d","b3_g08":"b3_sw_k_kuwa_ken_m","b3_g09":"b3_sw_k_kuwa_ken_m","b3_g10":"b3_sw_k_kuwa_l_m","b3_g11":"b3_sw_k_kuwa_l_m","b3_g12":"b3_sw_yoshimoto","b3_g13":"b3_sw_ujisato_m_d","b3_g14":"b3_sw_yoshimoto_m","b3_g15":"b3_sw_k_kuwa_l_m","b3_g16":"b3_sw_nobushige_m","b3_g17":"b3_sw_yoshimoto_m","b3_g18":"b3_sw_yoshimoto_m","b3_g19":"b3_sw_mitsunari","b3_g20":"b3_sw_k_kuwa_l_m","b3_g21":"b3_sw_yoshimoto_m","b3_g22":"b3_sw_takatora_m_d","b3_g23":"b3_sw_yoshimoto_m","b3_g24":"b3_sw_mitsunari_m","b3_g25":"b3_sw_masamune_m","b3_g26":"b3_sw_masanori_m","b3_g27":"b3_sw_masanori_m_d","b3_g30":"b3_sw_sakon_m","b3_g31":"b3_sw_nobushige_m","b3_g32":"b3_sw_nobushige_m","b3_g33":"b3_sw_k_kuwa_l_m","b3_g34":"b3_sw_sakon_m","b3_g35":"b3_sw_yoshimoto_m","b3_g36":"b3_sw_yoshiaki_m","b3_g37":"b3_sw_yoshimoto","b3_g38":"b3_sw_yoshimoto_m","b3_g39":"b3_sw_k_kuwa_l_m","b3_g40":"b3_sw_yoshimoto_m","b3_g41":"b3_sw_yoshimoto","b3_g42":"b3_sw_k_kuwa_l_m","b3_g43":"b3_sw_k_kuwa_l_m","b3_g44":"b3_sw_naomasa_m","b3_g45":"b3_sw_k_kuwa_l_m","b3_g46":"b3_sw_yoshimoto_m","b3_g47":"b3_sw_k_kuwa_l_m","b3_g48":"b3_sw_naomasa_m","b3_g49":"b3_sw_naomasa_m","b3_g50":"b3_sw_takatora_m_d","b3_g51":"b3_sw_yoshimoto_m","b3_g52":"b3_sw_masamune_m","b3_g53":"b3_sw_k_kuwa_l_m","b3_g54":"b3_sw_k_kuwa_l_m","b3_g55":"b3_sw_k_kuwa_l_m_d","b3_g56":"b3_sw_k_kuwa_l_m","b3_g57":"b3_sw_masamune_m_d","b3_g58":"b3_sw_naomasa_m","b3_g59":"b3_sw_k_kuwa_l_m","b3_g60":"b3_sw_yoshimoto_m","b3_g61":"b3_sw_k_kuwa_l_m","b3_g62":"b3_sw_sakon_m_d","b3_g63":"b3_sw_masanori_m","b3_g64":"b3_sw_nagamasa_k_m_d","b3_g65":"b3_sw_nagamasa_k_m","b3_g66":"b3_sw_yoshimoto_m","b3_g67":"b3_sw_ujisato_m_d","b3_g68":"b3_sw_yoshiaki_m_d","b3_g69":"b3_sw_yoshiaki_m_d","b3_g70":"b3_sw_takatora_m_d","b3_g71":"b3_sw_k_kuwa_l_m","b3_g72":"b3_sw_masanori_m_d","b3_g73":"b3_sw_masamune_m","b3_g74":"b3_sw_ujisato_m_d","b3_g75":"b3_sw_takatora_m_d","b3_g76":"b3_sw_yoshimoto","b3_g77":"b3_sw_yoshimoto","b3_g78":"b3_sw_yoshimoto","b3_g80":"b3_sw_yoshimoto","b3_g81":"b3_sw_yoshimoto_m","b3_g82":"b3_sw_yoshimoto","b3_g83":"b3_sw_k_kuwa_l_m","b3_g84":"b3_sw_yoshimoto","b3_g85":"b3_sw_k_kuwa_l_m_d","b3_g86":"b3_sw_naomasa","b3_g87":"b3_sw_mitsunari_m","b3_g88":"b3_sw_masanori_m_d","b3_g89":"b3_sw_yoshimoto_m","b3_g90":"b3_sw_yoshimoto","b3_g91":"b3_sw_mitsunari_m","b3_g92":"b3_sw_masanori_m_d"};
const SWK = new Set();
// 12/17 夜 kaito「今と新しいのの間くらいがいい。今のやつの方が見た目はいい（和の甲冑らしい）。体の方が少し崩れてる」：?b3mix=1 で、表（絵・小札・威）は今の kacchu4 のまま、
//   体の比率だけ SW の体 C へ寄せた形（tools/mix_build.py：肩と胸を上へ・草摺の張りを半分に長さ 1.25 倍・草摺の重みを腿へ分ける）を読む。絵は今のまま使い回す
const B3MIX = typeof location !== 'undefined' && /[?&]b3mix=1/.test(location.search);   // 12/17 夜 kaito「前の関ヶ原に出てた井伊直政めっちゃ良かった」：既定を前の体（kacchu4）へ戻す。間の版は ?b3mix=1
const MXK = new Set(["b3_hideyoshi", "b3_ieyasu", "b3_k_kuwa_ken", "b3_k_kuwa_l", "b3_k_momo", "b3_k_nichirin_l", "b3_k_zunari", "b3_kanbei", "b3_kenshin", "b3_masamune", "b3_masanori", "b3_mitsunari", "b3_motonari", "b3_nagamasa", "b3_nagamasa_k", "b3_naomasa", "b3_nobunaga", "b3_nobunaga_nanban", "b3_nobushige", "b3_sakon", "b3_shibata", "b3_shingen", "b3_tadakatsu", "b3_tadaoki", "b3_takatora", "b3_toshiie", "b3_ujisato", "b3_ukon", "b3_yoshiaki", "b3_yoshihiro", "b3_yoshimoto", "b3_yoshitsugu"]);
Object.assign(B3_SW, { b3_ieyasu_kinda: 'b3_sw_yoshimoto', b3_hideyoshi_tenka: 'b3_sw_nagamasa_k', b3_nobunaga_utsuke: 'b3_sw_yoshimoto' });   // 12/20 年代の具足（tools/sw_people.py）
if (B3SW) for (const [nm, k] of Object.entries(B3_ARMOR)) if (B3_SW[k]) { const n = 'b3_sw_' + k.slice(3); B3_ARMOR[nm] = n; B3_KATA[n] = B3_SW[k]; SWK.add(n); B3_HELM.add(nm); }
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
// K1926（12/31）：借りる型を「その戦で入った隊の家」で決めていたので、同じ人が戦ごとに（三方ヶ原では同じ戦の中でも）別の具足になっていた 15 人。人ごとに一つに決める。?k1926=0 で前
const IE_HITO = typeof location !== 'undefined' && /[?&]k1926(ie)?=0(&|$)/.test(location.search) ? {} : { '鳥居元忠': 'b3_ieyasu', '大久保忠世': 'b3_ieyasu', '松平家忠': 'b3_ieyasu', '浅野長晟': 'b3_ieyasu', '佐脇藤八': 'b3_hideyoshi', '長谷川橋介': 'b3_hideyoshi', '蜂須賀正勝': 'b3_hideyoshi', '三好信吉': 'b3_hideyoshi',
  '別所長治': IE_ETC, '別所吉親': IE_ETC, '片桐且元': IE_ETC, '仙石秀久': IE_ETC, '渡辺勘兵衛': IE_ETC, '佐竹義宣': IE_ETC, '一柳直盛': IE_ETC };
// その人が借りる素材の名（表にある人・年で具足を外した人〔秀吉の若い頃＝共通の姿〕は null）
export function b3IeKata(nm, u) {
  if (!B3IE || !nm || nm.includes('@') || B3_ARMOR[nm] || B3_YOUNG[nm]) return null;
  return IE_HITO[nm] || IE_KATA[u?.group?.faction] || IE_ETC;
}
// 借りる人の色：絵の暗い所＝漆・明るい所＝縅を、その人の色の色相へ（OWN_COL と同じ。暗い漆・暗い縅は明るさの掛けを下げる＝黒が灰に浮かない）
const LUM = (h) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
export function b3IeCol(lac, lace) { const a = LUM(lac), b = LUM(lace); return { lac, lace, k: a < 0.02 ? 0.55 : a < 0.08 ? 0.8 : 1.05, kc: b < 0.03 ? 0.45 : b < 0.12 ? 0.75 : 1 }; }
B3.own = new Map();   // 武将の名 → { lod, mat }
// 12/15 1.12 の記憶の関所（桶狭間 1610MB）：携帯（MEM_TIGHT）は、1024 角に縮めて先に ASTC にした絵（<名>_p.astc.bin・tools/b3_astc.py）を読む。
//   前は jpg を解いた生の絵（ImageBitmap・一枚 4MB）が WebContent と GPU に残っていた。無い名・ASTC の読めない機械は今まで通り。?b3p=0 で前
const B3P = typeof location === 'undefined' || !/[?&]b3p=0/.test(location.search);
// 12/19 F24（K564 GPU 側・?f24gpu=1 の時だけ・既定は切）：具足の絵には名前違いで中身が一バイトまで同じファイルが 66 組ある（法線の絵 23 人で一つ・粗さの絵 8 人で一つ ほか。
//   表は tools/b3_tex_same.mjs が作る b3_tex_same.js＝形式ごとの中身の印。実際に読む形式で照らす）。前は人ごとに別の絵として読み、GPU へも別々に送っていた（関ヶ原 120 秒で同じ中身の別の絵 9 枚・一枚 5.3MB）。
//   同じ中身・同じ色の扱い（srgb）・同じ縮め（small）の絵は、一つの絵を共有する（中身も見方も同じなので画素は同じ）
// 12/28 F24（1.14 の束ね・docs/specs/teishutsu_114_1228.md ⑨①）：F84 の束 ?f84open=1 でも入る（?f24gpu=0 で束の中でも切る）
const F24GPU = typeof location !== 'undefined' && !/[?&]f24gpu=0(&|$)/.test(location.search) && /[?&](f24gpu|f84open)=1(&|$)/.test(location.search);
const TEX_SHARE = new Map();
// K1440（直し3 12/25）：半の武将15人の塗り直し（枝 kacchu-seki-1223）。元の絵は残し、?try=1 の端末だけ <名>_k1440 を読む（?k1440=0 で前）
// 1/02 クラウド T2（docs/specs/t2_kusazuri_0102.md・?k2ita=1・既定は切）：元の形の草摺・袖・胴の切れ端を残さず、柴田と同じ段の板と籠手を Blender で掛け直した形と絵（tools/b3_hito.py の B3_ITA=1）。<名>_ita を読む
// 1/02 kaito2 フル九（docs/specs/k0102_nodowa.md・?k0102nodo=1・既定は切）：柴田勝家の喉輪の一番上の段が、胸の上でのこぎりの歯に見える（升の三角の片方だけ顔の手当てに外されていた）→ Blender で首の重みを四割で止めて焼き直した形（tools/b3_hito.py の B3_NODO=1）。絵は同じ
const K0102ND = typeof location === 'undefined' || !/[?&]k0102nodo=0(&|$)/.test(location.search || '');   // 1/02 既定へ（戦の中の近・中・遠の写り docs/evidence_cloud_0102/k0102nodo/ikusa_mae_ato.jpg・?k0102nodo=0 で前の形 b3_shibata_h.bin）
const K2ITA = typeof location !== 'undefined' && /[?&]k2ita=1(&|$)/.test(location.search), K2ITA_H = new Set(['b3_mitsuhide_h', 'b3_morichika_h']);
const k1440On = () => !(globalThis.__k71off ? globalThis.__k71off('k1440') : true);
const K1440_TEX = new Set('b3_g05_y_col b3_g10_y_col b3_g12_y_col b3_g16_y_col b3_g17_y_col b3_g72_y_col b3_g91_y_col b3_hirotaka_s_col b3_hirotaka_s_orm b3_hirotaka_y_col b3_katsushige_s_col b3_katsushige_s_orm b3_katsushige_y_col b3_mitsunari_h_col b3_mitsunari_h_s_col b3_mitsunari_h_y_col b3_sakon_h_col b3_tadayoshi_s_col b3_tadayoshi_s_orm b3_tadayoshi_y_col b3_takatomo_s_col b3_takatomo_s_orm b3_takatomo_y_col b3_tamehiro_s_col b3_tamehiro_s_orm b3_tamehiro_y_col b3_toyohisa_s_col b3_toyohisa_s_orm b3_toyohisa_y_col b3_yasuharu_s_col b3_yasuharu_s_orm b3_yasuharu_y_col b3_yorikatsu_s_col b3_yorikatsu_s_orm b3_yorikatsu_y_col b3_yoshitsugu_h_col b3_yoshitsugu_h_s_col b3_yoshitsugu_h_y_col'.split(' '));
// 丙16（K1886・12/30）：佐久間・信玄・勝頼の胴の金襴が、菱の格子の全面塗りで金網に見えた→手本の地紋に塗り替えた色の絵（tools/b3_kinran.py。形・凹凸・照りは同じ・枚数も同じ）。?k1886kin=0 で前
const K1886KIN = typeof location === 'undefined' || !/[?&]k1886kin=0(&|$)/.test(location.search);
const K1886_TEX = new Set(['b3_sakuma_h_y_col', 'b3_shingen_h_y_col', 'b3_katsuyori_h_y_col']);
function texOf(name, srgb, small) {
  name = TEX_KARI[name] || name;
  if (K1440_TEX.has(name) && k1440On()) name += '_k1440';
  if (K2ITA && K2ITA_H.has(name.replace(/_(y_col|nrm|s_orm)$/, ''))) name += '_ita';
  if (K1886KIN && K1886_TEX.has(name)) name += '_k1886';
  if (!F24GPU) return texOf0(name, srgb, small);
  // 実際に読む形式（texOf0 と同じ順：携帯で縮めた ASTC → ASTC → jpg）の中身の印が同じ名は同じ鍵。最初に読んだ名で読み、後の名はその絵を共有する
  const V = B3_TEX_VAR[name], ok = astcCan();
  const h = !V ? null : (MEM_TIGHT && B3P && ok && V.p) ? 'p' + V.p : (ok && V.a) ? 'a' + V.a : V.j ? 'j' + V.j : null;
  const key = (h || name) + '|' + (srgb ? 1 : 0) + '|' + (small || 0), nm = name;
  let p = TEX_SHARE.get(key);
  if (!p) { p = texOf0(nm, srgb, small); TEX_SHARE.set(key, p); p.catch(() => { if (TEX_SHARE.get(key) === p) TEX_SHARE.delete(key); }); }
  const w = TEX_WHO.get(key) || TEX_WHO.set(key, { srgb, small, names: new Set() }).get(key); w.names.add(name);
  return p;
}
// 確かめ用（?f24gpu=1 の時だけ）：共有した絵ごとに、共有を受けた名のファイルを共有を通さずに読み直し、全画素（圧縮の絵は全段のバイト）を共有の絵と一つずつ比べる
const TEX_WHO = new Map();
if (F24GPU && typeof window !== 'undefined') window.__f24b3who = () => [...TEX_WHO].filter(([, w]) => w.names.size > 1).map(([k, w]) => ({ k, n: w.names.size, p: TEX_SHARE.get(k) }));   // 量りの道具が共有で減った絵を数える
if (F24GPU && typeof window !== 'undefined') window.__f24b3chk = async () => {
  const r = { keys: 0, pairs: 0, bytes: 0, diff: 0, err: 0 };
  const px = (t) => { const im = t.image; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
  const bytesOf = (t) => t.isCompressedTexture ? t.mipmaps.map((m) => m.data) : [px(t)];
  for (const [key, w] of TEX_WHO) {
    if (w.names.size < 2) continue; r.keys++;
    const [first, ...rest] = [...w.names];   // 共有の絵は送った後に中身を手放す（bin_assets の fileDrop）ので、最初に読んだ名も共有を通さず読み直して比べる
    let a; try { a = bytesOf(await texOf0(first, w.srgb, w.small)); } catch (e) { r.err++; continue; }
    for (const nm of rest) {
      let b; try { b = bytesOf(await texOf0(nm, w.srgb, w.small)); } catch (e) { r.err++; continue; }
      r.pairs++;
      if (a.length !== b.length || a.some((x, i) => !x || !b[i] || x.length !== b[i].length)) { r.diff++; continue; }
      for (let k = 0; k < a.length; k++) { const x = a[k], y = b[k]; r.bytes += x.length; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { r.diff++; break; } }
    }
  }
  return r;
};
async function texOf0(name, srgb, small) {
  const tp = MEM_TIGHT && B3P ? await compressedTex(name + '_p', { srgb, anisotropy: 4 }).catch(() => null) : null;
  if (tp) return tp;
  const t = await compressedTex(name, { srgb, anisotropy: 4 }).catch(() => null);
  if (t) return t;
  const ab = await binaryBytes(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!ab) throw new Error('絵が無い ' + name);
  const bmp = await createImageBitmap(new Blob([ab], { type: 'image/jpeg' }), small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(bmp); x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; x.needsUpdate = true;
  return x;
}
// 12/28 立身 Fable（1.14・桶狭間の攻めの段の絵の記憶・docs/status/oke_tex_1228.md）：名のある将の具足の絵（色・法線・陰＝一つの型で 1024 角 三枚・約 3MB）は、
//   その将が場に居る間じゅう、遠くても 1024 角のまま GPU に載っていた（桶狭間の攻めの段で 1024 角の絵 39〜43 枚・36〜38MB、戦が進むと型が増えて高止まり）。
//   ?f84open=1 の時、具足の材質は同じファイルの 512 角からの段（bin_assets.js textureAtMost＝同じ縮めた段を使い回す・作り直さない）で始め、
//   その絵を着た将がカメラから 12m より近い時だけ 1024 角を先に読んで GPU へ送ってから差し替える（送り終えるまでは 512 のまま＝灰色・平均の色の段は見せない）。
//   18m より遠くに 8 秒居たら 512 へ戻し、1024 角の GL の絵を手放す（中身は今ある「要る時に読み直す口」で読み直す）。望遠（狭い画角）は距離を縮めて見る。
//   画質『高』のまま・兵の数は同じ・近くの見た目は前と同じ絵。?f84open=0 か ?f84x=texlod で前（いつも 1024 角）。量り：window.__f84texlod
const F84TEXLOD = typeof location !== 'undefined' && /[?&]f84open=1\b/.test(location.search) && !new RegExp('[?&]f84x=[^&]*\\btexlod\\b').test(location.search);
const LOD_REC = new Map(), LOD_RECS = [], LOD_MATS = [], LOD_SEEN = new WeakSet();   // 絵（1024・512 のどちらも）→ 札 ／ 札の列 ／ 見た材質（弱い参照）
const LOD_SLOTS = ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap'];
const LOD_STAT = { rec: 0, up: 0, down: 0, drop: 0, full: 0, err: 0 };
async function b3LodOf(t) {
  try {
    if (!t || !t.isCompressedTexture) return t;
    const had = LOD_REC.get(t); if (had) return had.small;
    const D = Object.getOwnPropertyDescriptor(t, 'mipmaps'), im = t.image;
    if (!D || D.get || !D.value || D.value.length < 2 || !im || Math.max(im.width, im.height) < 1024) return t;
    const small = await textureAtMost(t, Math.max(im.width, im.height) >> 1);
    if (!small || small === t) return t;
    const again = LOD_REC.get(t); if (again) { small.dispose(); return again.small; }
    small.userData.bin = (t.userData.bin || '') + '@half'; small.name = t.name;
    const r = { full: t, small, st: 'small', d: Infinity, farAt: 0, ph: null };
    LOD_REC.set(t, r); LOD_REC.set(small, r); LOD_RECS.push(r); LOD_STAT.rec = LOD_RECS.length;
    return small;
  } catch (e) { LOD_STAT.err++; return t; }
}
function b3LodSwap(from, to) {
  for (let i = LOD_MATS.length - 1; i >= 0; i--) {
    const m = LOD_MATS[i].deref();
    if (!m) { LOD_MATS[i] = LOD_MATS[LOD_MATS.length - 1]; LOD_MATS.pop(); continue; }
    for (const k of LOD_SLOTS) if (m[k] === from) m[k] = to;
  }
}
function b3LodTick() {
  try {
    const g = window.__game, b = g && g.battle, R = window.__renderer;
    if (!LOD_RECS.length || !b || !b.scene || !b.camera || !R || !R.properties) return;
    const P = R.properties, cam = b.camera, ce = cam.matrixWorld.elements, cx = ce[12], cz = ce[14], now = performance.now();
    const fz = cam.isPerspectiveCamera ? Math.min(1, Math.tan(cam.fov * 0.008726646) / 0.36) : 1;   // 望遠は近いのと同じ
    for (const r of LOD_RECS) r.d = Infinity;
    const one = (o, m) => {
      let d = -1;
      for (const k of LOD_SLOTS) {
        const t = m[k], r = t && LOD_REC.get(t); if (!r) continue;
        if (d < 0) { if (o.isInstancedMesh || o.isBatchedMesh) d = 0; else { const e = (o.isSkinnedMesh && o.skeleton && o.skeleton.bones[0] ? o.skeleton.bones[0] : o).matrixWorld.elements; d = Math.hypot(e[12] - cx, e[14] - cz) * fz; } }
        if (d < r.d) r.d = d;
        if (!LOD_SEEN.has(m)) { LOD_SEEN.add(m); LOD_MATS.push(new WeakRef(m)); }
      }
    };
    b.scene.traverseVisible((o) => { const M = o.material; if (!M) return; if (Array.isArray(M)) { for (const m of M) if (m) one(o, m); } else one(o, M); });
    let full = 0;
    for (const r of LOD_RECS) {
      const near = r.d < (r.st === 'small' ? 12 : 18);
      if (near) r.farAt = 0;
      if (r.st === 'small') {
        if (near) {
          const D = Object.getOwnPropertyDescriptor(r.full, 'mipmaps');
          if (D && D.get) { r.ph = r.full.mipmaps; r.st = 'warm'; }   // 手放してある中身を読み直させる（仮の段 ph は GPU へ送らない）
          else { R.initTexture(r.full); b3LodSwap(r.small, r.full); r.st = 'full'; LOD_STAT.up++; }
        } else if (P.get(r.full).__webglTexture) { r.full.dispose(); LOD_STAT.drop++; }   // 支度の送り（main.js の絵の先送り）が 1024 角も送る→遠い間は手放す
      } else if (r.st === 'warm') {
        const D = Object.getOwnPropertyDescriptor(r.full, 'mipmaps');
        if (D && !D.get && D.value && D.value !== r.ph) { r.ph = null; R.initTexture(r.full); b3LodSwap(r.small, r.full); r.st = 'full'; LOD_STAT.up++; }
      } else if (!near) {
        if (!r.farAt) r.farAt = now;
        else if (now - r.farAt > 8000) { b3LodSwap(r.full, r.small); r.full.dispose(); r.st = 'small'; r.farAt = 0; LOD_STAT.down++; }
      }
      if (r.st === 'full') full++;
    }
    LOD_STAT.full = full;
  } catch (e) { LOD_STAT.err++; }
}
if (F84TEXLOD && typeof window !== 'undefined') { window.__f84texlod = LOD_STAT; setInterval(b3LodTick, 500); }
// 12/06 Rodin の具足の「橙と白の斑」（立ち上げ係）：絵と UV は合っていた（docs/status/k705/b3_uvchk_1206.jpg）。暗い色を 0.45 で持ち上げる照りと空の照り返し 2.4 が
//   漆の暗い所と白い糸・布の差を潰し、橙と白の斑に見えた → 照りを弱める（?b3own=old で前の値）
const B3OWN_OLD = typeof location !== 'undefined' && /[?&]b3own=old/.test(location.search);
const B3OWN_E = B3OWN_OLD ? '0.45' : '0.12', B3OWN_ENV = B3OWN_OLD ? 2.4 : 1.3;
// 12/14（kaito「武将の見た目は全部 3D でできたのかな」）：形と絵は素材の名ごとに一度だけ読み、同じ素材を着る人（家の型を借りる人・B3_KATA の人）で使い回す
// 1/02 雲O3（K338・K1438）：被せた鉢が元の鉢の上半分で切れて「帽子の上に帽子」に見え、絵の座標が一点で面が升目に荒れていた 49 領。Blender で裾を眉庇の付け根まで下ろした
//   点の位置・向き・絵の座標だけの帳（bin/b3_hachi.bin・tools/k0102_hachi.py）を、形を読んだ時に一度だけ当てる。点の数・面・描く回数は同じ。既定は切（?k0102hachi=1 で入）
const HACHI = typeof location !== 'undefined' && /[?&]k0102hachi=1(&|$)/.test(location.search);
let hachiP = null;
async function k0102Hachi(kata, gs) {
  if (!HACHI) return;
  const u8 = await (hachiP || (hachiP = assetBytes('b3_hachi').catch((e) => { hachiP = null; throw e; }))), n = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true);
  const T = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n)))[kata]; if (!T || T.length !== gs.length) return;
  T.forEach(([at, c], i) => {
    const b = u8.slice(8 + n + at, 8 + n + at + c * 2 + c % 2 * 2 + c * 23).buffer, v = new Uint16Array(b, 0, c); let o = c * 2 + c % 2 * 2;
    const q = new Float32Array(b, o, c * 3), u = new Float32Array(b, o += c * 12, c * 2), d = new Int8Array(b, o + c * 8, c * 3), A = gs[i].attributes;
    for (let j = 0; j < c; j++) if (v[j] >= A.position.count) return;   // 形が替わっていたら触らない
    for (let j = 0; j < c; j++) { A.position.setXYZ(v[j], q[j * 3], q[j * 3 + 1], q[j * 3 + 2]); A.normal.setXYZ(v[j], d[j * 3] / 127, d[j * 3 + 1] / 127, d[j * 3 + 2] / 127); A.uv.setXY(v[j], u[j * 2], u[j * 2 + 1]); }
    A.position.needsUpdate = A.normal.needsUpdate = A.uv.needsUpdate = true;
  });
}
const KATA_LOAD = new Map();
function loadKata(name) {
  if (KATA_LOAD.has(name)) return KATA_LOAD.get(name);
  const p = (async () => {
    const kata = B3_KATA[name] || name;   // 12/11：形を使い回す人
    const buf = await assetBytes(B3MIX && MXK.has(kata) ? 'b3_mx_' + kata.slice(3) : K2ITA && K2ITA_H.has(kata) ? kata + '_ita' : K0102ND && kata === 'b3_shibata_h' ? 'b3_shibata_h_nd' : kata === 'b3_takatora_h' && k1440On() ? 'b3_takatora_h_k1440' /* K1440②：唐冠の纓を手本の比へ（Blender の板・顔の手当て済み。?try=1 で入） */ : kata === 'b3_shibata' && K1223S ? 'b3_shibata_k23' : K1223E && kata === 'b3_shibata' ? 'b3_shibata_e' : kata);
    const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
    const g = await new GLTFLoader().parseAsync(ab, '');
    const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
    ms.sort((a, b) => (a.name < b.name ? -1 : 1));
    if (!ms.length) throw new Error('形が無い');
    await k0102Hachi(kata, ms.map((m) => m.geometry)).catch((e) => console.error('兜の鉢', e));   // 1/02：被せた鉢の裾を眉庇まで（?k0102hachi=1）
    await k1886Jinbaori(kata, ms.map((m) => m.geometry)).catch((e) => console.error('陣羽織', e));   // K1886：四領の陣羽織を仕立て直した形へ（?k1886jin=0 で前）
    const sm = MEM_TIGHT ? 1024 : 0;
    // K1206（kaito「名のある武将の甲冑が全部白っぽい」）：b3_hito の人は白い糸と灰の漆を残さず塗り直した絵（Blender・b3_hito.py --shiro）を読む。?b3shiro=0 で前
    const sn = B3SHIRO && Object.values(B3_HITO).includes(name) ? name + '_s' : name;
    // 12/19 iMac k705-mitame：柴田の胴（明るい黄土）と大袖（白い縞）を Blender の中で塗り直した色の絵（tools/k754_b3.py --k1219 --packcol・形と陰の絵は同じ）。?k1219sb=0 で前
    const cn = K1223S && name === 'b3_shibata' ? 'b3_shibata_k23' : K1219SB && name === 'b3_shibata' ? 'b3_shibata_k19' : (B3YORU && sn !== name ? name + '_y' : sn);
    const [col, nrm, orm] = SWK.has(name) ? await Promise.all([texOf(name + '_col', true, sm), texOf('b3_sw_nrm', false, sm), texOf('b3_sw_orm', false, 1024)]) : GENK.has(name) ? await Promise.all([texOf(name + '_y_col', true, sm), texOf(kata + '_nrm', false, sm), texOf(kata + '_s_orm', false, 1024)]) : await Promise.all([texOf(cn + '_col', true, sm), texOf(kata + '_nrm', false, sm), texOf(sn + '_orm', false, 1024)]);
    if (F84TEXLOD) { const [c2, n2, o2] = await Promise.all([b3LodOf(col), b3LodOf(nrm), b3LodOf(orm)]); return { raw: ms.map((m) => m.geometry), col: c2, nrm: n2, orm: o2, kao: !!g.asset?.extras?.kao }; }   // 12/28 立身 Fable（1.14・?f84open）：遠い将は 512 の段から
    return { raw: ms.map((m) => m.geometry), col, nrm, orm, kao: !!g.asset?.extras?.kao };   // 12/25 K1428：顔の手当て（tools/b3_kao.py）を済ませた形の印。印の無い面頬の型には体の頭と首を重ねない（k705_bushou.js dressB3）
  })();
  KATA_LOAD.set(name, p); p.catch(() => KATA_LOAD.delete(name));
  return p;
}
async function loadOwn(nm, name, oc = null) {   // oc：家の型を借りる人の色（漆・縅。b3WantOwn の第三の引数）
  try {
    const { raw, col, nrm, orm, kao } = await loadKata(name);
    const mat = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
    mat.envMapIntensity = B3OWN_ENV; mat.aoMapIntensity = 0.55;
    if (B3_PBR.has(name)) { mat.metalness = 1; mat.roughness = 1; }   // 12/17 夜：Blender で焼いた金属と粗さの地図をそのまま使う人（黒田の燻し銀の一の谷。0.1 倍では紙に見えた）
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
      c2Body(sh);   // 12/28 K1756 C2（?k1756c2=1 の時だけ）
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
    B3.own.set(nm, { raw, lod: null, mat, kata: name, kao });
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
const HIDE_NM = new Set(['羽柴秀吉', '豊臣秀吉', '木下秀吉']);
const B3_YOUNG = { '羽柴秀吉': 1582, '豊臣秀吉': 1582, '前田利家': 1582 };
if (K1224T) B3_YOUNG['前田利家'] = 1561;   // 12/24 kaito：足軽の身なりは桶狭間（1560）まで
if (B3ERA2) B3_YOUNG['羽柴秀吉'] = B3_YOUNG['豊臣秀吉'] = 1573;
if (B3K1223 && B3ERA2) { B3_YOUNG['羽柴秀吉'] = B3_YOUNG['豊臣秀吉'] = B3_YOUNG['木下藤吉郎'] = B3_YOUNG['藤吉郎'] = B3_YOUNG['木下秀吉'] = 1570; }   // 12/23 kaito「1570までは足軽と同じ見た目の藤吉郎」：名のある将の具足を着せない   // 12/15：長浜城主（1573）からは大将の馬藺の後立の具足（豊臣の銀の具足は 1585 から）
export function b3Key(nm) {
  const y = globalThis.__battleYear || 0;
  // 12/31 kaito「1575 より前は装備も木下藤吉郎に」：秀吉は木下藤吉郎の具足（Blender で塗った b3_g27・墨俣や金ヶ崎の藤吉郎と同じ形）を着る。person_label.js の hideKinoshita と同じ年。?k1575=0 で前
  if (HIDE_NM.has(nm) && hideKinoshita() && B3_ARMOR['木下藤吉郎']) return '木下藤吉郎';
  if (B3ERA && y && B3_YOUNG[nm] && y < B3_YOUNG[nm]) return nm + '@若';
  if (B3ERA2 && y && ERA[nm]) for (const [a, b, sfx] of ERA[nm]) if (y >= a && y < b && B3_ARMOR[nm + sfx]) return nm + sfx;
  return nm === '織田信長' && y >= (K1223 ? 1576 : 1568) ? nm + '@南蛮' : nm;   // 12/23 kaito「1576年以降の信長」は南蛮胴
}
// 12/06：その武将に自分の具足（B3_ARMOR）があれば裏で読む。読めるまでは共通の kacchu4 を着せ、読めたら k705_bushou.js の onBeforeRender が替える
const OWN_ASKED = new Set();
export function b3WantOwn(nm, kata = null, oc = null) {   // kata・oc：家の型を借りる人（鍵は '家|名'・b3IeKata・b3IeCol）
  if (!(kata || B3_ARMOR[nm]) || OWN_ASKED.has(nm)) return;
  OWN_ASKED.add(nm);
  OWN_P.set(nm, loadOwn(nm, kata || B3_ARMOR[nm], oc).then(() => { const o = B3.own.get(nm); if (o && !o.lod && B3.hiBone != null) o.lod = ownLod(nm, o.raw, B3.hiBone); }));
}
// 12/19 F41（?f41ff=1）：武将ごとの具足の描き方の鍵（loadOwn の customProgramCacheKey と同じ決め）。支度（battle_programs.js）が、後から出る武将の鍵を読む前に知るため
export function b3OwnKeyOf(nm3, oc = null) { return 'busho3d_own' + (!B3OWN_OLD && (oc || OWN_COL[nm3]) ? 'c' : '') + (!B3OWN_OLD && SILVER[nm3] ? 's' : ''); }
// 12/15 20 UTC クラウドわ（重さ・全戦共通・森部 開戦0秒 busho3d_own(c) 42〜99ms）：武将ごとの具足は着せた後に裏で読み、読めた最初のコマ（k705_bushou.js の onBeforeRender）で
//   材質を替えるので、その描き方は支度で組まれず開戦の一コマ目に組まれていた（信長 busho3d_ownc・柴田 busho3d_own）。支度（battle_programs.js）が読み終わりを待てるよう、読みの約束を残す
const OWN_P = new Map();
// 12/23 F51（K564 一つの頁で続けて遊ぶと JS と絵が戦ごとに増える・?f51leak=1 の時だけ）：名のある将ごとの具足（B3.own）と、具足の型ごとに読んだ形と絵を
//   Promise ごと持つ置き場（KATA_LOAD・OWN_P）が、遊んだ戦の将の分だけ頁の間ずっと残り、iPhone の道の十戦で題へ戻した後の JS が一戦約 +18MB 増えた
//   （写しの差：形の頂点の配列 216→256MB の一番は KATA_LOAD の Promise の答え〔raw〕9→33 個）。戦を出る時に将ごとの具足を手放す（次の戦はその戦の将を読み直す）
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);
if (F51LEAK) (globalThis.__f51leakHooks ||= []).push(() => {
  for (const [, o] of B3.own) { for (const g of o.raw || []) g?.dispose?.(); for (const g of Array.isArray(o.lod) ? o.lod : []) g?.dispose?.(); o.mat?.dispose?.(); }
  B3.own.clear(); OWN_P.clear(); OWN_ASKED.clear();
  for (const p of KATA_LOAD.values()) p.then((k) => { for (const t of [k?.col, k?.nrm, k?.orm]) t?.dispose?.(); }, () => {});
  KATA_LOAD.clear();
  // 12/24 F51：?f24gpu の共有の置き場も空にする（前の戦の将の絵を持ち続け、?f10tfheld の時は元が GC されず GL の絵が消えなかった。パソコンで題へ戻った後 20 枚 441MB）
  for (const p of TEX_SHARE.values()) p.then((t) => t?.dispose?.(), () => {});
  TEX_SHARE.clear(); TEX_WHO.clear();
});
export async function b3OwnWait(names, ms = 1500) {
  const ps = [...names].map((n) => OWN_P.get(n)).filter(Boolean);
  if (!ps.length) return;
  await Promise.race([Promise.allSettled(ps), new Promise((r) => setTimeout(r, ms))]);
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

const K2KOTE = typeof location !== 'undefined' && /[?&]k2kote=1(&|$)/.test(location.search);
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
    // 12/16 夜 kaito「手が棍棒・足が灰色の塊」：kacchu4 の手と足の面は外した（tools/k4_body_fix.py）。K705 の体の手と足（足袋と草鞋）を顔と一緒に出す
    const HF = new Set(K705.names.map((n, i) => /Hand|Foot$|ToeBase$|Toe_End$/.test(n) ? i : -1).filter((i) => i >= 0)), hf = new Uint8Array(nV);
    for (let v = 0; v < nV; v++) { const j = domJoint(SI, SW, v); hd[v] = j === hi || j === ni ? 1 : 0; hf[v] = HF.has(j) ? 1 : 0; }
    // 12/16 夕（kaito「顔が黒く潰れる」）：面頬まで形の中の人（B3_MASK）は、Rodin の面頬の面を外し（b3_r_patch.py --noface）、K705 の頭の前の面（顔）だけを出す。頭の頂・後ろは兜の鉢の中に隠す
    let zl = 1e9, zh = -1e9, yh = -1e9, yl = 1e9; const BP = base.attributes.position;
    for (let v = 0; v < nV; v++) if (hd[v] && domJoint(SI, SW, v) === hi) { const z = BP.getZ(v), y = BP.getY(v); zl = Math.min(zl, z); zh = Math.max(zh, z); yh = Math.max(yh, y); yl = Math.min(yl, y); }
    const kao = (v) => BP.getZ(v) < zl + (zh - zl) * 0.42 && BP.getY(v) < yh - (yh - yl) * 0.30;
    // 12/24 K1428 重さ：面頬を外した形（b3_kao.py）は、𩊱の前の端を耳の線（立ち姿の z −0.07）で切り、兜の縁を眉の高さ（1.875）へ上げてある。
    //   その外に見える頭と首は、耳の線より前・兜の縁より下だけ。頂・後ろ・うなじは兜の鉢と𩊱の中（具足の材質は両面なので、内側が黒く見えるだけ）。
    //   近の段（寄り・CM）は頭と首の全部のまま、中と遠の段だけこの並びにする：一人あたりの頭と首の三角 中 1047→595・遠 173→103（首のつなぎ 20 を含む。外した面頬の面は平均 174・60）
    const kaoK = (a, b, c) => BP.getZ(a) + BP.getZ(b) + BP.getZ(c) < -0.21 && BP.getY(a) + BP.getY(b) + BP.getY(c) < 3 * (yh - (yh - yl) * 0.30), KK = B3KK && B3_MEN.size > 0;   // 三角の真ん中で分ける（見える窓を正面 88〜98%・真横 100% 覆う。欠けるのは𩊱の陰の首の脇だけ）
    B3.extN = []; B3.extH = []; B3.extJ = []; B3.extE = []; B3.extF = []; B3.extT = []; B3.extTJ = []; B3.extTN = []; B3.extNK = []; B3.extTNK = [];
    // 1/2 クラウド T2（K1565 の続き・docs/specs/k2_kote_0102.md・?k2kote=1・既定は切）：具足の前腕と手（手甲）は別々の殻で、手首を曲げると間が開き、手が宙に浮いた（会話の立ち絵・戦の中の可児才蔵）。
    //   下の体の手首は一続きの皮なので、前腕の先（肘から六割五分）〜手の平の半ばの面を、全部の並びに足して塞ぐ（具足の殻の内に収まる太さ）。並びだけ・頂点は使い回し。0＝足さない・1＝前腕の先・2＝手の根もと
    const te = K2KOTE ? new Uint8Array(nV) : null;
    if (te) { const pv = new THREE.Vector3(), o3 = (n) => new THREE.Vector3().setFromMatrixPosition(K705.inv[K705.names.indexOf(n)].clone().invert());
      const M = ['Left', 'Right'].map((sd) => { const A = o3(sd + 'ForeArm'), D = o3(sd + 'Hand').sub(A), L = D.length(); return { f: K705.names.indexOf(sd + 'ForeArm'), h: K705.names.indexOf(sd + 'Hand'), A, D: D.normalize(), L }; });
      for (let v = 0; v < nV; v++) { const j = domJoint(SI, SW, v); for (const m of M) if (j === m.f || j === m.h) { const t = pv.fromBufferAttribute(BP, v).sub(m.A).dot(m.D) / m.L; te[v] = j === m.f ? (t > 0.65 ? 1 : 0) : t < 1.38 ? 2 : 0; } } }
    // 黒い手甲の人（B3_TEKKO）の帯は、肌と袖の色でなく黒い布に：その並びだけ、帯の点の絵の場所を後ろ髪の黒い一点へ移した uv を使う（手の面はこの並びに他に無い）
    const teU = te ? (() => { const U = UV.clone(); let k = 0, z = -1e9; for (let v = 0; v < nV; v++) if (hd[v] && domJoint(SI, SW, v) === hi && UV.getX(v) < 1 && BP.getZ(v) > z) { z = BP.getZ(v); k = v; } const x = UV.getX(k), y = UV.getY(k); for (let v = 0; v < nV; v++) if (te[v]) U.setXY(v, x, y); return U; })() : null;
    const kuro = (g) => { if (teU) g.setAttribute('uv', teU); return g; };
    const KTN = B3_KAO.size || B3_MEN.size;   // 12/24 K1428：黒い籠手の人（B3_TEKKO）の顔も出すので、足と頭・首の並び（extTN）はいつも作る（三角の番号の並びだけ・頂点は使い回し）
    for (let i = 0; i < K705.lod.length; i++) {
      const I = K705.lod[i].index.array, kn = [], kh = [], kj = [], ke = [], kf = [], kt = [], ktj = [], ktn = [], knk = [], ktnk = [];
      const HD = K705.names.map((n) => /Hand/.test(n));
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (UV.getX(a) >= 1 && UV.getX(b) >= 1 && UV.getX(c) >= 1) { kh.push(a, b, c); kj.push(a, b, c); if (B3SEKI) ktj.push(a, b, c); continue; }
        if (te && UV.getX(a) < 1 && te[a] && te[b] && te[c]) {   // 手首の帯。手の面（全部 2）は素手の並びに元から在るので、手甲の並びだけに足す
          const T = B3SEKI ? [kt, ktj, ...(KTN ? [ktn] : []), ...(KK && i ? [ktnk] : [])] : [], N = te[a] + te[b] + te[c] === 6 ? T : [kn, kh, kj, ke, kf, ...(KK && i ? [knk] : []), ...T];
          for (const l of N) l.push(a, b, c);
          if (N !== T) continue;
        }
        if (UV.getX(a) < 1 && hf[a] && hf[b] && hf[c]) { kn.push(a, b, c); kh.push(a, b, c); ke.push(a, b, c); kj.push(a, b, c); kf.push(a, b, c); if (B3SEKI && !HD[domJoint(SI, SW, a)]) { kt.push(a, b, c); ktj.push(a, b, c); if (KTN) ktn.push(a, b, c); } if (KK && i) { knk.push(a, b, c); if (!HD[domJoint(SI, SW, a)]) ktnk.push(a, b, c); } continue; }
        if (UV.getX(a) < 1 && hd[a] && hd[b] && hd[c]) { kn.push(a, b, c); kh.push(a, b, c); if (B3SEKI && KTN) ktn.push(a, b, c); if (kao(a) && kao(b) && kao(c)) { ke.push(a, b, c); kj.push(a, b, c); } if (KK && i && kaoK(a, b, c)) { knk.push(a, b, c); ktnk.push(a, b, c); } }
        else if (KK && i > 1 && UV.getX(a) < 1 && UV.getX(b) < 1 && UV.getX(c) < 1 && (hd[a] || hd[b] || hd[c])) { knk.push(a, b, c); ktnk.push(a, b, c); }   // 遠の段は首だけの面が無い（頭と首の点だけの面は顎の下 1.708 まで）。首と胴をつなぐ面（頭か首の点を一つか二つ持つ 20 枚）を足して、顔が胴から浮かないようにする
      }
      const gn = sub(base, kn, nV), gh = sub(base, kh, nV), gj = sub(base, kj, nV), ge = sub(base, ke, nV), gf = sub(base, kf, nV); gn.userData.k705 = gh.userData.k705 = gj.userData.k705 = ge.userData.k705 = gf.userData.k705 = i;
      B3.extN.push(gn); B3.extH.push(gh); B3.extJ.push(gj); B3.extE.push(ge); B3.extF.push(gf);
      if (KK) { const gk = i ? sub(base, knk, nV) : gn; gk.userData.k705 = i; B3.extNK.push(gk); }   // 12/24 K1428 重さ：近の段は extN と同じ物・中と遠は見える所だけ
      if (B3SEKI) { const gt = kuro(sub(base, kt, nV)), gtj = kuro(sub(base, ktj, nV)); gt.userData.k705 = gtj.userData.k705 = i; B3.extT.push(gt); B3.extTJ.push(gtj); if (KTN) { const gtn = kuro(sub(base, ktn, nV)); gtn.userData.k705 = i; B3.extTN.push(gtn); if (KK) { const gk = i ? kuro(sub(base, ktnk, nV)) : gtn; gk.userData.k705 = i; B3.extTNK.push(gk); } } }   // 12/23 extTN：黒い籠手の人で顔を出す人（B3_KAO・池田）は足と頭・首
        // 12/18 extTJ：黒い籠手の人で陣羽織を着る人（B3_HAORI・小早川）は足と陣羽織   // 陰の時だけ作る（既定の記憶を増やさない）   // 黒い籠手を形に持つ人（B3_TEKKO）：体の手は出さず足だけ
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
    c2Body(sh);   // 12/28 K1756 C2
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
export const b3MonMat = (cell) => monMat(cell);   // 12/17 クラウドせ：支度の見本（humans_prepare.js humanProgramSamples）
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
// 12/30 K1885②：顔だけに掛かっていた二つの色の寄せ（青寄せ・橙抜き）を、首の肌の升（4×4 の (2,0)）にも掛けて色みを揃える。?k1885kubi=0 で前
const K1885KUBI = !(typeof location !== 'undefined' && /[?&]k1885kubi=0(&|$)/.test(location.search));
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
  if (!B3OWN_OLD && U?.uKSkin && !SKIN_DONE.has(U)) { SKIN_DONE.add(U); if (!V1HADA) U.uKSkin.value.multiply(new THREE.Vector3(0.78, 1.0, 1.5)); }
  //   篝火の照り（world_common.js fire-fill）は肌の掛けの後に橙を足す。顔の升（絵の (0,0)〜(0.5,0.5)）だけ、全部の照りの後で色みを四割抜く
  const fm = hm?.material;
  if (!B3OWN_OLD && fm && !FACE_DONE.has(fm) && fm.onBeforeCompile) {
    FACE_DONE.add(fm); const pre = fm.onBeforeCompile, key = fm.customProgramCacheKey;
    // K1428（kaito 12/24「武将たちの顔が真っ暗なのが良くない」）顔の照り返し：日を背にした顔・眉庇の陰の顔は、空の明かりだけで沈んでいた（姉川の逆光：顔の明るさ 52〜63／順光 124）。
    //   映画のレフ板と同じに、日の光が地面から顔へ返る分を、顔の升（絵の (0,0)〜(0.5,0.5)）の肌だけに足す（下と前を向いた面ほど強く・上を向いた面は弱く）。
    //   強さは日の光の強さに比例（夜・霧の朝はほとんど足さない）。灯りは増やさない・描く回数も絵の読みも増やさない（肌の画素で足し算を一つ）。?b3kf=0 で前
    fm.onBeforeCompile = function (sh, r) { pre.call(this, sh, r); if (sh.fragmentShader.includes('vMapUv')) { sh.uniforms.uB3Kf = B3_KAO_FILL; if (K1885KUBI) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '  if (vMapUv.x >= 0.5 && vMapUv.x < 0.75 && vMapUv.y < 0.25) diffuseColor.rgb *= vec3(0.78, 1.0, 1.5);\n#include <lights_physical_fragment>'); sh.fragmentShader = 'uniform float uB3Kf;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', `
  #if NUM_DIR_LIGHTS > 0
  if (vMapUv.x < 0.5 && vMapUv.y < 0.5) {
    float kfB = 0.65 - 0.35 * dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    vec3 kfS = min(directionalLights[0].color, vec3(3.0)) * BRDF_Lambert(material.diffuseColor);
    // 日がじかに当たっている面には三割だけ（順光の顔を白く飛ばさない）。陰の面にはそのまま
    float kfD = clamp(dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)) / max(dot(kfS, vec3(0.2126, 0.7152, 0.0722)), 1e-4), 0.0, 1.0);
    reflectedLight.indirectDiffuse += kfS * (uB3Kf * kfB * (1.0 - 0.7 * kfD));
  }
  #endif
#include <aomap_fragment>`); } if (K1911_IRO0 && sh.fragmentShader.includes('vMapUv')) sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', '  if (vMapUv.x < 0.5 && vMapUv.y < 0.5' + (K1885KUBI ? ' || vMapUv.x >= 0.5 && vMapUv.x < 0.75 && vMapUv.y < 0.25' : '') + ') { float l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(l) * vec3(1.12, 0.98, 0.86), 0.4); }\n#include <tonemapping_fragment>'); };
    if (V1HADA) {
      const kf = fm.onBeforeCompile;
      fm.onBeforeCompile = function (sh, r) {
        kf.call(this, sh, r);
        if (!sh.fragmentShader.includes('vMapUv') || sh.fragmentShader.includes('uB3Hd')) return;
        sh.uniforms.uB3Hd = B3_HADA.d; sh.uniforms.uB3Hg = B3_HADA.g;
        sh.fragmentShader = 'uniform vec3 uB3Hd; uniform float uB3Hg;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', '  if (vMapUv.x < 0.5 && vMapUv.y < 0.5) diffuseColor.rgb *= uB3Hd;   // 髭・唇・年の塗りの後（前に掛けると唇だけ橙に残る）\n#include <alphamap_fragment>').replace('vec3(l) * vec3(1.12, 0.98, 0.86), 0.4)', 'vec3(l) * vec3(1.12, 0.98, 0.86), uB3Hg)');
      };
    }
    fm.customProgramCacheKey = () => (key ? key.call(fm) : '') + '|b3kao' + (K1885KUBI ? 'k' : '') + (V1HADA ? 'h' : ''); fm.needsUpdate = true;
  }   // 姉川の明るい側でも橙に見えた→赤を下げ緑と青を上げて足軽の肌の色みへ
}
