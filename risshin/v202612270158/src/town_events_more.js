// ======================================================================
// town_events_more.js … K599（12/18 Kaito）町の出来事を 7 種から 30 種へ。
// 要件書 docs/town_gta_1121.md「出来事」：酔った足軽・盗人・犬・子どもがぶつかる・兵の口論・使番・負傷兵の運び・葬列・
//   旅芸人・托鉢・値切り・蹄鉄・武具の修理・普請 など。任務の札は出さず、関われる物だけ関われて、放っておいてもよい。
// 形は新しく作らない：出来事の人（town_events.js の四人の使い回し）に着替えと動き（立つ・叩く・歩き抜ける・追う）だけを与える。
// 一つの表（SMALL）と一つの動きの部品（smallStart・smallTick・smallHelp）で全部を回す。重さは今の出来事と同じ（人は増やさない）。
// ?k599ev=0 で前の通り（7種だけ）。
// ======================================================================

// 領地の覚え（domain.js の domOf）は town_events.js から渡す（この表を描かずの確かめで単独に読めるように）
let domOf = (G) => G;
export function smallUseDom(fn) { domOf = fn; }

export const K599EV = !(typeof location !== 'undefined' && /[?&]k599ev=0/.test(location.search));

// 動きの型：
//   stand … その場に向き合って立ち、ときどき手を動かす（値切り・修理・占いなど）
//   pass  … 通りを端から端へ歩き抜ける（使番・葬列・行列・負傷兵の運び）
//   chase … 一人目が逃げ、二人目が追う（盗人・逃げた犬・鶏）
//   work  … 並んで同じ手つきを繰り返す（普請・水汲み・餅つき）
// ph：0 朝・1 昼・2 夕・3 夜。rain：1＝雨の時だけ・0＝雨では起こさない。
// help：関わった時の褒美 { kan（貫）, breath, hp }。label が無い物は見るだけ（関われない）。
export const SMALL = {
  yoidore: { name: '酔った足軽', ph: [2, 3], cast: ['townsman', 'townsman'], names: ['酔った足軽', '連れの足軽'], move: 'stand', spots: 'kenka', dur: 60,
    lines: ['もう一杯じゃ、もう一杯！', '俺はな、槍で三人突いたんじゃ……', 'おい、しっかりせい。組頭に叱られるぞ'],
    label: '連れて帰る　酔った足軽', hold: 1.2, help: { kan: 0.005 }, thanks: 'かたじけない。こいつは長屋へ寝かせておきます', open: '酔った足軽が通りで騒いでいる', end: '酔った足軽は連れに引かれて帰った' },
  nusubito: { name: '盗人', ph: [1, 2, 3], cast: ['townsman', 'merchant'], names: ['盗人', '商人'], move: 'chase', spots: 'gyosho', dur: 40,
    lines: ['盗人じゃ！　だれか捕まえてくれ！', '待てぇ！　銭を返せ！'],
    label: '捕まえる　盗人', hold: 0.6, near: 0, help: { kan: 0.03 }, thanks: 'よう捕まえてくだされた。これは礼でござる', open: '盗人だ！　商人が追いかけている', end: '盗人は人ごみに紛れて逃げた' },
  inu: { name: '逃げた犬', ph: [0, 1, 2], cast: ['kid', 'townsman'], names: ['子ども', '飼い主'], move: 'chase', spots: 'abare', dur: 45,
    lines: ['こら、待て、シロ！', '犬が逃げた、だれか止めてくれ'],
    label: '捕まえる　逃げた犬', hold: 0.8, near: 0, help: { breath: 1 }, thanks: 'ありがとう！　シロ、もう逃げるなよ', open: '子どもの犬が逃げた', end: '犬は自分で戻ってきた' },
  butsukaru: { name: '子どもがぶつかる', ph: [0, 1], cast: ['kid', 'merchant'], names: ['子ども', '商人'], move: 'stand', spots: 'kenka', dur: 35,
    lines: ['これ！　前を見て走らんか', 'ごめんなさい……', '籠の卵が割れてしもうた'],
    label: '取りなす　子ども', hold: 0, help: { kan: -0.002 }, thanks: 'お侍さまに免じて許そう。坊、気をつけるんじゃぞ', open: '子どもが商人にぶつかった', end: '子どもは叱られて走って行った' },
  koron: { name: '兵の口論', ph: [1, 2], cast: ['samurai', 'townsman'], names: ['侍', '足軽'], move: 'stand', spots: 'kenka', dur: 55,
    lines: ['その手柄は俺の物じゃ！', '首を取ったのは俺じゃと言うとろうが', '下郎が口を慎め'],
    label: '止める　兵の口論', hold: 0, help: { kan: 0.005 }, thanks: '……見苦しい所を見せた。礼を言う', open: '兵どうしが手柄で言い争っている', end: '口論は物別れに終わった' },
  tsukaiban: { name: '使番', ph: [0, 1, 2], cast: ['samurai'], names: ['使番'], move: 'pass', spots: 'abare', dur: 26, speed: 2.4,
    lines: ['道を開けよ！　殿の御用じゃ！', '急ぎの書状じゃ、どけどけ！'],
    open: '使番が通りを駆けて行く', end: null },
  fushohei: { name: '負傷兵の運び', ph: [0, 1, 2], cast: ['townsman', 'townsman', 'samurai'], names: ['足軽', '足軽', '組頭'], move: 'pass', spots: 'abare', dur: 40, speed: 0.8,
    lines: ['痛え……足が……', 'しっかりせい、もうすぐ金瘡医じゃ', '道を開けてくれ、怪我人じゃ'],
    label: '肩を貸す　負傷兵', hold: 1.4, help: { kan: 0.01 }, thanks: '助かった。お主も戦場で無理をするなよ', open: '負傷兵が運ばれてくる', end: '負傷兵は金瘡医の所へ運ばれた' },
  soretsu: { name: '葬列', ph: [0, 1], cast: ['elder', 'townsman', 'townsman', 'kid'], names: ['喪主', '親類', '親類', '子ども'], move: 'pass', spots: 'abare', dur: 55, speed: 0.55, rain: null,
    lines: ['……南無阿弥陀仏', '立派な最期であったと聞いた'],
    label: '手を合わせる　葬列', hold: 1.0, help: {}, thanks: 'お手を合わせてくだされたか。あの者も喜びましょう', open: '葬列が静かに通って行く', end: '葬列は寺の方へ去った' },
  gyoretsu: { name: '武士の行列', ph: [0, 1], cast: ['samurai', 'samurai', 'townsman', 'townsman'], names: ['侍', '侍', '供', '供'], move: 'pass', spots: 'abare', dur: 45, speed: 0.9,
    lines: ['下にぃ、下に', '道を開けよ'],
    open: '武士の行列が通る。道の端へ寄ろう', end: null },
  geinin: { name: '旅芸人', ph: [1, 2], cast: ['townsman', 'kid', 'elder'], names: ['旅芸人', '見物の子', '見物の年寄り'], move: 'work', spots: 'hayashi', dur: 70, rain: 0,
    lines: ['さあさあ、お立ち会い！', 'すごい、すごい！', 'ほう、見事なもんじゃ'],
    label: '投げ銭をする　旅芸人', hold: 0, help: { kan: -0.003, breath: 1 }, thanks: 'これはこれは、ありがたや。もう一つお見せしましょう', open: '辻で旅芸人が芸を見せている', end: '旅芸人は次の辻へ移った' },
  takuhatsu: { name: '托鉢', ph: [0, 1], cast: ['elder'], names: ['托鉢の僧'], move: 'stand', spots: 'gyosho', dur: 50,
    lines: ['……ご報謝を', '戦で死んだ者の供養を'],
    label: '喜捨する　托鉢', hold: 0, help: { kan: -0.002, breath: 1 }, thanks: 'ご奇特なこと。武運をお祈りいたそう', open: '托鉢の僧が門口に立っている', end: '僧は次の家へ移った' },
  negiri: { name: '値切り', ph: [0, 1], cast: ['merchant', 'townsman'], names: ['商人', '客'], move: 'stand', spots: 'ichi', dur: 45,
    lines: ['高い！　昨日は十文じゃったぞ', '戦が近いで米が上がっとるんじゃ', 'もう一声、もう一声'],
    open: '店先で値切り合いをしている', end: '値切りは客が勝ったようだ' },
  teitetsu: { name: '馬沓の替え', ph: [0, 1], cast: ['townsman', 'samurai'], names: ['馬方', '侍'], move: 'work', spots: 'abare', dur: 50,
    lines: ['新しい草鞋を履かせますぞ', '蹄が割れかけておる。長い道は無理じゃな'],
    open: '馬方が馬の沓を替えている', end: '馬沓を替え終えた' },
  shuri: { name: '具足の繕い', ph: [0, 1, 2], cast: ['merchant', 'townsman'], names: ['具足師', '足軽'], move: 'work', spots: 'ichi', dur: 55,
    lines: ['この縅は切れとる。三日待ってくれ', '次の戦に間に合わせてくだされ'],
    label: '代を出す　具足の繕い', hold: 0, help: { kan: -0.01, hp: 1 }, thanks: '急いで繕いましたぞ。お主の具足も締め直しておいた', open: '具足師が足軽の具足を繕っている', end: '繕いの品が上がった' },
  fushin: { name: '普請', ph: [0, 1], cast: ['townsman', 'townsman', 'elder'], names: ['人足', '人足', '棟梁'], move: 'work', spots: 'gyosho', dur: 70, rain: 0,
    lines: ['えいさ、えいさ', 'そっちを持ち上げい！', '日暮れまでに柱を立てるぞ'],
    label: '手伝う　普請', hold: 1.6, help: { kan: 0.01 }, thanks: 'よう手伝うてくだされた。少ないが手間賃じゃ', open: '家の普請をしている。人手が足りないようだ', end: '柱が立った' },
  mizukumi: { name: '水汲み', ph: [0], cast: ['townsman', 'kid'], names: ['女房', '子ども'], move: 'work', spots: 'hayashi', dur: 45,
    lines: ['朝の水は冷たいのう', '桶が重いよ'],
    label: '運ぶ　水桶', hold: 1.0, help: { breath: 1 }, thanks: 'まあ、お侍さまに運ばせてしもうて', open: '井戸端で水を汲んでいる', end: '水汲みが終わった' },
  maigo: { name: '迷子', ph: [1, 2], cast: ['kid'], names: ['迷子'], move: 'stand', spots: 'kenka', dur: 60,
    lines: ['おっ母ぁ……おっ母ぁはどこ……'],
    label: '親を探す　迷子', hold: 0.8, help: { kan: 0.005 }, thanks: '坊！　探したんじゃよ。お侍さま、ありがとうございます', open: '子どもが泣いている。迷子のようだ', end: '迷子の親が見つかった' },
  otoshimono: { name: '落とし物', ph: [0, 1, 2], cast: ['merchant'], names: ['旅人'], move: 'stand', spots: 'gyosho', dur: 50,
    lines: ['財布が無い……どこで落としたか', 'このあたりで巾着を見なんだか'],
    label: '探す　落とし物', hold: 1.4, help: { kan: 0.02 }, thanks: 'これじゃ、これじゃ！　礼をさせてくだされ', open: '旅人が落とし物を探している', end: '旅人はあきらめて去った' },
  yobikomi: { name: '呼び込み', ph: [0, 1, 2], cast: ['merchant'], names: ['物売り'], move: 'stand', spots: 'ichi', dur: 50,
    lines: ['焼き餅、焼き餅！　ほかほかじゃ', '草鞋に笠、旅の支度はここで'],
    label: '買う　焼き餅', hold: 0, help: { kan: -0.004, breath: 1 }, thanks: 'まいどあり！　熱いうちにどうぞ', open: '物売りが呼び込みをしている', end: null },
  uranai: { name: '占い', ph: [1, 2], cast: ['elder', 'samurai'], names: ['易者', '若侍'], move: 'stand', spots: 'hayashi', dur: 50,
    lines: ['ふむ……西に吉と出ておる', 'まことか。次の戦は勝てるか'],
    label: '見てもらう　占い', hold: 0, help: { kan: -0.003 }, thanks: 'お主の相は……槍で名を上げる相じゃ。ただし馬に気をつけよ', open: '辻で易者が若侍を占っている', end: '易者は店をたたんだ' },
  ganakake: { name: '願掛け', ph: [0, 1], cast: ['elder', 'townsman'], names: ['母', '娘'], move: 'stand', spots: 'hayashi', dur: 45,
    lines: ['どうか、せがれが無事に戻りますように', '兄さまは必ず戻ってきます'],
    label: '声を掛ける　願掛け', hold: 0, help: { breath: 1 }, thanks: 'お侍さまも戦に？　どうかご無事で', open: '母と娘が戦に出た息子の無事を祈っている', end: null },
  yomawari: { name: '夜回り', ph: [3], cast: ['townsman', 'elder'], names: ['夜回り', '夜回り'], move: 'pass', spots: 'abare', dur: 50, speed: 0.6,
    lines: ['火の用心、さっしゃりましょう', '戸締まり用心'],
    open: '夜回りが拍子木を打って回っている', end: null },
  niguruma: { name: '荷車が止まった', ph: [0, 1], cast: ['townsman', 'townsman'], names: ['車力', '車力'], move: 'work', spots: 'gyosho', dur: 55,
    lines: ['車輪がぬかるみにはまった！', 'せーの、押せ！'],
    label: '押す　荷車', hold: 1.6, help: { kan: 0.008 }, thanks: '助かった、これで日暮れまでに問屋へ着ける', open: '荷車がぬかるみにはまって動かない', end: '荷車はなんとか動き出した', rainBoost: 1 },
  amayadori: { name: '雨宿り', ph: [0, 1, 2], cast: ['merchant', 'townsman', 'kid'], names: ['商人', '町人', '子ども'], move: 'stand', spots: 'ichi', dur: 50, rain: 1,
    lines: ['ひどい降りじゃのう', '火縄が湿ってしまうわい', 'いつ止むんじゃろう'],
    open: '軒下で人が雨宿りしている', end: '雨宿りの人は散って行った' },
  uwasa: { name: '噂話', ph: [1, 2], cast: ['elder', 'merchant'], names: ['年寄り', '商人'], move: 'stand', spots: 'hayashi', dur: 50,
    lines: ['聞いたか、東の国境に敵が出たそうな', '米の値がまた上がるぞ', '殿はまた戦をなさるおつもりじゃ'],
    label: '話を聞く　噂話', hold: 0, help: { breath: 1 }, thanks: 'お侍さまの方が詳しかろうに。気をつけてくだされ', open: '年寄りと商人が噂話をしている', end: null },
  mochitsuki: { name: '餅つき', ph: [0, 1], cast: ['townsman', 'townsman', 'kid'], names: ['つき手', '返し手', '子ども'], move: 'work', spots: 'hayashi', dur: 60, seasons: ['冬', '秋'],
    lines: ['よいしょ！', 'はい！', 'つきたての餅じゃ'],
    label: 'つく　餅', hold: 1.2, help: { breath: 1, hp: 1 }, thanks: 'うまい具合につけましたな。一つ持って行ってくだされ', open: '餅つきをしている', end: '餅がつき上がった' },
  hanami: { name: '花見', ph: [1, 2], cast: ['townsman', 'townsman', 'elder'], names: ['町人', '町人', '年寄り'], move: 'stand', spots: 'hayashi', dur: 60, seasons: ['春'], rain: 0,
    lines: ['見事に咲いたもんじゃ', '戦が無ければ毎日こうして飲めるのにのう'],
    label: '加わる　花見', hold: 0, help: { breath: 1 }, thanks: 'さあ一杯。お侍さまも戦の疲れを癒してくだされ', open: '町人が花見をしている', end: '花見の衆は帰って行った' },
  bonodori: { name: '盆踊りの稽古', ph: [2, 3], cast: ['townsman', 'kid', 'elder'], names: ['町人', '子ども', '年寄り'], move: 'work', spots: 'hayashi', dur: 60, seasons: ['夏'], rain: 0,
    lines: ['手はこう、足はこう', '盆には死んだ者が帰ってくる'],
    open: '盆踊りの稽古をしている', end: null },
  yukikaki: { name: '雪かき', ph: [0, 1], cast: ['townsman', 'townsman'], names: ['町人', '町人'], move: 'work', spots: 'gyosho', dur: 55, seasons: ['冬'],
    lines: ['よう積もったのう', '軒の雪を落とさんと潰れるぞ'],
    label: '手伝う　雪かき', hold: 1.4, help: { kan: 0.005 }, thanks: 'これで店が開けられます。ありがとうございます', open: '店先で雪をかいている', end: '雪をかき終えた' },
};

