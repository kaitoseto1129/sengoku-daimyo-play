// 行き先は旗。画面外では端の方向矢印に同じ旗を添える。
//   戦の定義の missionPin(rt) が { x, z, r } を返す間だけ立てる（r＝着いたとみなす半径。定義の判定と同じ値を返す）。
//   待つ場所は着いても残す。印と投影用の点は一つを使い回す。
// K1397（kaito 12/23「ミッション終わって出てくるチェックも二個出てくる時があるから一つにして」）：ピンの上の✓は出さず、真ん中の済みの判（guide_1218.js）一つだけ。?k1397=0 で前
const K1397 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1397') : /[?&]k1397=0/.test(location.search));
import { HAN, HAN_IN, K1495, K1496, yaD } from './k1495_iro.js';
import { SHUIN, shuin, SUMI1 } from './shuin.js';
import * as THREE from 'three';
import { onBattleExit } from './f63_leak.js';
import { VIEW, safeInsets } from './viewport.js';
import { updateFollowGuide } from './mission_follow.js';
import { kumiFollow } from './kumi_lead.js';
import { missionWaitReached } from './mission_guide.js';
import { groundAt } from './floors.js';
import { drawMissionGround } from './mission_ground.js';
import { drawDestArrow, hideDestArrow } from './mission_arrow.js';
import { keyCap, g18css, stampShowing } from './guide_1218.js';
import { K1348 } from './mission_icons.js';
import { K1475 } from './k1475.js';
import { isEn as isEnPin, tr as trPin } from './i18n.js';
const F91PIN = typeof location !== 'undefined' && /[?&]f91pin=1(&|$)/.test(location.search);   // 12/28 F91：英語で火付け・話すの札の字が一コマ日本語になる→辞書を通す（既定切）
const pinTr = (t) => (F91PIN && t && isEnPin() ? trPin(t) : t);
import { K1510 } from './k1510.js';
import { kazeTick } from './k0102_kaze.js';
import { K1380 } from './k1268_arrow.js';   // K1380：行き先の▼と端の矢印はやめ、ピンと地面の薄い矢印だけ
import { V1218, cardThru, edgeTurn, STICK_RECT } from './play_voice_1218.js';   // 12/18 遊んだ人の声（?v1218=0 で前）
import { cameraWallBlocked, inouSignVisible, inouSignHeight, sightScreenUnit } from './battle_sight.js';
import { pinGuideOn, missionTarget, markedEnemy, target, updateEnemyTarget, goalPoint, goalDirection, ET, etBegin, etEnd } from './mission_pin_target.js';
const K1210_WAKU = typeof location === 'undefined' || !/[?&]k1210waku=0(&|$)/.test(location.search);
// 12/28 あいみ「ピンみたいなやつが何を表しているのかがわからない。矢印があるからじゅうぶん」：行き先を指すだけのピンは出さず、地面の矢印（k1510.js）一つにする。
//   話す・火を付ける・手当て・守る・門・曲がり角・戸口は、押す札や場所の輪を兼ねるので残す。小地図の印も残す。?k1228pin=0 で前
const NOPIN = typeof location !== 'undefined' && !/[?&]k1228pin=0(&|$)/.test(location.search);
let approachTok = 0;   // 印の近づきの基準を覚える戦の番号
export { pinGuideOn, missionTarget, markedEnemy };   // 前からの読み込み口（hud_cards・field_map・field_signs）はそのまま

// 旗と見分けられる吹き出しを、本人の頭上に固定する。
export const TALK_SIGN = '<path d="M12 8H68V43H47L34 59V43H12Z" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="6" stroke-linejoin="round"/><path d="M25 21H55M25 31H46" stroke="var(--iro-sumi,#14120f)" stroke-width="5" stroke-linecap="round"/>';
let pin = null;
// 12/24 F51（?f51leak=1 の時だけ）：ピン（#mission-goal）は戦をまたいで残り、el._rt が前の戦を指したまま次の戦で描く時まで外れず（254 行）、題へ戻った後も前の戦（Battle）が丸ごと残った
//   （パソコンで沢山→稲葉山の後・3/5。残った時だけ、このピンのボタンの受け手が画面に繋がっていた）。戦の片付けで外す
if (typeof location !== 'undefined' && /[?&]f51leak=1(&|$)/.test(location.search)) (globalThis.__f51leakHooks ||= []).push(() => { if (pin) { pin._rt = null; pin._work = null; pin._workHold = false; } });
// 一歩進む操作の合間にも、輪へ入った結果を見届けられる長さ。
const ARRIVAL_CUE_SECONDS = 2.4;
function make() {
  const el = document.createElement('div');
  el.id = 'mission-goal';
  el.innerHTML = '<svg width="80" height="80" viewBox="0 0 80 80" aria-hidden="true"><g class="goal-ground" stroke-linejoin="round"><ellipse cx="40" cy="68" rx="24" ry="6" fill="none" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".35" stroke-width="3"/><ellipse cx="40" cy="68" rx="24" ry="6" fill="none" stroke="var(--iro-washi-2,#d8ccb0)" stroke-opacity=".4" stroke-width="1.4"/><path d="M37.5 14H42.5V42H50L40 58L30 42H37.5Z" fill="var(--iro-washi,#e6dcc3)" fill-opacity=".88" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".7" stroke-width="1.6"/></g><path class="goal-edge" d="M12 31H43V17L69 40L43 63V49H12Z" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="4" stroke-linejoin="round" style="display:none;transform-origin:40px 40px"/></svg>';
  el.style.cssText = 'position:absolute;left:0;top:0;width:80px;height:80px;pointer-events:none;z-index:3';
  const style = document.createElement('style');
  style.textContent = '#hud.photo :is(#mission-goal,#mission-flag-frame,#mission-target-lines),#hud.ending :is(#mission-goal,#mission-flag-frame,#mission-target-lines),#hud:has(#bigmap:not([hidden])) :is(#mission-goal,#mission-flag-frame,#mission-target-lines),#hud:has(#cine.on) :is(#mission-goal:not(.cine-keep),#mission-flag-frame,#mission-target-lines){display:none}' +
    // 11/18 クラウドす（稲葉山の bot「火をつける」と「長押しで火をつける」が二つ並ぶ）：:has は hz-has の置き換えで #hud.hz-has-N になり、
    //   hud_common の「html body #hud #prompt.work-action」に重さで負けて作業釦が残った。#hud を二度書き、置き換えた後も勝つ重さにする
    'html body #hud#hud:has(#mission-goal:is(.fire-action,.talk-action):not([hidden])) #prompt{display:none!important}' +
    // 命・任務・操作の三枚に収め、押せる間は小地図と兵力の札を畳む。
    '#hud:has(#mission-goal:is(.fire-action,.talk-action):not([hidden])) :is(#armybar,#minimap,#maphint,.field-names){display:none!important}' +
    // 11/17 クラウドト四（関ヶ原 act bot：長押しの作業札を押した指の下に右上の小地図）：作業の札が出ている間は小地図も畳む
    '#hud:has(#mission-goal.fire-action:not([hidden])) #jk-map{display:none!important}' +
    // 行き先と行動を一枚へ集め、離れた任務札や人名を重ねない。
    '#hud:has(#mission-goal.talk-guide:not([hidden])) :is(#h-prog,#objectives:not(.expand),.field-names){display:none!important}' +
    // 火の絵だけの札（字の無い火付けの案内）も押せる大きさ44px を割らない（稲葉山の bot：24×32・台帳 K098）
    '#mission-goal .goal-label{touch-action:none;user-select:none;box-sizing:border-box;min-width:44px;min-height:44px}' +
    // 行き先の札は一つ。地図・いのち・行き先の三枚に収める。
    '#hud:has(#mission-goal.destination-focus:not(.fire-guide):not([hidden])) :is(#markers,#goal-sign,#objectives,#jk-chap,#jk-prog,#tugbar,#h-retainers,.jk-rest){display:none!important}' +
    // 人数と将の名を残す戦では、移動案内で目標一覧の親まで隠さない。
    '#hud:not(.keep-battle-signs):has(#mission-goal.destination-focus:not(.fire-guide):not([hidden])) :is(.field-names,#h-prog,#armybar){display:none!important}' +
    '#hud:has(#mission-goal.destination-focus:not([hidden])):has(#battle-message:not([hidden])) #jk-map{display:none!important}' +
    // 火付け中は命・右上の数・家の操作の三枚。人数は任務の札に残す。
    '#hud:has(#mission-goal.fire-guide:not([hidden])) :is(#goal-sign,#battle-notices,#jk-map,#minimap,#maphint,.field-names,#jk-chap,#jk-prog,#tugbar,#h-retainers,.jk-rest){display:none!important}' +
    '#mission-goal .goal-label:focus-visible{outline:3px solid var(--iro-washi-0,#fff);outline-offset:3px}' +
    '#mission-goal .fire-progress{position:absolute;bottom:4px;left:8px;right:8px;height:5px;background:var(--iro-sumi-5,#615745)}' +
    '#mission-goal .fire-progress i{display:block;height:100%;background:var(--iro-kin-1,#fff3ba);width:var(--fire-progress,0%)}' +
    // K1680（あいみ 12/27「行き先の矢印が三つある時ある」）：矢印は地面の一つだけ。ピンの中の下向き・画面端・火の下向きの矢印は、どの出し方でもここで一括して描かない（?k1475=0 で前）
    (K1475 ? '#mission-goal :is(.goal-edge,.goal-ground path,.goal-firearrow){display:none!important}' : '');
  // 会話と火付けは、同じ目的の札を離れた場所へ重ねない。
  el.appendChild(style);
  const label = document.createElement('button');
  label.type = 'button'; label.className = 'goal-label'; label.tabIndex = -1;
  label.style.cssText = 'position:absolute;top:72px;left:50%;transform:translateX(-50%);white-space:nowrap;background:var(--iro-sumi,#14120f);color:var(--iro-kin-1,#fff3ba);border:0;border-radius:4px;padding:4px 8px;font:bold max(22px, calc(22px * var(--text-scale, 1))) sans-serif;line-height:1.4;pointer-events:none';
  el.appendChild(label); el._label = label;
  const words = document.createElement('span'); label.appendChild(words); el._words = words;
  const guardSign = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  guardSign.setAttribute('viewBox', '0 0 80 64'); guardSign.setAttribute('aria-hidden', 'true');
  guardSign.style.cssText = 'display:none;width:30px;height:30px;vertical-align:middle;margin-right:4px';
  guardSign.innerHTML = '<path d="M22 7H58V30Q58 45 40 55Q22 45 22 30ZM40 15V41M29 26H51" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="4"/>';
  label.prepend(guardSign); el._guardSign = guardSign;
  const fireIcon = document.createElement('span');
  fireIcon.style.cssText = 'display:none;width:30px;height:36px;margin:2px auto 6px';
  fireIcon.innerHTML = '<svg viewBox="-18 -36 36 44" width="30" height="36" aria-hidden="true"><path d="M0-32C3-20 16-18 14-7C12 7-14 7-14-7C-14-16-6-20-7-25L-3-20Z" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="6" stroke-linejoin="round"/><path d="M0-13Q9 0 0 0Q-7 0 0-13" fill="var(--iro-sumi,#14120f)"/></svg>';
  label.appendChild(fireIcon); el._fireIcon = fireIcon;
  const progress = document.createElement('span'); progress.className = 'fire-progress';
  progress.setAttribute('role', 'progressbar'); progress.setAttribute('aria-label', '火付けの進み具合');
  progress.setAttribute('aria-valuemin', '0'); progress.setAttribute('aria-valuemax', '100');
  progress.innerHTML = '<i></i>'; label.appendChild(progress); el._workProgress = progress;
  const release = () => {
    if (el._hud && el._hud.workHoldId === el._work) el._hud.workHoldId = null;
  };
  label.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !el._work) return;
    event.preventDefault(); event.stopPropagation();
    const rt = el._rt, it = rt?.nearestInteract();
    if (!rt || rt.over || rt.game.paused || !rt.player.u.alive || it?.id !== el._work) return;
    if (it.hold) el._hud.workHoldId = it.id;
    // 指が既に離れていると掴めない。掴めなくても押した事は click で届く（ページの例外にしない）。
    try { label.setPointerCapture(event.pointerId); } catch (e) { /* 掴めない指は放す */ }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) label.addEventListener(type, release);
  label.addEventListener('keydown', event => {
    if (!el._work || !el._workHold || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const rt = el._rt;
    if (rt && !rt.over && !rt.game.paused && rt.player.u.alive && rt.nearestInteract()?.id === el._work) el._hud.workHoldId = el._work;
  });
  label.addEventListener('keyup', event => { if (el._workHold && ['Enter', ' '].includes(event.key)) { event.preventDefault(); event.stopPropagation(); release(); } });
  label.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation();
    const rt = el._rt;
    if (el._work && !el._workHold && rt && !rt.over && !rt.game.paused && rt.player.u.alive &&
        rt.nearestInteract()?.id === el._work) rt.interact();
  });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  const fire = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  fire.setAttribute('d', 'M30 4H50V34H65L40 63L15 34H30Z');
  fire.setAttribute('fill', '#fff3ba'); fire.setAttribute('stroke', '#14120f'); fire.setAttribute('stroke-width', '4');
  fire.setAttribute('class', 'goal-firearrow'); el.querySelector('svg').appendChild(fire); el._fire = fire;
  el._rings = el.querySelectorAll('.goal-ground ellipse');
  // 任務札から対象へ引く線と、守る実物の縁。画面全体で一組だけ使い回す。
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.id = 'mission-target-lines'; lines.setAttribute('aria-hidden', 'true');
  lines.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  lines.innerHTML = '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path class="target-outline" stroke="var(--iro-sumi,#14120f)" stroke-width="4.5" stroke-opacity=".75"/><path class="target-outline" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="2.2" stroke-opacity=".85"/><path class="target-link" stroke="var(--iro-sumi,#14120f)" stroke-width="6"/><path class="target-link" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="3"/></g>';
  el._lines = lines;
  el._outlines = lines.querySelectorAll('.target-outline');
  el._links = lines.querySelectorAll('.target-link');
  const flag = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  flag.setAttribute('d', 'M32 65V5H65L56 18L65 31H32');
  flag.setAttribute('fill', '#fff3ba'); flag.setAttribute('stroke', '#14120f');
  flag.setAttribute('stroke-width', '4'); flag.setAttribute('stroke-linejoin', 'round');
  flag.setAttribute('class', 'goal-flag');
  el.querySelector('svg').appendChild(flag);
  const person = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  person.innerHTML = '<path d="M26 66V5H65L55 20L65 35H31V66Z" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="5" stroke-linejoin="round"/>';
  el.querySelector('svg').appendChild(person); el._person = person;
  el._personShape = person.innerHTML;
  const shield = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shield.setAttribute('d', 'M22 7H58V30Q58 45 40 55Q22 45 22 30ZM40 15V41M29 26H51');
  shield.setAttribute('fill', '#fff3ba'); shield.setAttribute('stroke', '#14120f'); shield.setAttribute('stroke-width', '4');
  el.querySelector('svg').appendChild(shield); el._shield = shield;
  const treatment = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  treatment.innerHTML = '<rect x="20" y="5" width="40" height="40" rx="4" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="4"/><path d="M40 13V37M28 25H52" stroke="var(--iro-sumi,#14120f)" stroke-width="6"/>';
  el.querySelector('svg').appendChild(treatment); el._treatment = treatment;
  // 到着は完了ではない。待つ間は砂時計を残し、次の任務で印を切り替える。
  // 形は初回だけ作り、待ち時間の更新では属性だけ替える。
  const hold = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  hold.innerHTML = '<circle cx="40" cy="28" r="22" fill="var(--iro-sumi,#14120f)" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="3"/><path class="goal-progress" fill="var(--iro-kin-2,#e8c25a)"/><path d="M30 14H50V20L40 28L50 36V42H30V36L40 28L30 20ZM28 14H52M28 42H52" fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="9" stroke-linejoin="round"/><path d="M30 14H50V20L40 28L50 36V42H30V36L40 28L30 20ZM28 14H52M28 42H52" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="4" stroke-linejoin="round"/>';
  hold.style.display = 'none';
  el.querySelector('svg').appendChild(hold);
  el._hold = hold; el._progress = hold.querySelector('.goal-progress');
  // 桶狭間の待機は同じピンの穴が満ちる様子で示す。
  const arrival = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arrival.setAttribute('d', 'M40 10A18 18 0 1 1 40 46A18 18 0 1 1 40 10');
  arrival.setAttribute('fill', 'none'); arrival.setAttribute('stroke', '#e4f2cb');
  arrival.setAttribute('stroke-width', '3'); arrival.setAttribute('stroke-linecap', 'round');
  arrival.setAttribute('stroke-linejoin', 'round'); arrival.style.display = 'none';
  arrival.setAttribute('pathLength', '1');
  hold.appendChild(arrival); el._arrival = arrival;
  // 秒の字を足さず、穴の目盛り一つを一秒にする。形は最初に作って使い回す。
  const ticks = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  ticks.setAttribute('fill', 'none'); ticks.setAttribute('stroke', '#fff3ba');
  ticks.setAttribute('stroke-width', '1.5'); ticks.style.display = 'none';
  hold.appendChild(ticks); el._waitTicks = ticks;
  const hand = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  // 空の穴でも満ちた扇形でも針を読めるよう、明暗の二本を使い回す。
  hand.innerHTML = '<path d="M40 28V15" stroke="var(--iro-sumi,#14120f)" stroke-width="5"/><path d="M40 28V15" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="2"/>';
  hand.style.display = 'none';
  hold.appendChild(hand); el._waitHand = hand;
  // 守備のピンは、残る時間の輪の中で刃を交える形にする。待機の針とは分ける。
  const guard = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  guard.innerHTML = '<circle cx="40" cy="28" r="9" fill="var(--iro-sumi,#14120f)"/><path d="M30 38L48 20M44 20H48V24M50 38L32 20M32 24V20H36M29 32L36 39M44 39L51 32" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="2.5" stroke-linejoin="round"/>';
  guard.lastElementChild.setAttribute('transform', 'translate(40 28) scale(.6) translate(-40 -28)');
  guard.style.display = 'none'; hold.appendChild(guard); el._guardClock = guard;
  // 到着はピンの軸のチェックで示す。穴の扇形は待ち時間だけを表す。
  const arrivedMark = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  arrivedMark.innerHTML = K1495 ? `<g transform="translate(24 12) scale(.32)">${HAN_IN}</g>` : '<path d="M29 28L37 36L51 20" fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 28L37 36L51 20" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
  arrivedMark.style.display = 'none'; hold.appendChild(arrivedMark); el._arrivedMark = arrivedMark;
  const area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  area.setAttribute('fill', 'none'); area.setAttribute('stroke', '#e6dcc3');
  area.setAttribute('stroke-width', '1.6'); area.setAttribute('stroke-linejoin', 'round'); area.setAttribute('stroke-dasharray', '9 7'); area.setAttribute('stroke-opacity', '.55');   // 守る範囲は細い破線（10/28 太い白線が戦場を横切って見えた）
  area.style.filter = 'drop-shadow(0 0 2px #14120f)';
  area.style.display = 'none';
  const areaBack = area.cloneNode();
  areaBack.setAttribute('stroke', '#2a231b'); areaBack.setAttribute('stroke-width', '3.2'); areaBack.setAttribute('stroke-opacity', '.25');
  el.querySelector('svg').prepend(areaBack, area); el._area = area; el._areaBack = areaBack;
  const areaFlags = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  areaFlags.setAttribute('fill', '#fff3ba'); areaFlags.setAttribute('stroke', '#14120f');
  areaFlags.setAttribute('stroke-width', '3'); areaFlags.setAttribute('stroke-linejoin', 'round');
  el.querySelector('svg').appendChild(areaFlags); el._areaFlags = areaFlags;
  el._areaPoints = Array.from({ length: 16 }, () => new THREE.Vector3());
  const follow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  follow.setAttribute('d', 'M40 2L58 24L40 46L22 24Z');
  follow.setAttribute('fill', '#fff3ba'); follow.setAttribute('stroke', '#14120f'); follow.setAttribute('stroke-width', '5');
  el.querySelector('svg').appendChild(follow); el._follow = follow;
  const gate = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  gate.setAttribute('d', 'M13 20H67V31H60V68H49V31H31V68H20V31H13ZM8 10H72V20H8Z');
  gate.setAttribute('fill', '#fff3ba'); gate.setAttribute('stroke', '#14120f');
  gate.setAttribute('stroke-width', '4'); gate.setAttribute('stroke-linejoin', 'round');
  el.querySelector('svg').appendChild(gate); el._gate = gate;
  const targetBadge = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  targetBadge.setAttribute('fill', '#fff3ba'); targetBadge.setAttribute('stroke', '#14120f');
  targetBadge.setAttribute('stroke-width', '3');
  lines.appendChild(targetBadge); el._targetBadge = targetBadge;
  el.querySelector('svg').style.overflow = 'visible';
  return el;
}

