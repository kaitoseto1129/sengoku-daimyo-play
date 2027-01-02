import { $, esc, setClass, setStyle, setText } from "./hud_common.js";
import { openingGoal, BattleOpening } from "./battle_opening.js";
import { battlePeople, castleWelcome } from "./battle_welcome.js";
import { decorateTerms } from "./glossary.js";
import { isEn, tr } from "./i18n.js";
import { battleLineEn } from "./battle_line_en.js";
import { reduceMotion, S } from "./settings.js";
const T2FUDA = typeof location !== 'undefined' && /[?&]t2fuda=1(&|$)/.test(location.search);

export class HudOpening {


  show(on) {
    this.root.hidden = !on;
    // 戦の支度の間（最初のコマを描くまで）に、町の古い「体力・気力・士気」の棒が左下に出た（critic60 小田原 18）。戦では出す時から命と疲れの札だけ
    const def = window.__game?.battle?.def;
    if (on && def && !def.town) this.root.classList.add('jk-vit-on');
    if (!on) { clearTimeout(this.flashDefer); this.flashDefer = 0; const cv = $('overlay'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }
  }


  // 開戦の大見出し（◯◯軍 VS ◯◯軍）と上下の黒帯
  intro(sides, name, date) {
    const el = $('intro');
    el.hidden = false;
    // 映画の題の札のように：日付を小さく、戦の名を墨の字で、下に両軍の名を「対」で。派手な色・VS の字は使わない
    this.introWaiting = true;
    const battle = window.__game?.battle, began = performance.now();
    // 年月日と場所は、時間の止まった開戦前に読む。
    date = battle?.def.date?.(battle) || date;
    if (battle?.def.introPlace) date += '　' + battle.def.introPlace;
    const G = window.__game?.G;
    // どの戦も読む時間を取り、自分で出陣を決める。
    const read = this.introRead || G?.battle > 0 || G?.history?.some(Boolean);
    const automatic = !!battle?.startAutomatic;
    const timing = battle?.startTiming;
    // 「押すと始まります」などの断りは出さない（kaito 五の4：札は戦の名・年・味方対敵・二三行・始める釦だけ）
    const goal = battle && !battle.def.introBriefOnly ? openingGoal(battle) : '';
    this.opening?.dispose();
    this.opening = battle && !battle.def.town && !battle.def.dojo ? new BattleOpening(this, battle) : null;
    if (battle?.def.immediateIntro || battle?.firstBattle || battle?.def.missionStyle === 'ford' || battle?.def.missionStyle === 'raid') {
      // kaito の導入の結びだけを短く見せ、追加の操作は求めない。
      // 森部は説明を読ませず、川と岸のピンが見える戦場から始める。
      const immediate = battle.def.immediateIntro || battle.def.missionStyle === 'ford' || battle.def.missionStyle === 'raid';
      el.innerHTML = immediate ? '' : '<div class="card"><p>あなたは信長方の足軽として、林勢を追う。</p></div>';
      el.style.pointerEvents = 'none';
      clearTimeout(this.introT);
      this.introT = setTimeout(() => {
        if (window.__game?.battle !== battle || !this.introWaiting || el.hidden) return;
        if (timing) {
          timing.introMs = Math.round(performance.now() - began);
          timing.ready = true; timing.battleSecondsAtReady = battle.t;
          timing.totalMs = timing.loadingMs + (timing.readingMs || 0) + timing.deploymentMs + timing.introMs;
        }
        this.introRead = true;
        try { localStorage.setItem('risshin-intro-read', '1'); } catch (e) { /* 記録できなくても進む */ }
        this.introWaiting = false; el.hidden = true;
        $('cine').classList.remove('on'); this.onIntroReady?.();
      }, automatic || immediate ? 0 : 1800);
      return;
    }
    const instruction = battle?.def.introText;
    el.dataset.battle = battle?.def.key || '';
    el.classList.toggle('compact-intro', !!battle?.def.compactIntro);
    // 本文の無い戦に「組の旗と一緒に進もう。」などの案内の字を足さない（kaito 五4・11/5 共通の係）。教えの戦だけ残す
    const waitText = (typeof instruction === 'function' ? instruction(battle) : instruction) || (!read && battle?.def.teach ? '組の旗と一緒に進もう。操作は一つずつ案内します。' : '');
    const waitOps = battle && battle.plainOps && !battle.def.introKeepControls ? battle.plainOps(waitText) : waitText;
    // 操作の字（押す・長押し・タップなど）の文は開戦の札に出さない。
    const waitShown = (waitOps.match(/[^。]+。?/g) || []).filter(t => !/長押し|押し続け|」を押|」の丸|タップ|スワイプ|ドラッグ|すべらせ|指で|釦|ボタン/.test(t)).join('');
    // 開戦の札は軍の名だけ（「出陣時の目安」は兵の数の横で使う言葉）
    const sideName = (n) => String(n || '').replace(/（出陣時の目安）/g, '');
    const openingSide = (side) => sideName(battle?.def.introSides?.[side] || sides[side].name);
    // 札は「軍の名　人数　対　軍の名　人数」。「味方」「敵」の字は出さない（五1・五4。11/6 共通の係・言葉）
    const openingCount = (side) => { if (/約|[0-9０-９]|[数一二三四五六七八九十][百千万]/.test(openingSide(side))) return '';   /* おかしい所100 の88：「数千」の横に「3,000人」を重ねない */ let f = null; try { f = battle?.def.force?.(battle); } catch (e) { f = null; } const n = f && (f[side + '0'] || f[side]); return n > 0 ? `　${Math.round(n).toLocaleString('ja-JP')}人` : ''; };
    const openingVersus = () => `<span style="white-space:nowrap">${esc(openingSide('a'))}${openingCount('a')}</span><em>対</em><span style="white-space:nowrap">${esc(openingSide('b'))}${openingCount('b')}</span>`;   // 「人」だけが次の行へ落ちない
    // 1/2 クラウド T2（?t2fuda=1・既定は切）：軍の名が長いと人数が札の枠で切れた（岐阜「東軍（…）　34,000人」が「3」まで）。名は折り返し、人数だけ一続きにする
    const fitSide = (side) => `<span style="display:inline-block;max-width:100%;vertical-align:top">${esc(openingSide(side))}<span style="white-space:nowrap">${openingCount(side)}</span></span>`;
    const versus = T2FUDA ? () => `${fitSide('a')}<em>対</em>${fitSide('b')}` : openingVersus;
    const people = battle?.def.introPeople || battlePeople(battle), castle = castleWelcome(battle);
    const peopleText = people.map((p) => `<div class="intro-person"><b>${esc(p.name)}</b><span>${esc(p.note)}</span></div>`).join('') + (castle ? `<p class="intro-castle">${esc(castle)}</p>` : '');
    const welcome = !!battle?.def.missionStyle
      ? `<div class="intro-people"><button type="button" class="btn" id="intro-people-toggle" aria-expanded="false" aria-controls="intro-people-body" style="min-height:44px;pointer-events:auto">人物と戦場の説明を読む</button><div id="intro-people-body" hidden>${peopleText}</div></div>`
      : battle?.def.introPeopleFolded && peopleText
        ? `<details class="intro-people"><summary>${isEn() ? 'Read about the people and the field' : '人物と戦場の説明を読む'}</summary>${peopleText}</details>` : peopleText;
    for (const person of people) this.peopleIntroduced.add(person.id);
    if (document.pointerLockElement) document.exitPointerLock?.();
    // 12/05 K516：英語では日付の行を一つずつ訳し（従来どおり）、日本語が残る時だけ全体の訳を使う（忍城「天正十八年六月の初め　曇」）
    const JA_RE = /[\u3040-\u30ff\u4e00-\u9fff]/;
    const dateShow = !isEn() ? String(date || '').replace(/（\d{3,4}）/g, '') :   /* おかしい所100 の89：始まりの札の日付は和暦だけにそろえる（数字の西暦を足さない） */ (() => { const parts = String(date).split('\u3000').map((t) => tr(t)).join('\u3000'); if (!JA_RE.test(parts)) return parts; const whole = tr(date); return JA_RE.test(whole) ? date : whole; })();
    el.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="intro-title" aria-describedby="intro-wait"><div class="intro-reading" tabindex="0" aria-label="戦の下知"><div class="date">${esc(dateShow).split('\u3000').map((t) => `<span style="${isEn() && t.length > 24 ? 'display:block;white-space:normal' : 'white-space:nowrap'}">${t}</span>`).join('\u3000')}</div><div class="ttl" id="intro-title">${esc(battle?.def.introName || name)}</div><i class="rule" aria-hidden="true"></i><div class="sides">${versus()}</div><p id="intro-wait" style="font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.6">${esc(waitShown)}</p>${goal ? `<p style="font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.6"><b>目当て：${esc(goal)}</b></p>` : ''}</div><button type="button" class="btn primary" id="intro-go" style="min-height:48px;pointer-events:auto">${esc(battle?.def.introStartText || '出陣する')}</button></div>`;
    if (battle?.def.introDateNoWrap) el.querySelector('.date').style.whiteSpace = 'nowrap';
    // K516/K637：英語の時、戦の名の下に一行の史実（海外向け・戦の id は def.key）
    if (isEn()) { const L = battleLineEn(battle?.def.key) || battleLineEn(battle?.id); const tt = L && el.querySelector('#intro-title'); if (tt) { const p = document.createElement('p'); p.className = 'intro-hist'; p.textContent = L; p.style.cssText = 'margin:2px 0 6px;font-size:13px;opacity:.9;font-style:italic'; tt.insertAdjacentElement('afterend', p); } }
    // 札の外は指を受け取らない。出陣待ちの停止は保つ。
    el.querySelector('.sides').innerHTML = versus();
    // 指定した戦では、下知と勝つ条件を読んでから人物紹介へ送る。
    if (battle?.def.introBriefOnly || battle?.def.missionStyle === 'raid') {
      // 横長の携帯でも一画面で読む。説明の開閉は置かず、本文（introText の二三行）だけを残す（五4。11/5 共通の係：「倒し」「味方」の一行は外した）
      for (const p of el.querySelectorAll('.intro-reading > p:not(#intro-wait)')) p.remove();
    }
    else if (battle?.def.missionStyle === 'ford' || battle?.def.missionStyle === 'lesson') {
      // 最初の一手だけを読む。以後の下知は戦場の任務で一つずつ示す。
      for (const p of el.querySelectorAll('.intro-reading > p:not(#intro-wait)')) p.remove();
    }
    // K830 12/08：携帯の横（低い画面）では人物の札が本文を押し出し、下知が一行で切れた（関ヶ原「…霧の関ヶ原で、東」）。低い画面では本文を先に、人物を後に置く
    else if (battle?.def.introTaskFirst || (typeof matchMedia === 'function' && matchMedia('(orientation: landscape) and (max-height: 500px)').matches)) el.querySelector('.intro-reading').insertAdjacentHTML('beforeend', welcome);
    else el.querySelector('.sides').insertAdjacentHTML('afterend', welcome);
    const peopleToggle = el.querySelector('#intro-people-toggle');
    const peopleReadLabel = battle?.def.missionStyle === 'lesson' ? (isEn() ? 'Read the story before battle' : '戦いの前の話を読む') : (isEn() ? 'Read about the people and the field' : '人物と戦場の説明を読む');
    if (peopleToggle) {
      peopleToggle.textContent = peopleReadLabel;
      for (const name of ['pointerdown', 'pointerup']) peopleToggle.addEventListener(name, e => e.stopPropagation());
      peopleToggle.onclick = e => {
        e.preventDefault(); e.stopPropagation();
        const body = el.querySelector('#intro-people-body'), open = body.hidden;
        body.hidden = !open;
        peopleToggle.setAttribute('aria-expanded', String(open));
        peopleToggle.textContent = open ? '人物と戦場の説明を閉じる' : peopleReadLabel;
        if (open) {
          const reading = el.querySelector('.intro-reading');
          reading.scrollTop += peopleToggle.getBoundingClientRect().top - reading.getBoundingClientRect().top;
        }
      };
    }
    decorateTerms(el.querySelector('.intro-reading'));
    // 題と日付は一行に収める（「八王子城の戦 / い」「丑 / の刻・霧」と折れた。11/8 critic60 八王子・五4）：入らなければ字を小さくする
    requestAnimationFrame(() => {
      // 12/25 英語：両軍の行が札の右で切れて敵の数が読めない時だけ、敵の側を次の行へ（?engamen=0 で前）
      const sd = el.querySelector('.card .sides'), vsEm = sd?.querySelector('em');
      if (vsEm && isEn() && document.documentElement?.classList.contains('engamen') && sd.scrollWidth > sd.clientWidth + 1) {
        sd.style.display = 'block'; vsEm.before(document.createElement('br'));
        for (const x of sd.querySelectorAll(':scope > span')) x.style.whiteSpace = 'normal';
      }
      for (const q of el.querySelectorAll('.card .ttl, .card .date')) {
        q.style.whiteSpace = 'nowrap'; q.style.fontSize = '';
        let fs = parseFloat(getComputedStyle(q).fontSize) || 16;
        const min = q.classList.contains('ttl') ? 18 : 12;
        for (let k = 0; k < 12 && q.scrollWidth > q.clientWidth + 1 && fs > min; k++) { fs = Math.max(min, fs * 0.92); q.style.fontSize = fs + 'px'; }
        if (q.scrollWidth > q.clientWidth + 1) q.style.whiteSpace = '';
      }
    });
    el.style.pointerEvents = 'none';
    $('cine').classList.toggle('on', !reduceMotion());
    clearTimeout(this.introT);
    const go = $('intro-go'), reading = el.querySelector('.intro-reading');
    go.textContent = battle?.def.missionStyle === 'ford' ? '川を渡りに出る' : '戦いを始める';
    go.title = 'この札を閉じ、戦場で動き始める。移動釦でも始められます。';
    go.onclick = (e) => {
      e.stopPropagation();
      if (!this.introWaiting || el.hidden) return;
      if (timing) { timing.introMs = Math.round(performance.now() - began); timing.ready = true; timing.battleSecondsAtReady = battle.t; }
      clearTimeout(this.introT);
      if (!automatic) {
        this.introRead = true;
        try { localStorage.setItem('risshin-intro-read', '1'); } catch (e) { /* 保存の仕組みには触れない */ }
      }
      if (timing) timing.totalMs = timing.loadingMs + (timing.readingMs || 0) + timing.deploymentMs + timing.introMs;
      this.introWaiting = false; el.hidden = true;
      $('cine').classList.remove('on'); go.blur(); this.onIntroReady?.();
    };
    const introKeys = (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') {
        e.preventDefault();
        const targets = [reading, ...el.querySelectorAll('button:not([hidden]), summary')].filter(target => target.getClientRects().length);
        const at = targets.indexOf(document.activeElement);
        targets[(at + (e.shiftKey ? -1 : 1) + targets.length) % targets.length].focus({ preventScroll:true });
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.repeat) e.preventDefault();
    };
    go.onkeydown = reading.onkeydown = introKeys;
    const pages = el.querySelector('.intro-pages');
    if (pages) pages.onkeydown = introKeys;
    go.focus({ preventScroll:true });
    // 自動の試走だけは、操作待ちを省く。
    if (automatic) this.introT = setTimeout(() => { if (this.introWaiting && window.__game?.battle === battle) go.click(); }, 0);
    // K1230（kaito 12/20「ホームから3回以内で戦へ」）：［出陣］→［この戦を選ぶ］→［戦いを始める］の後、読み込みの後にもう一度［戦いを始める］を押させない。
    //   開戦の札は映画の題のように三秒見せてひとりでに閉じる（釦は出さない。札を押せばすぐ閉じる）。人物の説明を開いた人には釦を戻して待つ。?k1230=0 で前
    else if (!(globalThis.__k71off ? globalThis.__k71off('k1230') : /[?&]k1230=0/.test(location.search))) {
      go.hidden = true;
      const shut = () => { if (this.introWaiting && !el.hidden && window.__game?.battle === battle) { go.hidden = false; go.click(); } };
      // K1360（12/25）：読み込みの後の待ちを縮める。題・年・両軍だけの札なので、同じ関数の短い導入と同じ 1.8 秒で閉じる（押せばすぐ閉じる・人物の説明を開けば待つ）。?k1360d=0 で 3 秒
      this.introT = setTimeout(shut, (globalThis.__k71off ? globalThis.__k71off('k1360d') : true) ? 3000 : 1800);
      const card = el.querySelector('.card');
      const hold = () => { clearTimeout(this.introT); go.hidden = false; if (card) card.onclick = null; };
      if (peopleToggle) peopleToggle.addEventListener('click', hold);
      if (pages) pages.addEventListener('pointerdown', hold);
      if (card) card.onclick = (e) => { if (!e.target.closest?.('button, summary, a, .intro-pages')) shut(); };
    }
  }


  // 大事な瞬間（名乗り・名のある武将の討死）に、上下の細い黒帯を t 秒だけ（映画の一場面のように）。動きを減らす設定では出さない
  // 開戦の見せ場の間だけ、題の札が出ていても上下の黒い帯を出し、画面の札を消す（cineFlash の 20 秒の間隔とは別）
  shotBars(t = 4.5) {
    if (reduceMotion()) return;
    // 11/8 critic60（九7・山崎）：一騎打ちや討たれる時に上下の黒い帯が出たり消えたりした。開戦の引き（introT）の間だけにする
    const live = window.__game?.battle;
    if (live && !live.over && !(live.player?.introT > 0)) return;
    $('cine').classList.add('on');
    clearTimeout(this.cineT);
    this.cineT = setTimeout(() => $('cine').classList.remove('on'), t * 1000);
  }


  cineFlash(t = 2.5) {
    // 戦の最中（一騎打ち・名乗り・名のある将の討死）は上下の黒い帯を出さない（画面が急に狭まる。九7・11/6 共通の係）
    const live = window.__game?.battle;
    if (live && !live.over) return;
    if (reduceMotion() || !$('intro').hidden) return;
    // 続けて何度も出すと映画の間にならないので、20 秒に一度まで
    const now = performance.now();
    if (now - (this.cineAt || -1e9) < 20000) return;
    this.cineAt = now;
    $('cine').classList.add('on');
    clearTimeout(this.cineT);
    this.cineT = setTimeout(() => { if ($('intro').hidden) $('cine').classList.remove('on'); }, t * 1000);
  }


  reset() {
    // 操作案内の控えからも終了した戦を外し、次の支度へ持ち越さない。
    this.controlsBattle = null; this.controlsTime = 0; this.openingControlsActive = false;
    this.combatSightCache = null;   // 11/28 K481（kaito2 毎時）：敵の見え方の控え（WeakMap）の値が前の戦の Battle（rt）を掴み、鍵の兵が他から生きている間、止めた後も前の戦の兵・束・形が丸ごと残った（三方ヶ原 heap の写し）
    if (this.controlsEl) this.controlsEl.hidden = true;
    this.releaseDodgeHold?.();
    this.releaseCoverHold?.();
    this.counterGuideEnemy = null; this.counterPromptHit = null; this.counterPromptUntil = 0; this.counterPromptAt = -Infinity;
    if (this.coverEl) this.coverEl.hidden = true;
    this.releaseWaitGuard?.();
    if (this.waitGuardButton) this.waitGuardButton.hidden = true;
    setClass(this.root, 'wait-guard-active', false);
    this.opening?.dispose(); this.opening = null;
    // K643（11/24 クラウド Sanae）：行き先の名札の控え（hud_markers.js）が前の戦の印をつかみ、印の pos の関数から戦が丸ごと残っていた
    this.nearestMarkerNames?.clear(); this.markerNameCounts?.clear(); this.nearMarkerNames?.clear();
    this.root.classList.add('battle-active');
    setClass(this.root, 'dodge-active', false);
    setClass(this.root, 'dodge-turn-coach', false);
    if (this.dodgeEl) setStyle(this.dodgeEl, 'display', 'none');
    window.speechSynthesis?.cancel();
    setText($('h-merit'), '戦の最中');
    this.introWaiting = false; clearTimeout(this.introT);
    this.hurtT = 0; this.threatAt = 0; this.damageDirectionUntil = 0;
    $('vignette').classList.remove('hurt', 'side', 'dying', 'winded');
    $('vignette').style.removeProperty('--hx'); $('vignette').style.removeProperty('--hy');
    for (const id of ['dmgdir', 'mobfx', 'aimwarn', 'brinkfx', 'encircle']) { const el = $(id); if (el) { el.classList.remove('on', 'show'); } }
    const cards = $('sonae-cards'); if (cards) cards.hidden = true;
    this._scKey = ''; this._scAlert?.clear();
    this.orderLog = []; this.warningLog = []; this.resultNotices = []; this.allyReport = '';
    this.logEntry.hidden = true;
    this.deepWas = false; this.breathHelp = false; this.moraleHelp = false; this.killHelp = false;
    $('h-squad').setAttribute('aria-expanded', 'false');
    this.subQ = []; this.subT = 0; this.shownLine = null; this.coachFoe = false; this.nearFoe = false; this.nearFoeT = 0; this.objKey = ''; this.taskShownId = null; this.taskShownText = ''; this.taskShownAt = -99; this.goalSignalAt = -99; this.curObjKey = null; this.shownGoalKey = null; this.goalFlashUntil = 0; this.log = []; this.doneAt = new Map(); this.subDrop = false;
    this.armyGhost = null; this.moveMarks = []; this.unitsKey = ''; this.radialKey = ''; this.rt = null;
    // 道筋・人物・旗の案内も戦全体を参照する。次の戦の支度へ持ち越さない。
    this.doorwaySight = this.approachRoute = this.singleGoalWay = this.guardWait = null;
    this.peopleRt = this.peopleUnits = this.ovRt = this.flagRt = this.flagMarker = this.dodgeTurnRt = null;
    // 次の敵の札も戦（rt）と兵を掴む。出た戦がまるごと残っていた（11/8 docs/crash_1108.md）
    this.nextEnemyRt = this.nextEnemyUnit = null;
    // ほかの札の控え（〜Rt・〜Unit・〜Enemy）も、終えた戦（disposed）とその兵（u）を掴んだまま残さない。一つずつ足すと漏れるので鍵を見て外す
    // 戦が差し替えた札の手法（hud.say・hud.update など）を元の手法へ戻す。差し替えの閉包が終えた戦をつかみ続けた（11/8 天王寺）
    for (const o of [this, this.notices]) if (o) {
      const P = Object.getPrototypeOf(o);
      for (const k of Object.keys(o)) if (typeof o[k] === 'function' && typeof P[k] === 'function' && !o['__o_' + k]) delete o[k];
    }
    const held = (v) => v && typeof v === 'object' && (v.disposed === true && 'army' in v || v.rt?.disposed === true || 'mesh' in v && 'pos' in v && 'group' in v && 'team' in v);
    for (const k of Object.keys(this)) {
      const v = this[k];
      if (held(v)) this[k] = null;
      else if (Array.isArray(v) && v.length && v.some(held)) v.length = 0;
    }
    // 札の DOM に付けた控え（目標の札・行き先の印）も
    if (this.root) this.root._gsRt = null;
    if (this.prog) this.prog._goals = null;
    { const pin = document.getElementById('mission-goal'); if (pin) pin._rt = null; }   // 11/22 b_osaka（K564）：行き先のピンの札が次の戦まで前の戦を握っていた（稲葉山）
    // 11/22 クラウド b_osaka 持ち主（K564）：敵の▼の span（hud_cards.js enemyTriangleSigns の __u）が最後に指した兵を握り、止めた戦が丸ごと残っていた（真田丸 Object3D 一万七千）
    if (this.enemyTriangles) for (const el of this.enemyTriangles) { el.__u = null; el.hidden = true; }
    this.triNear?.clear(); this.triShown?.clear();   // 12/31 iMac JPjoy：近い敵の▼の控えは Set なので、上の配列の片付けに掛からず最後の兵を握っていた
    this.missionFlagObjective = null; this.visibleObjectives = null; this.foldedObjectives = null;   // 同じく：任務の目標（get text の閉包が rt を握る）
    // 開戦の札の操作（押す・キー）は、閉じた戦の閉包をつかむ
    for (const el of [$('intro-go'), document.querySelector('#intro .intro-reading'), document.querySelector('#intro .intro-pages')]) if (el) el.onkeydown = el.onclick = null;
    { const intro = $('intro'); if (intro) { intro.hidden = true; intro.replaceChildren(); } }   // 札の中の釦（人物の説明など）の聞き手も、戦ごと作り直す
    this.goalFlag = this.goalFlagFoot = this.goalFlagOwner = this.attackGuideEnemy = this.approachGuideEnemy = null;
    for (const list of [this.peopleCandidates, this.bossCandidates, this.bossOffscreen, this.ovCand, this.ovOffscreen]) if (list) list.length = 0;
    this.enemyOrderKey = this.approachOrderKey = null;
    this.aimGuideEnemy = null;
    setClass($('objectives'), 'approach-order', false);
    setClass($('objectives'), 'enemy-order', false);
    setClass($('objectives'), 'enemy-move-help', false);
    this.guardAlly = this.lastGuardAlly = this.defendEnemy = this.guardThreat = null;
    this.guardPromptAt = -Infinity; this.guardPromptUntil = 0; this.guardPromptAttack = null;
    this.retreatGuide = null; this.travelGuide = null; this.retreatScanAt = 0; this.guardFacing = false;
    this.retreatGestureActive = this.retreatGestureDone = false; this.retreatGestureRt = null;
    setClass(this.root, 'guard-button-help', false);
    this.mmT = this.unitsT = this.firstHelpT = this.siegeCardsT = this.compassT = 0; this.periodicNext = 0; this.markersF = 0;
    if ($('h-units')) $('h-units').hidden = true;
    if (this._scEl) { this._scEl.hidden = true; setStyle(this._scEl, 'display', 'none'); }
    this.armyKey = ''; this.armyScan = null;
    this.armyClock = 0;
    this.bannerQ = []; this.bannerT = 0; this.bannerEndingRt = null; this.lastToast = null;
    this.peopleIntroduced = new Set(); this.peopleScanAt = 0;
    this.barkSeen = new Map(); this.barkCounts = new Map(); this.barkTimes = [];
    this.nextHintAt = -99;
    this.commandPlace = null;
    this.hintCur = null; this.tutCur = null; this.cardKey = ''; clearTimeout(this.hintTimer); clearTimeout(this.hintDefer);
    if (this.staminaLabel) this.staminaLabel.hidden = true;
    for (const id of ['subtitle', 'toasts', 'markers', 'bark', 'threats']) $(id).innerHTML = '';
    this.markerEls.clear();
    this.threatEls = [];
    this.threatSizes = [];
    // 危険が迫ったコマで札を作らず、出陣の支度中に三枚用意する。
    for (let i = 0; i < 3; i++) {
      const el = document.createElement('div');
      el.className = 'threat edge'; el.hidden = true;
      el.style.cssText = 'transform:translate(-50%,-50%);font-size:15px;color:var(--iro-sumi-3,#30251b);background:linear-gradient(100deg,var(--iro-washi-2,#d6c5a3),var(--iro-washi,#eee0bf) 48%,var(--iro-washi-2,#d6c5a3));padding:4px 8px;border:0;border-left:3px solid var(--iro-shu-4,#843c2b);border-radius:2px;text-shadow:none;font-family:var(--display);text-align:center';
      $('threats').appendChild(el); this.threatEls.push(el);
      this.threatSizes.push({ width: 0, height: 0, left: 0, right: 0, top: 0, bottom: 0 });
    }
    this.threatRects.length = 0;
    this.workHoldId = null;
    this.workPromptKey = '';
    for (const id of ['cmdpanel', 'prompt', 'bigmap', 'hint', 'sublog', 'target', 'flash', 'intro', 'armybar', 'radial', 'combo', 'killmark', 'staring', 'skiphint', 'situation', 'maphint', 'cheat', 'tutorial', 'choice']) $(id).hidden = true;
    $('floats').innerHTML = ''; this.floats = [];
    this.ghost = undefined; this.calmT = 0;
    this.rtsCardKey = ''; this.rtsOrdKey = ''; this.rtsFormOpen = false; this.hideRts();
    $('cine').classList.remove('on');
    this.bigmap = false; $('hud')?.classList.remove('bigmap-open'); $('armybar')?.style.removeProperty('visibility');
    $('banner').classList.remove('show');
    $('objectives').classList.remove('expand');
    $('obj-list').setAttribute('aria-expanded', 'false');
    $('obj-list').setAttribute('aria-label', '任務の一覧を開く');
    $('objectives').setAttribute('aria-label', '今の任務。押すとほかの任務を開く');
    this.alliesOpen = false;
    this.notices.reset();
    this.applySettings();
  }


  applySettings() {
    this.root.dataset.sub = S.subSize;
    // HUD の部品ごとの出し入れ
    for (const [k, cls] of [['hudMinimap', 'no-minimap'], ['hudCompass', 'no-compass'], ['hudArmy', 'no-army'], ['hudSquad', 'no-squad'], ['hudBottom', 'no-bottom'], ['hudObjectives', 'no-objectives']]) this.root.classList.toggle(cls, !S[k]);
    document.body.classList.toggle('mincho', S.fontBody === 'mincho');
    document.body.classList.toggle('ca', !!S.colorAssist);
    // 動きを減らす：ゲームの設定か、OS の「視差効果を減らす」
    document.body.classList.toggle('rm', reduceMotion());
    $('fps').hidden = !S.showFps;
  }
}
