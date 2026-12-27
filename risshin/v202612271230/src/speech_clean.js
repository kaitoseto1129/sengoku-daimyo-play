// 武将・組頭の台詞から、操作の名・キーの名を外す。外した言い添えは、操作の手ほどきの小さな札へ回す。
const NUM = '[〇一二三四五六七八九十百0-9０-９]+';
function imperative(label) {
  const c = label.slice(-1), p = label.slice(-2, -1);
  if (/[えけせてねへめれげぜでべぺ]/.test(c)) return label + 'よ';
  const godan = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め' };
  if (godan[c]) return label.slice(0, -1) + godan[c];
  if (c === 'る') return label.slice(0, -1) + (/[えけせてねへめれげぜでべぺいきしちにひみりぎじぢびぴ]/.test(p) ? 'ろ' : 'れ');
  return label;
}
// 戻り値：{ text, how }。操作の言い添えが無ければ text はそのまま・how は ''。
export function stripOps(text) {
  let t = String(text), how = '';
  const take = (s) => { s = s.replace(/^[（(\s　]+|[）)\s　]+$/g, ''); if (s && !how) how = s; return ''; };
  if (!/キー|押|長押|『/.test(t)) return { text: t, how };
  // （エフのキー…）など、括弧の中の操作
  t = t.replace(/[（(][^）)]*キー[^）)]*[）)]/g, take);
  // 「エフのキー で鼓舞」「イーのキー 長押し」
  t = t.replace(/[\s　]*[ァ-ヶー]{1,6}(?:と[ァ-ヶー]{1,6})*のキー[\s　]*(?:で[^。！、？\s　「」]{0,8}|を?(?:長)?押し続けよ|を?押[しせ]|長押し)?/g, take);
  // 『味方と横木を結う』を長く押せ → 横木を結え
  t = t.replace(new RegExp(`[「『]([^」』]{1,14})[」』]を(?:${NUM}秒(?:余り|ほど|以上)?)?(?:長く|長押しで|押し続けて|押したまま)?押(?:し続けよ|し続けろ|せ|して)`, 'g'), (m, label) => { take(m); return imperative(label); });
  // 十二秒押せ → 手を貸せ、一秒余り押して撃て → 撃て
  t = t.replace(new RegExp(`${NUM}秒(?:余り|ほど|以上)?押(?:し続けよ|せ)`, 'g'), (m) => { take(m); return '手を貸せ'; });
  t = t.replace(new RegExp(`${NUM}秒(?:余り|ほど)?押して`, 'g'), (m) => { take(m); return ''; });
  t = t.replace(/長押し(?:で|して)?/g, take);
  t = t.replace(/(?:を)?(?:長く)?押し続けよ/g, take);
  t = t.replace(/[\s　]+([。！、？])/g, '$1').replace(/、{2,}/g, '、').replace(/^[、。\s　]+/, '').trim();
  return { text: t || String(text), how: t ? how : '' };
}

