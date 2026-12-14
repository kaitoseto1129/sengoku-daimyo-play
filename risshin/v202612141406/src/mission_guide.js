// 任務の手引き。印・形・材質は使い回し、行き先と進みは半秒ごとに読む。
import { S } from './settings.js';
import { intelText } from './battle_intel.js';
import { deckAt } from './floors.js';
import { sightScreenUnit } from './battle_sight.js';
import { noOps } from './speech_clean.js';
import { sfx } from './audio.js';

// 桶狭間より後は、教えの設定によらず行き先と目的だけにする。
function fieldGuide(rt) {
  return !rt.def.town && !rt.def.dojo && rt.def.missionStyle !== 'lesson' && rt.def.missionStyle !== 'raid';
}

function fieldText(text) {
  return noOps(String(text || '').replace(/「はなす」を\s*おそう/g, '話を聞け'))
    // 共通の言い換えで残る指の動かし方も、案内には含めない。
    .replace(/[^。！？、\n]*(?:触る|触れ|指で|指を|親指|釦|ボタン|キー|クリック|なぞ|おそう|押す|押して|押し続け)[^。！？、\n]*/g, '')
    .replace(/^[。！？、\s]+|[、\s]+$/g, '').replace(/、。/g, '。').trim();
}

function init(rt) {
  // 行き先の形は画面の印一つにまとめ、地面には重ねない。
  return rt.missionGuide = { marker: null, closeEnemy: null,
    closeEnemyFilter: (enemy) => !enemy.fleeing && !enemy.woundOut && !enemy.civ && !enemy.isStruct &&
      Math.abs(enemy.pos.y - rt.player.u.pos.y) < 2 && !rt.army.wallBetween(rt.player.u.pos, rt.player.u.team, enemy.pos) && sightScreenUnit(rt, enemy),
    pos: { x: 0, y: 0, z: 0 }, objective: null, waitObjective: { id: '_wait', kind: 'guide', text: '組のそばで槍を構えよ', state: '', t: -99 }, notifiedKey: '', distance: 0, label: '', floorHint: '', scan: 0, draw: 0, key: '', best: Infinity, progress: '',
    stalled: 0, lastSay: -99, spoken: new Set() };
}

// 札・印・声で共有する、今の一件。時間だけで下知を入れ替えない。
export function currentObjective(rt) {
  let main = null, order = null, other = null;
  for (const o of rt.objectives) {
    if (o.state || o.kind === 'note') continue;
    if (o.kind === 'main') { if (!main || (o.t ?? 0) >= (main.t ?? 0)) main = o; }
    else if (o.kind === 'order') { if (!order || (o.t ?? 0) >= (order.t ?? 0)) order = o; }
    else if (!other || o.progress && !other.progress) other = o;
  }
  if (rt.def.sideTaskAfter && main) return main;
  return order && (!main || order.progress || (order.t ?? 0) >= (main.t ?? 0)) ? order : main || order || other;
}

// 待機の札と地面の印は、現在の持ち場と同じ到着判定を使う。
const K1212_3G = typeof location === 'undefined' || !/[?&]k1212_3=0/.test(location.search);
export function missionWaitReached(rt) {
  const g = rt.missionGuide, m = g?.marker;
  if (!m || g.objective !== currentObjective(rt) || m.guidePerson ||
      !(m.waitAction || m.waitGuide || /^(wait|guard)$/.test(m.guideArea))) return null;
  const lv = !m.guideDestination && typeof m.pos === 'function' && K1212_3G ? m.pos() : null;   // 物差し 3：動く印はピンと同じ今の位置で着いたと見る
  const pos = m.guideDestination?.() || (lv && Number.isFinite(lv.x) ? lv : g.pos), p = rt.player.u.pos;
  return m.waitArrived?.() ?? Math.hypot(pos.x - p.x, pos.z - p.z) < (rt.def.defendGuideRadius?.(rt, m) ?? m.guideRadius ?? 8);
}

