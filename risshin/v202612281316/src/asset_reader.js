// 素材のモジュールは使い捨ての作業場所で開く。終了時にモジュールの記憶ごと返す。
// アプリ専用の配信方式でも読めるよう、取得は画面側、動的読み込みは一時の住所で行う。
import { F84LEAK } from './f84_leak.js';   // 12/23 F84（?f84leak=1）
import { idleTimer, readBody } from './net_beat.js';
let queue = Promise.resolve();
const jobs = new Set();
async function unpack(source, mode) {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    const m = await import(url);
    const bytes = (s) => {
      const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
      const out = new Uint8Array(s.length / 4 * 3 - pad);
      for (let start = 0, offset = 0; start < s.length; start += 65536) {
        const part = atob(s.slice(start, start + 65536));
        for (let i = 0; i < part.length; i++) out[offset++] = part.charCodeAt(i);
      }
      return out;
    };
    let value;
    if (mode === 'bytes') value = bytes(m.default);
    else if (mode === 'dem') value = { ...m.default, data: new Int16Array(bytes(m.default.data).buffer) };
    else if (mode === 'voice') value = { ...m, CLIPS: m.CLIPS.map(bytes) };
    else if (mode === 'weapons') {
      value = { default: {} };
      for (const [name, part] of Object.entries(m.default)) {
        const copy = { ...part };
        for (const key of ['P', 'N', 'C', 'K', 'I']) if (typeof copy[key] === 'string') copy[key] = bytes(copy[key]);
        value.default[name] = copy;
      }
    } else if (mode === 'images') {
      value = { default: {} };
      for (const [name, image] of Object.entries(m.default)) {
        const comma = image.indexOf(',');
        value.default[name] = new Blob([bytes(image.slice(comma + 1))], { type: image.slice(5, image.indexOf(';')) });
      }
    }
    else value = { ...m };
    const transfers = new Set();
    const collect = (item) => {
      if (ArrayBuffer.isView(item)) transfers.add(item.buffer);
      else if (item && typeof item === 'object') for (const child of Object.values(item)) collect(child);
    };
    collect(value);
    self.postMessage({ value }, [...transfers]);
  } finally { URL.revokeObjectURL(url); }
}
const f84Plain = (e) => { try { void e.stack; } catch (x) { /* 読めなくても進む */ } return e; };   // 12/23 F84：呼び出しの並びを文字にして受け手を放す
export function readAsset(name, mode = 'module') {
  if (!/^[a-z0-9_]+$/.test(name)) return Promise.reject(new Error('素材の名前が不正です'));
  const task = { name, cancelled: false, cancel: null };
  jobs.add(task);
  const result = queue.catch(() => {}).then(async () => {
    if (task.cancelled) throw new Error('素材の支度を取り消しました');
    const controller = new AbortController();
    // 11/21 K581（比叡山の読み込みが1〜2割で止まる）：アプリの配り手が答えない素材は、fetch が abort を聞かずに待ち続けると
    //   読み手の列（queue）ごと止まり、後の素材も読めなくなる。abort とは別に、時が来たら・取り消されたら必ず断る
    let failNow = () => {};
    const hard = new Promise((_, reject) => { failNow = reject; });
    hard.catch(() => {});
    const stop = idleTimer(() => { controller.abort(); failNow(new Error('素材の読みが時間切れです')); }, mode === 'dem' ? 15000 : 30000);   // 受け取りが止まってからの秒（12/26。?yomi=0 で前）
    // 12/23 F84（K564・?f84leak=1 の時だけ）：題へ戻る時の取り消し（main.js stopBattle の cancelAssetReads）で作る DOMException（abort の訳）と Error は、
    //   V8 では作った時の呼び出しの並び（受け手と関数）を文字にするまで持ち、その中に前の戦（Battle）が入って、読みかけの素材の Promise が片付くまで残った
    //   （全戦の一回ずつの流しで 4 戦・ヒープの写しの根からの道：Worker の onmessageerror → fail → Promise → DOMException → 並び → Battle）。作った場で .stack を読んで文字にし、受け手を放す
    task.cancel = () => { if (F84LEAK) { controller.abort(f84Plain(new DOMException('素材の支度を取り消しました', 'AbortError'))); failNow(f84Plain(new Error('素材の支度を取り消しました'))); return; } controller.abort(); failNow(new Error('素材の支度を取り消しました')); };
    let worker, address;
    try {
      const response = await Promise.race([fetch(new URL('./asset_' + name + '.js', import.meta.url), { signal: controller.signal }), hard]);
      if (!response.ok) throw new Error('素材を読めませんでした');
      // K581：素材の字（最大5MB・UTF-16 で倍）を画面側の文字列にせず、受けた束のまま作業場所へ渡す（写さずに手放す）。
      //   アプリ（WKWebView）の記憶の上限に、同じ素材の写しが画面側と作業場所の両方に乗るのを避ける
      const source = await Promise.race([readBody(response), hard]);
      if (task.cancelled) throw new Error('素材の支度を取り消しました');
      address = URL.createObjectURL(new Blob([
        'self.onmessage = async ({data}) => { try { await (' + unpack.toString() + ')(data.source, data.mode); } catch (e) { self.postMessage({error: String(e.message || e)}); } };',
      ], { type: 'text/javascript' }));
      worker = new Worker(address);
      return await new Promise((resolve, reject) => {
        const fail = () => reject(F84LEAK ? f84Plain(new Error('素材を展開できませんでした')) : new Error('素材を展開できませんでした'));   // 12/23 F84：上の task.cancel と同じ（取り消しの時はこれが task.cancel）
        hard.catch(fail);
        task.cancel = fail;
        controller.signal.addEventListener('abort', fail, { once: true });
        worker.onerror = fail;
        worker.onmessageerror = fail;
        worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.value);
        worker.postMessage({ source, mode }, [source]);
      });
    } finally {
      stop(); worker?.terminate();
      if (address) URL.revokeObjectURL(address);
      jobs.delete(task);
    }
  });
  queue = result.then(() => undefined, () => undefined);
  return result.finally(() => jobs.delete(task));
}
// K581：支度が止まった時に、読みかけの素材の名を記録へ残す（実機で何を読んでいたかを見る）
export const pendingAssetReads = () => [...jobs].map((task) => task.name);
export function cancelAssetReads(select = () => true) {
  for (const task of jobs) {
    if (!select(task.name)) continue;
    task.cancelled = true; task.cancel?.(); jobs.delete(task);
  }
}
// K675：効果音の録音（asset_sfx.js・約0.7MB の base64）も使い捨ての作業場所で開く。import すると頁が元の文を戦の間ずっと持つ（WebKit は元の文と文字列の二重）。
//   音（audio.js）と鬨の声（war_speech.js）で同じ一つを使う
let sfxLoading = null;
export function readSfx() {
  return sfxLoading ||= readAsset('sfx').catch((e) => { sfxLoading = null; throw e; });
}
