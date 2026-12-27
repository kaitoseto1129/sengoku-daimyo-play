// 12/26 読み込みが iPad で 18〜26% で止まる（docs/status/jpjoy/yomikomi_ipad.md）：素材の「受け取りが進んでいるか」を数える。
//   前は支度の円が素材の束（人 17MB・馬 8MB・声 11MB）を丸ごと読み終わるまで動かず、25秒動かないと頁を読み直していた（K727）。
//   遅い回線では受け取っている最中でも読み直しになった。時間切れ（30秒）も始まりからの合計でなく「受け取りが止まって何秒」で数える。
//   ?yomi=0 で前に戻る。アプリの中（app: など手元の置き場）も前のまま。どこへも送らない
export const YOMI = !/[?&]yomi=0(&|$)/.test(globalThis.location?.search || '') && /^https?:$/.test(globalThis.location?.protocol || '');
export const NET = { bytes: 0, at: 0 };   // 受け取った量（解いた後の byte）と、最後に受け取った時
// 支度の束ごとの素材のおよその大きさ（byte・解いた後。iPad の名乗りで数えた）。束の中の進みを、受け取った量で出す
export const JOB_BYTES = { '人': 16.8e6, '城': 5.7e6, '弓': 0.5e6, '馬': 8e6, '道具': 1.3e6, '建物': 0.7e6, '模様': 0.8e6, '声': 10.6e6 };

export function gotBytes(n) { if (YOMI) { NET.bytes += n; NET.at = performance.now(); } }

// 応答の本体を受けきる（asset_reader.js の response.arrayBuffer() の代わり。.bin は bin_assets.js の binaryBytesIdle が受ける）。受けた分だけ NET を進める。古い Safari でも動く getReader で読む
export async function readBody(response) {
  if (!YOMI || typeof response.body?.getReader !== 'function') return response.arrayBuffer();
  const reader = response.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.byteLength; gotBytes(value.byteLength);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (let i = 0; i < parts.length; i++) { all.set(parts[i], at); at += parts[i].byteLength; parts[i] = null; }   // 写した分から手放す
  return all.buffer;
}

// fire を「始まりから、かつ最後に何かを受け取ってから ms」経った時に一度だけ呼ぶ。返り値を呼ぶと止める。
//   並びの後ろで順番を待つ素材は、前の素材が受け取れている間は切らない
export function idleTimer(fire, ms) {
  const began = performance.now();
  let timer;
  const look = () => {
    const left = YOMI ? Math.max(began, NET.at) + ms - performance.now() : 0;
    if (left > 0) timer = setTimeout(look, left); else fire();
  };
  timer = setTimeout(look, ms);
  return () => clearTimeout(timer);
}