// 戦の定義の battleVoices で声を替える。敵の宗派を家紋から決めない。
// { enemy: 'tendai', lines: { enemy: { ambient: ['…'], push: ['…'] }, ally: { order: ['…'] } }。
// 場面の空配列は、その声を止める指定。
const TENDAI = {
  ambient: ['山を守れ。列を離れるな！'], nanori: ['山門の衆ぞ、ここは通さぬ！'],
  pushing: ['山門を守れ！　押し返せ！'], push: ['山門を守れ！　押し返せ！'],
  breaking: ['堂の陰へ退け！　列を戻せ！'], waver: ['堂の陰へ退け！　列を戻せ！'],
};
export function battleVoiceLines(rt, scene, side = 'enemy') {
  const voices = rt?.def?.battleVoices;
  const custom = voices?.lines?.[side]?.[scene];
  if (Array.isArray(custom)) return custom;
  const profile = voices?.enemy ?? (rt?.def?.key === 'hieizan' ? 'tendai' : null);
  if (side === 'enemy' && profile === 'tendai') return TENDAI[scene] || [];
  return null;
}
const MITSUHIDE = new Map([
  ['敵の列が乱れました。足並みをそろえて進みましょう', '敵の列が乱れた。足並みをそろえ、進め'],
  ['こちらが押しています。隣の隊と並んでください', '押しておる。隣の隊と並べ'],
  ['よく支えてくださいました。旗を前へ進めましょう', 'よく支えた。旗を前へ進めよ'],
  ['どうか落ち着いて。旗の下へお戻りください', '乱れるな。旗の下へ戻れ'],
  ['押されています。退く道を空けてください', '押されておる。退き口を空けよ'],
  ['列を整えましょう。一人で前へ出ないでください', '列を整えよ。一人で前へ出るな'],
  ['お味方が討たれましたか……。残る方を守りましょう', '味方が討たれたか……。残る者を守れ'],
  ['その働きは忘れません。どうか列を離れずに', 'その働きは忘れぬ。列を離れるな'],
  ['無念です……。空いた持ち場を支えてください', '無念……空いた持ち場を頼む'],
  ['敵が逃げています。深追いはお控えください', '敵が逃げておる。深追いはするな'],
  ['敵が退きました。こちらの列を整えましょう', '敵が退いた。こちらの列を整えよ'],
  ['追う前に周りをお確かめください。伏兵に備えましょう', '追う前に周りを見よ。伏兵に備えよ'],
]);
// 下知の台詞から画面の言葉（印・輪・点線・秒・矢印）を外し、当時の言い方にする（kaito 10/23「字は使わない」・全戦共通）。
// 馬印・家の印・「天下布武の印」のような本物の物の名は残す。
const NOT_MARK = '(?<![馬朱花旗判合目表徽家紋墨軍真武])印(?![象籠判旛可税])';
const SEC = '[〇一二三四五六七八九十百0-9０-９]+秒(?:間|ほど|余り|以上)?(?![^。！、]{0,3}押)';
// 画面の案内から「ここ」を外す（kaito 十三1「『ここ』という言葉は使わない。行き先は名で」）。台詞の中の「ここ」は残す
// 案内のひらがなに開いた言葉を漢字へ戻す（kaito 九7・BU「つかれ」→「疲れ」）
const KANA = [[/たお(?=[せすそし])/g, '倒'], [/すす(?=[むめも])/g, '進'], [/にげ/g, '逃げ'], [/(?<!つ)かまえ/g, '構え'], [/まも(?=[るれろら])/g, '守'],
  [/さが(?=[ろるれら])/g, '下が'], [/もど(?=[ろるれら])/g, '戻'], [/とま(?=[ろるれら])/g, '止ま'], [/かくれ/g, '隠れ'], [/よけ(?=[るよろ])/g, '避け'],
  [/はたまで/g, '旗まで'], [/しるし/g, '印'], [/ちかづ/g, '近づ'], [/指をはな/g, '指を離'], [/ふせ(?=[ごぐげ])/g, '防'], [/(?<![い見])つかれ/g, '疲れ'],
  [/いのち/g, '命'], [/(^|\s)まて(?=$|[\s。！])/g, '$1待て'], [/(^|\s)まつ(?=$|[\s。！])/g, '$1待つ'], [/(^|\s)まと(?=う)/g, '$1待と']];
