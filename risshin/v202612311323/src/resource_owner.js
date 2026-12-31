// 12/11 改修02（docs/specs/perf_audit_1211.md 6章）戦の持ち物の持ち主（ResourceOwner）。
// 戦（Battle）ごとに一つの持ち主を作り、その下に World・Army・Human・Audio・Corpse・Effect・Script・UI の子を置く。
// 戦の中で作る物（タイマー・聞き手・Worker・形・材質・後片付けの関数）を own() で預け、戦の dispose で子から逆順に返す。
// 生きている持ち主の数は OWNERS.live（戦の後に 0 へ戻るのが受入条件）。返し損ねは OWNERS.errors に数える。
export const OWNERS = { live: 0, made: 0, items: 0, errors: 0, last: null };
if (typeof window !== 'undefined') window.__owners = OWNERS;

export class ResourceOwner {
  constructor(name) {
    this.name = name;
    this.items = [];
    this.children = [];
    this.disposed = false;
    OWNERS.live++; OWNERS.made++;
  }
  // 預ける。disposer が無ければ resource.dispose() を呼ぶ。関数だけを預けると、それを片付けとして呼ぶ
  own(resource, disposer) {
    if (!resource) return resource;
    if (this.disposed) { try { disposer ? disposer(resource) : typeof resource === 'function' ? resource() : resource.dispose?.(); } catch (e) { OWNERS.errors++; } return resource; }
    this.items.push({ resource, disposer }); OWNERS.items++;
    return resource;
  }
  child(name) {
    const owner = new ResourceOwner(this.name + '/' + name);
    this.children.push(owner);
    return owner;
  }
  // 戦の中のタイマー（閉じた戦を掴んだまま残さない）
  timeout(fn, ms) { const id = setTimeout(() => { this._drop(id); fn(); }, ms); this.own(id, clearTimeout); return id; }
  interval(fn, ms) { const id = setInterval(fn, ms); this.own(id, clearInterval); return id; }
  listen(target, type, fn, opt) { target.addEventListener(type, fn, opt); this.own(fn, () => target.removeEventListener(type, fn, opt)); return fn; }
  _drop(resource) { const i = this.items.findIndex((e) => e.resource === resource); if (i >= 0) { this.items.splice(i, 1); OWNERS.items--; } }
  count() { let n = this.items.length; for (const c of this.children) n += c.count(); return n; }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    OWNERS.live--;
    for (let i = this.children.length - 1; i >= 0; i--) this.children[i].dispose();
    for (let i = this.items.length - 1; i >= 0; i--) {
      const { resource, disposer } = this.items[i];
      try { disposer ? disposer(resource) : typeof resource === 'function' ? resource() : resource.dispose?.(); }
      catch (error) { OWNERS.errors++; console.error('resource dispose failed', this.name, error); }
    }
    OWNERS.items -= this.items.length;
    this.children.length = 0;
    this.items.length = 0;
  }
}

// 戦の持ち主の形（6-3 の木）
export function battleOwner() {
  const o = new ResourceOwner('battle');
  for (const k of ['world', 'army', 'human', 'audio', 'corpse', 'effect', 'script', 'ui']) o[k] = o.child(k);
  return o;
}