// 起こしてよいかを決める（時刻・季節・雨）
export function smallOk(id, ph, season, rain) {
  const S = SMALL[id];
  if (!S || !S.ph.includes(ph)) return false;
  if (S.seasons && !S.seasons.includes(season)) return false;
  if (S.rain === 1 && !rain) return false;
  if (S.rain === 0 && rain) return false;
  return true;
}

// 出来事を始める。lib は town_events.js の { cast, pickSpot, announce, unpark, SPOTS }
export function smallStart(rt, id, lib) {
  const S = SMALL[id], E = rt.flags.ev;
  const cs = lib.cast(rt, S.cast.length, S.cast);
  if (!cs) return false;
  const spot = lib.pickSpot(rt, lib.SPOTS[S.spots] || lib.SPOTS.kenka);
  const cur = E.cur = { type: id, small: true, spot, cast: cs, t: 0, dur: S.dur, sayT: 2, beat: 0, k: 0 };
  const n = cs.length;
  if (S.move === 'pass') {
    // 通りの端（spot の南 26m）から北へ歩き抜ける。表の通りは x≒0 を南北に走る
    const dir = Math.random() < 0.5 ? 1 : -1;
    cur.from = { x: spot.x, z: spot.z - dir * 26 }; cur.to = { x: spot.x, z: spot.z + dir * 30 };
    cs.forEach((P, i) => {
      const off = (i % 2 ? 0.6 : -0.6) * (n > 1 ? 1 : 0), back = Math.floor(i / 2) * 1.6;
      lib.unpark(P, { x: cur.from.x + off, z: cur.from.z - dir * back }, dir > 0 ? 0 : Math.PI);
      P.g.order = 'move'; P.g.dest = { x: cur.to.x + off, z: cur.to.z - dir * back };
      if (S.speed) { P.g.speed0 = P.g.speed0 ?? P.g.speed; P.g.speed = (P.g.speed0 || 1.2) * S.speed; }
    });
    // 関わる所は歩いて行く人の所
    cur.spot = { x: cs[0].u.pos.x, z: cs[0].u.pos.z }; cur.follow = cs[0];
  } else if (S.move === 'chase') {
    const a = Math.random() * 6.28;
    cur.run = { x: spot.x + Math.sin(a) * 28, z: spot.z + Math.cos(a) * 28 };
    lib.unpark(cs[0], { x: spot.x, z: spot.z }, a);
    cs[0].g.order = 'move'; cs[0].g.dest = cur.run;
    if (cs[1]) { lib.unpark(cs[1], { x: spot.x - Math.sin(a) * 5, z: spot.z - Math.cos(a) * 5 }, a); cs[1].g.order = 'move'; cs[1].g.dest = cur.run; }
    cur.follow = cs[0];
  } else {
    // stand・work：輪になって向き合う
    cs.forEach((P, i) => {
      const a = (i / n) * Math.PI * 2, r = n > 1 ? 0.9 : 0;
      const at = { x: spot.x + Math.sin(a) * r, z: spot.z + Math.cos(a) * r };
      lib.unpark(P, at, Math.atan2(spot.x - at.x, spot.z - at.z) || 0);
    });
  }
  cs.forEach((P, i) => { P.u.name = S.names[i] || S.names[0]; });
  lib.announce(rt, cur, S.open, S.name);
  // 前に助けた出来事の人は「先日はどうも」と言う（一度だけ）
  try {
    const D = domOf(rt.G), memo = D.townMemo || [];
    const at = memo.indexOf(id);
    if (at >= 0 && S.label) { memo.splice(at, 1); cur.sayT = 1.5; cur.memoLine = true; }
  } catch (_) { /* 覚えが読めなくても出来事は進める */ }
  return true;
}