// 町・道場を除く全戦で、共通のピン一本で案内する。

// K727 重さ（12/11 クラウド k365-fable-11）：札の置き場探しは、今の一番より遠い候補を四角と比べる前に飛ばす（選ぶ答えは同じ）。?k727mp=0 で前
const K727_MP = !(typeof location !== 'undefined' && /[?&]k727mp=0(&|$)/.test(location.search));
const ARRIVE_CHK = !(typeof location !== 'undefined' && /[?&]k1210chk=0\b/.test(location.search));
function arriveCheck(root, x, y) {
  let el = document.getElementById('mission-arrive-check');
  if (!el) {
    el = document.createElement('div'); el.id = 'mission-arrive-check'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg viewBox="0 0 48 48" width="${K1348 ? 84 : 48}" height="${K1348 ? 84 : 48}"><circle cx="24" cy="24" r="21" fill="var(--iro-moegi,#2f8a3c)" stroke="var(--iro-moegi-1,#e4f2cb)" stroke-width="3"/><path d="M14 25l7 7 13-15" fill="none" stroke="var(--iro-washi-0,#fff)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    if (K1495) el.innerHTML = HAN.replace('<svg', '<svg width="84" height="84"');
    if (SHUIN) el.innerHTML = shuin(SUMI1, `width="${K1348 ? 72 : 44}" height="${K1348 ? 72 : 44}"`);
    el.style.cssText = 'position:fixed;z-index:12;pointer-events:none;transform:translate(-50%,-50%);transition:opacity .4s';
  }
  if (el.parentNode !== root) root.appendChild(el);
  el.style.left = Math.max(30, Math.min(innerWidth - 30, x)) + 'px'; el.style.top = Math.max(30, Math.min(innerHeight - 30, y)) + 'px';
  el.style.opacity = '1'; el.hidden = false;
  clearTimeout(el._t); clearTimeout(el._t2);
  el._t = setTimeout(() => { el.style.opacity = '0'; }, 1000);
  el._t2 = setTimeout(() => { el.hidden = true; }, 1450);
}
// 12/15 16 UTC クラウドか（重さ・全戦共通・桶狭間〔実機 16.5fps〕の CPU の写しで HUD の配置の測りの一番＝ここ 30秒で 162ms）：
//   行き先のピンが出ている間、毎コマ右上の任務の札 #h-prog を querySelector で探し getClientRects・getBoundingClientRect で測っていた
//   （そのコマの前に書き換えた札の字・棒の幅で、画面の組み直しを毎コマ強いる）。札の中身・字・style が変わった時（MutationObserver）と
//   画面の大きさが変わった時と半秒ごとにだけ測り直し、四角は覚えて使う（すぐ測る訳＝二行に伸びた直後の札を避ける、は変わらない）。?k1215pinr=0 で前
const PINR_OFF = typeof location !== 'undefined' && /[?&]k1215pinr=0\b/.test(location.search);
const K1225FP = !(typeof location !== 'undefined' && /[?&]k1225fp=0\b/.test(location.search));   // 12/23 鳶ヶ巣：火付けの札が右下の丸（#tc .tb）に重ならない
// 右下の丸の四角は半秒ごとにだけ測る（毎コマ getBoundingClientRect を読むと、札の書き換えの後の組み直しを毎コマ強いる・11/25 の重さの直しと同じ）
// 12/25 K1225TM（鳶ヶ巣 act bot 1100 足軽 138秒：長押しの札の指の下に、半秒の間に出た右下の丸「鉄砲へ」）：丸が出た・消えた・組が変わった時は半秒を待たず測り直す（?k1225tm=0 で前）
const K1225TM = !(typeof location !== 'undefined' && /[?&]k1225tm=0\b/.test(location.search));
const TC_BOX = { at: -1e9, rs: [], el: null, mo: null, dirty: false };
function tcRects() {
  const now = performance.now();
  const tc = document.getElementById('tc');
  if (K1225TM && tc && TC_BOX.el !== tc && typeof MutationObserver !== 'undefined') {
    if (TC_BOX.mo) TC_BOX.mo.disconnect();
    TC_BOX.el = tc; // 丸そのもの（#tc の子）の出る・消える・組の変わりだけを数える。同じ値の書き直しや丸の中の輪の出入りでは測り直さない（毎コマ測らない）
    TC_BOX.mo = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'childList' ? m.target === tc : m.target.parentNode === tc && m.oldValue !== m.target.getAttribute(m.attributeName)) { TC_BOX.dirty = true; return; } } });
    TC_BOX.mo.observe(tc, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden', 'class'] });
  }
  if (now - TC_BOX.at < 500 && !TC_BOX.dirty) return TC_BOX.rs;
  TC_BOX.at = now; TC_BOX.rs = []; TC_BOX.dirty = false;
  if (tc) for (const c of tc.children) { if (c.hidden || !c.classList.contains('tb')) continue; const r = c.getBoundingClientRect(); if (r.width > 0 && r.height > 0) TC_BOX.rs.push(r); }
  return TC_BOX.rs;
}
const F63PROG = typeof location !== 'undefined' && /[?&]f63prog=1(&|$)/.test(location.search);
const PROG_BOX = { root: null, el: null, mo: null, dirty: true, at: 0, vw: 0, vh: 0, ok: false, one: [{ left: 0, right: 0, top: 0, bottom: 0 }] };
function progRect(hud, W, H) {
  const B = PROG_BOX, now = performance.now();
  if (B.root !== hud.root || !B.el || !B.el.isConnected) {
    if (B.mo) B.mo.disconnect();
    B.root = hud.root; B.el = hud.root.querySelector('#h-prog'); B.mo = null; B.dirty = true;
    if (B.el && typeof MutationObserver !== 'undefined') { B.mo = new MutationObserver(() => { B.dirty = true; }); B.mo.observe(B.el, { attributes: true, childList: true, subtree: true, characterData: true }); }
  }
  // 12/26 クラウド F63（?f63prog=1・既定は切・同じ画面）：札の中が書き換わるたび（時の字・同じ値の書き直しも）に測り直し、そのたびに頁の割り付けが走っていた
  //   （e09 松川 30〜120 秒で一歩 0.10ms・e09_ima_1226.md）。札の中身（outerHTML）が前に測った時と同じで、画面の大きさも同じで、500ms 以内なら前の四角を使う（中身が同じなら割り付けも同じ）
  if (F63PROG && B.dirty && B.vw === W && B.vh === H && now - B.at <= 500 && B.el) { const h = B.el.outerHTML; if (h === B.html) B.dirty = false; else B.html = h; }
  if (B.dirty || B.vw !== W || B.vh !== H || now - B.at > 500) {
    B.dirty = false; B.at = now; B.vw = W; B.vh = H; B.ok = false; if (F63PROG && B.el) B.html = B.el.outerHTML;
    const hp = B.el, r = hp && !hp.hidden && hp.getClientRects().length ? hp.getBoundingClientRect() : null;
    if (r && r.width > 0) { const o = B.one[0]; o.left = r.left - 4; o.right = r.right + 4; o.top = r.top - 4; o.bottom = r.bottom + 4; B.ok = true; }
  }
  return B.ok;
}
export function updateMissionPin(rt) {
  etBegin(); try { drawMissionPin(rt); } finally { etEnd(); }   // 12/19 F63（?f63ui=1）：敵の印の隠す・出すを終わりに一度だけ書く
  // K1348（遊んだ人の声 P10「黄色い矢印の行き先が分かりにくい」）：頭上の▼（goal_sign.js）は目標の表から、画面の上の大きな矢印は任務の印から
  //   行き先を選ぶので、二つが別の所を指す事があった。▼が出ている間は、大きな矢印も▼と同じ一点を指す
  const t = K1348 && rt.hud.goalSignVisible ? rt.hud.goalSignPoint : null, w = rt._pinWant;
  if (t && Number.isFinite(t.x) && (!w || Math.hypot(t.x - w.x, t.z - w.z) > 2)) {
    signWant.x = t.x; signWant.z = t.z; signWant.enemy = !!t.unit && t.unit.team !== rt.player?.u?.team; signWant.key = t.label || '▼'; signWant.route = !!t.via;   // michi2：途中の曲がり角では「着いた」絵を出さない
    rt._pinWant = signWant;
  }
  // 12/28（あいみ「矢印がなく、どこに行けばいいかわからない」）：人を守る任務（墨俣の材木運び）は、守る人の頭上の絵だけで行き先が無く、矢印が出なかった。守る人へ向ける。?k1228mamo=0 で前
  if (MAMO && !rt._pinWant && !rt.over && !rt.choice && pinGuideOn(rt)) {
    const w = rt.def.guardGuideTarget?.(rt);
    if (w?.alive && w.pos) { mamoWant.x = w.pos.x; mamoWant.z = w.pos.z; rt._pinWant = mamoWant; }
  }
  kazeTick(rt);   // 競1 の4：風（旗・草）を今の行き先へなびかせる（k0102_kaze.js・?k0102kz=0 で前）
}
const MAMO = typeof location === 'undefined' || !/[?&]k1228mamo=0(&|$)/.test(location.search);
const mamoWant = { x: 0, z: 0, r: 4, enemy: false, follow: true, key: 'mamoru' };
const signWant = { x: 0, z: 0, enemy: false, key: '' };
export const progBox = (hud, W, H) => (progRect(hud, W, H) ? PROG_BOX : null);   // 右上の任務の札（goal_sign.js も同じ四角を使う）
function drawMissionPin(rt) {
  rt._pinWant = null;   // K1268：画面の上の大きな矢印が、ピンと同じ行き先を指す（k1268_arrow.js）
  // 11/18 K364：札は戦をまたいで残る。前の戦の rt を札に残したままにしない（終わった戦がまるごと記憶に残った）
  const pin0 = document.getElementById('mission-goal'); if (pin0 && pin0._rt && pin0._rt !== rt) pin0._rt = null;
  // 行動の札と矢印が指す本人へ統一し、別の案内を重ねない。
  // 淀の野の常時表示は、味方への行動案内が選ばれた時も残す。
  const actionDestination = rt.hud.actionGuideUnit ? target(rt) : null;
  if (rt.def.goalSignNavigation && rt.hud.goalSignVisible || rt.hud.actionGuideUnit && !actionDestination?.always && !(rt.hud.actionGuideUnit.team !== rt.player.u.team && actionDestination?.route)) {
    rt.hud.missionPinLabelShown = false;
    rt.hud.missionEnemyShown = false;
    rt.hud.missionPinOutside = false;
    rt.hud.missionFlagFrame = null;
    if (rt.missionJoinRing) rt.missionJoinRing.visible = false;
    if (pin) { pin.hidden = true; pin._lines.style.display = 'none'; }
    if (rt.hud.followGuide) rt.hud.followGuide.style.display = 'none';
    const enemy = document.getElementById('mission-enemy-target');
    if (enemy) { if (ET.on) ET.v = true; else enemy.hidden = true; }
    hideDestArrow(rt);
    rt._pinWant = actionDestination || (pinGuideOn(rt) ? target(rt) : null);   // K1268：頭上の印で示す戦も、画面の上の大きな矢印は同じ所を指す
    return;
  }
  // 行き先の矢印は一本。画面外では方向と名前を同じ印に添える。
  updatePlayerFoot(rt);
  const destination = pinGuideOn(rt) ? target(rt) : null;
  rt._pinWant = destination;
  if (pin && !destination?.fire && !(destination?.unit && (destination.marker || rt.missionGuide?.marker)?.guideTalk))
    pin.classList.remove('fire-guide', 'talk-guide');
  if (!destination?.defend || destination.unit || rt.over || rt.choice || rt.hud.introWaiting || !rt.player.u.alive)
    rt.hud.root.classList.remove('ground-defense');
  // 足軽が組頭から離れた時は、組頭の頭上のひし形と組頭への矢印（kumi_lead.js）。行き先のピンは畳む
  const following = updateFollowGuide(rt, destination?.fire ? destination : (pinGuideOn(rt) && kumiFollow(rt)) || destination);
  drawJoinGround(rt, destination, !!destination?.guardBoundary &&
    !rt.over && !rt.choice && !rt.hud.introWaiting && rt.player.u.alive &&
    !rt.hud.root.classList.contains('photo') && !rt.hud.root.classList.contains('ending') &&
    !rt.hud.bigmap && !rt.player.camShot && !rt.hud.root.querySelector('#cine.on'));
  rt.hud.missionDefenseShown = !!destination?.defend;
  const navMe = rt.player?.u?.pos;
  // 移動中は行き先、到着後は敵。同時に別の場所を指さない。
  const moving = destination && navMe && !destination.enemy && (!destination.unit || destination.unit.team === rt.player.u.team) &&
    Math.hypot(destination.x - navMe.x, destination.z - navMe.z) > (destination.r ?? 6);
  const taskFirst = following || destination && (destination.waiting || destination.guardBoundary || destination.defend || destination.fire || destination.treatment || destination.dodge ||
    destination.unit?.team === rt.player.u.team);
  // 森部は共通の頭上▼で間合い・命中まで示す。別の大きな▼と「敵」の札で覆わない。
  const enemyMarked = updateEnemyTarget(rt, rt.def.missionStyle !== 'ford' && !destination?.fire && (!moving || destination?.route) && !taskFirst);
  rt.hud.missionPinLabelShown = false;
  rt.hud.missionPinOutside = false;
  rt.hud.missionFlagFrame = null;
  hideDestArrow(rt);
  if (pin) pin._lines.style.display = 'none';
  if (pin?._groundCue) pin._groundCue.style.display = 'none';
  if (following) { if (pin) pin.hidden = true; return; }
  // 行き先を頭上の金の▼（goal_sign.js）一つで示す戦は、ピン・輪・旗を重ねない（kaito 11/3 AL「印はいつも一つだけ」）
  if (rt.def.goalSignOnly && !destination?.fire) { if (pin) pin.hidden = true; return; }
  // 森部は描画面のピン一本で示す。旗と到着のチェックを同じ場所へ重ねない。
  if (rt.def.missionStyle === 'ford') { if (pin) pin.hidden = true; return; }
  const want = pinGuideOn(rt) && !rt.over && !rt.choice && !rt.hud.introWaiting && rt.player?.u?.alive ? target(rt) : null;
  // 桶狭間の敵は本人の頭上の赤い▼だけ。地面や画面端のピンで別の兵へ誘わない。
  if (rt.def.missionStyle === 'raid' && (want?.enemy || want?.unit?.team !== undefined && want.unit.team !== rt.player.u.team)) {
    if (pin) pin.hidden = true;
    return;
  }
  const closeEnemy = rt.missionGuide?.closeEnemy;
  // 稲生・道場は本人の▼が画面に見えない間だけピンを使う（桶狭間の敵は上で除く）。
  const inouEnemy = (rt.def.missionStyle === 'lesson' || rt.def.missionStyle === 'raid' || rt.def.dojo) && want?.unit && want.unit.team !== rt.player.u.team;
  // ▼の見え方は下の共通の高さ・画面端・任務との重なりで一度だけ判定する。
  // 稲生は頭上の▼を見失った時だけ、同じ本人へ既存の行き先ピンを出す。
  // 頭上へ戻った時は上の判定で畳み、別の兵へ印を重ねない。
  // 稲生・桶狭間・道場は本人の▼と行き先ピン、それ以外は共通の刀に任せる。
  if (!inouEnemy && rt.def.missionStyle !== 'lesson' && rt.def.missionStyle !== 'raid' && (want?.enemy || (want?.unit && want.unit.team !== rt.player.u.team))) {
    if (pin) pin.hidden = true;
    return;
  }
  // 次に攻撃する時は頭上の▼（画面外では向きの矢印）に一本化する。
  // 淀の野など、段の行き先を常に残す指定は近くの別の敵の印でも消さない。
  if (enemyMarked && !want?.always && !want?.route && !want?.fire) {
    if (pin) pin.hidden = true;
    return;
  }
  // 倒す相手の札がある時は移動の印を重ねない。側面への命令は地面の矢印を優先する。
  if (!want || enemyMarked && !(inouEnemy && want.approach) && (want.enemy || want.unit?.team !== undefined && want.unit.team !== rt.player.u.team) || !want.always && !want.arrow && !want.route && !inouEnemy && !rt.def.routeGuidePriority?.(rt) && !want.area && !want.waiting && !want.fire && !want.gate && !want.footRing && !want.defend && closeEnemy?.alive && !closeEnemy.gone && !closeEnemy.fleeing &&
      Math.hypot(closeEnemy.pos.x - rt.player.u.pos.x, closeEnemy.pos.z - rt.player.u.pos.z) < 4.5 && !rt.holdPct) {
    if (pin) { if (pin._hud && pin._hud.workHoldId === pin._work) pin._hud.workHoldId = null; pin.hidden = true; }
    return;
  }
  if (!pin) pin = make();
  const marker = want.marker || rt.missionGuide?.marker;
  const talk = !!want.unit && !!marker?.guideTalk;
  const simplePin = !talk && (rt.def.missionStyle === 'lesson' || !want.defend) && (want.flagDestination || rt.def.missionStyle === 'ford' && (want.crossing || want.waiting && !want.guardArea) || want.allyGather || want.route || rt.def.missionStyle === 'lesson' || rt.def.missionStyle === 'raid' || inouEnemy || !want.unit && !want.area && !want.waiting && !want.fire && !want.gate && !want.footRing && !want.defend && !want.treatment && !want.passage && !want.marker?.waitAction && !want.marker?.waitGuide && !rt.missionGuide?.marker?.waitAction && !rt.missionGuide?.marker?.waitGuide);
  pin.querySelector('svg').style.display = simplePin ? 'none' : '';
  if (pin._simplePin) pin._simplePin.style.display = simplePin ? '' : 'none';
  pin.classList.toggle('defend-location', !!want.defend);
  const hud = rt.hud, root = hud.root;
  if (pin.parentNode !== root) root.appendChild(pin);
  if (pin._lines.parentNode !== root) root.appendChild(pin._lines);
  // 行き先が群れの真ん中だと毎コマ少しずつ動き、印が震える（kaito 10/23「グラグラ揺れる」）。
  //   遠くへ跳んだ時だけすぐ移し、ふだんは一メートル足らずの揺れを無視して、ゆっくり追わせる。地面の高さも同じ点で取る。
  const now = performance.now(), U = pinAt;
  const dt = Math.min(0.1, Math.max(0, (now - (U.at || now)) / 1000)); U.at = now;
  const me = rt.player.u.pos, key = want.key ?? rt.missionGuide?.key;
  // 戦は番号・相手の兵は弱い参照で覚える（戦そのものを持つと、閉じた戦が丸ごと記憶に残る。11/17 記憶の測り）
  const rtTok = rt.__pinTok || (rt.__pinTok = ++approachTok);
  const changed = U.rt !== rtTok || U.key !== key || (U.unit ? U.unit.deref() || null : null) !== (want.unit || null);
  if (changed || Math.hypot(want.x - U.x, want.z - U.z) > 15) {
    U.x = want.x; U.z = want.z; U.rt = rtTok; U.key = key; U.unit = want.unit && typeof WeakRef === 'function' ? new WeakRef(want.unit) : null;
    U.y = groundAt(rt.world, U.x, U.z, me.y); U.ox = 0; U.oy = 0;
    U.out = undefined; U.outAt = 0; pin.hidden = false;
  }
  else if (Math.hypot(want.x - U.x, want.z - U.z) > 0.8) {
    const k = 1 - Math.exp(-dt * 1.5);
    U.x += (want.x - U.x) * k; U.z += (want.z - U.z) * k;
    U.y += (groundAt(rt.world, U.x, U.z, me.y) - U.y) * k;
  }
  // 稲生と到着範囲のあるピンは判定地点と一致させ、古い場所へ誘わない。
  if (!!rt.def.missionStyle || want.route || want.approach || want.unit || want.area || want.waiting || want.fire || want.gate || rt.def.routeGuidePriority?.(rt)) {
    U.x = want.x; U.z = want.z; U.y = want.y ?? groundAt(rt.world, U.x, U.z, me.y);
  }
  const d = Math.hypot(want.x - me.x, want.z - me.z);
  // 桶狭間の集合ピンは歩き始めから接近を返す。最後の十二歩まで無反応にしない。
  // 同じ地点では基準を保ち、離れれば縁も戻す。字や別の印は増やさない。
  if (rt.def.missionStyle === 'raid' && want.area &&
      (changed || U.approachX !== want.x || U.approachZ !== want.z)) {
    U.approachX = want.x; U.approachZ = want.z;
    U.approachSpan = Math.max(12, d - (want.r ?? 0));
  }
  // 会話の印は距離によらず残し、操作札は話せる時だけ出す。
  const near = talk || want.arrow || want.fire || want.gate || want.footRing || want.turn || want.doorFrame ? -2 : want.hide ?? (want.r ?? 6);
  if (pin._talk !== talk) {
    pin._talk = talk; pin._person.innerHTML = talk ? TALK_SIGN : pin._personShape;
  }
  const waiting = want.treatment || (want.waiting ?? (!want.unit && !!marker && (marker.waitAction || marker.waitGuide || /^(wait|guard)$/.test(marker.guideArea))));
  const arrivedRaw = want.treatment ? d <= (want.r ?? 3) : waiting ? (want.arrived ?? missionWaitReached(rt)) === true : !!want.arrived;
  // 着いた・離れたの境で出たり消えたりしない：到着は 0.8 秒は保つ（設楽原のチカチカ）
  if (arrivedRaw) U.arrSeen = rt.t;
  const arrived = arrivedRaw || (!changed && U.arrived === true && rt.t - (U.arrSeen ?? -9) < 0.8);
  // 同じ集合地点へ着いた瞬間を記録し、到着表示を保つ。
  if (changed || U.arrived !== arrived) { U.arrivalAt = arrived ? rt.t : undefined; U.arrived = arrived; }
  // 着いた・離れたの境で毎コマ出たり消えたりしない（チカチカ。kaito 10/23 稲生 27）。消えた後は一歩半離れてから出す。
  // 近接戦では頭上の▼に任せ、自分の体に行き先のピンを重ねない。
  // 敵へのピンは本人の足元。距離だけで消さず、実際に攻撃が届けば頭上の▼へ任せる。
  const wasShown = !pin.hidden;
  pin.hidden = inouEnemy
    ? rt.player.inRange && rt.player.rangeCueTarget === want.unit
    : !want.always && !waiting && d <= near + (pin.hidden ? 1.5 : 0);
  if (NOPIN && K1380 && K1510 && !talk && !want.fire && !want.treatment && !want.defend && !want.gate && !want.turn && !want.doorFrame) pin.hidden = true;
  // 12/10 試し遊びの人（稲葉山）：行き先の白い輪に近づくと輪が消えるだけで、着いた印（緑のチェック）が出なかった。
  //   近さで輪を畳むその時に、輪のあった所へ緑のチェックを一秒ほど出す（同じ行き先で一度だけ・全戦共通・?k1210chk=0 で前）
  if (ARRIVE_CHK && !NOPIN && pin.hidden && wasShown && !inouEnemy && d <= near && U.chkKey !== key + ':' + Math.round(want.x) + ':' + Math.round(want.z)) {
    U.chkKey = key + ':' + Math.round(want.x) + ':' + Math.round(want.z);
    const r0 = pin.getBoundingClientRect();
    if (r0.width > 0 && !stampShowing()) arriveCheck(hud.root, r0.left + r0.width / 2, r0.top + r0.height / 2);
  }
  if (pin.hidden) { if (V1218 && PROG_BOX.el?._v18) cardThru(PROG_BOX.el, null, 0, 0, false); return; }   // 12/18：印を畳んだら札の薄さも戻す
  const W = VIEW.w, H = VIEW.h;
  // 11/20 クラウド kaito2（桶狭間 act bot 40・45・140秒 874×402：行き先の印が右上の任務の札 #h-prog の下に重なった）：札の四角は半秒ごとにしか
  //   測り直さない（hudRects）ので、任務の札が二行に伸びた直後（高さ 108→138）は古い四角で避けていた。右上の任務の札だけはその場で測った四角を足す
  let rects = hud.hudRects();
  if (PINR_OFF) { const hp = hud.root.querySelector('#h-prog'); const r = hp && !hp.hidden && hp.getClientRects().length ? hp.getBoundingClientRect() : null;
    if (r && r.width > 0) rects = rects.concat([{ left: r.left - 4, right: r.right + 4, top: r.top - 4, bottom: r.bottom + 4 }]); }
  else { const r = progRect(hud, W, H);
    // 12/18 遊んだ人の声②「任務の札が上で行き先を隠す」：行き先が右上の任務の札の下に来た時は、札を薄くして札を避けず、行き先の印をその場に出す（play_voice_1218.js・?v1218=0 で前）
    let thru = false;
    if (V1218 && r && Number.isFinite(want.x) && Number.isFinite(want.z)) {
      const gy = (want.y ?? rt.player.u.pos.y) + 3.5;
      goalPoint.set(want.x, gy, want.z).project(rt.camera);
      const ok = goalPoint.z >= -1 && goalPoint.z <= 1;
      thru = cardThru(PROG_BOX.el, PROG_BOX.one[0], (goalPoint.x + 1) * W / 2, (1 - goalPoint.y) * H / 2, ok);
    } else if (V1218) cardThru(PROG_BOX.el, null, 0, 0, false);
    if (r && !thru) rects = rects.concat(PROG_BOX.one);
    if (V1218 && STICK_RECT.on) rects = rects.concat([STICK_RECT]); }   // 12/18：端の印を左下の待ちの輪（歩く棒）に重ねない
  let enemyVisible = false;
  if (inouEnemy && inouSignVisible(rt, want.unit)) {
    const u = want.unit;
    // 実際の▼と同じ頭上を投影する。任務に重なっても地面へ別の案内を出さない。
    const head = inouSignHeight(u);
    goalPoint.set(u.pos.x, u.pos.y + head, u.pos.z).project(rt.camera);
    const sx = (goalPoint.x + 1) * W / 2, sy = (1 - goalPoint.y) * H / 2;
    // 遠くの小さな▼や任務に隠れた▼だけでピンを消さない。
    enemyVisible = (rt.def.missionStyle === 'raid' ? d <= 20 && sightScreenUnit(rt, u) : d <= 40) && goalPoint.z >= -1 && goalPoint.z <= 1 &&
      sx >= 24 && sx <= W - 24 && sy >= 32 && sy <= H - 24 &&
      !rects.some(r => sx + 20 >= r.left && sx - 20 <= r.right && sy >= r.top && sy - 32 <= r.bottom);
  }
  // 同じ本人の▼が見えたらピンを畳む。別々の目印で別の兵へ誘わない。
  if (enemyVisible) { pin.hidden = true; return; }
  // 行き先は本当に行く場所の真上の大きな矢印の印（mission_arrow.js）。人・敵・守る所・火付け・桶狭間と渡河の専用のピンは従来どおり。
  if (!rt.def.pinOnlyDestination && !want.unit && !want.enemy && !want.defend && !want.fire && !want.treatment && !talk && rt.def.missionStyle !== 'raid' && rt.def.missionStyle !== 'ford' &&
      !hud.root.classList.contains('photo') && !hud.root.classList.contains('ending') && !hud.root.querySelector('#cine.on') &&
      (K1380 ? (hideDestArrow(rt), false) : drawDestArrow(rt, want, rects))) {
    // 行き先の逆三角が見えている間は、画面端の赤い矢印を重ねない（矢印は常に一つ。kaito 11/3 AV15）
    pin.hidden = true; hud.missionPinOutside = false;
    return;
  }
  // 移動と場所の守備は共通の床案内へ。会話・作業・集合の時計は従来のまま。
  if (want.defend && !want.unit && rt.def.missionStyle !== 'lesson') {   // 地面の行き先の矢印は全戦でやめた（kaito 11/3）。移動は真上の3Dの印へ
    drawMissionGround(rt, pin, want, rects);
    return;
  }
  // 案内役は頭上の人型と下矢印、自分は足元の輪。離れても同じ形で追えるようにする。
  const groundPerson = rt.def.missionStyle === 'raid' && want.unit && (want.footRing || want.follow);
  // 集合ピンは到着の前後とも同じ地面へ固定する。自分の印に見える追従をしない。
  // 判定の範囲へ入った瞬間に色と穴の進みに替え、中心まで歩かせない。
  if (rt.def.missionStyle === 'raid' && want.area) goalPoint.set(want.x, groundAt(rt.world, want.x, want.z, me.y) + .08, want.z);
  else if (inouEnemy) goalPoint.set(want.x, groundAt(rt.world, want.x, want.z, me.y) + .08, want.z);
  else if (want.allyGather || groundPerson) goalPoint.set(U.x, U.y + .08, U.z);
  else if (want.unit) goalPoint.set(want.unit.pos.x, want.unit.pos.y + (want.unit.mounted ? 3.3 : 2.1), want.unit.pos.z);
  // 一軒だけの戸口の上へ炎を付け、地面の輪は実際の足場へ残す。
  else if (want.fire) {
    const door = typeof marker?.pos === 'function' ? marker.pos() : marker?.pos;
    goalPoint.set(door?.x ?? U.x, (door?.y ?? U.y) + 2.7, door?.z ?? U.z);
  }
  else if (want.defend && want.defensePoint) {
    const post = want.defensePoint;
    goalPoint.set(post.x, groundAt(rt.world, post.x, post.z, me.y) + 1.65, post.z);
  } else goalPoint.set(U.x, U.y + .08, U.z);
  // 柱・襖の向こうへ旗を貼らず、同じ行き先の方向矢印へ切り替える。
  const cp = rt.camera.position;
  if (changed || now >= (U.sightAt || 0) || Math.hypot(cp.x - U.cx, cp.y - U.cy, cp.z - U.cz) > .4) {
    U.sightAt = now + 200; U.cx = cp.x; U.cy = cp.y; U.cz = cp.z;
    U.occluded = cameraWallBlocked(rt, cp, goalPoint);
  }
  const occluded = U.occluded;
  goalPoint.project(rt.camera);
  if (!Number.isFinite(goalPoint.x) || !Number.isFinite(goalPoint.y)) { pin.hidden = true; return; }
  const behind = goalPoint.z < -1 || goalPoint.z > 1;
  let dx = goalPoint.x * (behind ? -1 : 1), dy = -goalPoint.y * (behind ? -1 : 1);
  let x = (dx + 1) * W / 2, y = (dy + 1) * H / 2;
  // 矢印は頭へ固定し、同じ測定結果で本人の全身を囲む。
  const talkFrame = talk && !behind ? hud.measurePersonFrame(want.unit, rt, true) : null;
  if (talkFrame) { x = talkFrame.cx; y = talkFrame.headY - 6; }
  // K365 クラウド（11/18 森部の写真 130秒）：相手が本人の真後ろにいると、ピン（旗の札と棒）が本人の体の上に重なり体が隠れた。
  //   本人の体（足から頭の上まで）の幅に入る時は、ピンを本人の頭の上へ上げる
  // 11/19 cloud-06（小牧 200秒の写真）：地面の行き先の札（simplePin・場所の名と旗と矢印）も、本人が行き先の上に立つと体に重なった。
  //   桶狭間の集合と渡河は地面の一点を示す決まりなので外し、ほかの単純な札も頭の上へ上げる
  else if (!behind && (!simplePin || !(rt.def.missionStyle === 'raid' || rt.def.missionStyle === 'ford')) && rt.player?.u?.alive) {
    const pu = rt.player.u.pos, ph = rt.world?.heightAt?.(pu.x, pu.z) ?? pu.y ?? 0;
    areaPoint.set(pu.x, ph + 2.1, pu.z).project(rt.camera);
    const hx = (areaPoint.x + 1) * W / 2, hy = (1 - areaPoint.y) * H / 2;
    areaPoint.set(pu.x, ph, pu.z).project(rt.camera);
    const fy = (1 - areaPoint.y) * H / 2, half = Math.max(18, (fy - hy) * 0.3);
    if (areaPoint.z > -1 && areaPoint.z < 1 && Math.abs(x - hx) < half && y > hy - 4 && y < fy + 8) y = hy - 4;
  }
  // 移動先は地面の足形。側面へ回る時だけ太い地面の矢印に替える。
  if (simplePin) {
    drawGroundDestination(rt, pin, want, x, y, behind || occluded, rects, U.arrivalAt, behind);
    return;
  }
  // 足元を別の場所へずらさず、札に隠れる時も端の矢印へ切り替える。
  //   画面の端・札の縁でも、前のコマと同じ形を少しの間は保つ（地面の旗と端の矢印が入れ替わり続けない）。
  // 人と戸口の印は実物へ固定する。札避けで別の人や空き地へ動かさない。
  // 11/19 kaito_now①：端や札の縁の上で、人・戸口に付いたピンが旗と端の矢印へ毎コマ入れ替わり上下に跳んだ。端へ出たら十八点内へ入るまで戻さない
  const hm = U.out ? 18 : 0;
  const inFrame = x >= 32 + hm && x <= W - 32 - hm && y >= (rt.def.missionStyle === 'raid' ? 104 : 76) + hm && y <= H - (want.fire ? 68 : 24) - hm;
  // 本人や入口の位置をずらさず、札に隠れる時は端の方向案内へ替える。
  const covered = rects.some(r => x + 28 + hm >= r.left && x - 28 - hm <= r.right && y + (want.fire ? 60 : 4) + hm >= r.top && y - 68 - hm <= r.bottom);
  // 火付けの足場が画面内なら、その地面を示し続ける。軒や柱との重なりで上端へ飛ばさない。
  const anchored = !!(rt.def.missionStyle === 'raid' || want.unit || want.fire || want.gate || want.passage || want.defensePoint || want.area || waiting);
  // 11/20 クラウド kaito2（桶狭間 act bot 40秒 march 874×402：raid の戦は札に隠れても人の印を動かさない決まりで、組頭の印が右上の任務の札 #h-prog の下に重なった）：
  //   画面の上の右半分の札（任務の札・地図）に掛かる時だけは、raid でも端の方向案内へ替える（集合の待つ円・地面の印の決まりは今のまま）
  const coveredTopRight = rects.some(r => r.top < H * 0.35 && r.right > W * 0.5 && x + 28 + hm >= r.left && x - 28 - hm <= r.right && y + 4 + hm >= r.top && y - 68 - hm <= r.bottom);
  let outside = behind || occluded && !want.fire || (anchored
    ? !inFrame || rt.def.missionStyle !== 'raid' && (!want.fire && !talk && covered || inouEnemy && !goalFree(x, y, W, H, rects)) || rt.def.missionStyle === 'raid' && !talk && !waiting && coveredTopRight
    : !goalFree(x, y, W, H, rects));
  // 到着時は同じ地面で色を替え、一拍後は待つ円を任務の下へ一本だけ置く。
  // 画面外や札の下へ隠れた時はすぐ移し、移動の矢印を付けない。
  // 桶狭間では時間だけで地面から任務の横へ飛ばさず、着いたピンの中で待ち終わりを見せる。
  const dockedWait = (rt.def.missionStyle === 'raid' || rt.def.missionStyle === 'ford') && waiting && arrived && (outside || covered || rt.def.missionStyle !== 'raid' && rt.t - U.arrivalAt >= ARRIVAL_CUE_SECONDS);
  if (dockedWait) {
    // 待つ円を任務のすぐ下へ。携帯でも任務と一緒に見える位置に保つ。
    x = W - 52;
    const mapBottom = document.getElementById('jk-map')?.getBoundingClientRect?.().bottom || 0; // 右上の地図の下へ（重ねない）
    y = Math.min(H - 80, Math.max((hud.guideOrderRect?.bottom ?? 56) + 72, mapBottom + 76));
    outside = false;
  }
  // 11/9 kaito（設楽原）：止まっていてもピンが出たり消えたりして光り続けた。待つ間のピンも含め、形が替わるのは一秒に一度までにする
  if (!want.unit && !want.gate && !want.footRing && !want.fire && !want.defensePoint && !behind && !occluded && U.out !== undefined && outside !== U.out && now - (U.outAt || 0) < 1000) outside = U.out;
  else if (outside !== U.out) { U.out = outside; U.outAt = now; }
  if (outside) {
    // 足元の投影は画面の下に出る。進む方向は地面上の向きから求め、前の目標へ下向きの矢印を出さない。
    rt.camera.getWorldDirection(goalDirection);
    const yaw = Math.atan2(goalDirection.x, goalDirection.z);
    const directionTarget = want.defend && want.defensePoint || want;
    const gx = directionTarget.x - me.x, gz = directionTarget.z - me.z;
    dx = -gx * Math.cos(yaw) + gz * Math.sin(yaw);
    dy = -(gx * Math.sin(yaw) + gz * Math.cos(yaw));
    const scale = Math.min((W / 2 - 60) / Math.max(Math.abs(dx), .001), (H / 2 - 80) / Math.max(Math.abs(dy), .001));
    // 画面外の目標は、その方向の端で同じ形と矢印を見せる。
    x = W / 2 + dx * scale;
    y = H / 2 + dy * scale;
  }
  // 画面外の印は同じ側の端に保ち、札を端に沿って避ける。
  // 頭上や床の印は実物からずらさない。
  if (!outside) { U.ox = 0; U.oy = 0; }
  else {
    // 11/8 critic60 河田 五3：後ろの行き先を画面の下の真ん中（主人公の背中の上）に出すと、足元が行き先に見えた。後ろは左右の端へ
    const side = dy > 0 || Math.abs(dx) / Math.max(.001, W / 2 - 96) >= Math.abs(dy) / Math.max(.001, H / 2 - 80);
    x = side ? dx >= 0 ? W - 96 : 96 : Math.max(96, Math.min(W - 96, x));
    y = side ? Math.max(104, Math.min(H - 68, y)) : dy >= 0 ? H - 68 : 104;
    const baseX = x, baseY = y;
    let found = goalFree(x, y, W, H, rects);
    // 12/16 kaito 姉川の写真（左上の旗と矢印がずっと出る）：左下の命の棒・左上のボタンを避けて端を四十段（360px）も動かし、
    //   後ろ左の行き先の印が画面の左上の角に張り付いて、何を指すのか分からない札に見えた。動かすのは本当の向きから 108px まで。避けきれなければ出さない（地図の印で足りる）
    for (let k = 1; k <= 12 && !found; k++) {
      const offset = Math.ceil(k / 2) * 18 * (k % 2 ? 1 : -1);
      const sx = baseX + (side ? 0 : offset), sy = baseY + (side ? offset : 0);
      if (goalFree(sx, sy, W, H, rects)) { x = sx; y = sy; found = true; }
    }
    if (!found) { pin.hidden = true; return; }
    U.ox = 0; U.oy = 0;
  }
  pin.hidden = false;
  const ground = pin._ground || (pin._ground = pin.querySelector('.goal-ground'));
  // 敵を指すピンは足元の輪を出さない（倒した所に白黒の輪が残る。kaito 11/1 D）。
  ground.style.display = outside || want.enemy ? 'none' : '';
  // 遠い行き先・敵の矢印は小さく（近いほど元の大きさ）。先端の床の一点は動かさない（B5）
  if (!outside && navMe) {
    const far = Math.max(.55, Math.min(1, 1.12 - Math.hypot(want.x - navMe.x, want.z - navMe.z) / 70));
    if (pin._groundScale !== far) { pin._groundScale = far; ground.setAttribute('transform', `translate(40 68) scale(${far.toFixed(2)}) translate(-40 -68)`); }
  }
  const person = !!want.unit;
  const enemy = !inouEnemy && !!want.enemy;
  if (pin._enemy !== enemy) {
    pin._enemy = enemy;
    for (const part of pin.querySelectorAll('.goal-ground path,.goal-edge,.goal-flag')) part.setAttribute('fill', enemy ? '#a3584a' : '#e6dcc3');   // 敵は褪せた朱、行き先は生成り（原色の板に見せない。B5）
  }
  // 人・火付け・旗の目当ては、地面へ固定した小さな二重の輪で示す。
  // 持ち場の判定半径は変えず、足元だけを示す指定では大きな囲みを重ねない。
  const footMark = !want.unit && (want.passage || want.fire || marker?.guideFootRing || marker?.guideFlag || marker?.guideFlagMesh);
  const waitArea = waiting && !person && !want.treatment && !want.fire && !want.passage && !want.marker?.waitAction && !want.marker?.waitGuide && !rt.missionGuide?.marker?.waitAction && !rt.missionGuide?.marker?.waitGuide;
  // 集合地点は旗の小さな足元印より、実際の到着範囲を優先する。
  // 出発前・行軍中・合図待ちで根元の大きさを変えない。
  const areaRadius = want.defend ? want.r ?? 8 : want.area ? want.r : waitArea ? want.r ?? 8 : footMark ? want.fire ? 1.25 : .85 : want.r;
  // 守備だけ、判定と同じ範囲を線と旗で囲む。内側は塗らない。
  const showArea = !!want.defend && !person && areaRadius > 0;
  pin._area.style.display = pin._areaBack.style.display = showArea ? '' : 'none';
  pin._areaFlags.style.display = showArea ? '' : 'none';
  pin._area.setAttribute('stroke-width', want.passage ? '2.4' : '1.6');
  pin._area.setAttribute('stroke-dasharray', want.passage ? '' : '9 7');
  if (showArea) {
    pin._area.setAttribute('stroke', arrived ? '#e4f2cb' : '#e6dcc3');
    if (pin._areaRt !== rt || pin._areaX !== want.x || pin._areaZ !== want.z || pin._areaR !== areaRadius) {
      pin._areaRt = rt; pin._areaX = want.x; pin._areaZ = want.z; pin._areaR = areaRadius;
      for (let i = 0; i < pin._areaPoints.length; i++) {
        const a = i * Math.PI * 2 / pin._areaPoints.length;
        const ax = want.x + Math.cos(a) * areaRadius, az = want.z + Math.sin(a) * areaRadius;
        pin._areaPoints[i].set(ax, groundAt(rt.world, ax, az, me.y) + .08, az);
      }
    }
    // 判定と同じ外周を投影し、中心を踏まず範囲へ入ればよいと示す。
    let path = '', flags = '';
    for (let ring = 0; ring < (waitArea && !want.defend && rt.def.missionStyle !== 'raid' ? 2 : 1); ring++) {
      let connected = false, complete = true;
      for (let i = 0; i <= pin._areaPoints.length; i++) {
        areaPoint.copy(pin._areaPoints[i % pin._areaPoints.length]);
        if (ring) {
          areaPoint.x = want.x + (areaPoint.x - want.x) * .88;
          areaPoint.z = want.z + (areaPoint.z - want.z) * .88;
        }
        areaPoint.project(rt.camera);
        if (areaPoint.z < -1 || areaPoint.z > 1) { connected = false; complete = false; continue; }
        path += `${connected ? 'L' : 'M'}${((areaPoint.x + 1) * W / 2 - x + 40).toFixed(1)} ${((1 - areaPoint.y) * H / 2 - y + (outside ? 40 : 68)).toFixed(1)}`;
        if (!ring && i < pin._areaPoints.length && i % 4 === 0) {
          const fx = (areaPoint.x + 1) * W / 2 - x + 40;
          const fy = (1 - areaPoint.y) * H / 2 - y + (outside ? 40 : 68);
          flags += `M${fx} ${fy}v-24h17l-5 6 5 6h-17`;
        }
        connected = true;
      }
      if (complete) path += 'Z';
    }
    pin._area.setAttribute('d', path);
    pin._areaBack.setAttribute('d', path);
    pin._areaFlags.setAttribute('d', flags);
    // 輪の内側全体が集合範囲。視点の後ろへ欠けた外周は閉じて塗らない。
    // 集合前は境界だけ。囲まれた兵を選ぶ印に見せず、到着した時だけ面を返す。
    pin._area.setAttribute('fill', 'none');
    pin._area.setAttribute('fill-opacity', '.12');
    // 守る時が決まっている時は、輪が残りの時で欠けていく（字を使わずに「いつまで」を見せる）。
    // 下地の暗い輪は一周のまま、明るい輪だけが減る。残りが少ないと朱へ。
    const left = want.defend && Number.isFinite(want.holdLeft) ? want.holdLeft : null;
    if (left != null) {
      pin._area.setAttribute('pathLength', '100');
      pin._area.setAttribute('stroke-dasharray', `${(left * 100).toFixed(1)} 200`);
      pin._area.setAttribute('stroke-width', '3');
      pin._area.setAttribute('stroke-opacity', '.75');
      pin._area.setAttribute('stroke', left < .25 ? '#c8704f' : arrived ? '#e4f2cb' : '#e6dcc3');
      pin._areaBack.setAttribute('stroke-width', '4.5');
    } else if (pin._area.hasAttribute('pathLength')) {
      pin._area.removeAttribute('pathLength');
      pin._area.setAttribute('stroke-opacity', '.55');
      pin._areaBack.setAttribute('stroke-width', '3.2');
    }
  }
  // 桶狭間はピンの先端を到着判定の地面に刺す。兵の頭上を指す矢印に替えない。
  // 森部の到着後は行き先の旗を畳み、同じ印の中に待つ進みを出す。
  const flagDestination = !(rt.def.missionStyle === 'ford' && waiting && arrived) && !person && !enemy && !want.fire && !want.gate && !want.dodge && (!want.turn || want.passage) && !want.defensePoint && !want.treatment;
  // 通る入口にも矢印を残し、人・敵・守る対象の印とは重ねない。
  const destinationArrow = rt.def.missionStyle !== 'raid' && (flagDestination || want.gate) && !arrived && !outside && !want.follow && !want.enemy && !want.defend;
  // 小旗の横に短い矢印を置き、同じ行き先の足場だけを指す。
  pin.querySelector('.goal-ground path').setAttribute('d', K1496 ? yaD(40, 68, 180, 32) : 'M38.2 38H41.8V54H47L40 68L33 54H38.2Z');
  pin.querySelector('.goal-ground path').style.display = destinationArrow && !K1380 ? '' : 'none';
  const flag = pin.querySelector('.goal-flag');
  // 桶狭間は地面に刺さる一点を示す。固定の小さな輪を到着範囲に見せない。
  const raid = rt.def.missionStyle === 'raid';
  if (!raid) for (const ring of pin._rings) {
    ring.removeAttribute('transform');
    ring.style.display = 'none';
  }
  // 到着は色も替える。歩いている間は穴を満たさず、待つ時計と混ぜない。
  if (raid) {
    const fill = arrived ? '#e4f2cb' : '#fff3ba';
    if (flag.getAttribute('fill') !== fill) flag.setAttribute('fill', fill);
  }
  // 集合地点のピンを保ち、普通の行き先は旗の形で区別する。
  const groundPin = raid || inouEnemy || rt.def.missionStyle === 'lesson' || flagDestination;
  // 普通の行き先は切れ込みのある旗。画面内外で同じ形を保つ。
  if (pin._groundPin !== groundPin || pin._wideHole !== raid || pin._flagDestination !== flagDestination || pin._passage !== want.passage || pin._outsideFlag !== outside || pin._waitArrived !== arrived || pin._waitWaiting !== waiting) {
    pin._outsideFlag = outside;
    pin._waitArrived = arrived;
    pin._waitWaiting = waiting;
    pin._groundPin = groundPin; pin._wideHole = raid; pin._flagDestination = flagDestination; pin._passage = want.passage;
    flag.setAttribute('d', groundPin && (raid || !flagDestination) ? raid
      // 到着しても穴の位置を保ち、同じ丸の中で待つ進みを示す。
      ? 'M40 68C33 55 10 47 10 28A30 30 0 1 1 70 28C70 47 47 55 40 68Z M40 8A20 20 0 1 0 40 48A20 20 0 1 0 40 8Z'
      : 'M40 68L25 38C5 9 75 9 55 38Z M40 20A6 6 0 1 0 40 32A6 6 0 1 0 40 20Z' : 'M32 65V5H65L56 18L65 31H32');
    flag.setAttribute('fill-rule', 'evenodd');
  }
  // 合図の時刻は範囲を出ても進む。同じピンの円も途切れさせない。
  const showProgress = (raid || rt.def.missionStyle === 'ford' && want.guardArea) && Number.isFinite(want.progress);
  // 接近中は穴の中を空ける。中の扇形が満ちるのは待ち時間だけ。
  // 接近は外周が閉じ、到着後の待ちは内側が満ちる。同じピンで区別する。
  const approaching = raid && want.area && !arrived && !waiting && !outside;
  const showArrival = raid && (arrived || approaching);
  const showHold = raid ? showProgress || showArrival : (arrived || want.guardArea) && (!person || want.footRing) && !want.defend && !outside && !flagDestination;
  flag.style.display = destinationArrow || (person && !groundPerson) || want.defend || inouEnemy || want.fire || want.gate || want.dodge || showHold && !raid ? 'none' : '';
  if (flagDestination && !raid) flag.style.display = '';
  if (flagDestination) pin.querySelector('.goal-ground path').style.display = 'none';
  // 通る床には旗を立て、短い下向き矢印の先を同じ輪の中心へ合わせる。
  if (want.passage && !outside) {
    flag.setAttribute('d', 'M32 65V5H65L56 18L65 31H32');
    pin.querySelector('.goal-ground path').style.display = '';
  }
  // 赤い▼は兵の頭上だけ。見失った時は同じ相手の足元へ金のピン一本を置く。
  if (inouEnemy) flag.style.display = '';
  const friendlyPerson = person && !raid && !enemy && (want.follow || want.footRing);
  pin._person.style.display = person && !destinationArrow && !groundPerson && !enemy && !showHold ? '' : 'none';
  if (inouEnemy) pin._person.style.display = 'none';
  pin._follow.style.display = 'none'; // 案内役は敵のひし形と区別できる人型にそろえる。
  pin._follow.setAttribute('transform', outside ? 'translate(10,-24) scale(.75)' : 'translate(14,38) scale(.65)');
  pin._gate.style.display = want.gate && !destinationArrow ? '' : 'none';
  pin._gate.setAttribute('transform', outside ? 'translate(10,-24) scale(.75)' : '');
  pin._person.setAttribute('transform', outside ? 'translate(0,-38)' : '');
  pin._shield.style.display = want.defend && !flagDestination ? '' : 'none';
  pin._shield.setAttribute('transform', outside ? 'translate(10,-24) scale(.75)' : '');
  // 盾の下端を実物の上辺に合わせる。空き地への下向き矢印は重ねない。
  if (want.defend && want.defensePoint && !outside) pin._shield.setAttribute('transform', 'translate(0,13)');
  pin._hold.style.display = showHold ? '' : 'none';
  // 到着の一拍は穴いっぱいのチェック。その後、同じ穴で待ち時間を満たす。
  // 軸の小さな印を探させず、未到着と到着を形で区別する。
  // 待つ進みがある時は最初から時計を動かし、到着だけの合図は見届けられる長さを保つ。
  const arrivalCue = raid && arrived && (!showProgress || rt.t - U.arrivalAt < .6 || want.progress >= 1);
  pin._arrivedMark.style.display = arrivalCue && !K1397 ? '' : 'none';
  pin._arrivedMark.setAttribute('transform', '');
  pin._arrival.style.display = showArrival ? '' : 'none';
  pin._arrival.setAttribute('stroke', arrived ? '#e4f2cb' : '#fff3ba');
  // 指定の接近度を使い、指定がなければ歩き始めから縁が閉じる。満ち切る位置は実際の到着範囲と同じ。
  // 中の扇形は待つ時間だけに使い、接近中は空けておく。
  const arrivalProgress = arrived ? 1 : approaching
    ? Math.max(0, Math.min(.98, want.arrivalProgress ?? (1 - Math.max(0, d - want.r) / (U.approachSpan || 12)))) : 0;
  // 作成時の一周を１とする指定に合わせ、縁の進みを正規化する。
  pin._arrival.setAttribute('stroke-dasharray', '1');
  pin._arrival.setAttribute('stroke-dashoffset', String(1 - arrivalProgress));
  // 桶狭間は到着しても同じピンを残し、その穴の中だけで待ちの進みを示す。
  // 別の時計へ替えず、待つ場所と満ち切る合図を一つにする。
  if (pin._holdOke !== raid) {
    pin._holdOke = raid;
    pin._hold.children[2].style.display = raid ? 'none' : '';
    pin._hold.children[3].style.display = raid ? 'none' : '';
    pin._hold.children[0].setAttribute('stroke', raid ? 'none' : '#fff3ba');
    pin._progress.setAttribute('fill', raid ? '#fff3ba' : '#e8c25a');
    pin._progress.setAttribute('stroke', 'none');
    pin._progress.setAttribute('stroke-width', '0');
    // 到着の内周と、満ちていく扇形だけで待つ進みを示す。
    pin._arrival.style.filter = 'drop-shadow(0 0 2px #14120f)';
  }
  if (raid) pin._hold.children[0].setAttribute('stroke', arrived ? '#fff3ba' : 'none');
  if (!arrived && !showProgress) pin._progress.setAttribute('d', '');
  if (arrived || showProgress) {
    // 守備も空から満ちる扇形にそろえ、移動中の絵と進む向きを逆にしない。
    const progress = Number.isFinite(want.progress) ? Math.max(0, Math.min(1, want.progress)) : 0;
    // 進み具合が不明でも砂時計を出し、完了を思わせる印にはしない。
    // 満ち切る直前まで扇形。完了は円にして合図の時刻とそろえる。
    const angle = Math.PI * 2 * Math.min(progress, .9999);
    pin._progress.setAttribute('d', progress >= 1
      ? 'M40 8A20 20 0 1 1 40 48A20 20 0 1 1 40 8'
      : progress > 0 ? `M40 28L40 8A20 20 0 ${progress > .5 ? 1 : 0} 1 ${40 + Math.sin(angle) * 20} ${28 - Math.cos(angle) * 20}Z` : '');
  }
  pin._progress.style.display = arrivalCue ? 'none' : '';
  // 桶狭間は針と目盛りで扇形を覆わず、空から満ち切る円だけで残る待ちを示す。
  // 森部は到着済みの同じピンで時間を刻む。砂時計で扇形を覆わない。
  // 持ち場へ戻る間も同じピンを満たし、逃げた途端に進みを隠さない。
  const moribeClock = rt.def.missionStyle === 'ford' && (arrived || want.guardArea) && Number.isFinite(want.progress);
  if (rt.def.missionStyle === 'ford') {
    pin._hold.children[2].style.display = pin._hold.children[3].style.display = moribeClock ? 'none' : '';
  }
  // 雨待ちもピンの中の目盛りが一秒ずつ減る。別の時計や秒の字は足さない。
  const raidClock = raid && arrived && showProgress && !arrivalCue && want.waitDuration > 0;
  const clock = moribeClock || raidClock;
  const guardClock = moribeClock && want.guardArea && want.waitDuration > 0;
  pin._guardClock.style.display = guardClock ? '' : 'none';
  pin._waitTicks.style.display = clock ? '' : 'none';
  pin._waitHand.style.display = moribeClock && !guardClock ? '' : 'none';
  pin._waitTicks.setAttribute('stroke-width', '1.5');
  pin._waitTicks.setAttribute('stroke', guardClock ? '#14120f' : '#fff3ba');
  if (clock) {
    // 守備は読める十目盛り。百本の細線で扇形を隠さず、満ちる量で終わりを示す。
    const duration = guardClock ? 10 : raidClock ? want.waitDuration : 12;
    const remaining = raidClock ? Math.ceil((1 - Math.max(0, Math.min(1, want.progress))) * duration) : duration;
    if (pin._tickDuration !== duration || pin._tickRemaining !== remaining) {
      pin._tickDuration = duration; pin._tickRemaining = remaining;
      let path = '';
      for (let i = 0; i < remaining; i++) {
        const angle = (raidClock ? duration - remaining + i : i) * Math.PI * 2 / duration;
        const sx = Math.sin(angle), sy = -Math.cos(angle);
        const inner = guardClock ? 17 : 16;
        path += `M${40 + sx * inner} ${28 + sy * inner}L${40 + sx * 20} ${28 + sy * 20}`;
      }
      pin._waitTicks.setAttribute('d', path);
    }
    pin._waitHand.setAttribute('transform', `rotate(${Math.min(1, Math.max(0, want.progress)) * 360} 40 28)`);
  }
  // 端では同じ旗を矢印の上へ置き、見えている時は目的の人や床に竿を合わせる。
  const edgeFlag = outside && !person && !raid && !arrived && !enemy && !want.fire && !want.gate && !want.dodge && !want.treatment;
  if (edgeFlag) {
    flag.style.display = '';
    flag.setAttribute('d', 'M32 65V5H65L56 18L65 31H32');
    pin._person.style.display = 'none';
    pin._gate.style.display = 'none';
  }
  if (!raid) flag.setAttribute('transform', outside ? edgeFlag ? 'translate(14,-34) scale(.65)' :
    groundPin ? 'translate(0,-24) scale(.75)' : 'translate(0,-24)' : groundPin ? '' : 'translate(16,19.25) scale(.75)');
  // 到着しても穴を動かさず、別の行き先に切り替わったように見せない。
  if (!raid) pin._hold.setAttribute('transform', '');
  // 待機中は同じ一本だけを拡大し、携帯でも残る扇形を読めるようにする。
  pin.firstElementChild.style.transformOrigin = '40px 68px';
  pin.firstElementChild.style.transform = guardClock || raid && arrived && showProgress && !arrivalCue ? 'scale(1.35)' : '';
  // 方向は端の旗一本へまとめ、自分の足元には輪だけを残す。
  // 行き先の輪は足さず、自分の水色の足元印と役割を分ける。
  const groundRing = false;
  if (pin._ringsOn !== groundRing) { // 地面のピンの _groundRing（輪の要素）と名を分ける。守る段→敵のピンで落ちていた。
    pin._ringsOn = groundRing;
    for (const ring of pin._rings) ring.style.display = 'none';   // 地面の楕円の輪は出さない（kaito 11/2 Q）
  }
  const arrow = pin.querySelector('.goal-edge');
  const turn = want.turn && !outside && !want.passage && !want.marker?.waitAction && !want.marker?.waitGuide && !rt.missionGuide?.marker?.waitAction && !rt.missionGuide?.marker?.waitGuide;
  // 人型・炎・門は端の矢印と組み合わせ、地面のピンは一本で方向を示す。
  arrow.style.display = 'none';   // 画面端の向きの矢印は全戦でやめた（kaito 11/3 BH）
  if (edgeFlag) pin._shield.style.display = 'none';
  if (arrived && outside) { if (!raid) flag.style.display = 'none'; pin._shield.style.display = 'none'; }
  pin._treatment.style.display = want.treatment ? '' : 'none';
  pin._treatment.setAttribute('transform', outside ? 'translate(10,-20) scale(.75)' : 'translate(0,14)');
  if (want.treatment) { flag.style.display = 'none'; pin._hold.style.display = 'none'; }
  if (turn) {
    rt.camera.getWorldDirection(goalDirection);
    const yaw = Math.atan2(goalDirection.x, goalDirection.z);
    dx = -want.dirX * Math.cos(yaw) + want.dirZ * Math.sin(yaw);
    dy = -(want.dirX * Math.sin(yaw) + want.dirZ * Math.cos(yaw));
    flag.style.display = 'none';
  }
  arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
  // 画面外も同じピンの先端で示す。大きな矢印とピンを二つ並べない。
  if (groundPin && outside && !edgeFlag && !raid) {
    if (want.passage) flag.setAttribute('d', 'M10 29H43V12L72 40L43 68V51H10Z');
    flag.setAttribute('transform', `translate(40,40) rotate(${Math.atan2(dy, dx) * 180 / Math.PI - 90}) ${raid ? 'scale(.8) translate(-40,-8)' : 'translate(-40,-40)'}`);
    pin._hold.setAttribute('transform', `${flag.getAttribute('transform')} ${raid ? 'translate(4,-17.2) scale(.9)' : 'translate(22,13.4) scale(.45)'}`);
  }
  // 旗の形を回さず、向きは添えた矢印で示す。
  if (want.passage && !outside) flag.setAttribute('transform', 'translate(-22,0)');
  // 到着後は先端を畳み、集合で見たピンの穴で待ち時間を示す。
  if (raid) {
    if (arrived) flag.style.display = '';
    // 細い軸を地面まで伸ばし、兵本人に付く印と区別する。
    // 到着後は先端を畳み、任務の下の丸が満ちる間は別の行き先に見せない。
    const shape = arrived
      ? 'M40 -22A30 30 0 1 1 40 38A30 30 0 1 1 40 -22Z M40 -12A20 20 0 1 0 40 28A20 20 0 1 0 40 -12Z'
      : 'M40 68L34 58V37A30 30 0 1 1 46 37V58Z M40 -12A20 20 0 1 0 40 28A20 20 0 1 0 40 -12Z';
    if ((!outside || arrived) && flag.getAttribute('d') !== shape) flag.setAttribute('d', shape);
    flag.setAttribute('fill', arrived ? '#e4f2cb' : '#fff3ba');
    flag.setAttribute('stroke', '#14120f');
    // 到着の前後で位置も大きさも変えず、待つ間は画面の端でも向きを回さない。
    // 最終位置だけを一度決め、表示したままのピンを毎コマ別の位置へ書き換えない。
    const transform = !outside ? 'translate(6,10.2) scale(.85)' : arrived ? 'translate(0,-24) scale(.75)' :
      `translate(40,40) rotate(${Math.atan2(dy, dx) * 180 / Math.PI - 90}) scale(.8) translate(-40,-8)`;
    const holdTransform = `${transform} translate(4,-17.2) scale(.9)`;
    if (flag.getAttribute('transform') !== transform) flag.setAttribute('transform', transform);
    if (pin._hold.getAttribute('transform') !== holdTransform) pin._hold.setAttribute('transform', holdTransform);
    // 集合はピン一本で示し、足元の輪は重ねない。
    // 到着後も輪を出さず、画面端の丸を次の集合場所に見せない。
    for (const ring of pin._rings) {
      ring.style.display = 'none';
    }
    if (waiting && arrived) {
      // 待つ間もピンの形を保ち、その穴で残り時間を見せる。
      // 別の砂時計に見せず、集合から雨上がりまで同じ印を使う。
      flag.style.display = '';
      pin._hold.setAttribute('transform', holdTransform);
      pin._hold.children[0].setAttribute('stroke', '#e4f2cb');
      // 集合範囲へ入ったことと待ちの完了をチェックで示し、中心まで歩かせない。
      // 待つ間は同じ穴の扇形を満たし、別の時計へ切り替えない。
      pin._arrivedMark.style.display = arrivalCue && !K1397 ? '' : 'none';
      pin._arrivedMark.removeAttribute('transform');
    }
  }
  hud.missionPinOutside = outside;
  if (friendlyPerson && !outside) {
    pin._person.style.display = '';
    pin._hold.style.display = 'none';
  }
  pin._fire.style.display = 'none'; // 炎は入口の札の中へ一つにまとめる。
  // 炎そのものを行き先に固定し、下向きの矢印を重ねない。
  if (want.fire) pin.querySelector('.goal-ground path').style.display = 'none';
  if (flagDestination && !raid && !outside) {
    flag.setAttribute('d', 'M32 65V5H65L56 18L65 31H32');
    flag.setAttribute('transform', 'translate(-6,-5)');
    pin.querySelector('.goal-ground path').style.display = '';
  }
  // 炎の下端を輪より上へ離し、立つ足場を隠さない。
  pin._fire.setAttribute('transform', outside ? `rotate(${Math.atan2(dy, dx) * 180 / Math.PI - 90} 40 40)` : '');
  const action = want.fire || talk ? rt.nearestInteract() : null;
  const actionPos = talk && action && (typeof action.pos === 'function' ? action.pos() : action.pos);
  const talking = talk && !!actionPos && !action.hold && /話す|話を聞く/.test(action.label) &&
    Math.hypot(actionPos.x - want.unit.pos.x, actionPos.z - want.unit.pos.z) < 1;
  const working = !!action && (talking || want.fire && /火/.test(action.label) && action.id === marker?.id);
  const label = pin._label;
  label.style.top = '72px'; label.style.left = '50%';
  pin._guardSign.style.display = 'none';
  // 守備はその場所・本人のそばへ、火付けは押せる札へまとめる。
  const fireIcon = !!want.fire;
  const text = want.defend ? '' : talk ? 'この人と話す' : want.fire ? working ? action.hold ? '長押しで火をつける' : '火をつける' : rt.def?.fireGuideBare ? '' : 'この家へ' : '';
  { const tt = pinTr(text); if (pin._words.textContent !== tt) pin._words.textContent = tt; }
  // 12/18 人の意見「火を付ける所で何を押せばいいか分からない」：押せる時は、札の頭にパソコンで押すキーの絵を添える（指の端末は札を押す・guide_1218.js・?g1218=0 で前）
  { const kc = working ? keyCap() : ''; if (pin._g18k !== kc) { pin._g18k = kc; if (kc) g18css(); let k = pin._g18kEl; if (!k) { k = pin._g18kEl = document.createElement('span'); k.style.marginRight = '8px'; label.insertBefore(k, pin._words); } k.innerHTML = kc; } }
  const fireShow = fireIcon ? 'inline-block' : 'none';
  pin._fireIcon.style.cssText = `display:${fireShow};width:24px;height:32px;margin:0 0 0 8px;vertical-align:middle`;
  const fireName = fireIcon ? working ? action.hold ? '長押しで火をつける' : '火をつける' : 'この家へ' : '';
  { const fn = pinTr(fireName); if ((label.getAttribute('aria-label') || '') !== fn) { if (fn) label.setAttribute('aria-label', fn); else label.removeAttribute('aria-label'); } }
  pin.classList.toggle('fire-guide', !!want.fire);
  pin.classList.toggle('talk-guide', talk);
  pin.classList.toggle('fire-action', working && !talking);
  pin.classList.toggle('talk-action', talking);
  pin.classList.toggle('destination-focus', !!want.fire || talk);
  const progress = working && rt.holdId === action.id ? Math.round(Math.max(0, Math.min(1, rt.holdPct || 0)) * 100) : 0;
  pin._workProgress.hidden = !working || !action.hold;
  if (pin._workProgress.getAttribute('aria-valuenow') !== String(progress)) {
    pin._workProgress.setAttribute('aria-valuenow', progress);
    label.style.setProperty('--fire-progress', `${progress}%`);
  }
  label.hidden = !text && !fireIcon;
  // 短い案内を端で切らず、同じ印の幅の中へ収める。
  label.style.maxWidth = '220px'; label.style.whiteSpace = 'normal';
  label.style.left = `${40 + Math.max(116 - x, Math.min(W - 116 - x, 0))}px`;
  // 人名は本人の頭より上。札を避けて別人の上へ動かさない。
  label.style.top = outside ? '72px' : friendlyPerson ? '-44px' : '88px';
  if (friendlyPerson && !outside) label.style.left = '40px';
  // 火付けは遠近とも同じ入口へ固定し、画面下へ飛ばさない。
  if (want.fire) label.style.top = outside ? '64px' : '40px';
  // 守備の一行は旗のすぐ横へ移し、右上には同じ任務を重ねない。
  if (want.defend) {
    label.style.left = `${Math.max(96, Math.min(W - 96, x)) - x + 40}px`;
    label.style.top = `${Math.max(48, Math.min(H - 52, y - 76)) - y + (outside ? 40 : 68)}px`;
    label.style.fontSize = 'max(16px, calc(16px * var(--text-scale, 1)))';
  } else label.style.fontSize = '';
  if (talk) {
    // 頭上の矢印と全身の囲みを空け、札を本人の脇へ置く。
    const half = 88, gap = 32;
    const right = !outside && talkFrame ? talkFrame.right : x + 24;
    const left = !outside && talkFrame ? talkFrame.left : x - 24;
    const cx = right + gap + half <= W - 16 ? right + gap + half : left - gap - half;
    const cy = !outside && talkFrame ? (talkFrame.top + talkFrame.bottom) / 2 : y;
    label.style.left = `${Math.max(half + 16, Math.min(W - half - 16, cx)) - x + 40}px`;
    label.style.top = `${Math.max(80, Math.min(H - 80, cy - 30)) - y + (outside ? 40 : 68)}px`;
  }
  label.style.pointerEvents = working ? 'auto' : 'none';
  label.style.minHeight = talk || want.fire ? '52px' : working ? '52px' : '0';
  label.style.width = talk ? '176px' : want.fire ? working && action.hold ? '208px' : '152px' : working ? '208px' : 'max-content';
  label.style.whiteSpace = 'nowrap';
  label.style.border = talking ? '3px solid #fff3ba' : working ? '2px solid #fff3ba' : '0';
  label.style.borderRadius = talking ? '12px' : '4px';
  label.style.boxShadow = talking ? '0 0 0 3px #14120f, 0 4px 0 3px #14120f' : 'none';
  label.style.fontSize = talk || want.fire ? 'max(16px, calc(16px * var(--text-scale, 1)))' : want.defend ? 'max(16px, calc(16px * var(--text-scale, 1)))' : 'max(22px, calc(22px * var(--text-scale, 1)))';
  label.style.padding = talking ? '8px 12px' : working ? '8px 12px 14px' : '4px 8px';
  label.style.background = working ? '#29251c' : '#14120f';
  // 字の無い火付けの行き先（稲葉山の fireGuideBare）は炎の印だけ。黒い札の板を出すと一人称で前が塞がる（K098 11/14 司令塔）
  if (want.fire && !working && !text) {
    label.style.background = 'none'; label.style.width = 'max-content'; label.style.minHeight = '0'; label.style.padding = '0';
    // F77（12/19・?f77tap=1・既定切）：炎の印だけの札も高さ 44px（元＝この行の minHeight 0 が mission_pin の CSS の min-height:44px に勝って高さ 32px）。印は札の真ん中のまま
    if (/[?&]f77tap=1(&|$)/.test(location.search || '')) { label.style.minHeight = '44px'; label.style.padding = '6px 0 0'; }
    pin._fireIcon.style.margin = '0';
  }
  // 火付けの札は家に付いて動く。右上の段の札や中央の青い札の下へ入ったら、上下へ逃がして読めるようにする（稲葉山 874×402・11/11）。
  if (want.fire && !label.hidden) {
    // 札の実の大きさで測る（長押しの札は進みの棒の分だけ52pxより高く、武器の札の上端にかかった・11/18 クラウドせ）
    // 11/25 クラウドせ（K564 稲葉山の重さ）：offsetWidth・offsetHeight を毎コマ読むと、上の字の書き換えの後で画面の組み直しが毎コマ起き、
    // drawMissionPin の自分の時間の六割を占めた。札の字・幅・字の大きさ・余白・長押しが変わった時だけ測り、ほかは前の値を使う
    const lkey = `${label.style.width}|${label.style.fontSize}|${label.style.padding}|${working && action.hold ? 1 : 0}|${label.textContent}`;
    if (pin._lmKey !== lkey) { pin._lmKey = lkey; pin._lmW = label.offsetWidth; pin._lmH = label.offsetHeight; if (!pin._lmH) pin._lmKey = null; }
    const lw = parseFloat(label.style.width) || pin._lmW || 152, lh = Math.max(52, pin._lmH || 0);
    const lx = x - 40 + (parseFloat(label.style.left) || 40) - lw / 2, py = y - (outside ? 40 : 68);
    let top = py + (parseFloat(label.style.top) || 40);
    // 画面の四分の一を超える四角（左半分を覆う透明な操作の面など）は避け先に数えない。数えると、どこへ逃げても重なる事になり、目標札の上に居座った（岩村 874×402・11/18 クラウドヤ三）
    const avoid = rects.filter(r => r.width * r.height <= W * H * 0.25), touch = [];
    // 11/18 K358（稲葉山の act bot：本丸の合図の火で「長押しで火をつける」の札が左下の歩く棒の上に来て、歩こうとした指を取った）。歩く棒の所も避ける
    // 印の薄れた（.off）時も歩く範囲は効いている。消えた見た目で外すと、指がまた札に当たった（稲葉山 688秒・11/18 クラウドせ）
    const mz = document.getElementById('tc-mzone');
    if (mz) { const r = mz.getBoundingClientRect(); if (r.width > 0 && r.height > 0) { avoid.push(r); touch.push(r); } }
    // 11/18 クラウドせ（稲葉山 act bot 750秒・64回）：左下の武器の札（やり・刀）にも札が重なり、持ち替えの指を取った。武器の札も避ける
    const wb = document.getElementById('wpn-icons');
    if (wb && wb.childElementCount) { const r = wb.getBoundingClientRect(); if (r.width > 0 && r.height > 0) { avoid.push(r); touch.push(r); } }
    // 12/23 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1445 殿 78秒：火付けの長押しの札が家に付いて右下へ動き、指の下に「降りる」の丸＝#tc .tb）。
    //   右下の丸（突く・指図・乗り降り・持替ほか）も押せる札として避ける。四角は半秒ごとに測った物を使う。?k1225fp=0 で前
    if (K1225FP) for (const r of tcRects()) { avoid.push(r); touch.push(r); }
    // 11/18 クラウドせ（稲葉山 act bot 637秒・本丸の合図の火）：右側のなぞりの真ん中（画面の 66%・36%）に札が来て、見回す指を取った。そこに小さな空きを残す
    { const sx = (mz && mz.getBoundingClientRect().left > W / 2) ? W * 0.34 : W * 0.66, sy = H * 0.36;
      avoid.push({ left: sx - 30, right: sx + 30, top: sy - 30, bottom: sy + 30, width: 60, height: 60 }); }
    for (const cc of document.querySelectorAll('#center-call .cc')) {
      const r = cc.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(cc).visibility !== 'hidden') avoid.push(r);
    }
    // 一つ避けると隣の札（歩く棒と武器の札）へ入り、行き来したまま重なって残った（稲葉山 670秒・11/18 クラウドせ）。
    // 元の高さと、各札の上下の逃げ先を並べ、どれにもかからない一番近い高さを選ぶ。無ければ押せる札（歩く棒・武器）を避けた所。
    const hits = (t, list) => list.filter(r => lx + lw > r.left && lx < r.right && t + lh > r.top && t < r.bottom).length;
    if (hits(top, avoid)) {
      const top0 = top, cands = [top0];
      for (const r of avoid) cands.push(r.bottom + 6, r.top - lh - 6);
      const inScreen = cands.filter(t => t >= 8 && t + lh <= H - 8);
      const near = (a, b) => Math.abs(a - top0) - Math.abs(b - top0);
      const free = inScreen.filter(t => !hits(t, avoid)).sort(near)[0];
      let shiftX = 0, found = false;
      // 11/18 クラウドヤ三（岩村 874×402：北の篝火の札が右上の目標札 #h-prog に重なる★★★・歩く面が左半分を占め、上下だけでは空きが無かった）：
      // 上下だけで空きが無い時は、上下と左右を組み合わせて、元の位置から一番近い空きへ動かす。
      if (free === undefined) {
        const dxs = [0];
        for (const r of avoid) dxs.push(r.left - 6 - lw - lx, r.right + 6 - lx);
        let best = Infinity;
        for (const t of inScreen) for (const dx of dxs) {
          if (lx + dx < 8 || lx + dx + lw > W - 8) continue;
          if (K727_MP && !(Math.abs(t - top0) + Math.abs(dx) < best)) continue;
          if (avoid.some(r => lx + dx + lw > r.left && lx + dx < r.right && t + lh > r.top && t < r.bottom)) continue;
          const cost = Math.abs(t - top0) + Math.abs(dx);
          if (cost < best) { best = cost; top = t; shiftX = dx; found = true; }
        }
      }
      if (found) { if (shiftX) label.style.left = `${(parseFloat(label.style.left) || 40) + shiftX}px`; }
      else {
        const soft = free ?? inScreen.filter(t => !hits(t, touch)).sort((a, b) => hits(a, avoid) - hits(b, avoid) || near(a, b))[0];
        if (soft !== undefined) top = soft;
      }
    }
    label.style.top = `${top - py}px`;
  }
  label.tabIndex = working ? 0 : -1;
  if (pin._work && pin._work !== (working ? action.id : null) && hud.workHoldId === pin._work) hud.workHoldId = null;
  // 待機の図形を長押しの真偽値で上書きしない。次の更新でも同じ図形を使う。
  pin._work = working ? action.id : null; pin._workHold = working && !!action.hold; pin._hud = hud; pin._rt = rt;
  hud.missionPinLabelShown = !!text;
  // 人を示す任務札から同じ足元へ一本だけつなぐ。札は増やさない。
  let linkPath = '', outlinePath = '';
  // 案内役は本人の頭上の印で示し、体を横切る線を足さない。
  // 戸口は床のピンだけで示す。実寸の囲みは近づくと戦場全体を覆う。
  const order = hud.guideOrderRect;
  if (person && want.footRing && order && !friendlyPerson) {
    const tx = x, ty = outside ? y : y - 12;
    const lx = Math.max(order.left, Math.min(order.right, tx));
    const ly = Math.max(order.top, Math.min(order.bottom, ty));
    linkPath = `M${lx.toFixed(1)} ${ly.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
  }
  // 火をつける一軒を太い明暗の枠で囲む。範囲は一度だけ測り、投影点を使い回す。
  if (want.fire && marker?.guideObject && !behind) {
    const box = marker.workBounds || (marker.workBounds = new THREE.Box3().setFromObject(marker.guideObject));
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity, visible = !box.isEmpty();
    for (let i = 0; visible && i < 8; i++) {
      areaPoint.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y,
        i & 4 ? box.max.z : box.min.z).project(rt.camera);
      if (areaPoint.z < -1 || areaPoint.z > 1) { visible = false; break; }
      const px = (areaPoint.x + 1) * W / 2, py = (1 - areaPoint.y) * H / 2;
      left = Math.min(left, px); right = Math.max(right, px);
      top = Math.min(top, py); bottom = Math.max(bottom, py);
    }
    if (visible && right >= 12 && left <= W - 12 && bottom >= 64 && top <= H - 16) {
      // 間近では家の一部だけを示し、画面全体を枠で覆わない。
      // 12/10 試し遊びの人（稲葉山：目標の枠が大きく視野をふさぐ）：家の三分の一の画面まで囲んでいた。
      //   幅か高さが 120px を越えたら戸口の小さな枠（80×96）にする。?k1210waku=0 で前
      if (K1210_WAKU ? right - left > 120 || bottom - top > 120 : (right - left) * (bottom - top) > W * H / 3) {
        const door = typeof marker.pos === 'function' ? marker.pos() : marker.pos;
        areaPoint.set(door.x, (door.y ?? U.y) + 1, door.z).project(rt.camera);
        const cx = (areaPoint.x + 1) * W / 2, cy = (1 - areaPoint.y) * H / 2;
        left = cx - 40; right = cx + 40; top = cy - 48; bottom = cy + 48;
      }
      left = Math.max(12, left); right = Math.min(W - 12, right);
      top = Math.max(64, top); bottom = Math.min(H - 16, bottom);
      if (right > left && bottom > top) outlinePath = `M${left} ${top}H${right}V${bottom}H${left}Z`;
    }
  }
  // 対象の柵を実寸の太い二重縁で囲む。投影する点は使い回す。
  const fence = want.defend && marker?.guideDefenseOutline;
  if (fence && !outside) {
    for (let i = 0; i < 4; i++) {
      const post = fence[i === 0 || i === 3 ? 0 : 1];
      areaPoint.set(post.x, groundAt(rt.world, post.x, post.z, me.y) + (i < 2 ? 1.65 : .08), post.z).project(rt.camera);
      if (areaPoint.z < -1 || areaPoint.z > 1) { outlinePath = ''; break; }
      outlinePath += `${i ? 'L' : 'M'}${((areaPoint.x + 1) * W / 2).toFixed(1)} ${((1 - areaPoint.y) * H / 2).toFixed(1)}`;
    }
    if (outlinePath) outlinePath += 'Z';
  }
  // 会話相手は遠くでも太い明暗の縁で囲む。中は塗らず姿を残す。
  if (talkFrame && !outside) {
    const cx = talkFrame.cx, cy = (talkFrame.top + talkFrame.bottom) / 2;
    const rx = Math.max(18, (talkFrame.right - talkFrame.left) / 2 + 8);
    const ry = Math.max(28, (talkFrame.bottom - talkFrame.top) / 2 + 6);
    outlinePath = `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;

  }
  let badgePath = '';
  // 到着前後とも同じ実旗を囲む。兵に遮られても輪と縁は画面の手前に残す。
  const guardFlag = !raid && !person && !want.fire && !want.gate && !want.treatment && (marker?.guideFlag || marker?.guideFlagMesh || marker?.guideFlagFrame)
    ? hud.goalFlagBounds(rt, marker, want) : null;
  if (guardFlag) {
    const fullWidth = Math.max(64, guardFlag.width), fullHeight = Math.max(80, guardFlag.height);
    const rawLeft = guardFlag.left + (guardFlag.width - fullWidth) / 2;
    const rawTop = guardFlag.top + (guardFlag.height - fullHeight) / 2;
    // 旗が上端へ少し切れても、見えている布を囲み続ける。
    const fl = Math.max(8, rawLeft), ft = Math.max(8, rawTop);
    const fw = Math.min(W - 8, rawLeft + fullWidth) - fl;
    const fh = Math.min(H - 12, rawTop + fullHeight) - ft;
    if (fw >= 24 && fh >= 24) {
      outlinePath = `M${fl} ${ft}h${fw}v${fh}h${-fw}Z`;
      // ほかの隊旗と区別するひし形を、目指す実旗の上辺へ固定する。
      const bx = fl + fw / 2, by = Math.max(18, ft);
      badgePath = `M${bx} ${by - 14}l12 14l-12 14l-12 -14Z`;
      pin._shield.style.display = 'none';
      flag.style.display = 'none';
      hud.missionFlagFrame = guardFlag;
      hud.missionPinOutside = false;
      // 床が見切れていても、前方に見える実旗へ矢じりを向ける。
      // 別方向の移動矢印と歩数札は畳み、任務札一枚と旗の囲みにまとめる。
      arrow.style.display = 'none';
      pin.querySelector('.goal-ground path').style.display = 'none';
      label.hidden = true; hud.missionPinLabelShown = false;
      if (!arrived) {
        playerPoint.set(me.x, me.y + .1, me.z).project(rt.camera);
        const tx = fl + fw / 2, ty = ft + fh / 2;
        const px = (playerPoint.x + 1) * W / 2, py = (1 - playerPoint.y) * H / 2;
        const length = Math.hypot(tx - px, ty - py);
        if (playerPoint.z >= -1 && playerPoint.z <= 1 && length > 1) {
          const ux = (tx - px) / length, uy = (ty - py) / length;
          const edge = Math.min(fw / 2 / Math.max(.001, Math.abs(ux)), fh / 2 / Math.max(.001, Math.abs(uy))) + 8;
          const ax = tx - ux * edge, ay = ty - uy * edge;
          linkPath = `M${ax - ux * 40} ${ay - uy * 40}L${ax} ${ay}M${ax - ux * 12 - uy * 8} ${ay - uy * 12 + ux * 8}L${ax} ${ay}L${ax - ux * 12 + uy * 8} ${ay - uy * 12 - ux * 8}`;
        }
      }
    }
    // 布と同じ旗の足元に輪を固定する。本人の輪とは色と大きさを分ける。
    const foot = hud.goalFlagFoot || want;
    if (marker.guideFlagMesh && hud.goalFlag) hud.goalFlag.getWorldPosition(flagFootPoint);
    else flagFootPoint.set(foot.x, 0, foot.z);
    flagFootPoint.y = groundAt(rt.world, flagFootPoint.x, flagFootPoint.z, me.y) + .08;
    flagFootPoint.project(rt.camera);
    const fx = (flagFootPoint.x + 1) * W / 2, fy = (1 - flagFootPoint.y) * H / 2;
    if (!waitArea && flagFootPoint.z >= -1 && flagFootPoint.z <= 1 && fx >= 32 && fx <= W - 32 && fy >= 24 && fy <= H - 16) {
      outlinePath += `M${fx - 30} ${fy}a30 9 0 1 0 60 0a30 9 0 1 0 -60 0`;
      pin._area.style.display = pin._areaBack.style.display = 'none';
    }

  }
  if (want.fire && !working) linkPath = fireApproachPath(rt, want, rects);
  pin._targetBadge.setAttribute('d', badgePath);
  for (const path of pin._links) path.setAttribute('d', linkPath);
  for (const path of pin._outlines) path.setAttribute('d', outlinePath);
  pin._outlines[0].setAttribute('stroke-width', talkFrame || want.fire ? '10' : '4.5');
  pin._outlines[1].setAttribute('stroke-width', talkFrame || want.fire ? '5' : '2.2');
  for (const path of pin._outlines) path.setAttribute('stroke-opacity', talkFrame || want.fire ? '1' : '.85');
  pin._outlines[0].setAttribute('fill', 'none');
  pin._lines.style.display = linkPath || outlinePath || badgePath ? '' : 'none';
  // 丸めず小数一桁で置き、地面に固定する。
  pin.style.transform = `translate(${(x - 40).toFixed(1)}px,${(y - (outside ? 40 : 68)).toFixed(1)}px)`;
  // 頭上の名札がピンを避けられるように、画面の所を控える（field_signs の drawNames）
  pin._sx = x; pin._sy = y; pin._out = outside;
}


