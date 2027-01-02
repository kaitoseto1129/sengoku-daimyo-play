// 裏で Chrome を動かすための小さな道具（別のプロファイルを使うので、ふだんの保存には触れない）
// 同時に開く数は openChrome の「席取り」で絞る（既定2・env CHROME_SLOTS で変えられる。Linux は既定で絞らない）
import { spawn, execSync } from 'node:child_process';
import { rmSync, mkdtempSync, existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, openSync, closeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HERE = dirname(fileURLToPath(import.meta.url));

// ---------------- 同時に開く Chrome の数を絞る（席取り） ----------------
// os.tmpdir() に鍵のファイルを置いて数える（早い者勝ちで掴む＝mkdir/open の wx は他のプロセスとも安全）
// 12/18：MacBook の混み具合が 300〜500 になった。係ごと・置き場ごとに数えずに機械で一つの順番待ちにする（~/.risshin_heavy・既定で同時2本）。待つ間は何もしない
const SLOT_DIR = process.env.RISSHIN_HEAVY_DIR || join(process.env.HOME || tmpdir(), '.risshin_heavy');
function slotCount() {
  const env = process.env.CHROME_SLOTS;
  if (env != null && env !== '') { const n = parseInt(env, 10); if (Number.isFinite(n) && n > 0) return n; }
  // Linux（GitHub Actions）は既定で絞らない。Mac は既定 2（裏の Chrome が並ぶと機械が重くなるので）
  return process.platform === 'linux' ? 0 : 2;
}
const heldSlots = new Set();
function releaseSlot(i) {
  if (i == null) return;
  try { unlinkSync(join(SLOT_DIR, `slot-${i}.lock`)); } catch (e) { /* もう無ければよい */ }
  heldSlots.delete(i);
}
function releaseAllSlots() { for (const i of [...heldSlots]) releaseSlot(i); }
let hooked = false;
function hookRelease() {
  if (hooked) return; hooked = true;
  // 閉じた時・プロセスが終わった時に席を返す（持ち主が死んでいる鍵は、他のプロセスが奪ってよい）
  process.on('exit', releaseAllSlots);
  process.on('SIGINT', () => { releaseAllSlots(); process.exit(130); });
  process.on('SIGTERM', () => { releaseAllSlots(); process.exit(143); });
}
// 機械全体の関所（11/2 mini が裏の Chrome 40個で記憶が尽き、6度パニックで再起動した）：
// 見張り（.local-tools/mem_guard.sh）が重い時に置く /tmp/risshin_mem_heavy がある間と、裏の Chrome が CHROME_HARD（既定8）個ある間は開かずに待つ（最大20分）
function cftCount() {
  try { return +execSync("ps -Ao command= | grep -c '[G]oogle Chrome for Testing.app/Contents/MacOS/[G]oogle Chrome for Testing '", { encoding: 'utf8' }).trim() || 0; } catch (e) { return 0; }
}
// 記憶の空き（％）。11/16 iMac で裏の Chrome 9個＋係の Claude で「アプリのメモリが足りない」が繰り返し出た。数だけでなく空きでも待つ
function memFree() {
  try { return +execSync('sysctl -n kern.memorystatus_level', { encoding: 'utf8' }).trim() || 100; } catch (e) { return 100; }
}
// 持ち主の node が殺されて（SIGKILL・spawnSync の時間切れ）親が launchd になった測りの Chrome を片付ける。
//   12/18 MacBook で2日前の置き去りが CPU を 100% 以上食い続けていた。録画（CDP_PREFIX=rec-）は外す
function reapOrphans() {
  if (process.platform !== 'darwin') return;
  try {
    for (const l of execSync("ps -Ao pid=,ppid=,command=", { encoding: 'utf8', maxBuffer: 1 << 24 }).split('\n')) {
      const m = l.match(/^\s*(\d+)\s+(\d+)\s+(.*Google Chrome for Testing\.app\/Contents\/MacOS\/Google Chrome for Testing .*)$/);
      if (!m || m[2] !== '1' || !/--user-data-dir=\S*\/sengoku-risshin-(?!chrome-slots)/.test(m[3])) continue;
      try { process.kill(+m[1], 'SIGKILL'); } catch (e) { /* もう無い */ }
    }
  } catch (e) { /* ps が読めなければ何もしない */ }
}
async function waitMachine() {
  if (process.platform !== 'darwin') return;
  reapOrphans();
  const hard = +process.env.CHROME_HARD || 4, low = +process.env.CHROME_MEMFREE || 35, t0 = Date.now();
  while (Date.now() - t0 < (+process.env.CHROME_WAIT_MAX || 30 * 60e3) && (existsSync('/tmp/risshin_mem_heavy') || cftCount() >= hard || memFree() < low)) await sleep(5000 + Math.random() * 5000);
}
async function acquireSlot() {
  const n = slotCount();
  await waitMachine();
  if (n <= 0) return null;  // 絞らない
  try { mkdirSync(SLOT_DIR, { recursive: true }); } catch (e) { /* あればよい */ }
  hookRelease();
  for (;;) {
    for (let i = 0; i < n; i++) {
      const f = join(SLOT_DIR, `slot-${i}.lock`);
      try {
        const fd = openSync(f, 'wx');  // 無い時だけ作れる（他のプロセスと取り合っても安全）
        writeFileSync(fd, String(process.pid));
        closeSync(fd);
        heldSlots.add(i);
        return i;
      } catch (e) {
        // 埋まっている：持ち主の PID が死んでいれば、消して奪う（他のプロセスと同時でも wx で守られる）
        let pid = NaN;
        try { pid = parseInt(readFileSync(f, 'utf8').trim(), 10); } catch (e2) { /* 読めない＝取り合い中。次へ */ }
        let alive = true;
        if (Number.isFinite(pid)) { try { process.kill(pid, 0); } catch (e2) { alive = false; } } else { alive = false; }
        if (!alive) {
          try { unlinkSync(f); } catch (e2) { /* 他のプロセスが先に消したならよい */ }
          try {
            const fd = openSync(f, 'wx');
            writeFileSync(fd, String(process.pid));
            closeSync(fd);
            heldSlots.add(i);
            return i;
          } catch (e3) { /* 取り合いで負けた。次の席へ */ }
        }
      }
    }
    await sleep(300 + Math.random() * 400);  // 席が空くまで待つ
  }
}

// 開発用サーバーが動いていなければ起こす
// 開発用サーバーのポート。RISSHIN_PORT で変えられる（git worktree で別の係が自分の置き場を見る時）
// 前置きの環境変数を付けずに打てるよう、引数の --port=8766 でも変えられる
const PORT_ARG = process.argv.find((a) => /^--port=\d+$/.test(a));
export const PORT = +(PORT_ARG && PORT_ARG.slice(7)) || +process.env.RISSHIN_PORT || 8765;
export async function ensureServer(port = PORT) {
  let up = false;
  try { await fetch(`http://localhost:${port}/`); up = true; } catch (e) { /* 起こす */ }
  if (up) {
    // 公開先では道具と本編が別の置き場にあり、部品は index.html が指す版の下にある。
    const localRoot = join(HERE, '..');
    const root = existsSync(join(localRoot, 'src', 'main.js')) ? localRoot : join(localRoot, 'risshin');
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const source = html.match(/(?:src=["']|import\(\s*["'])\.\/((?:v\d+\/)?src\/)main\.js/);
    if (!source) throw new Error('本編の読み込み先が見つかりません。題のページを確かめてください');
    // そのポートに別の置き場（古い worktree）のサーバーが残っていると、直す前の絵を撮ってしまう（10/9 桶狭間の雨）。中身を比べて止める
    for (const name of ['world.js', 'main.js']) {
      const f = source[1] + name;
      const served = await fetch(`http://localhost:${port}/${f}`).then((r) => r.text()).catch(() => null);
      // 01/01 公開の unit ✕ の根：試しの当て物（unit_shim.mjs）は字で読む src を「区切る前の形」に書き替える。サーバーが先に立っている時だけ
      //   ここの照らしが書き替えた字と本物を比べ、同じ置き場なのに「別の置き場」で落ちた（頁を開く試しが一組に二本 居ると二本目から毎回）。生の束で読んで字に直す＝当て物を通らない
      if (served != null && served !== readFileSync(join(root, f)).toString('utf8')) {
        throw new Error(`ポート ${port} のサーバーは別の置き場を見ています（${f} が違う）。RISSHIN_PORT で別のポートを使ってください`);
      }
    }
    // world.js・main.js が同じ別の worktree のサーバーも通ってしまう（11/16 iMac 二回：別の枝の作りで bot と動画を撮った）。
    //   自分の置き場に置いた印の札（.cdp_stamp・git 外）がそのサーバーから同じ中身で返るかで、置き場が同じかを確かめる
    // 12/11 JPjoy：同じ置き場で道具を並べて走らせると一枚の札を書き合って「札が違う」で落ちた。ポートごとの札にする
    // 01/02 iMac JPjoy：同じポートへ二本を同じ一秒に起こすと、まだ一枚の札を書き合って落ちた（kaito2 文句表 束5・四本並べで数えた）。呼ぶごとの札にし、比べたら消す
    const stampN = `.cdp_stamp${port}_${process.pid}_${Math.random().toString(36).slice(2, 8)}`, stampF = join(root, stampN);
    const token = String(Date.now()) + Math.random();
    try { writeFileSync(stampF, token); } catch (e) { /* 書けない置き場（公開先）は比べない */ }
    if (existsSync(stampF)) {
      const got = await fetch(`http://localhost:${port}/${stampN}?r=${token}`).then((r) => r.ok ? r.text() : null).catch(() => null);
      try { unlinkSync(stampF); } catch (e) { /* もう無い */ }
      if (got !== token) throw new Error(`ポート ${port} のサーバーは別の置き場を見ています（印の札が違う）。RISSHIN_PORT で別のポートを使ってください`);
    }
    return null;
  }
  // 12/15 iMac は python3 が Xcode の許しの札で起きないので、RS_NODE_SERVE=1 なら node の同じサーバーを使う
  const p = process.env.RS_NODE_SERVE ? spawn(process.execPath, [join(HERE, 'serve_node.mjs'), String(port)], { stdio: 'ignore', detached: true }) : spawn('python3', [join(HERE, '..', 'serve.py'), String(port)], { stdio: 'ignore', detached: true });
  p.unref();
  for (let i = 0; i < 30; i++) { await sleep(200); try { await fetch(`http://localhost:${port}/`); return p; } catch (e) { /* 待つ */ } }
  throw new Error('開発用サーバーが起きませんでした');
}

// ポートは回ごとに変える（1時間ごとの bot と手元の bot が同じ Chrome につながらないように）
// 同じ node で並べて開く時は、配った口を二度配らない（乱数が重なると二本が同じ画面を見る。12/30 並べ流しで if15 の欄に if11 が出た）
const usedPorts = new Set();
export async function openChrome({ width = 1600, height = 900, port = 9400 + Math.floor(Math.random() * 500) } = {}) {
  // 同時に開く数を絞る（席が空くまでここで待つ）
  const slot = await acquireSlot();
  // 12/27 F22：デバッグ口が、置きっぱなしの開発用サーバー（release_gate 等が 9400〜9899 に起こす python）と重なると、/json が HTML を返して頁が見つからず 30 秒待って「Chrome が起きませんでした」になっていた（旗なしの 218 戦で 19 回＝約 9%）。もう誰かが聞いている口は避ける
  for (let k = 0; k < 30; k++) { try { await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(300) }); port = 9400 + Math.floor(Math.random() * 500); } catch (e) { break; } }
  /* 01/02 死の根 十二回目：別々の node が同じ口を引くと（500 通りの乱数。起こす刻が重なると上の「聞いている口は避ける」をすり抜ける）、後の Chrome は口を取れず、node は先の Chrome の頁につながって二本の JS が一つの戦を進めた（稲生の欄に伏見・戦の時計が流した秒の二倍）。
     口ごとの鍵の札（tmp の rs-cdp-port-<口>.lock・持ち主の pid 入り）を「無ければ作る」で取り、取れた口だけを使う。持ち主の死んだ札は次の取り手が外す */
  const lockOf = (p) => join(tmpdir(), `rs-cdp-port-${p}.lock`);
  const take = (p) => { if (usedPorts.has(p)) return false; const f = lockOf(p);
    for (let k = 0; k < 2; k++) { try { writeFileSync(f, String(process.pid), { flag: 'wx' }); return true; } catch (e) { let dead = false; try { const pid = +readFileSync(f, 'utf8'); if (!pid) dead = true; else process.kill(pid, 0); } catch (e2) { if (e2.code !== 'EPERM') dead = true; } if (!dead) return false; try { rmSync(f, { force: true }); } catch (e3) { return false; } } }
    return false; };
  for (let k = 0; k < 400 && !take(port); k++) port = 9400 + Math.floor(Math.random() * 500);
  usedPorts.add(port); const lockF = lockOf(port);
  const prof = mkdtempSync(join(tmpdir(), process.env.CDP_PREFIX || 'sengoku-risshin-'));   // 録画など止めたくない物は CDP_PREFIX=rec- で見張りの外に
  let chrome;
  try {
    // Mac は手元の Chrome。Linux（GitHub Actions の ubuntu）は入っている google-chrome を、箱の中でも動くよう --no-sandbox で（GPU 無し＝swiftshader）
    const linux = process.platform === 'linux';
    // Mac は Chrome for Testing を先に使う。普段の Chrome を裏で使うと、kaito が開く Chrome やサインインの頁が裏の Chrome に吸い込まれて開けなかった（10/16）
    const cft = `${process.env.HOME}/.local/cft/chrome/mac_arm-155.0.8059.79/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
    const bin = process.env.CHROME || (!linux && existsSync(cft) ? cft : null) || (linux ? ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((f) => existsSync(f)) : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    if (!bin) throw new Error('Chrome が見つかりません（CHROME= で場所を渡す）');
    chrome = spawn(bin, [
      '--headless=new', `--window-size=${width},${height}`, `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
      // Mac は GPU（metal）で描く。swiftshader は CPU で描くので、裏の Chrome が並ぶと機械がとても重くなる（CHROME_GL=swiftshader で元に戻せる）
      ...(linux || process.env.CHROME_GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu']), '--ignore-gpu-blocklist',
      ...(linux ? ['--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check'] : []),
      ...(linux && (process.env.HTTPS_PROXY || process.env.https_proxy) ? ['--proxy-bypass-list=<-loopback>'] : []),   // 中継のある箱で localhost まで中継に送られて戦が開かないのを防ぐ
      ...(process.env.CHROME_JSFLAGS ? ['--js-flags=' + process.env.CHROME_JSFLAGS] : []),   // 測り用（例 CHROME_JSFLAGS=--allow-natives-syntax）
      ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : []),   // 測り用の追加（例 CHROME_FLAGS=--autoplay-policy=no-user-gesture-required で音を鳴らす）
      '--hide-scrollbars', '--mute-audio', 'about:blank',
    ], { stdio: process.env.CHROME_LOG ? ['ignore', openSync(process.env.CHROME_LOG, 'a'), openSync(process.env.CHROME_LOG, 'a')] : 'ignore' });   // CHROME_LOG=<ファイル>：Chrome の出力（--js-flags の --trace-deopt など）を残す（測り用）
    // node が止められた時に Chrome だけが置き去りにならないように（置き去りが十数個たまって機械が重くなった。10/6）
    // 12/25 F88：close() は Chrome の置き場（prof）を 800ms 後に消すが、多くの道具は close の 300ms 後に process.exit するので消えずに残り、一日で /tmp に 1,427 個（約 48GB）溜まって箱の空きが 0 になった。終わりの時にも消す
    const reap = () => { try { if (+readFileSync(lockF, 'utf8') === process.pid) rmSync(lockF, { force: true }); } catch (e) { /* noop */ } try { chrome.kill('SIGKILL'); } catch (e) { /* noop */ } try { rmSync(prof, { recursive: true, force: true, maxRetries: 2 }); } catch (e) { /* 消しきれない一時ファイルは残してよい */ } };
    process.once('exit', reap);
    // SIGALRM：perl -e 'alarm N; exec node …' の時間切れで node が死に、Chrome が置き去りになっていた（11/2）
    for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGALRM']) process.once(s, () => { reap(); process.exit(1); });
    let ws;
    for (let i = 0; i < 150 && !ws; i++) {
      try {
        const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === 'page');
        if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
      } catch (e) { /* 起動待ち */ }
      if (!ws) await sleep(200);
    }
    if (!ws) throw new Error('Chrome が起きませんでした');
    // 11/30 stall_kick 係（K659）：つなぎが開かずに閉じると、前は open を永遠に待ち、node が「unsettled top-level await」で黙って終わった（結果0行・rc=0）。閉じ・誤りは投げる
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('Chrome につながりませんでした'))); ws.addEventListener('close', () => j(new Error('Chrome へのつなぎが開く前に閉じました'))); });
    let id = 0; const pend = new Map();
    // 11/30 stall_kick 係（K659）：頁のつなぎが閉じたら（Chrome が落ちた・消された）、待っている便りを20分待たずにすぐ投げる
    ws.addEventListener('close', () => { for (const [k, f] of pend) { pend.delete(k); f({ error: { code: 'closed', message: 'Chrome へのつなぎが閉じました（Chrome が落ちたか消された）' } }); } });
    const evs = new Set();   // 知らせ（method のある便り）を受ける（Tracing など）
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method) for (const f of evs) f(d); });
    // Chrome の頁が答えなくなると（描画側の固まり・落ち）、前は永遠に待って 0% のまま何時間も止まった（11/12 桶狭間の PV で三度）。
    //   決まった時（CDP_TIMEOUT 秒・既定 20 分）で諦めて投げ、呼び手に「固まった」と分かるようにする。知らせ（method のある便り）はこの限りでない
    const LIMIT = (+process.env.CDP_TIMEOUT || 1200) * 1000;
    const send = (method, params = {}) => new Promise((r, j) => {
      const i = ++id;
      const tm = setTimeout(() => { if (pend.has(i)) { pend.delete(i); j(new Error(`Chrome が ${Math.round(LIMIT / 60000)} 分答えません（${method}）。頁が固まったか落ちた疑い`)); } }, LIMIT);
      pend.set(i, (d) => { clearTimeout(tm); r(d); });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    // 11/19 クラウド（長島）：THREE_LOCAL を付け忘れて bot が「読み込みに失敗」の頁で十五分空回りした（しくじりの帳に三度）。
    //   中継のある Linux の箱で付いていない時は、npm の three@0.160.0 を一度だけ tmp へ展開して自分で付ける
    if (!process.env.THREE_LOCAL && process.platform === 'linux' && (process.env.HTTPS_PROXY || process.env.https_proxy)) {
      const dir = join(tmpdir(), 'risshin-three-0.160.0');
      try {
        if (!existsSync(join(dir, 'package', 'build', 'three.module.js'))) { mkdirSync(dir, { recursive: true }); execSync('npm pack three@0.160.0 -q && tar xzf three-0.160.0.tgz', { cwd: dir, stdio: 'ignore', timeout: 120e3 }); }
        if (existsSync(join(dir, 'package', 'build', 'three.module.js'))) process.env.THREE_LOCAL = join(dir, 'package');
      } catch (e) { /* 取れなければ今まで通り CDN へ */ }
    }
    // THREE_LOCAL=<three の npm 展開先（package/）>：外へ出られない箱で、jsdelivr の three を手元の物で返す
    if (process.env.THREE_LOCAL) {
      // 11/18 クラウド（岐阜の持ち主）：THREE_LOCAL=1 のように置き場でない値だと three が読めず、bot が何も出さず二十分固まった。先に言って止める
      if (!existsSync(join(process.env.THREE_LOCAL, 'build', 'three.module.js'))) throw new Error(`THREE_LOCAL=${process.env.THREE_LOCAL} に build/three.module.js が無い（npm pack three@0.160.0 を展開した package/ を指す）`);
      const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
      evs.add(async (d) => {
        if (d.method !== 'Fetch.requestPaused') return;
        const { requestId, request } = d.params;
        try { const body = readFileSync(join(process.env.THREE_LOCAL, request.url.slice(base.length)));
          await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: body.toString('base64') });
        } catch (e) { await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
      });
      await send('Fetch.enable', { patterns: [{ urlPattern: base + '*' }] });
    }
    await send('Page.enable');
    // 12/31 クラウドさ：K1851（はじめての人に動画）は空の置き場の道具の Chrome でも「始める」の後に流れ、動画の後に遅れて来た物語の出陣が試しの戦（近づく試し kieru_gate・_f* の kieru・takeover_check ほか）を上書きして __game.battle が null に。
    //   道具の頁は「もう見た」の印を先に置いて流さない（K1851 の通る所は一つのまま・ゲームは触らない）。動画を確かめる時は CDP_K1851=1 か ?k1851=1
    if (process.env.CDP_K1851 !== '1') await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!/[?&]k1851=1(&|$)/.test(location.search)) localStorage.setItem('risshin-k1851', '1'); } catch (e) {}` });
    // THREE_LOCAL=three の package 置き場：外へ出られない箱で、CDN の three を手元の物に差し替える（確かめ専用）
    if (process.env.THREE_LOCAL) {
      await send('Fetch.enable', { patterns: [{ urlPattern: 'https://cdn.jsdelivr.net/npm/three@*' }] });
      evs.add(async (d) => {
        if (d.method !== 'Fetch.requestPaused') return;
        const u = new URL(d.params.request.url); const rel = u.pathname.replace(/^\/npm\/three@[^/]+\//, '');
        try { const body = readFileSync(join(process.env.THREE_LOCAL, rel)).toString('base64');
          send('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body });
        } catch (e) { send('Fetch.failRequest', { requestId: d.params.requestId, errorReason: 'Failed' }); }
      });
    }
    // IPHONE=1：家の iPhone 16 Pro の真似（UA・倍率3・指）。device_tier の記憶の予算・MEM_TIGHT が実機と同じ作りになる（K386 携帯の兵の数）
    const IPH = process.env.IPHONE === '1';
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: IPH ? 3 : 1, mobile: IPH });
    if (IPH) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
    }
    // K388・K475：戦の前の話は『出陣する』を押すまで待つ。道具（bot・写真・見張り）は押さずに進める（MANUAL_DEPART=1 で人と同じく待つ）
    if (process.env.MANUAL_DEPART !== '1') await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__autoDepart = 1;' });
    // 12/12 F18：箱の遅いコマ（実時間 0.5 秒超）で touch.js の詰まり直しが毎コマ本人の構え・攻めを放さないよう、道具の頁には印を置く（TOUCH_STALL=1 で前の通り走らせる）
    if (process.env.TOUCH_STALL !== '1') await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__toolNoStall = 1;' });
    // TOUCH=1：iPad の真似（指の当たり・iPad の UA）。画面の決まりを iPad の大きさで照らす時だけ（11/18 クラウド11・K374）
    if (process.env.TOUCH === '1') {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPad' });
    }
    return {
      send,
      on(f) { evs.add(f); return () => evs.delete(f); },
      async goto(url, wait = 6000) { await send('Page.navigate', { url }); await sleep(wait); },
      async ev(expr) {
        const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
        if (r.error?.code === 'closed') throw new Error(r.error.message);   // つなぎが閉じた時だけ投げる（ほかの誤りは前と同じく undefined を返す）
        if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.slice(0, 300));
        return r.result?.result?.value;
      },
      async png() {
        const r = await send('Page.captureScreenshot', { format: 'png' });
        // 撮影側の失敗応答には result が無い。画像を読む前に確かめる。
        if (r.error || typeof r.result?.data !== 'string' || !r.result.data.length) {
          throw new Error(`画面を撮れませんでした（撮影側の応答番号：${r.error?.code ?? '不明'}）。撮影できる状態でやり直してください`);
        }
        return Buffer.from(r.result.data, 'base64');
      },
      close() { try { ws.close(); } catch (e) { /* noop */ } chrome.kill(); releaseSlot(slot); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* 消しきれない一時ファイルは残してよい */ } }, 800); },
    };
  } catch (e) {
    // 起こせなかった時は、掴んだ席とプロセスをちゃんと片付けてから投げる
    try { chrome && chrome.kill(); } catch (e2) { /* noop */ }
    releaseSlot(slot);
    try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch (e2) { /* 消しきれない一時ファイルは残してよい */ }
    throw e;
  }
}