export function smallTick(rt, cur, dt, finish) {
  const S = SMALL[cur.type];
  const p = rt.player.u.pos;
  if (cur.follow && !cur.follow.away) { cur.spot.x = cur.follow.u.pos.x; cur.spot.z = cur.follow.u.pos.z; rt.marker && rt.marker('mk-ev', { x: cur.spot.x, z: cur.spot.z }, S.name); }
  const d = Math.hypot(cur.spot.x - p.x, cur.spot.z - p.z);
  cur.sayT -= dt; cur.beat -= dt;
  if (d < 24 && cur.sayT <= 0 && !rt.choice) {
    cur.sayT = 7 + Math.random() * 2;
    if (cur.memoLine) { cur.memoLine = false; rt.say(cur.cast[0].u.name, 'あ、先日のお侍さま。その節はどうも', 2.6); return; }
    const i = cur.k++ % S.lines.length, who = cur.cast[i % cur.cast.length];
    rt.say(who.u.name, S.lines[i], 2.4);
  }
  if ((S.move === 'work' || S.move === 'stand') && cur.beat <= 0) {
    cur.beat = S.move === 'work' ? 1.1 + Math.random() * 0.4 : 2.5 + Math.random() * 2;
    const P = cur.cast[Math.floor(Math.random() * cur.cast.length)];
    if (P && !P.away) P.u.strikeT = 0.3;
  }
  if (S.move === 'pass' || S.move === 'chase') {
    // 着いたら終わり（追う方は少し遅れて着く）
    const lead = cur.cast[0];
    if (lead && lead.g.dest && Math.hypot(lead.u.pos.x - lead.g.dest.x, lead.u.pos.z - lead.g.dest.z) < 1.5) cur.t = Math.max(cur.t, S.dur);
  }
  if (cur.t > S.dur) { restoreSpeed(cur); finish(rt, S.end); }
}

