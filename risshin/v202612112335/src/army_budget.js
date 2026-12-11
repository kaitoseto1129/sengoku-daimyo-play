import { qualityThink } from './army_quality.js';

const K466_OFF = typeof location !== 'undefined' && /[?&]k466off\b/.test(location.search);

// 門と柵は兵の pos を持たない。長い塀は中央でなく、最も近い板までを測る。
function closeThinkingTarget(u) {
  const t = u.target;
  if (!t?.alive) return false;
  let distance;
  if (t.isStruct) {
    if (t.seg) {
      const s = t.seg, dx = s[2] - s[0], dz = s[3] - s[1];
      const k = Math.max(0, Math.min(1, ((u.pos.x - s[0]) * dx + (u.pos.z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
      distance = Math.hypot(u.pos.x - s[0] - dx * k, u.pos.z - s[1] - dz * k) - .2;
    } else distance = Math.hypot(u.pos.x - t.x, u.pos.z - t.z) - (t.r || 1);
  } else if (t.pos) distance = Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z);
  return distance < Math.max(14, (u.reach || 0) + 8);
}

// 判断だけを予算内で進める。足・攻撃・描画の時計は呼び出し側で毎コマ進める。
export function combatThinking(u, dist) {
  return dist <= 30 || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.atk || u.swing || u.bind ||
    u.charging || u.hit || u.stagger > 0 || u.fleeing || u.group?.routed ||
    closeThinkingTarget(u);
}

export function thinkingPhase(u, dist, frame) {
  const every = combatThinking(u, dist) ? 1 : dist > 80 ? 4 : 2;
  return frame % every === u.id % every;
}

function priority(u, dist) {
  if (u.atk || u.swing || u.bind || u.charging || u.hit || u.stagger > 0 ||
      closeThinkingTarget(u)) return 0;
  if (dist <= 30) return 1;
  if (!u.offscreen) return 2;
  if (u.name || u.isSub || u.type === 'busho') return 3;
  return dist <= 80 ? 4 : 5;
}
// 12/11 改修06 t45：毎コマ全員の順を計り直して sort する代わりに、六つ（＋待ち過ぎ）の固定の箱へ入れた時に一度だけ順を決める。
//   箱の中は入れた順（＝前の serial の順）。0.3秒より長く待った者は箱の頭から「待ち過ぎ」の箱へ移す（待った順に差し込む）。
//   時計（performance.now）は8人ごとに見る。__apx.thinksort で前の sort へ戻す（戻す時は空の箱から）
const oldSort = () => typeof window !== 'undefined' && !!window.__apx?.thinksort;
const byPriority = (a, b) => a.thinkPriority - b.thinkPriority || a.thinkSerial - b.thinkSerial;
const NB = 7; // 0＝待ち過ぎ 1〜6＝priority 0〜5

export class ThinkBudget {
  constructor() {
    this.queue = [];
    this.b = Array.from({ length: NB }, () => []);
    this.serial = 0;
    this.ms = 0;
    this.done = 0;
    this.deferred = 0;
    this.limit = 5.5;
  }

  add(u, shared = false) {
    if (u.thinkQueued) { u.thinkShared = u.thinkShared && shared; return; }
    u.thinkShared = shared;
    u.thinkQueued = true;
    u.thinkSerial = this.serial++;
    u.thinkQAt = performance.now();
    if (oldSort()) { this.queue.push(u); return; }
    const p = priority(u, Math.min(u.focusD ?? Infinity, u.camD ?? Infinity));
    u.thinkPriority = p;
    this.b[p + 1].push(u);
  }

  run(army) {
    if (oldSort()) return this.runSort(army);
    const b = this.b, start = performance.now();
    // 待ち過ぎ：各箱の頭（古い順）だけを見る
    if (!K466_OFF) {
      const aged = b[0];
      for (let k = 1; k < NB; k++) {
        const q = b[k];
        let n = 0;
        while (n < q.length && start - (q[n].thinkQAt ?? start) > 300) n++;
        if (!n) continue;
        for (let j = 0; j < n; j++) {
          const u = q[j];
          u.thinkPriority = -1;
          let i = aged.length;
          aged.push(u);
          while (i > 0 && aged[i - 1].thinkSerial > u.thinkSerial) { aged[i] = aged[i - 1]; i--; }
          aged[i] = u;
        }
        q.copyWithin(0, n);
        q.length -= n;
      }
    }
    const farHalf = army.world?.def?.thinkFarHalf, frame = army.frameNo;
    let done = 0, kept = 0, over = false, seen = 0;
    for (let k = 0; k < NB; k++) {
      const q = b[k];
      let keep = 0;
      for (let i = 0; i < q.length; i++) {
        const u = q[i];
        if (!u.alive || u.dying || u.gone || u.dragging || u.isPlayer || u.type === 'dummy' ||
            u.farSim || u.qualityAbstract || u.jinchu && !u.jinchu.danger) { u.thinkQueued = false; continue; }
        if (!over && (seen++ & 7) === 0 && performance.now() - start >= this.limit) over = true;
        if (over) { q[keep++] = u; continue; }
        const dist = Math.min(u.focusD ?? Infinity, u.camD ?? Infinity);
        if (!thinkingPhase(u, dist, frame) ||
            farHalf && (u.focusD ?? 0) > farHalf && !u.name && !u.isSub && u.type !== 'busho' && frame % 2 !== u.id % 2) {
          q[keep++] = u;
          continue;
        }
        if (u.thinkShared) qualityThink(army, u, true);
        else army.thinkNow(u);
        u.thinkQueued = false;
        done++;
      }
      q.length = keep;
      kept += keep;
    }
    this.done = done;
    this.ms = performance.now() - start;
    this.deferred = kept;
  }

  runSort(army) {
    const queue = this.queue;
    const start = performance.now();
    // 11/20 K466 クラウドさ：近い兵（30m 内・画面の中）が毎コマ予算を使い切ると、遠い武将と兵は順が来ないまま何十秒も考えず、
    //   隊が前へ進む下知の間も将だけが元の所に残った（三方ヶ原の内藤・馬場・勝頼が隊から90m 後ろに一人。待ちの列530人）。
    //   0.3秒より長く待った者は一番前へ（待った順）。?k466off で前
    for (const u of queue) u.thinkPriority = !K466_OFF && start - (u.thinkQAt ?? start) > 300 ? -1 : priority(u, Math.min(u.focusD ?? Infinity, u.camD ?? Infinity));
    queue.sort(byPriority);
    let keep = 0;
    this.done = 0;
    for (let i = 0; i < queue.length; i++) {
      const u = queue[i], dist = Math.min(u.focusD ?? Infinity, u.camD ?? Infinity);
      if (!u.alive || u.dying || u.gone || u.dragging || u.isPlayer || u.type === 'dummy' ||
          u.farSim || u.qualityAbstract || u.jinchu && !u.jinchu.danger) { u.thinkQueued = false; continue; }
      // 戦ごとの選び入れ（def.thinkFarHalf＝m）：本人からその距離より遠い名の無い兵は、斬り合い中でも判断を二コマに一度にする（11/18 比叡山・既定は無し）
      const farHalf = army.world?.def?.thinkFarHalf;
      if (performance.now() - start >= this.limit || !thinkingPhase(u, dist, army.frameNo) ||
          farHalf && (u.focusD ?? 0) > farHalf && !u.name && !u.isSub && u.type !== 'busho' && army.frameNo % 2 !== u.id % 2) {
        queue[keep++] = u;
        continue;
      }
      if (u.thinkShared) qualityThink(army, u, true);
      else army.thinkNow(u);
      u.thinkQueued = false;
      this.done++;
    }
    queue.length = keep;
    this.ms = performance.now() - start;
    this.deferred = keep;
  }
}
