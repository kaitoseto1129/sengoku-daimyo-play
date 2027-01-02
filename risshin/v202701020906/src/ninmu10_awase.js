// 任務の字の言い換え（ninmu10.js）が、違う所・違う役目の行に寄っていないかを見る。寄っていたら元の字のまま出す。
//   根：似た字の数（二文字ずつの重なり 0.3）だけで選ぶので、「米を担いで城へ入る兵を止めよ」が「坂で城兵を止めよ」に、
//   比叡山の中堂前の段が「日吉社の鳥居で…」になっていた。?k0101nm=0 で前。紙 docs/specs/k0101_ninmu_ji.md
const KANJI = /[㐀-鿿々]/, HEN = /[前内中上下外側口方所先手本大小丸東西南北左右]/;   // HEN：どの所にも付く字。これだけ同じでも同じ所とは言わない
const kanji = (s) => [...String(s)].filter((c) => KANJI.test(c));
// 役目：退く・見る（調べる・見届ける）・戦う（討つ・止める・守る）・動く。分からない物は空
export function yakume(t) {
  const s = String(t).replace(/[。！!\s]+$/, '').split(/[、。]/).pop().slice(-6);   // 終わりの言葉だけで決める（途中の「逃げる兵」「戻り」は役目でない）
  if (/(?:へ|まで)(?:味方を)?(?:退[けくかい]|戻|後退|下が)|落ち(?:のび|る)|抜け(?:よ|る|出)|逃げ/.test(s)) return 'hiku';
  if (/見[よるえ届]|確かめ|調べ|聞[けくき]/.test(s)) return 'miru';
  if (/討|斬|破[れりる]|崩|払[えいう]|止め|防|守[れりる]|押し[返出とも]|押さえ|退け[よる]|退ける|迎え|食い止|踏みとど|踏み止|撃[てつち]|落とせ|奪|打ち/.test(s)) return 'tatakau';
  if (/進[めみむ]|行け|登[れりる]|向か|入[れりる]|渡[れりる]|寄せ[よる]|駆け|走[れりる]|合流|加わ|着け/.test(s)) return 'ugoku';
  return '';
}
// 「〜で」「〜へ」「〜まで」「〜を落とせ・押さえよ」の前の所の言葉（「の」で分けた終わりの三つ）
export function tokoro(t) {
  const out = [];
  for (const m of String(t).matchAll(/([^、。：！\s]+?)(?:で(?!き)|へ|まで|を(?=落と|押さえ|奪))/g)) out.push(m[1].split(/[をがはに]/).pop().split('の').slice(-3).join('の'));
  return out.filter((p) => KANJI.test(p));
}
const muki = (s) => new Set(String(s).match(/[東西南北左右]/g) || []);
// 元の字 t を紙の行 r で言い換えてよいか（nite＝似た度合い 0〜1）
export function onajiNinmu(t, r, nite = 0) {
  const p = tokoro(r), A = muki(tokoro(t).join('')), B = muki(p.join(''));
  if (A.size && B.size && ![...B].some((c) => A.has(c))) return false;   // 北岸と南岸
  if (nite >= 0.75) return true;   // ほとんど同じ文（語の終わりだけ違う）
  const a = yakume(t), b = yakume(r);
  if (a && b && a !== b) return false;
  if (!p.length) return true;
  const have = new Set(kanji(String(t).replace(/門徒/g, '')));
  return p.some((x) => String(t).includes(x) || kanji(x).some((c) => !HEN.test(c) && have.has(c)));
}