function restoreSpeed(cur) {
  for (const P of cur.cast || []) if (P.g.speed0 != null) { P.g.speed = P.g.speed0; P.g.speed0 = null; }
}

// 関わる（褒美は小さく）。払う出来事は銭が足りない時は断られる
export function smallHelp(rt, finish) {
  const E = rt.flags.ev, cur = E.cur, G = rt.G, pl = rt.player;
  if (!cur || !cur.small || cur.done || rt.choice) return;
  const S = SMALL[cur.type], h = S.help || {};
  if (h.kan && h.kan < 0 && (G.kan || 0) < -h.kan) { rt.hud.flash('銭が足りない'); return; }
  if (h.kan) G.kan = Math.round(((G.kan || 0) + h.kan) * 1000) / 1000;
  if (h.breath && pl.breath != null) pl.breath = pl.maxBreath || 100;
  if (h.hp && pl.u.maxHp) pl.u.hp = pl.u.maxHp;
  const who = cur.cast[cur.cast.length > 1 && S.move === 'chase' ? 1 : 0];
  rt.say(who ? who.u.name : S.name, S.thanks, 3.5);
  const mon = h.kan ? Math.round(Math.abs(h.kan) * 1000) : 0;
  rt.hud.flash(S.name + (h.kan > 0 ? `　礼に${mon}文` : h.kan < 0 ? `　${mon}文を出した` : ''));
  // 町の小さな覚え：助けた人は次の帰りに「先日はどうも」と言う（覚えは八つまで）
  try {
    const D = domOf(G);
    const memo = D.townMemo || (D.townMemo = []);
    if (!memo.includes(cur.type)) memo.push(cur.type);
    if (memo.length > 8) memo.shift();
  } catch (_) { /* 覚えが書けなくても出来事は進める */ }
  restoreSpeed(cur);
  finish(rt, null);
}

// 関わる所（町の衆の頭の上）。label のある出来事だけ
export function smallInteracts(rt, finish) {
  for (const id of Object.keys(SMALL)) {
    const S = SMALL[id];
    if (!S.label) continue;
    rt.addInteract('ev-' + id, () => {
      const cur = rt.flags.ev && rt.flags.ev.cur;
      return cur && cur.type === id && !cur.done ? cur.spot : null;
    }, S.label, () => smallHelp(rt, finish), { r: S.move === 'chase' ? 2.6 : 3.4, hold: S.hold || 0 });
  }
}
