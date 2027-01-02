// T2（1/2 JP106 上位2「兵の手と指」・docs/specs/t2_te_0102.md）：兵の握り。既定は切（?t2te=1 で入れる）
// TE_Q：Blender の中で MakeHuman の手（CC0）に半径 1.45cm の柄を握らせて解いた、指の骨ごとの回し（骨の立ち姿の枠の中・x y z w。tools/t2te_nigiri.py）。
//   前の拳（k705_bushou.js curlInv）は右手の曲げの向きが逆で、右の指が手の甲の側へ反っていた（中指の先が甲の側へ 6.5cm）。柄も掌の肉の中（骨の線の上）を通っていた
// TE_P：柄の芯が通る掌の点（形の立ち姿の座標・右手。左は x を返す）。掌の面から半径の分だけ外
export const T2TE = typeof location !== 'undefined' && /[?&]t2te=1(&|$)/.test(location.search);
export const TE_P = [0.887, 1.5195, -0.03];
export const TE_Q = {
  RightHandIndex1: [0.0, -0.0, 0.3289, 0.9444],
  RightHandIndex2: [0.0, 0.0, 0.4067, 0.9135],
  RightHandIndex3: [-0.0, 0.0, 0.5577, 0.83],
  RightHandMiddle1: [0.0, -0.0, 0.4392, 0.8984],
  RightHandMiddle2: [0.0, 0.0, 0.5008, 0.8656],
  RightHandMiddle3: [-0.0, -0.0, 0.5188, 0.8549],
  RightHandRing1: [0.0, 0.0, 0.4764, 0.8792],
  RightHandRing2: [-0.0, -0.0, 0.3469, 0.9379],
  RightHandRing3: [0.0, -0.0, 0.5878, 0.809],
  RightHandPinky1: [0.0, -0.0, 0.4083, 0.9128],
  RightHandPinky2: [0.0, 0.0, 0.236, 0.9718],
  RightHandThumb1: [-0.0267, -0.0365, 0.0393, 0.9982],
  RightHandThumb2: [-0.1091, -0.0904, 0.1495, 0.9786],
  RightHandThumb3: [-0.0666, -0.0603, -0.0638, 0.9939],
  LeftHandIndex1: [-0.0, -0.0, 0.3289, 0.9444],
  LeftHandIndex2: [-0.0, -0.0, 0.4067, 0.9135],
  LeftHandIndex3: [-0.0, -0.0, 0.5577, 0.83],
  LeftHandMiddle1: [-0.0, -0.0, 0.4392, 0.8984],
  LeftHandMiddle2: [-0.0, -0.0, 0.5008, 0.8656],
  LeftHandMiddle3: [-0.0, 0.0, 0.5188, 0.8549],
  LeftHandRing1: [-0.0, -0.0, 0.4764, 0.8792],
  LeftHandRing2: [-0.0, 0.0, 0.3469, 0.9379],
  LeftHandRing3: [-0.0, 0.0, 0.5878, 0.809],
  LeftHandPinky1: [-0.0, -0.0, 0.4083, 0.9128],
  LeftHandPinky2: [-0.0, 0.0, 0.236, 0.9718],
  LeftHandThumb1: [0.0267, 0.0365, 0.0393, 0.9982],
  LeftHandThumb2: [0.1091, 0.0904, 0.1495, 0.9786],
};