// 「つけ」だけの下知も、実際について行く一人と札をそろえる。
export function missionFollowTarget(rt, heading = rt.def.missionHeading?.(rt) || currentObjective(rt)?.text || '') {
  // K564（11/21 クラウド29）：進軍の一行（march_open.js）は、前を歩く列のいちばん近い兵について行く印にする。
  //   前は行き先の印が無く、岐阜で bot が段の札が出るまで二十秒その場に立った（全64戦の通しの「止まり」）。列が着いたら印は消える
  const mg = rt.flags?.marchG;
  if (mg && !mg._marchDone && heading.trim() === '前の列に続き、道を陣へ進め') {
    const me = rt.player.u; let best = null, bd = 1e9;
    for (const u of mg.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  if (!/^(?:つけ|続け|(?:味方|仲間|この人|[^。！？、]+の旗)について(?:いけ|行け|いく)?|[^。！？、]+に続け)[。！]?$/.test(heading.trim())) return null;
  const m = rt.missionGuide?.marker;
  const u = (typeof m?.guidePerson === 'function' ? m.guidePerson() : m?.guidePerson) ||
    rt.def.missionAlly?.(rt) || rt.hostGroup?.leader;
  return u?.alive && !u.gone && !u.fleeing && !u.woundOut && u !== rt.player.u && u.team === rt.player.u.team ? u : null;
}

// 任務は右上の一行。待機と火付けは実際の判定に合わせる。
export function missionCaption(rt, title = currentObjective(rt)?.text || '') {
  let heading = (rt.def.missionHeading?.(rt) || title).replace(/(?:赤い印|▼)の(?:兵|敵)を(?:倒せ|たおせ)/g, 'この敵をたおせ');
  // 桶狭間は目的の一行を保つ。接近や間合いは頭上の▼の形だけで示す。
  if (rt.def.missionStyle === 'raid') return heading;
  if (rt.def.missionStyle === 'lesson') {
    // 間合い・命中・討ち取りは本人の▼で返し、任務の一行は保つ。
    return heading;
  }
  if (rt.def.missionStyle === 'ford') return heading;
  // 討つ任務も、届くまでは移動の印と同じ一行にする。
  if (!rt.def.town && !rt.def.dojo && /▼.*(?:たおせ|倒せ)/.test(heading)) {
    const p = rt.player, enemy = rt.army.missionMarkedEnemy || rt.def.missionSignTarget?.(rt);
    if (p.inRange && p.rangeCueTarget?.alive && p.rangeCueTarget.team !== p.u.team) return '▼の敵をたおせ';
    if (enemy?.alive && Math.hypot(enemy.pos.x - p.u.pos.x, enemy.pos.z - p.u.pos.z) < 7) return '▼の敵へ近づけ';
    // 遠い間も相手の名で言う。画面に無い「矢印」という字は使わない（テストプレイの声 10/24）。
    return heading;
  }
  if (rt.def.missionStyle === 'lesson' || rt.def.missionStyle === 'raid') return heading;
  if (/^(敵をたおす|ここで待つ|火をつける)$/.test(heading)) return heading;
  const fireMarker = rt.missionGuide?.marker;
  if (fireMarker?.guideSymbol === 'fire') {
    const action = rt.nearestInteract();
    if (action?.id === fireMarker.id && /火/.test(action.label)) return '火をつける';
  }
  // 全戦の任務で場所・相手・行いを保つ。距離と到着は印で示す。
  return goalText(rt, heading);
}

// 案内の札と声では英字の操作説明を畳む。任務の原文は変えない。
// 12/04 kaito 宇佐山⑫（全戦共通）「押し返すのが無理な兵力差なら、任務は『生き残る』『〇〇まで持ちこたえる』に」：
//   両軍の人数の棒（hud_army.js の lastA＝本人の側・lastB＝相手）で敵が三倍を超える間は、任務の『押し返せ』を『食い止め、生き残れ』に言い換える
//   （二倍を切るまで戻さない＝札が揺れない）。判定と一覧の原文は変えない。?k1204odds=0 で前。
const ODDS_OFF = typeof location !== 'undefined' && /[?&]k1204odds=0\b/.test(location.search);
function hopeless(rt) {
  const a = rt.hud?.lastA || 0, b = rt.hud?.lastB || 0;
  if (ODDS_OFF || !a || !b || rt.def?.town || rt.def?.dojo) return false;
  if (b >= a * 3) rt._k1204odds = true; else if (b < a * 2) rt._k1204odds = false;
  return !!rt._k1204odds;
}
export function oddsText(rt, text) {
  if (!text || !/押し返/.test(text) || !hopeless(rt)) return text;
  return text.replace(/を押し返せ[！!]?/g, 'を食い止め、生き残れ').replace(/押し返せ[！!]?/g, '食い止め、生き残れ')
    .replace(/を押し返す/g, 'を食い止め、生き残る').replace(/押し返し、/g, '食い止め、');
}

export function goalText(rt, text) {
  const plain = intelText(rt, oddsText(rt, text));
  const label = (fieldGuide(rt) ? fieldText(plain) : plain)
    // 言葉は当時の漢字のまま（「ほらの音」「たおせ」「つく」に開かない。九7・11/6 共通の係）。「＝」の説明の形だけ文に直す
    .replace(/(?:赤い印|▼)の(?:兵|敵)を(?:倒せ|たおせ)/g, '目の前の敵を討て')
    .replace(/陣太鼓の早打ち＝総懸かり/g, '陣太鼓の早打ちで総懸かり').replace(/法螺貝と退き太鼓＝退け/g, '法螺貝と退き太鼓で退け')
    .replace(/近づいて話す/g, 'この人と話す')
    .replace(/（[^）]*[A-Za-z][^）]*）/g, '').replace(/[A-Za-z]+/g, '操作');
  if (fieldGuide(rt)) return label || '組頭のそばで構えよ';   // 11/8 critic60 八王子（九7）：「下知を待つ」の言い方は使わない   // 「味方」の字を出さない（五1・11/6 共通の係）
  return label.replace(/組頭の旗へ進み、下知を聞け|この旗へ進め/g, '組頭の旗へ進め')
    .replace(/組の旗に続け[。．](?:敵が来たら構えよ|見張りには構えよ)/g, '組の旗に続け')
    .replace(/組の旗に続け。道をふさぐ敵を倒せ/g, '組の旗に続け');
}

// 短い札だけ言い換え、任務の判定や一覧の原文は保つ。
export function taskText(rt, text) {
  const label = goalText(rt, rt.def.taskText?.(rt, text) || text);
  return !fieldGuide(rt) && /旗についていけ/.test(label) && rt.guideEnemyShown && rt.guideEnemy?.alive ? '敵をたおせ' : label;
}

// 任務札と行き先で同じ呼び方を使う。
export function destinationText(rt, text) {
  const g = rt.missionGuide;
  // 戦固有の短い行動を、難しい地名や役目の名前で引き延ばさない。
  if (rt.def.keepDestinationTask) return text;
  if (fieldGuide(rt)) {
    const task = goalText(rt, text);
    // 行動をそのまま出す戦では、印の名前に「へ」を足して二重にしない。
    if (rt.def.keepDestinationTask) return task;
    if (!g?.marker || g.objective !== currentObjective(rt)) return task;
    const name = fieldText(markerName(g.marker)).replace(/[（(].*$/, '').replace(/へ\s*$/, '').trim();
    return name && !task.includes(name) ? `${name}へ。${task}` : task;
  }
  if (!rt.def.keepTaskLabel && rt.guideEnemyShown && rt.guideEnemy?.alive) return '敵をたおせ';
  if (!g?.marker || g.objective !== currentObjective(rt)) return text;
  if (/倒せ|たおせ|たおす|討ち取|崩せ|敵.*止め|敵.*押し返/.test(text)) return text;
  if (g.marker.guideArea === 'wait') {
    const reached = g.distance < (g.marker.guideRadius || 8);
    return rt.def.waitOrderLabel?.(rt, reached) || (reached ? 'ここで まて' : g.marker.guideFlag ? '旗へ すすめ' : 'ここへ進もう');
  }
  if (g.marker.guideArea === 'retreat') return g.distance < (g.marker.guideRadius || 3) ? text : 'ここへ戻る';
  if (g.marker.guidePerson) {
    if (!g.marker.guideTalk) return 'この人に 近づこう';
    const it = rt.nearestInteract();
    const pos = it && (typeof it.pos === 'function' ? it.pos() : it.pos);
    return it && !it.hold && /話す|話を聞く/.test(it.label) && pos &&
      Math.hypot(pos.x - g.pos.x, pos.z - g.pos.z) < 1 ? '「はなす」を おそう' : goalText(rt, g.marker.guideName || `${g.label.split(/[（(・　 ]/)[0]}へ`);
  }
  const name = g.label;
  if (g.marker.entrance && /門/.test(text) && !/戻|退|逃|閉|しめ|守|止め/.test(text)) return 'もんへ すすめ';
  if (/旗|組の列/.test(name)) {
    // 退避の下知を、到着の区別がない行き先名に縮めない。
    if (/にげ|逃げ|退避/.test(text)) return g.distance < (g.marker.guideRadius || 3) ? 'ここで かまえる' : 'はたまで にげろ';
    return /旗についていけ/.test(text) ? '旗についていけ' : 'この旗へ';
  }
  if (/門/.test(name) && !/戻|退|逃|閉|しめ|守|止め|枠/.test(text)) return 'もんへ すすめ';
  return text;
}

// 印の名が「〜へ進め」「〜へ戻る」の形の戦がある。「進めへ進め」「戻るの印を見よ」と重ねないよう、場所の名だけを返す。
export function spotName(label) {
  return String(label || '').replace(/(?:へ|に|を)?(?:進め|進む|行け|向かえ|走れ|急げ|退け|戻れ|戻る)$/, '').replace(/[へに]$/, '');
}

export function markerName(m) {
  const name = typeof m.label === 'function' ? m.label() : m.label;
  return typeof name === 'string' && name.trim() && !/^(null|undefined)$/.test(name.trim()) ? name.trim().replace(/（[^）]*[A-Za-z][^）]*）/g, '').replace(/[A-Za-z]+/g, '操作') : '';
}

// 道をふさぐ近い敵だけ。壁の向こうや別の階の敵で案内を消さない。
export function navigationEnemy(rt) {
  const g = rt.missionGuide, m = g?.marker, enemy = g?.closeEnemy;
  if (!m || m.person || m.guidePerson || m.guideArea || m.waitGuide || rt.def.town || rt.def.dojo ||
      g.objective !== currentObjective(rt) || rt.player.weapon === 'gun' || rt.player.weapon === 'bow') return null;
  return enemy?.alive && !enemy.gone && !enemy.fleeing &&
    rt.def.navigationEnemyAllowed?.(rt, enemy) !== false &&
    Math.hypot(enemy.pos.x - rt.player.u.pos.x, enemy.pos.z - rt.player.u.pos.z) < 4.5 && sightScreenUnit(rt, enemy) ? enemy : null;
}

function select(rt, g) {
  g.closeEnemy = rt.def.town || rt.def.dojo ? null : rt.army.nearestEnemy(rt.player.u, 4, g.closeEnemyFilter);
  // 11/20 K472：共通の待ちの札（「組のそばで槍を構えよ」）は何も起きない指図なので、導く目標にしない。戦ごとに言葉を替えた待ちの札は残す。
  const objective = g.objective = currentObjective(rt) || (!rt.over && !rt.def.town && !rt.def.dojo && g.waitObjective.text !== '組のそばで槍を構えよ' ? g.waitObjective : null);
  let best = null, score = -Infinity;
  const preferred = rt.def.guideMarker?.(rt);
  const explicit = typeof rt.def.guideMarker === 'function';
  for (const m of rt.markers) {
    // 敵の現在地へ向く矢印は出さない。旗と指物を自分で探す。
    if (!objective || objective === g.waitObjective || m.intelHidden || (explicit && !preferred) || m.red || (m.group && m.group.team !== 0) || m.noGuide || m.id === 'horse-loose' || m.id === 'focus' || /^taisho_/.test(m.id) || (m.group && !m.group.count)) continue;
    const own = rt.objectives.find((o) => o.id === m.id);
    if (own?.state) continue;
    const p = typeof m.pos === 'function' ? m.pos() : m.pos;
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    const label = fieldGuide(rt) ? fieldText(markerName(m)) : markerName(m);
    if (!label) continue;
    const name = label.split(/[（(・　 ]/)[0];
    const matches = m.id === objective.id || (m.id === '_col' && /列|離れるな|先手につ/.test(objective.text)) || (name.length >= 2 && objective.text.includes(name));
    const priority = typeof m.guidePriority === 'function' ? m.guidePriority() : (m.guidePriority || 0);
    // 段の道案内と戦ごとの指定は、その任務へ向かう途中の目印。無関係な印へは向けない。
    if (!matches && m.id !== preferred && !priority && !['dp', 'next', 'turn'].includes(m.id)) continue;
    if (own && own !== objective) continue;
    let s = (matches ? 100 : 0) + priority;
    if (m.guideNearest) s -= Math.hypot(p.x - rt.player.u.pos.x, p.z - rt.player.u.pos.z) * 0.1;
    if (m.id === preferred) s += 300;
    if (s > score) { score = s; best = m; g.pos.x = p.x; g.pos.z = p.z; g.pos.y = p.y ?? rt.world.heightAt(p.x, p.z); }
  }
  g.marker = best;
  g.label = best ? fieldGuide(rt) ? fieldText(markerName(best)) : markerName(best) : '';
  const u = rt.player.u.pos;
  const dy = g.pos.y - u.y;
  const upper = best && deckAt(g.pos.x, g.pos.z, g.pos.y) !== null;
  const lower = best && deckAt(u.x, u.z, u.y) !== null;
  g.floorHint = best && !best.groundGuide && Math.abs(dy) > 2 && (upper || lower) ? dy > 0 ? '上の階へ登る' : '下の階へ降りる' : '';
  const key = objective ? `${objective.id}|${goalText(rt, objective.text).replace(/[0-9０-９]+/g, '数')}|${best?.id || ''}|${g.floorHint}` : '';
  if (key !== g.key) {
    g.key = key; g.best = Infinity; g.stalled = 0;
  }
  const distance = best ? typeof best.routeDistance === 'function' ? best.routeDistance() : Math.hypot(g.pos.x - rt.player.u.pos.x, g.pos.z - rt.player.u.pos.z) : 0;
  g.distance = distance;
  // 11/19 クラウド29（司令塔の決め・K175 共通）：字幕を出さない戦（ほぼ全戦）では『着いたら組頭が声』の rt.say が無音で、行き先の印に着いても六秒なにも起きなかった。
  //   印へ初めて八歩の内に着いた時、太鼓の短い音を一度だけ鳴らす（字・札・矢は足さない。待つ印・説明の段・町・道場は鳴らさない）
  if (best && !best.waitGuide && !best.waitAction && !best.noArriveSound && !rt.def.town && !rt.def.dojo && !rt.def.noArriveSound && rt.phase !== 'brief' && !rt.over && rt.player.u.alive && distance <= 8) {
    const ak = (best.id || '') + ':' + Math.round(g.pos.x / 5) + ',' + Math.round(g.pos.z / 5);
    g.arrived ||= new Set();
    if (!g.arrived.has(ak)) { g.arrived.add(ak); if (rt.t - (g.arriveSndT ?? -99) > 4) { g.arriveSndT = rt.t; sfx('taiko', 0.45); } }
  }
  const progress = objective?.progress || '';
  const fighting = !!g.closeEnemy;
  if (!best || distance < g.best - 2 || progress !== g.progress || fighting) {
    g.best = distance; g.stalled = 0;
  } else g.stalled += 0.5;
  g.progress = progress;
  // 台詞が出ている時や順番待ちには割り込まない。任務ごとに一度、八秒以上あける。
  if (fighting || S.reduceGuidance || rt.over || rt.choice || !rt.player.u.alive || g.stalled < 20 || g.spoken.has(key) || rt.t - g.lastSay < 8 ||
    (rt._sayGate || 0) > rt.t || rt.hud.subT > 0 || rt.hud.subQ.length) return;
  const spot = spotName(g.label);
  const text = g.floorHint ? `${spot}は${g.floorHint}。${goalText(rt, objective.text)}` :
    distance > 5 ? `${spot}へ進め。${goalText(rt, objective.text)}` : goalText(rt, objective.text);
  g.spoken.add(key); g.lastSay = rt.t;
  rt.hud.say(rt.G.lord ? '近習' : '組頭', text, 4, false, { task: true, goalKey: key });
}

// 行き先は既存のピン一本で示し、足元の矢印を重ねない。
export function missionGuideTick(rt, dt) {
  let g = rt.missionGuide;
  if (!g) g = init(rt);
  if ((g.scan -= dt) <= 0) { g.scan = 0.5; select(rt, g); }
  const active = !rt.over && rt.player.u.alive && !rt.choice && !rt.player.camShot &&
    rt.phase !== 'wait' && !(rt.prelude && rt.prelude !== 'done');
  if (g.key !== g.notifiedKey && active && rt.ready && rt.t - g.lastSay >= 8) {
    g.notifiedKey = g.key;
    if (g.key) {
      g.lastSay = rt.t;
      rt.hud.goalChanged(rt, g);
    }
  }
}

export function missionGuideDispose(rt) {
  rt.missionGuide = null;
}