function goalLabelRoom(hud) {
  let cards = 1; // 体力の一枚。
  if (hud.missionEnemyShown) cards++;
  if (hud.prog && !hud.prog.hidden && hud.prog.offsetParent) cards++;
  for (const item of hud.notices.picks) {
    if (!item.el.hidden && item.el.offsetParent && getComputedStyle(item.el).visibility !== 'hidden') cards++;
  }
  return cards < 3;
}

// 集合の台座は画面へ重ねず、実際の地面で兵や斜面との前後を保つ。
// 一戦に一つだけ作り、移動先が変わった時だけ頂点を更新する。
function drawJoinGround(rt, want, visible) {
  let ring = rt.missionJoinRing;
  if (!ring && visible) {
    ring = rt.missionJoinRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.03, 64),
      new THREE.MeshBasicMaterial({ color: 0xd8ccb0, side: THREE.DoubleSide, transparent: true, opacity: .35,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    ring.frustumCulled = false; ring.userData.missionJoin = true;   // 12/12 F44：やり直しの掃きの印（battle_retry.js）
    rt.scene.add(ring);
    rt.cleanupTasks?.add(() => {
      rt.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose();
    });
  }
  if (!ring) return;
  // 待機地の囲みを指定した時だけ出す。通常の集合先には重ねない。
  ring.visible = !!visible && !!want?.guardBoundary;
  if (!ring.visible) return;
  // 守る旗の輪は足元だけ。守備の判定半径は変えない。
  const radius = want.guardBoundary ? want.guardFootRadius ?? want.r : want.r;
  if (ring.userData.x !== want.x || ring.userData.z !== want.z || ring.userData.r !== radius || ring.userData.arrived !== !!want.arrived) {
    const positions = ring.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const angle = (i % 65) * Math.PI * 2 / 64;
      // 集合の外縁は到着判定にそろえる。守る旗は小さな足元の輪を保つ。
      // 集合した時だけ輪を太くし、色と形で到着を返す。
      const edge = i < 65 ? Math.max(0, radius - (want.guardBoundary ? .24 : want.arrived ? .3 : .14)) : radius;   // 細い輪（着いた時だけ太い）
      const x = want.x + Math.cos(angle) * edge, z = want.z + Math.sin(angle) * edge;
      positions.setXYZ(i, x, groundAt(rt.world, x, z, rt.player.u.pos.y) + .025, z);
    }
    positions.needsUpdate = true;
    ring.userData.x = want.x; ring.userData.z = want.z; ring.userData.r = radius; ring.userData.arrived = !!want.arrived;
  }
  ring.material.color.setHex(want.guardBoundary ? 0xece6d6 : want.arrived ? 0xb4d79a : 0xd8ccb0);   // 白・黄の原色をやめ、生成りを半ば透かす
}