export function hereWords(text) {
  let t = String(text ?? '');
  if (/[ぁ-ん]/.test(t)) for (const [re, w] of KANA) t = t.replace(re, w);
  if (!/ここ/.test(t)) return t;
  return t.replace(/^ここへ$/, '旗へ').replace(/ここへ\s*/g, '旗へ').replace(/ここで\s*/g, 'その場で').replace(/ここを\s*/g, '持ち場を')
    .replace(/ここに\s*/g, 'その場に').replace(/ここから\s*/g, 'その場から').replace(/ここは\s*/g, '').replace(/ここ/g, '持ち場');
}
// 11/6 kaito BU「ひらがなに開いた言葉が無いか全部見る」：案内・台詞・札でよく開いていた言葉を漢字へ（hud_common の setText・setHtml も通す）。
//   「ここ」は hereWords で外す（kaito BU「ここという言い方は禁止」）
const KANA_WORD = /たお|すす|まも|もど|さが|にげ|かまえ|かくれ|ちかづ|とま|てき|みかた|いのち|かこ|たたか|ふせ|はなす|ここ|つかれ/;
const KB = '(?<=^|[^ぁ-ん]|[をへにでとがはもや])';   // 言葉の頭（前が字でないか、助詞）
const KANA_TO = [
  ['たお(?=[せすしさそ])', '倒'], ['すす(?=[めむもみま])', '進'], ['まも(?=[れるろりら])', '守'], ['もど(?=[れろるりっ])', '戻'],
  ['さが(?=[れろるりっ])', '下が'], ['にげ(?=[るろよたて])', '逃げ'], ['かまえ', '構え'], ['かくれ', '隠れ'], ['ちかづ', '近づ'],
  ['とま(?=[れろるっ])', '止ま'], ['てき(?=[をがにのはへとも])', '敵'], ['みかた', '味方'], ['いのち', '命'], ['かこ(?=[めまむみん])', '囲'],
  ['たたか(?=[えうおいっわ])', '戦'], ['ふせ(?=[げぐごい])', '防'],
].map(([k, v]) => [new RegExp(KB + k, 'g'), v]);
export function kanjiWords(t) {
  if (!KANA_WORD.test(t)) return t;
  t = hereWords(String(t)).replace(/^はなす$/, '話す');
  for (const [re, v] of KANA_TO) t = t.replace(re, v);
  return t;
}
export function periodWords(text) {
  let t = hereWords(text);
  // ひらがなに開いた言葉を漢字へ戻す（九7「揃えよ」「槍列」・11/6 共通の係）
  t = t.replace(/弾込め/g, '玉込め').replace(/砲手/g, '筒の者').replace(/そろえ/g, '揃え').replace(/やり(?=列|組|衆|先|ぶすま|を(?:構|向|入|揃|突|立)|の(?:列|穂))/g, '槍');
  t = kanjiWords(t);
  if (!/印|輪|点線|秒|矢印/.test(t)) return t;
  t = t.replace(/天下布武」の印/g, '天下布武」の\u0001');
  t = t.replace(new RegExp(`(道|山道|本道|街道|戸口|口|縄|横木|火)の${NOT_MARK}`, 'g'), (m, w) => w === '火' ? '火の手' : w === '縄' || w === '横木' ? w : w)
    .replace(new RegExp(`${NOT_MARK}に沿って`, 'g'), '道に沿って')
    .replace(new RegExp(`${NOT_MARK}の(人|家|守兵|柵|僧兵|方)`, 'g'), (m, w) => w === '方' ? 'そちらの方' : 'あの' + w)
    .replace(new RegExp(`([^、。！？\\s]{1,5})の${NOT_MARK}`, 'g'), '$1の持ち場')
    .replace(new RegExp(NOT_MARK, 'g'), '持ち場')
    .replace(/赤い輪/g, '見張りの目の届く所').replace(/白い輪/g, '足元')
    .replace(/点線/g, '道筋').replace(/矢印の先/g, 'あちら').replace(/矢印の方/g, '旗の方').replace(/矢印/g, '旗')
    .replace(/\u0001/g, '印')
    .replace(new RegExp(`まで${SEC}`, 'g'), 'まで間もなく')
    .replace(new RegExp(`あと${SEC}`, 'g'), 'もうしばらく')
    .replace(new RegExp(SEC, 'g'), 'しばらく');
  return t;
}
const GRPNUM = typeof location === 'undefined' || !/[?&]k775=0(&|$)/.test(location.search);   // 12/09 クラウドか：備の内の番号を声から外す（下）
export function cleanBattleSpeech(rt, text) {
  let t = String(text ?? '').trim();
  if (!t || /^[0０]+$/.test(t)) return '';
  if (rt.def.missionStyle === 'raid' && rt.def.speechAllowed?.(rt, '', t) === false) return '';
  if (rt.def.missionStyle === 'raid') t = t
    .replace('囲まれるぞ。味方の方へ退け', '囲まれるぞ。目印の仲間へ戻れ')
    .replace('囲まれるぞ。来た道へ退け', '囲まれるぞ。来た道へ戻れ')
    .replace(/穂先をそろえよ！/g, 'やりの先を敵へ向けよ！')
    .replace(/生き残った者は次の戦で古参となり、強くなる/g, '生き残った仲間は、次の戦では経験を積んで強くなる')
    .replace(/今川の陣/g, '今川（いまがわ）の軍が集まる場所')
    .replace(/伝令の兵/g, '知らせを運ぶ兵');
  if (rt.def.missionStyle === 'ford') t = t
    .replace('囲まれるぞ。味方の方へ退け', '囲まれるぞ。矢印の方へ下がれ')
    .replace('槍衾だ。正面は避け、横へ回れ', '槍の正面は危険だ。列の端より外へ回れ');
  for (const [from, to] of MITSUHIDE) if (t.includes(from)) t = t.replace(from, to);
  // 12/05 クラウド k02 持ち主（河田の台詞の記録）：使番の「〜の敵、崩れましたぞ！」が「崩れたぞぞ！」になっていた → 後ろの「ぞ」も一緒に置き換える
  t = t.replace(/崩れました(?:ぞ)?/g, '崩れたぞ').replace(/押されています/g, '押されておる');
  // 12/09 クラウドか（おかしい所 775 田野「滝川の後備え 8 二、崩れたぞ」・923 一宮城「長宗我部の城山の備 2 二、崩れたぞ」）：
  //   布陣の表の塊の名（fujin_layout.js blk の「〇〇 一／二」・行の番号）は見分けのための内の名で、使番の知らせ（senkyo.js の備の名）にそのまま出ていた。
  //   半角の空きの後の数（算用・漢数字）で、すぐ後が「、」「が」などの区切りの物だけ外す（台詞の全角の空き「！　二の丸へ」は触らない）。?k775=0 で前
  if (GRPNUM && / [0-9一二三四五六七八九十]/.test(t)) t = t.replace(/([ぁ-んァ-ヶー一-龯々）)]) (?:[0-9]{1,3}(?: [一二三四五六七八九十]{1,2})?|[一二三四五六七八九十]{1,2})(?=[、。！？!?がはをにもと]|$)/g, '$1');
  // 同じ記録：「米野を抜けば敵は総崩れじゃ」（これからの見込み）まで「米野を抜けば敵の一隊が崩れた」と過ぎた事に言い換えていた → 「〜ば」の後の見込みは言い換えない
  if (/敵(?:は|が|勢は).*総崩れ/.test(t) && !/ば敵(?:は|が|勢は)[^。！!]*総崩れ/.test(t) && rt.army.groups.some((g) => g.team !== rt.player.u.team && g.count > 0 && !g.routed && g.order !== 'retreat' && g.order !== 'flee'))
    t = t.replace(/敵(?:は|が|勢は)[^。！!]*総崩れ[^。！!]*/g, '敵の一隊が崩れた');
  if ((rt.def.battleVoices?.enemy ?? (rt.def.key === 'hieizan' ? 'tendai' : null)) === 'tendai' && /南無阿弥陀仏|進めば極楽|退けば地獄|一向宗の門徒|御坊|仏敵/.test(t)) {
    const lines = battleVoiceLines(rt, /退|崩れ|もう/.test(t) ? 'waver' : 'push');
    t = lines?.[0] || '';
  }
  return rt.def.dojo || rt.def.town || rt.def.teach ? t : periodWords(t);
}

