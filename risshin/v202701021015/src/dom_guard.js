// 12/05 owner-2（④ 箕作の iPhone：画面の拍が59ms ごと・JS 40ms の外で約19ms 塞がる。一コマに画面の字の書き換え29〜66回）：
//   前と同じ値を書いても WebKit は属性の書き換えとして数え、札の並びの計算をやり直す。同じ値なら書かない（全戦の共通の部品）。
//   hidden・className・textContent・setAttribute・classList.toggle の五つ。値が違う時は今まで通り書く（見た目は変わらない）。
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.__domGuard) {
  HTMLElement.prototype.__domGuard = true;
  const guardProp = (proto, name) => {
    const d = Object.getOwnPropertyDescriptor(proto, name);
    if (!d || !d.set || !d.get) return;
    Object.defineProperty(proto, name, { ...d, set(v) { if (d.get.call(this) === v) return; d.set.call(this, v); } });
  };
  guardProp(HTMLElement.prototype, 'hidden');
  guardProp(Element.prototype, 'className');
  guardProp(HTMLButtonElement.prototype, 'disabled');
  // textContent は字の時だけ比べる（子を持つ札へ同じ字を書くと子が消える事は無いが、比べの手間を小さく）
  const tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  if (tc && tc.set) Object.defineProperty(Node.prototype, 'textContent', { ...tc, set(v) { if (typeof v === 'string' && this.nodeType === 1 && this.childNodes.length <= 1 && tc.get.call(this) === v) return; tc.set.call(this, v); } });
  const sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) { if (this.getAttribute(n) === String(v)) return; sa.call(this, n, v); };
  const TL = globalThis.DOMTokenList.prototype, tg = TL.toggle, ad = TL.add, rm = TL.remove;
  TL.add = function (...t) { if (t.every((x) => this.contains(x))) return; ad.apply(this, t); };
  TL.remove = function (...t) { if (!t.some((x) => this.contains(x))) return; rm.apply(this, t); };
  TL.toggle = function (t, f) { if (f !== undefined && this.contains(t) === !!f) return !!f; return tg.call(this, t, f); };
}
