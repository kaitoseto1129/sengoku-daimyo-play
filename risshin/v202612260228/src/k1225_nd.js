// 12/25 Kaito perf22（重さ全戦共通・引っかかり）K1225ND：iPhone・iPad の「画面の枠」（canvas の描画領域）から深さと型抜きを外し、
//   絵は自前の枠（色 RGBA8＋深さ 24＋型抜き 8）へ今まで通りに描いてから、描き終わりに色だけを画面の枠へ写す（blitFramebuffer 一回）。
//   訳：iOS の WebKit は、WebGL の絵を画面へ出すたびに「画面の枠の広さ×（色 4＋深さ 4 バイト）」を JS の置き場へ足した事にして数える。
//   これが JS の掃除（GC）を 0.5 秒に一度回し、そのほぼ全部が古い世代まで回る長い掃除になっている（docs/status/perf_1211.md 12/25 夕・夜）。
//   画面の枠に深さが無ければ、足される量は半分になる（空の頁の試し：掃除の回数 −45%）。
//   絵は同じ：three には「画面の枠を結んだ」と思わせたまま、GL の結び（bindFramebuffer の null）だけを自前の枠へ差し替えるので、
//   shader・色の型・深さの刻み・切り抜き・読み戻し（readPixels）は前のまま。写しは色をそのまま移すだけ。
//   ?k1225nd=1 の時だけ（既定は前の通り）。輪郭を滑らかにする段（antialias）のある端末＝パソコンは対象外。
//   main.js は three が renderer を作る前に ndContext で枠を開いておく（同じ canvas への二度目の getContext は同じ口を返すので、three の作る行は前のまま）。
const FB = 0x8D40, FB_DRAW = 0x8CA9, FB_READ = 0x8CA8, BACK = 0x0405, COLOR0 = 0x8CE0;

// 旗を見る（記憶の少ない端末＝antialias を切っている端末だけ）
export function ndWanted(tight) {
  try { return !!tight && /[?&]k1225nd=1(&|$)/.test(location.search); } catch (e) { return false; }
}

// 深さ・型抜き無しの画面の枠で WebGL2 の口を開く。開けなければ null（呼び手は前の通りに three へ任せる）
export function ndContext(canvas) {
  try {
    return canvas.getContext('webgl2', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }) || null;
  } catch (e) { return null; }
}

// ndContext の口で作った renderer に付ける。renderer.render のほかの包みより先（一番内側）に呼ぶ
export function installNoDepthCanvas(renderer, canvas) {
  const gl = renderer.getContext();
  const rawBind = gl.bindFramebuffer, rawDB = gl.drawBuffers;
  const ND = { fbo: null, color: null, depth: null, w: 0, h: 0, read: null, draw: null, lost: false, inRender: 0, presents: 0, allocs: 0 };
  const C0 = [COLOR0];
  // 今 three が結んだつもりの枠へ結び直す（null＝画面の枠は自前の枠）
  const rebind = () => {
    rawBind.call(gl, FB_READ, ND.read == null ? ND.fbo : ND.read);
    rawBind.call(gl, FB_DRAW, ND.draw == null ? ND.fbo : ND.draw);
  };
  // 自前の枠を画面の枠と同じ広さに（初め・広さが変わった時・口が戻った時）
  const alloc = () => {
    const w = Math.max(1, gl.drawingBufferWidth | 0), h = Math.max(1, gl.drawingBufferHeight | 0);
    const fresh = !ND.fbo;
    if (fresh) { ND.fbo = gl.createFramebuffer(); ND.color = gl.createRenderbuffer(); ND.depth = gl.createRenderbuffer(); }
    gl.bindRenderbuffer(gl.RENDERBUFFER, ND.color); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, ND.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    if (fresh) {
      rawBind.call(gl, FB, ND.fbo);
      gl.framebufferRenderbuffer(FB, COLOR0, gl.RENDERBUFFER, ND.color);
      gl.framebufferRenderbuffer(FB, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, ND.depth);
    }
    ND.w = w; ND.h = h; ND.allocs++;
    rebind();
  };
  gl.bindFramebuffer = function (target, fb) {
    if (target === FB) ND.read = ND.draw = fb; else if (target === FB_DRAW) ND.draw = fb; else if (target === FB_READ) ND.read = fb;
    return rawBind.call(this, target, fb == null && ND.fbo ? ND.fbo : fb);
  };
  // three は画面の枠へ初めて描く時に drawBuffers([BACK]) を一度呼ぶ。自前の枠では色の一枚目を指す
  if (typeof rawDB === 'function') gl.drawBuffers = function (bufs) {
    return rawDB.call(this, ND.fbo && ND.draw == null && bufs && bufs.length === 1 && bufs[0] === BACK ? C0 : bufs);
  };
  // 描き終わり：自前の枠の色を、本物の画面の枠へ写す（切り抜きは写しにも効くので、その間だけ切る）
  const present = () => {
    const sc = renderer.getScissorTest();
    if (sc) renderer.state.setScissorTest(false);
    rawBind.call(gl, FB_READ, ND.fbo); rawBind.call(gl, FB_DRAW, null);
    gl.blitFramebuffer(0, 0, ND.w, ND.h, 0, 0, ND.w, ND.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    rebind();
    if (sc) renderer.state.setScissorTest(true);
    ND.presents++;
  };
  const rr = renderer.render;
  renderer.render = function (scene, camera) {
    if (!ND.lost && ND.fbo && (gl.drawingBufferWidth !== ND.w || gl.drawingBufferHeight !== ND.h)) alloc();
    ND.inRender++;
    try { rr.call(this, scene, camera); } finally { ND.inRender--; }
    if (!ND.inRender && !ND.lost && ND.fbo && ND.draw == null && this.getRenderTarget() === null) present();
  };
  // 描かずに画面を消すだけの所（戦の変わり目の黒）も画面へ出す。描きの中の消し（three が毎コマ呼ぶ）は、描き終わりの写し一回に任せる
  const rc = renderer.clear;
  renderer.clear = function (color, depth, stencil) {
    rc.call(this, color, depth, stencil);
    if (!ND.inRender && color !== false && !ND.lost && ND.fbo && ND.draw == null && this.getRenderTarget() === null) present();
  };
  canvas.addEventListener('webglcontextlost', () => { ND.lost = true; }, false);
  // 口が戻った時：前の枠は無効。three の作り直し（先に付いた聞き手）の後で作り直す
  canvas.addEventListener('webglcontextrestored', () => { ND.lost = false; ND.fbo = ND.color = ND.depth = null; ND.w = ND.h = 0; ND.read = ND.draw = null; alloc(); }, false);
  alloc();
  try { window.__k1225nd = ND; } catch (e) { /* 数えの置き場だけ */ }
  return ND;
}
