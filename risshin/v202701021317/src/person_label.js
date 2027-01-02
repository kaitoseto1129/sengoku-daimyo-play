// 名簿の読みを使い、札を作り替える時だけ読み仮名を組む。
import { BUSHO } from './generals_data.js';

const READINGS = {
  '弥五郎': 'やごろう', '藤吉郎': 'とうきちろう',
  '氏家卜全': 'うじいえぼくぜん',
};
// 表示の名（鍵は甲冑・名簿・持ち物の表と結んだまま、画面と台詞だけ同時代の文書の名にする。11/5 三方ヶ原の時代考証）
const SHOWN = {
  '内藤昌豊': ['内藤昌秀', 'ないとうまさひで'],
  '高坂昌信': ['春日虎綱', 'かすがとらつな'],
  // 池田輝政は慶長十二年頃まで「照政」（ゲームに出るのは長久手・河田・岐阜・関ヶ原で、みなその前。11/6 河田の時代考証）
  '池田輝政': ['池田照政', 'いけだてるまさ'],
};
const SHOWN_RE = new RegExp(Object.keys(SHOWN).join('|'), 'g');
// 12/31 kaito「1575 より前は装備と名前を木下藤吉郎に」：天正三年（1575）より前の戦（__battleYear）では、秀吉を木下藤吉郎の名で出す。
//   名札・台詞・知らせ・任務の札・行き先の札は皆ここ（shownName・shownText）を通る。b_*.js の台詞と鍵（rt.say の話し手・隊の名）はそのまま。
//   具足は busho3d.js の b3Key が同じ年で木下藤吉郎の形（b3_g27）へ替える。1575 から（長篠より後）は今のまま羽柴秀吉。?k1575=0 で前
const K1575 = typeof location === 'undefined' || !/[?&]k1575=0(&|$)/.test(location.search);
export const HIDE_KINOSHITA_BEFORE = 1575;
export function hideKinoshita() { const y = globalThis.__battleYear || 0; return K1575 && y > 0 && y < HIDE_KINOSHITA_BEFORE; }
const HIDE = { 羽柴秀吉: '木下藤吉郎', 豊臣秀吉: '木下藤吉郎', 木下秀吉: '木下藤吉郎', 羽柴筑前守: '木下藤吉郎', 羽柴筑前: '木下藤吉郎', 秀吉: '藤吉郎', 羽柴: '木下' };
const HIDE_RE = /羽柴秀吉|豊臣秀吉|木下秀吉|羽柴筑前守|羽柴筑前|(?<!藤)秀吉|羽柴/g;
export function shownName(name) { if (hideKinoshita() && HIDE[name]) return HIDE[name]; return SHOWN[name]?.[0] || name; }
export function shownText(text) {
  if (typeof text !== 'string' || !text) return text;
  const t = text.replace(SHOWN_RE, (k) => SHOWN[k][0]);
  return hideKinoshita() && /秀吉|羽柴/.test(t) ? t.replace(HIDE_RE, (k) => HIDE[k]) : t;
}
// K697 足し（kaito 11/26「棒人間マジでくそ」長篠の写真）：名の無い役の名（侍大将・組頭・〇〇の旗本・使番など）は頭上の札に出さない。名札は実名だけ
const ROLE_RE = /(侍大将|足軽大将|組頭|物頭|旗本|使番|大将|武者|武将|侍|足軽|雑兵)$/;
export function roleName(name) { return typeof name !== 'string' || !name || ROLE_RE.test(name.replace(/　討(?:死|ち死に)$/, '')); }
export function personReading(name) {
  return SHOWN[name]?.[1] || READINGS[name] || BUSHO[name]?.[0] || '';
}
export function setPersonLabel(el, name) {
  if (el._personName === name) return;
  el._personName = name;
  // 名札は漢字の名だけ（読みのひらがなを上に添えない。九7・11/6 共通の係）。読みは personReading で引ける
  el.textContent = shownText(name);   // 11/17 K353④：「〇〇　討死」の札も表示の名に置き換える
}