// 待ち列には本人を覚える。表示中は兵の名簿を毎コマ探し直さない。
export function battleSpeaker(rt, speaker, text = '') {
  if (!rt?.army) return null;
  if (speaker === '使番') speaker = text.match(/^(.{1,30})殿の使いじゃ。/)?.[1] || speaker;
  if (speaker && speaker === rt.G?.name) return rt.player?.u || null;
  const name = String(speaker || '').replace(/殿$/, '').replace(/\s/g, '');
  if (!name) return null;
  const same = (n) => { n = String(n || '').replace(/\s/g, ''); return n === name || name.length >= 2 && n.endsWith(name); };
  for (const [dead, u] of rt._deadSpeakers || []) if (same(dead)) return u;
  // 12/12 クラウド 小牧の持ち主（描かずの通し：小牧④の軍議で池田恒興・森長可の台詞が声にならず、着いて八秒なにも聞こえなかった）：
  //   同じ名の将が二人いる戦（前の段の持ち場から外れた将と、軍議の床几の将）で、名簿の先の外れた方を話し手にして門で落としていた→生きている同じ名を先に取る。?k1212sp=0 で前
  let first = null;
  for (const u of rt.army.units) if (u.name && same(u.name)) { if (!SP_ALIVE || (u.alive && !u.gone && !u.fled)) return u; first = first || u; }
  return first;
}
const SP_ALIVE = !(typeof location !== 'undefined' && /[?&]k1212sp=0\b/.test(location.search));
const MOURNING = [
  '討たれたか。列を埋めよ。', '忘れぬ。今は生き残れ。', '惜しい者を。列を埋めて進め。', '残る者を守れ。',
  'おお……あの者が討たれたか。残る者どもを守れ', '無念じゃ……。者ども、離れるな', 'その働き、忘れはせぬぞ。皆、生きて帰れ',
  '無念……。残る者はわしの後ろへ来い！', '朋輩を失うたか。これ以上は討たせぬ！', '嘆くのは後じゃ。今は隣を守れ！',
  '味方が討たれたか……。残る者を守れ', 'その働きは忘れぬ。列を離れるな', '無念……空いた持ち場を頼む',
  '惜しい者を失った……。残る者を守るぞ', '無念じゃ。だが列を空けてはならぬ', 'その働きは覚えておく。今は退く道を守れ',
  '朋輩が……。残る者は離れるな！', '忘れはせぬ。今は味方を守れ！', '無念じゃ……。その持ち場はわしが支える！',
];
// 戦では字を抑える。戦の定義で許した任務の下知だけ字幕へ通す。
export function battleDialogueMuted(rt) {
  return !!rt?.def && !rt.def.town && !rt.def.signalDialogue && !rt.def.missionDialogue
    && !rt.def.battleOrderSpeech && !rt.def.taskDialogue && !rt.def.battleDialogue;
}
export function battleSpeechAllowed(rt, speaker, text, unit = undefined, voiceOnly = false) {
  if (!voiceOnly && battleDialogueMuted(rt)) return false;
  if (rt?.def?.speechAllowed?.(rt, speaker, text) === false) return false;
  if (!rt?.army) return true;
  if (rt.def?.speechAllowed && !rt.def.speechAllowed(rt, speaker, text)) return false;
  if (unit === undefined) unit = battleSpeaker(rt, speaker, text);
  if (unit && (!unit.alive || unit.fled || unit.gone)) return false;
  // 武将が仲間を悼む声は、味方が実際に討たれた直後の八秒だけ。
  for (const line of MOURNING) if (text.includes(line)) return rt.t - (rt._allyDeathAt ?? -Infinity) <= 8;
  return true;
}

