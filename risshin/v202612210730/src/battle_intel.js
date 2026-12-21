// 居場所は見た旗か、届いた知らせで知る。物理的な旗は隠さない。
import { weatherSees } from './weather_gameplay.js';
import { noticeText } from './notice_source.js';

function intel(rt) { return rt.enemyIntel || (rt.enemyIntel = { names: new Set(), camp: false, next: 0, version: 0 }); }
// ミッションで名を挙げた敵将は、右上の一行で伏せない（「今川義元を討つ」など）。
export function revealName(rt, name) {
  const I = intel(rt);
  if (name && !I.names.has(name)) { I.names.add(name); I.version++; }
}
export function enemyKnown(rt, u) { return u.team === 0 || intel(rt).names.has(u.name); }
export function campKnown(rt) { return intel(rt).camp; }
function seenFlag(rt, u) {
  const p = rt.player.u.pos, q = u.pos, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
  const yaw = (rt.player.yaw || 0) + (rt.player.camYawOff || 0);
  if (d > 42 || !weatherSees(rt.world, p, q) || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) < d * 0.55 || rt.army.wallBetween(p, 0, q)) return false;
  const y0 = p.y + 1.7, y1 = q.y + 2.8;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    if (rt.world.heightAt(p.x + dx * t, p.z + dz * t) > y0 + (y1 - y0) * t) return false;
  }
  return true;
}
const OFF = { army: null, frame: -1, n: -1, list: [] };
function enemyOfficers(rt) {
  const a = rt.army, f = a.frameNo ?? a.time;
  if (OFF.army !== a || OFF.frame !== f || OFF.n !== a.units.length) {
    OFF.army = a; OFF.frame = f; OFF.n = a.units.length; OFF.list.length = 0;
    // K481 cloud-28：戦を閉じたら手放す（覚えたままだと、ホームでも前の戦の兵が丸ごと約百MB 残った）
    if (rt.cleanupTasks && !rt._offRelease) { rt._offRelease = true; rt.cleanupTasks.add(() => { if (OFF.army === a) { OFF.army = null; OFF.frame = OFF.n = -1; OFF.list.length = 0; } }); }
    for (let i = 0, U = a.units; i < U.length; i++) { const u = U[i]; if (u.team !== 0 && u.name && u.isOfficer) OFF.list.push(u); }   // K738：番号で読む（同じ順）
  }
  return OFF.list;
}
function concealed(rt, text, group) {
  const I = intel(rt), b = rt.taisho?.b;
  if (group?.team === 0) return false;
  if (b && (text.includes(b.name) || (text.includes('本陣') && text.includes(b.name.slice(-2)))) && !I.names.has(b.name)) return true;
  if (/敵の本陣|敵本陣|敵の大将|敵の総大将/.test(text) && !I.camp) return true;
  // 11/21 K564（cloud-08）：印ごと・毎コマに全員を回していた（根白坂の夜の CPU の写しで上位）。敵の名のある将の並びをコマごとに一度だけ作る
  for (let i = 0, L = enemyOfficers(rt); i < L.length; i++) {   // K738：番号で読む（同じ順・同じ答え）
    const u = L[i];
    if ((text.includes(u.name) || group === u.group) && !I.names.has(u.name)) return true;
  }
  return !!(group && group.team !== 0 && /本陣|旗本|馬廻/.test(group.name || '') && !I.camp);
}
// 目標の字は伏せ字で言い替えない（kaito 十1「途中で言い替えない」・三1。11/6 共通の係：「見えぬ敵の陣を物見する」「敵のいる方へ進め」に化けていた）。
//   目標に名を書いた敵将・本陣は、その時から知れた物として頭上の名も出す（物差し：名前は遠くからも）
export function intelText(rt, text) {
  const s = String(text || '');
  if (s && rt?.army && concealed(rt, s)) {
    const I = intel(rt), b = rt.taisho?.b;
    for (const u of rt.army.units) if (u.team !== 0 && u.name && u.isOfficer && s.includes(u.name)) I.names.add(u.name);
    if (b && s.includes(b.name)) I.names.add(b.name);
    if (/本陣|大将|旗本|馬廻/.test(s)) I.camp = true;
    I.version++;
  }
  return noticeText(rt, s);
}
export function intelMarker(rt, m) {
  const label = String(typeof m.label === 'function' ? m.label() : m.label || '');
  const q = typeof m.intelPos === 'function' ? m.intelPos() : m.intelPos;
  const b = rt.taisho?.b;
  const campMark = /本陣|大将|旗本/.test(label) && q && b?.u && Math.hypot(q.x - b.u.pos.x, q.z - b.u.pos.z) < 28;
  m.intelHidden = !!((campMark && !campKnown(rt)) || concealed(rt, label, m.group) || (m.red && /本陣|総大将/.test(label) && !campKnown(rt)));
}
export function intelReport(rt, who, text) {
  if (!/物見|伝令|使番|捕らえた兵/.test(who) || /あの辺|方に|大きな.*見え|らしい|かもしれ/.test(text)) return;
  if (!/本陣|籠|退き|殿に|隊|旗|居|おります|おる/.test(text)) return;
  const I = intel(rt), b = rt.taisho?.b, n = I.names.size, camp = I.camp;
  for (const u of rt.army.units) if (u.team !== 0 && u.isOfficer && u.name && text.includes(u.name)) I.names.add(u.name);
  if ((b && text.includes(b.name)) || /敵の本陣|敵本陣/.test(text)) {
    I.camp = true; if (b) I.names.add(b.name);
  }
  if (n !== I.names.size || camp !== I.camp) I.version++;
}
export function intelTick(rt) {
  const I = intel(rt);
  if (rt.t < I.next) return;
  I.next = rt.t + 0.5;
  const n = I.names.size, camp = I.camp;
  for (const u of rt.army.units) {
    if (u.team === 0 || !u.alive || !u.isOfficer || !u.name || I.names.has(u.name)) continue;
    if (seenFlag(rt, u)) { I.names.add(u.name); if (u.isTaisho === 'b') I.camp = true; }
  }
  if (n !== I.names.size || camp !== I.camp) I.version++;
  for (const m of rt.markers) intelMarker(rt, m);
}
