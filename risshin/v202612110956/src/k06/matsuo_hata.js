// 12/10 JPjoy（renraku 12/09 夜 kaito 関ヶ原「遠くの山が物語る：松尾山の旗が動くのが寝返りの合図」）：
//   松尾山の頂に小早川の幟を六本。朝は巻いて伏せてあり（寝返りの前は黙っている）、寝返り（F.flipT）で一斉に立ち、
//   大きく振られて北の大谷の方へ傾く。字の説明は出さず、見上げた時の旗の動きだけで知らせる。?k1210matsu_hata=0 で前
import * as THREE from 'three';
import { flagTexture } from '../textures.js';

const OFF = /[?&]k1210matsu_hata=0\b/.test(globalThis.location?.search || '');
let S = null;

export function setup(rt, at) {
  S = null;
  if (OFF || !rt?.scene || !rt.world) return;
  const pole = new THREE.CylinderGeometry(0.06, 0.08, 7, 5); pole.translate(0, 3.5, 0);
  const cloth = new THREE.PlaneGeometry(1.1, 4.2); cloth.translate(0.6, 4.6, 0);
  const mp = new THREE.MeshLambertMaterial({ color: 0x3a2c1e });
  let tex = null; try { tex = flagTexture('kobayakawa', true); } catch (e) { tex = null; }
  const mc = new THREE.MeshLambertMaterial({ color: tex ? 0xffffff : 0xd8d2c2, map: tex, side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, r = 5 + (i % 2) * 3;
    const x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(pole, mp)); g.add(new THREE.Mesh(cloth, mc));
    g.position.set(x, rt.world.heightAt(x, z), z);
    g.rotation.order = 'YXZ'; g.rotation.y = -Math.PI / 2 + (i - 2.5) * 0.08;
    g.rotation.x = 1.35;   // 伏せた幟
    rt.scene.add(g); list.push({ g, ph: i * 0.9 });
  }
  S = { list, t0: -1 };
}

export function tick(rt, F, dt) {
  if (!S) return;
  if (S.t0 < 0) { if (!F?.flipT) return; S.t0 = rt.t; }
  const e = rt.t - S.t0;
  for (const o of S.list) {
    const up = Math.min(1, Math.max(0, (e - o.ph * 0.3) / 2.5));   // 二秒半で立ち上がる
    const wave = e < 20 ? Math.sin(e * 3.2 + o.ph) * 0.38 : Math.sin(e * 1.1 + o.ph) * 0.06;   // 二十秒は大きく振る（合図）
    o.g.rotation.x = 1.35 * (1 - up) + wave * up;
    o.g.rotation.z = e < 20 ? 0 : Math.min(0.25, (e - 20) * 0.02);   // そのあと北の大谷の方へ傾ける
  }
}