const BARK_VARIANTS = [
  [/^囲まれた！\s*味方のいる所まで下がれ$/, ['囲まれた！　味方のいる所まで下がれ', '敵に囲まれた！　味方の列へ戻れ', '囲みの薄い所へ下がれ！　味方と合流せよ']],
  [/^組が動揺している！$/, ['組が動揺している！', '組が怯えておる！　旗の下に集まれ', '組の心が乱れておる！　隣の者と離れるな']],
  [/^正面から打たれた$/, ['正面から打たれた', '前から一撃を受けた', '正面の敵に打ち込まれた']],
  [/^(.+?)が退いたで！$/, ['$1が退いたで！', '$1が下がったぞ！', '$1が退き始めたぞ！']],
  [/^使番が(.+?)へ走った$/, ['使いが 味方へ向かった']],
];
export function varyBattleBark(rt, text) {
  for (let i = 0; i < BARK_VARIANTS.length; i++) {
    const [pattern, lines] = BARK_VARIANTS[i];
    if (!pattern.test(text)) continue;
    const recent = rt._barkVariants || (rt._barkVariants = {});
    const n = recent[i] || 0; recent[i] = (n + 1) % lines.length;
    return text.replace(pattern, rt.def.missionStyle === 'raid' && i === 4 ? '知らせを運ぶ兵が 味方へ向かった' : lines[n]);
  }
  return text;
}