function drawGroundDestination(rt, el, want, x, y, hidden, rects, arrivalAt, behind = false) {
  if (!el._simplePin) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '80'); svg.setAttribute('height', '80');
    svg.setAttribute('viewBox', '0 0 80 80'); svg.setAttribute('aria-hidden', 'true');
    svg.style.overflow = 'visible';
    svg.innerHTML = '<g fill="none"><ellipse rx="29" ry="9" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".3" stroke-width="3.2"/><ellipse rx="29" ry="9" stroke="var(--iro-washi-2,#d8ccb0)" stroke-opacity=".4" stroke-width="1.5"/></g><path d="M-15-5H3V-13L18 0L3 13V5H-15Z" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="4" stroke-linejoin="round"/>';
    el.appendChild(svg); el._simplePin = svg;
    el._simpleRing = svg.firstChild; el._routeEdge = svg.lastChild;
    svg.firstChild.style.display = 'none';   // ピンの足の楕円の輪は出さない（kaito 11/2 Q「足元の白黒の丸」）
    const word = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    word.textContent = '';
    word.setAttribute('x', '0'); word.setAttribute('y', '42');
    word.setAttribute('text-anchor', 'middle');
    word.style.cssText = 'font:bold 22px var(--iro-ji,) sans-serif;fill:var(--iro-kin-1,#fff3ba);stroke:var(--iro-sumi,#14120f);stroke-width:5px;paint-order:stroke;stroke-linejoin:round';
    svg.appendChild(word); el._routeWord = word;
  }
  el._label.hidden = true;
  // 稲生は見せ場の黒帯の間も、残りの敵へのピンを消さない（テスター 10/25「倒せが残るのに場所が分からない」）。
  el.classList.toggle('cine-keep', rt.def.missionStyle === 'lesson');
  el._label.style.top = '-90px';
  el._label.style.left = '0';
  el._work = null; el.classList.remove('fire-action');
  const W = VIEW.w, H = VIEW.h;
  const sa = safeInsets();
  const gathering = rt.def.missionStyle === 'raid';
  const destinationLabel = want.destinationName && Number.isFinite(want.destinationDistance)
    ? `${want.destinationName}` : rt.def.missionPinLabels ? want.label || '' : '';
  // 場所名の二十二画素の字も含めて、画面端・目標札・釦を避ける。
  const labelHalf = destinationLabel ? Math.ceil(destinationLabel.length * 11 + 8) : 0;
  // 11/19 kaito_now①（名札とピンが上下に揺れる）：桶狭間の頭の60秒で、地面のピン（y 257）と上端の矢印（y 104）が一秒半ごとに入れ替わり、
  //   ピンが画面の上下を跳んでいた。端に出たら内へ十八点入るまで戻さず（境の上で行き来しない）、形の替わりは〇・八秒に一度まで。
  //   カメラの後ろ（behind）は投影が裏返るのですぐ替える
  const prevOut = el._gdOut, m = prevOut ? 18 : 0, nowMs = performance.now();
  let outside = hidden || x < sa.left + Math.max(48, labelHalf) + m || x > W - sa.right - Math.max(48, labelHalf) - m || y < sa.top + (gathering ? 84 : 64) + m || y > H - sa.bottom - (labelHalf ? 70 : 24) - m || !inouPinFree(x, y, rects, gathering, labelHalf, m);
  if (el._gdRt !== rt.__pinTok || el._gdKey !== want.key) { el._gdRt = rt.__pinTok; el._gdKey = want.key; el._gdAt = 0; }
  else if (!behind && prevOut !== undefined && outside !== prevOut && nowMs - (el._gdAt || 0) < 800) outside = prevOut;
  if (outside !== prevOut) { el._gdOut = outside; el._gdAt = nowMs; }
  // 地面の道が見える間は旗や下向き矢印を重ねない。見切れたら端の案内を残す。
  const trail = rt.hud.routeFootsteps;
  if (want.route && rt.def.routeFootsteps && rt.hud.routeArrowCount > 0 &&
      trail?.rt === rt && rt.t - trail.drawnAt <= .1 && Math.hypot(trail.gx - want.x, trail.gz - want.z) < .5) {
    el.hidden = true;
    return;
  }
  // 渡河も到着前後で同じピンを使う。待機中に画面端の矢印へ戻さない。
  const ford = rt.def.missionStyle === 'ford' && (want.crossing || want.waiting && !want.guardArea);
  const groundGather = rt.def.missionStyle === 'raid';
  const raid = rt.def.missionStyle === 'raid' || ford;
  // 行き先は旗。戦う相手の刀と、画面内外とも形で区別する。
  const flagDestination = !rt.def.goalSignTriangle && (!!want.destinationName || !want.route && (want.flagDestination || !raid && rt.def.missionStyle !== 'lesson'));
  if (flagDestination && !el._destinationFlag) {
    const flag = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    flag.setAttribute('d', 'M-5 0V-55H30L20-42L30-29H-5');
    flag.setAttribute('fill', '#fff3ba'); flag.setAttribute('stroke', '#14120f');
    flag.setAttribute('stroke-width', '5'); flag.setAttribute('stroke-linejoin', 'round');
    el._simplePin.appendChild(flag); el._destinationFlag = flag;
  }
  if (el._destinationFlag) el._destinationFlag.style.display = flagDestination ? '' : 'none';
  // 敵を見失った時も行き先のピンを保ち、味方の横に浮かぶ矢印へ替えない。
  const enemyPin = rt.def.missionStyle === 'lesson' && want.unit?.team !== undefined && want.unit.team !== rt.player.u.team;
  const destinationPin = raid || enemyPin || rt.def.missionStyle === 'lesson' || !!rt.def.goalSignTriangle;
  const joined = raid && (want.area || ford) && want.arrived;
  // 対岸の先端を固定したまま、遠いピンを小さく、歩いて近づくほど大きくする。
  // 手前でも主人公を覆わない幅に収め、先端が刺さる対岸の土を見せる。
  // 画面端と到着後の時計は読みやすい一定の大きさに戻す。
  const pinDistance = Math.hypot(want.x - rt.player.u.pos.x, want.z - rt.player.u.pos.z);
  const pinScale = !outside && !want.arrived && (ford || raid)
    ? ford ? Math.max(.45, Math.min(.7, 18 / Math.max(1, pinDistance)))
      : .75 + .25 * Math.max(0, Math.min(1, 1 - Math.max(0, pinDistance - (want.r || 0)) / 60)) : 1;
  el._simplePin.style.transformOrigin = '0 0';
  el._simplePin.style.transform = `scale(${pinScale})`;
  if (groundGather && outside && !want.arrived) el._simplePin.style.transform = 'scale(.75)';
  // 桶狭間は下のピンを回して使う。他の戦の矢印だけをここに残す。
  el._routeEdge.setAttribute('d', 'M-15-5H3V-13L18 0L3 13V5H-15Z');
  el._routeEdge.setAttribute('fill-rule', 'evenodd');
  const waiting = joined && want.waiting && Number.isFinite(want.progress);
  // 集合できた後は移動の矢印を出さず、隠れた輪を任務の下へ移す。
  // 桶狭間は待つ間も着いた地面に残し、右上の別の時計に見せない。
  // 地面が画面外の時だけ畳んで任務の下へ置く。
  const docked = joined && (outside || !groundGather && waiting && rt.t - arrivalAt >= ARRIVAL_CUE_SECONDS);
  if (docked) {
    x = W - 52;
    const mapBottom = document.getElementById('jk-map')?.getBoundingClientRect?.().bottom || 0; // 右上の地図の下へ（重ねない）
    const progBottom = document.getElementById('h-prog')?.getBoundingClientRect?.().bottom || 0;   // 11/18 クラウドマ三：桶狭間の5秒 brief でピン(795,73)が右上の札に重なった→任務の札の下へも逃がす
    y = Math.min(H - 68, Math.max((rt.hud.guideOrderRect?.bottom ?? 56) + 84, mapBottom + 76, progBottom + 48));
  }
  // 守る輪は視線の高さへ持ち上げ、細い軸で本来の守備地点につなぐ。
  const defend = rt.def.missionStyle === 'lesson' && want.defend;
  let stem = '';
  if (defend && !outside) {
    const footY = y;
    y = Math.max(H * .35, Math.min(H * .58, y - 72));
    stem = `M${x} ${y}V${footY}`;
  }
  el._simpleRing.setAttribute('transform', defend ? 'scale(1.6 2.4)' : '');
  el._routeEdge.style.scale = defend ? '1.6' : '1.35';
  // 桶狭間は到着後も同じピン。別の輪へ変えず、穴の中で到着と残る待ちを返す。
  // 自分の輪と混ぜず、移動先は画面の内外とも同じ矢印で示す。
  const travelArrow = !raid && !want.arrived && !defend;
  el._simpleRing.style.display = 'none';   // 足の楕円の輪は出さない（kaito 11/2 Q）
  el._routeEdge.style.display = !K1380 && (!destinationPin && (travelArrow || outside && !docked) || want.allyGather) ? '' : 'none';
  if (flagDestination) {
    el._simpleRing.style.display = 'none'; // 守る旗の足元は立体の輪一つだけ。
    // 通り口の旗には向きを添える。足あとや相手の印は重ねない。
    el._routeEdge.style.display = !K1475 && !want.destinationName && (want.route || outside) ? '' : 'none';
  }
  // 場所を指定する戦は、道の途中の印にも目的地の名と残る距離だけを添える。
  el._routeWord.textContent = destinationLabel;
  el._routeWord.style.display = destinationLabel ? '' : 'none';
  if (!outside || docked) el._routeEdge.setAttribute('transform', 'rotate(90)');
  // 集合先も同じ矢印。下向きの先端を集合地点に合わせる。
  if (want.allyGather && !outside) {
    el._routeEdge.setAttribute('transform', 'translate(0 -18) rotate(90)');
  }
  el._simpleRing.lastChild.setAttribute('stroke', want.arrived ? '#e4f2cb' : '#d8ccb0');
  // 待機は任務の下で円に起こす。地面の薄い輪と区別し、残る時間を読める大きさにする。
  el._simpleRing.setAttribute('transform', raid ? 'translate(0 -30) scale(.72 2.3)' : docked ? 'scale(1 3.2)' : '');
  // 集合先は先端までつながったピン一本。丸と短い軸を離して描かない。
  if (destinationPin && !el._destinationStem) {
    const stem = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const path = 'M0 0C-6-12-27-23-27-40A27 27 0 1 1 27-40C27-23 6-12 0 0Z';
    const face = path + (rt.def.missionStyle === 'raid' ? 'M0-61A21 21 0 1 0 0-19A21 21 0 1 0 0-61Z' : '');
    stem.innerHTML = `<path d="${path}" fill="var(--iro-sumi,#14120f)" stroke="var(--iro-sumi,#14120f)" stroke-width="10" stroke-linejoin="round"/><path d="${face}" fill-rule="evenodd" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="4" stroke-linejoin="round"/>`;
    el._simplePin.appendChild(stem); el._destinationStem = stem;
  }
  // 集合先の丸い頭を軸で地面につなぐ。待ち終わりの円も同じ頭の中に置く。
  const gatherHeadY = groundGather && !docked ? -76 : -40;
  if (el._destinationStem) {
    // 集合先は先の尖ったピン。人物の頭を囲む白い輪や敵の▼と形を分ける。
    // 到着後に任務の下へ移す時だけ先端を畳み、次の行き先に見せない。
    // 稲生（lesson）の行き先・敵へのピンは、黒いしずく形でなく▼（行き先は金・敵は赤。五3・五2。11/6 稲生の写真で何の印か分からなかった）
    const lessonPin = rt.def.missionStyle === 'lesson' || rt.def.goalSignTriangle, triKey = enemyPin ? 'enemy' : 'gold';
    if (lessonPin && el._gatherStem !== triKey) {
      for (const part of el._destinationStem.children) { part.setAttribute('d', K1475 && !enemyPin ? 'M-3 0V-55H30L20-42L30-29H3V0Z' : 'M0 0L-20-32H20Z'); part.setAttribute('fill-rule', 'nonzero'); }   // K1680：行き先は他の戦と同じ旗（敵は 12/09 の決めの赤い▼のまま）
      el._destinationStem.firstChild.setAttribute('fill', enemyPin ? '#ff4a2e' : '#f0cf6a');
      el._destinationStem.lastChild.setAttribute('fill', 'none');
      el._gatherStem = triKey;
    } else if (!lessonPin && (el._gatherStem !== groundGather || el._gatherDocked !== docked)) {
      const shape = groundGather
        ? (docked ? 'M0-67A27 27 0 1 1 0-13A27 27 0 1 1 0-67Z'
          : 'M0 0L-5-43C-13-51-27-59-27-76A27 27 0 1 1 27-76C27-59 13-51 5-43L0 0Z') +
          ` M0 ${gatherHeadY - 12}A12 12 0 1 0 0 ${gatherHeadY + 12}A12 12 0 1 0 0 ${gatherHeadY - 12}Z`
        : 'M0 0C-6-12-27-23-27-40A27 27 0 1 1 27-40C27-23 6-12 0 0Z';
      for (const part of el._destinationStem.children) {
        part.setAttribute('d', shape); part.setAttribute('fill-rule', 'evenodd');
      }
      el._destinationStem.firstChild.setAttribute('fill', groundGather ? '#fff3ba' : '#14120f');
      el._destinationStem.lastChild.setAttribute('fill', groundGather ? '#14120f' : 'none');
      // 金の面と長い先端を残し、旗の丸い紋と区別する。
      if (groundGather) el._destinationStem.lastChild.setAttribute('d', `M0 ${gatherHeadY - 12}A12 12 0 1 0 0 ${gatherHeadY + 12}A12 12 0 1 0 0 ${gatherHeadY - 12}Z`);
      el._gatherStem = groundGather;
      el._gatherDocked = docked;
    }
    // 待つ間も同じピンの穴で時計を動かし、別の兵の印へ替わったように見せない。
    el._destinationStem.style.display = destinationPin ? '' : 'none';
    el._destinationStem.setAttribute('transform', '');
    el._destinationStem.lastChild.setAttribute('stroke', rt.def.missionStyle === 'lesson' ? '#14120f' : want.enemy ? '#a3584a' : joined ? '#e4f2cb' : '#fff3ba');
    // 集合先は金色の地図ピン。白い人物の囲みと形も面も分ける。
    // 丸い頭と細い軸を金色にし、中央の穴は接近・待機の表示に残す。
    if (groundGather) el._destinationStem.firstChild.setAttribute('fill', joined ? '#e4f2cb' : '#e8c25a');
  }
  // 同じ輪の内側で接近・集合・待つ進みを示す。図形は作り直さない。
  if (raid && !el._joinCue) {
    const cue = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    cue.innerHTML = '<ellipse rx="22" ry="6.8" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="2" pathLength="1"/><path d="' + (K1495 ? 'M-9 -1C-6 0 -4 2 -2 4C2 0 6 -4 10 -7C7 -2 3 3 -1 8C-4 5 -7 2 -9 -1Z' : 'M-8 0L-2 5L9-6') + '" fill="none" stroke="var(--iro-moegi-1,#e4f2cb)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path fill="var(--iro-kin-1,#fff3ba)" transform="scale(1 .31)"/>';
    el._simplePin.appendChild(cue); el._joinCue = cue;
    // 同じピンの穴を残り時間の円グラフにする。針は重ねない。
    const dial = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    dial.innerHTML = '<circle r="21" fill="var(--iro-kin-5,#514a37)"/><path fill="var(--iro-kin-1,#fff3ba)"/><path fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="2"/>';
    el._simplePin.appendChild(dial); el._waitDial = dial;

  }
  if (el._joinCue) {
    const cue = el._joinCue;
    cue.setAttribute('transform', groundGather ? `translate(0 ${gatherHeadY}) scale(.48 1.55)` : raid ? 'translate(0 -40) scale(1 3.2)' : docked ? 'scale(1 3.2)' : '');
    cue.style.display = raid && (want.area || ford) && (groundGather || !outside || docked) ? '' : 'none';
    // 接近は穴の縁、桶狭間の待つ時間は穴の中が満ちる円で示す。
    // 縁が閉じ切る所を実際の合流判定にそろえ、中心を踏ませない。
    cue.firstChild.style.display = joined ? 'none' : '';
    // 到着済みの形は同じピンの中へ残す。
    cue.children[1].style.display = joined ? '' : 'none';
    // 待機中も到着済みの形をピンの先端側へ残し、残り時間の円と重ねない。
    // 雨待ちの最初から時計を出すので、到着の形も最初から先端へ小さく寄せる（せっかちの bot 10/28）。
    cue.children[1].setAttribute('transform', waiting && want.progress < 1 ? 'translate(0 10) scale(.6 .3)' : groundGather ? 'scale(1 .31)' : '');
    cue.firstChild.setAttribute('stroke-dasharray', '1');
    cue.firstChild.setAttribute('stroke-width', groundGather ? '4' : '2');
    const distance = Math.hypot(want.x - rt.player.u.pos.x, want.z - rt.player.u.pos.z);
    // 最後の十二歩だけでなく、集合先へ歩き始めた時から穴の縁を満たす。
    // 行き先が切り替わった時だけ基準を覚え、入れ物と図形は使い回す。
    // 戦は番号で覚える（印の要素に戦そのものを持たせると、閉じた戦が丸ごと記憶に残る。11/17 記憶の測り）
    const rtTok = rt.__pinTok || (rt.__pinTok = ++approachTok);
    if (groundGather && (el._approachRt !== rtTok || el._approachKey !== want.key ||
        el._approachX !== want.x || el._approachZ !== want.z)) {
      el._approachRt = rtTok; el._approachKey = want.key;
      el._approachX = want.x; el._approachZ = want.z;
      el._approachSpan = Math.max(12, distance - (want.r || 0));
    }
    const approach = ford ? Math.max(0, Math.min(1, want.progress || 0)) :
      Math.max(0, Math.min(1, Number.isFinite(want.arrivalProgress) ? want.arrivalProgress :
        (1 - Math.max(0, distance - (want.r || 0)) / (groundGather ? el._approachSpan : 12))));
    cue.firstChild.setAttribute('stroke-dashoffset', String(1 - approach));
    const progress = waiting ? Math.max(0, Math.min(1, want.progress)) : 0;
    // ピンの穴は時間の円だけにし、砂時計で覆わない。
    cue.lastChild.style.display = 'none';
    const sand = Math.round(progress * 100);
    const dial = el._waitDial;
    // 最初の空から満杯まで同じ円が満ち、待ち終わりを字なしで予告する。
    dial.style.display = waiting && (!ford || progress < 1) ? '' : 'none';
    dial.setAttribute('transform', groundGather ? `translate(0 ${gatherHeadY}) scale(.48)` : 'translate(0 -40)');
    if (waiting) {
      // 桶狭間は空から満ちる円。縁の短い目盛りで待ちの区切りを示す。
      const filling = rt.def.missionStyle === 'raid';
      const duration = Math.max(1, Math.min(60, Math.round(want.waitDuration || 10)));
      if (dial._sand !== sand || dial._ford !== ford) {
        dial._sand = sand; dial._ford = ford;
        const amount = filling ? progress : 1 - progress, angle = amount * Math.PI * 2;
        const path = amount >= .9999 ? 'M0-21A21 21 0 1 1 0 21A21 21 0 1 1 0-21Z' : amount <= 0 ? '' :
          `M0 0L0-21A21 21 0 ${amount > .5 ? 1 : 0} 1 ${Math.sin(angle) * 21} ${-Math.cos(angle) * 21}Z`;
        dial.children[1].setAttribute('d', path);
      }
      const elapsed = ford ? Math.floor(progress * duration) : 0;
      if (dial._duration !== duration || dial._elapsed !== elapsed || dial._tickFord !== ford) {
        dial._duration = duration; dial._elapsed = elapsed; dial._tickFord = ford;
        let ticks = '';
        for (let i = 1; i < duration - elapsed; i++) {
          const angle = i * Math.PI * 2 / duration;
          // 中の扇形は隠さず、出発と雨待ちは一秒ごとの目盛りを縁に残す。
          const innerRadius = filling ? 18 : ford ? 16 : 18;
          ticks += `M${Math.sin(angle) * innerRadius} ${-Math.cos(angle) * innerRadius}L${Math.sin(angle) * 21} ${-Math.cos(angle) * 21}`;
        }
        dial.lastChild.setAttribute('d', ticks);
      }
    }
  }

  if (outside && !docked) {
    rt.camera.getWorldDirection(goalDirection);
    const yaw = Math.atan2(goalDirection.x, goalDirection.z), me = rt.player.u.pos;
    const gx = want.x - me.x, gz = want.z - me.z;
    let dx = -gx * Math.cos(yaw) + gz * Math.sin(yaw);
    let dy = -(gx * Math.sin(yaw) + gz * Math.cos(yaw));
    if (Math.hypot(dx, dy) < .001) { el.hidden = true; return; }
    // 12/18 遊んだ人の声②「黄色い矢印が分かりにくく、向きが変わる」：見回すたびに端の印の向きが一気に跳ね、上・左右・下の三つの置き場を飛び移っていた。
    //   向きはなめらかに寄せ（edgeTurn）、置き場は画面の楕円の上を向きに沿って滑らせる（行き先が変われば、すぐ合わせる・play_voice_1218.js・?v1218=0 で前）
    let ellipse = null;
    if (V1218 && !defend) {
      const L = Math.hypot(dx, dy), a = edgeTurn(el, Math.atan2(dy, dx), `${want.key}:${Math.round(want.x)}:${Math.round(want.z)}`);
      dx = Math.cos(a) * L; dy = Math.sin(a) * L;
      const rx = Math.max(60, W / 2 - Math.max(sa.left, sa.right) - Math.max(enemyPin ? 36 : 92, labelHalf)), ry = Math.max(60, H / 2 - 86);
      ellipse = { x: W / 2 + Math.cos(a) * rx, y: Math.max(104, Math.min(H - (labelHalf ? 72 : 68), H / 2 + Math.sin(a) * ry)) };
    }
    const side = Math.abs(dx) / Math.max(1, W / 2 - 92) >= Math.abs(dy) / Math.max(1, H / 2 - 86);
    const edgeSide = Math.max(enemyPin ? 36 : 92, labelHalf);
    const baseX = ellipse ? ellipse.x : side ? dx >= 0 ? W - sa.right - edgeSide : sa.left + edgeSide : W / 2;
    const baseY = ellipse ? ellipse.y : defend ? H * .5 : side ? H / 2 : dy >= 0 ? H - (labelHalf ? 72 : 68) : 104;
    let found = false;
    for (let i = 0; i <= 40; i++) {
      const offset = Math.ceil(i / 2) * 18 * (i % 2 ? 1 : -1);
      x = baseX + (side ? 0 : offset); y = baseY + (side ? offset : 0);
      if (x < sa.left + Math.max(enemyPin ? 32 : 48, labelHalf) || x > W - sa.right - Math.max(enemyPin ? 32 : 48, labelHalf) || y < sa.top + (groundGather ? 84 : 64) || y > H - sa.bottom - (labelHalf ? 70 : 24) || !inouPinFree(x, y, rects, groundGather, labelHalf)) continue;
      found = true; break;
    }
    if (!found) { el.hidden = true; return; }
    el._routeEdge.setAttribute('transform', `rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`);
    // 画面外でも同じピンを回すだけ。丸い別の印へ切り替えない。
    // 桶狭間も同じピンの先を行き先へ向ける。別の矢印は足さない。
    if (groundGather) el._simplePin.style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI - 90}deg) scale(.75)`;
    if (destinationPin && !groundGather && !rt.def.goalSignTriangle) el._destinationStem.setAttribute('transform', `rotate(${Math.atan2(dy, dx) * 180 / Math.PI - 90}) translate(0 40)`);
  }
  // 集合先はピン一本。到着は穴の中の印で返し、別の輪を行き先に見せない。
  let outline = '';
  if (rt.def.missionStyle === 'lesson' && want.marker?.group) {
    const group = want.marker.group;
    const flag = rt.hud.goalFlagBounds(rt, want.marker, group.anchor);
    if (flag) {
      const l = Math.max(8, flag.left), t = Math.max(8, flag.top);
      const r = Math.min(W - 8, flag.left + flag.width), b = Math.min(H - 8, flag.top + flag.height);
      if (r - l >= 24 && b - t >= 24) {
        outline = `M${l} ${t}H${r}V${b}H${l}Z`;
        rt.hud.missionFlagFrame = flag;
      }
    }
  }
  for (const path of el._links) path.setAttribute('d', stem);
  for (const path of el._outlines) path.setAttribute('d', outline);
  el._outlines[0].setAttribute('fill', 'none');
  el._outlines[1].setAttribute('stroke', '#fff3ba');
  el._targetBadge.setAttribute('d', '');
  el._lines.style.display = stem || outline ? '' : 'none';
  rt.hud.missionPinLabelShown = el._routeWord.style.display !== 'none';
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  el.hidden = false;
  rt.hud.missionPinOutside = outside && !docked;
}

function inouPinFree(x, y, rects, gathering = false, labelHalf = 0, margin = 0) {
  // 集合ピンは実際の大きさで札を避ける。携帯で空き場所を失って消さない。
  // 端ではピンを回すため、その回転を含めた幅を空ける。
  const side = Math.max(gathering ? 64 : 80, labelHalf) + margin, bottom = (labelHalf ? 70 : gathering ? 64 : 60) + margin;
  const top = (gathering ? 80 : 100) + margin;
  for (const r of rects) if (x + side > r.left && x - side < r.right && y + bottom > r.top && y - top < r.bottom) return false;
  return true;
}
// 自分の白い輪は画面の手前に描き、重なる兵や馬に隠さない。
let playerFoot = null;
function updatePlayerFoot(rt) {
  // 足元の白黒の丸は出さない（kaito 11/2 Q「足元の白黒の丸がまだ出る。消す」）
  const active = false && !rt.def.noPlayerFoot && pinGuideOn(rt) && !rt.over && !rt.choice && !rt.hud.introWaiting &&
    rt.player?.u?.alive && !rt.player.camShot && !rt.hud.bigmap;
  if (!active) {
    if (playerFoot) playerFoot.hidden = true;
    return;
  }
  if (!playerFoot) {
    playerFoot = document.createElement('div');
    playerFoot.id = 'mission-player-foot';
    playerFoot.setAttribute('aria-hidden', 'true');
    playerFoot.style.cssText = 'position:absolute;width:48px;height:24px;pointer-events:none;z-index:4';
    playerFoot.innerHTML = '<svg width="48" height="24" viewBox="0 0 48 24"><ellipse cx="24" cy="12" rx="17" ry="5.5" fill="none" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".3" stroke-width="3"/><ellipse cx="24" cy="12" rx="17" ry="5.5" fill="none" stroke="var(--iro-washi-2,#d8ccb0)" stroke-opacity=".4" stroke-width="1.3"/></svg>';
  }
  if (playerFoot.parentNode !== rt.hud.root) rt.hud.root.appendChild(playerFoot);
  const u = rt.player.u, p = u.pos;
  const hidden = rt.hud.root.classList.contains('photo') || rt.hud.root.classList.contains('ending') ||
    !!rt.hud.root.querySelector('#cine.on');
  playerPoint.set(p.x, p.y + .1, p.z).project(rt.camera);
  const x = (playerPoint.x + 1) * VIEW.w / 2, y = (1 - playerPoint.y) * VIEW.h / 2;
  playerFoot.hidden = hidden || playerPoint.z < -1 || playerPoint.z > 1 ||
    x < 0 || x > VIEW.w || y < 0 || y > VIEW.h ||
    rt.hud.hudRects().some(r => x + 24 > r.left && x - 24 < r.right && y + 12 > r.top && y - 12 < r.bottom);
  if (playerFoot.hidden) return;
  playerFoot.style.transform = `translate(${(x - 24).toFixed(1)}px,${(y - 12).toFixed(1)}px)`;
}
// 戸口の炎と足場を一本で結ぶ。画面外と札の上には線を描かない。
const approachPoint = new THREE.Vector3();
function fireApproachPath(rt, want, rects) {
  const p = rt.player.u.pos, dx = want.x - p.x, dz = want.z - p.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1) return '';
  const length = Math.min(distance, 36), count = 12;
  let path = '', joined = false, lastX = 0, lastY = 0, tipX = 0, tipY = 0, tipAngle = 0, arrow = false;
  for (let i = 0; i <= count; i++) {
    const t = (1 + (length - 1) * i / count) / distance;
    const x = p.x + dx * t, z = p.z + dz * t;
    approachPoint.set(x, groundAt(rt.world, x, z, p.y) + .12, z);
    approachPoint.project(rt.camera);
    const sx = (approachPoint.x + 1) * VIEW.w / 2, sy = (1 - approachPoint.y) * VIEW.h / 2;
    let clear = approachPoint.z >= -1 && approachPoint.z <= 1 &&
      sx > 32 && sx < VIEW.w - 32 && sy > 80 && sy < VIEW.h - 24;
    if (clear) for (const r of rects) {
      if (sx > r.left - 8 && sx < r.right + 8 && sy > r.top - 8 && sy < r.bottom + 8) { clear = false; break; }
    }
    if (!clear) { joined = false; continue; }
    if (joined && Math.hypot(sx - lastX, sy - lastY) > 4) {
      tipX = sx; tipY = sy; tipAngle = Math.atan2(sy - lastY, sx - lastX); arrow = true;
    }
    path += `${joined ? 'L' : 'M'}${sx.toFixed(1)} ${sy.toFixed(1)}`; joined = true;
    lastX = sx; lastY = sy;
  }
  if (arrow) {
    const ux = Math.cos(tipAngle), uy = Math.sin(tipAngle);
    path += `M${tipX - ux * 12 - uy * 7} ${tipY - uy * 12 + ux * 7}L${tipX} ${tipY}L${tipX - ux * 12 + uy * 7} ${tipY - uy * 12 - ux * 7}`;
  }
  return path;
}
const areaPoint = new THREE.Vector3();
const areaEnd = new THREE.Vector3();
const flagFootPoint = new THREE.Vector3();
const playerPoint = new THREE.Vector3();
const pinAt = { x: 0, z: 0, y: 0, ox: 0, oy: 0, at: 0, rt: null };
onBattleExit(() => { pinAt.rt = null; });   // 12/19 F63（?f63leak=1）：戦を出た後に前の戦を掴まない
function goalFree(x, y, W, H, rects) {
  // 輪と旗は八十画素。実寸と余白だけを避け、携帯横でも案内を畳まない。
  if (x < 96 || x > W - 96 || y < 104 || y > H - 68) return false;
  for (const r of rects) if (x + 96 >= r.left && x - 96 <= r.right && y + 64 >= r.top && y - 76 <= r.bottom) return false;
  return true;
}