// 桶狭間から後の戦（教えの戦でない戦）：任務・知らせ・台詞から「〜を長押し」「右クリックで」のような操作のやり方を外し、
// 「何をするか」だけを残す（kaito 10/20。操作は尾張統一戦で覚え、一時停止の「操作の一覧」でいつでも見られる）
const NUM_S = '(?:[〇一二三四五六七八九十百0-9０-９]+秒(?:余り|ほど|以上)?)';
const IM = { 手当て: '手当てせよ', 構え: '構えよ', ふせぐ: 'ふせげ', 打つ: '打て', 突く: '突け' };
const SUF = '(?:しよう|せよ|しろ|じゃ|続けよう|続けよ|続けて|よう|よ|せ|す|し)?';
export function noOps(text) {
  if (text == null) return text;
  let t = String(text);
  if (!/押|クリック|ボタン|キー|おそう/.test(t)) return t;
  // 戦の中の行動の札（hud）の決まり文句
  t = t.replace(/ここを\s*長くおそう/g, 'ここで ふせごう').replace(/[右左]クリックを\s*長くおそう/g, 'ふせごう')
    .replace(/[「『]([^」』]{1,6})[」』]を押して\s*はなす/g, '$1').replace(/押したまま\s*/g, '').replace(/^押して/, '');
  const im = (s) => { s = s.replace(/[「」『』]/g, ''); return IM[s] || imperative(s); };
  // （右クリックで構える）など、括弧の中の操作は丸ごと外す
  t = t.replace(/[（(][^）)]*(?:押し|クリック|ボタン|キー)[^）)]*[）)]/g, '');
  // 右クリックを押し続けて構えよ・左クリックで突け → 構えよ・突け
  t = t.replace(/[右左](?:クリック|ボタン|押し)(?:を押し続けよう|を押し続けよ|を押し続けて|を押して|を長押しして|を長押しで|を長押し|を押したまま|を放して|で|を)?/g, '');
  t = t.replace(/「?[ァ-ヶー]{1,8}」?のキー(?:を長押し|を押し|で)?/g, '').replace(/マウスの/g, '').replace(/一度押して/g, '').replace(/(^|[、。])を?押し続け[、て]?/g, '$1');
  // 「打つ」を長押しして木戸を破れ → 打つ、木戸を破れ
  t = t.replace(new RegExp(`[「『]([^」』]{1,16})[」』](?:の?(?:札|丸|釦|ボタン))?を${NUM_S}?(?:長押し|押し続け|押したまま|押)(?:して|で)`, 'g'), (m, l) => `${l}、`);
  // 「火をつける」を長押し・を押し続けよ・を押せ → 火をつけよ
  t = t.replace(new RegExp(`[「『]([^」』]{1,16})[」』](?:の?(?:札|丸|釦|ボタン))?を${NUM_S}?(?:長押し|押し続け|押したまま|押)${SUF}`, 'g'), (m, l) => im(l));
  // 水を掛ける札を八秒長押しせよ → 水を掛けよ
  t = t.replace(new RegExp(`([^\\s　、。！「」]{1,10}?)(?:札|丸|釦)を${NUM_S}?(?:長押し|押し続け|押)${SUF}`, 'g'), (m, l) => im(l));
  // 手当てを押し続けよ → 手当てを続けよ
  t = t.replace(/([^\s　、。！「」]{1,6})を押し続け(?:よう|よ|る|て)/g, '$1を続けよ');
  // 残った「長押しで」「三秒長押し」
  t = t.replace(new RegExp(`${NUM_S}?長押し(?:しよう|せよ|して|で|すると)?`, 'g'), '');
  t = t.replace(/^[、。\s　]+/, '').replace(/[\s　]+([。！、？])/g, '$1').replace(/、{2,}/g, '、').replace(/。{2,}/g, '。').replace(/、([。！])/g, '$1').replace(/[、\s　]+$/, '').trim();
  return t || String(text);
}

// 11/20 K467（kaito「押されていないのに『押し返せ』と言わない」）：押されているかの判定は全戦でこの一つ。
//   cloud-47 の三方ヶ原の判定（本人の十五歩内に敵が四人以上・半秒ごとに数え直す）に揃えた。
export function pressedNow(rt) {
  const P = rt.player?.u, A = rt.army;
  if (!P || !A) return false;
  const st = rt._pressed || (rt._pressed = { t: -9, on: false });
  if (!(st.t > rt.t - 0.5 && st.t <= rt.t)) {
    let n = 0;
    for (const u of A.units) if (u.alive && !u.gone && u.team !== P.team && !u.isStruct && Math.abs(u.pos.x - P.pos.x) < 15 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 15 && ++n >= 4) break;
    st.t = rt.t; st.on = n >= 4;
  }
  return st.on;
}
// 任務の札・右上の一行の「押し返せ・押し戻せ」は、押されている間だけ出す。それまでは「迎え撃て」。札の字だけで、任務の判定は変えない。
const K1211P = !(typeof location !== 'undefined' && /[?&]k1211_press=0\b/.test(location.search));
export function pressWords(rt, label) {
  if (!label || !/押し(?:返|戻)[せす]/.test(label)) return label;
  // kaito 12/11（kaito_play_1211.md 19・okashii_1000_tokugawa T155 道明寺「同じ5番の札が『迎え撃て』と『押し返せ』に二十秒ごとに入れ替わる」）：
  //   一度押されて「押し返せ」を出した任務は、その任務の間「押し返せ」のまま（敵が四人を切る度に字を戻さない）。全戦共通・?k1211_press=0 で前
  const L = K1211P ? (rt._pressLatch || (rt._pressLatch = new Set())) : null;
  if (L?.has(label)) return label;
  if (pressedNow(rt)) { L?.add(label); return label; }
  return label.replace(/押し(?:返|戻)(せ|す)/, (m, e) => e === 'せ' ? '迎え撃て' : '迎え撃つ');
}
