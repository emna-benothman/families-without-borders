// The mother: everything measured from her reference sheet (references/9062258c-...png, 1536x1024).
// Sheet pixel coordinates are used as-is so every number can be checked against the image.
export const SHEET = '../../references/9062258c-d970-45b7-800e-eb247002ac73.png';

export const mother = {
  name: 'mother',
  height: 1.415,                 // scene metres, top of hair to soles (same as the figure it replaces)
  skullHeight: 1.392,            // soles to top of skull: the updo adds ~2.3 cm (sheet: skull top ~y 64)
  // full-body views: floor line, body midline and scale (582 px from hair top y=55 to soles y=637)
  full: { floor: 637, top: 55, front: { mid: 901, box: [770, 30, 1030, 650] }, side: { mid: 1060, box: [1010, 30, 1160, 650] }, back: { mid: 1262, box: [1150, 30, 1362, 650] } },
  macro: { age: 0.22, weight: -0.35 },   // 0 = 25 y, 1 = 90 y; negative weight = slimmer
  armDown: 31,                   // degrees to lower MakeHuman's 40 deg A-pose to the sheet's ~19 deg
  legsIn: 3.5,                   // degrees to bring the feet closer
  forearmBack: 22,               // straighten MakeHuman's forward-bent forearms
  // Face landmarks in sheet pixels. Front pairs are [her left (image right), her right (image left)].
  face: {
    frontMid: 931,
    front: {
      eyeInner: [[946, 808], [916, 808]], eyeOuter: [[979, 804], [884, 804]],
      lidTop: [[962, 799.5], [900, 799.5]], lidBot: [[962, 811.3], [900, 811.3]], pupil: [[961, 806], [903, 806]],
      mouthCorner: [[954, 873], [908, 873]], ala: [[948, 846], [914, 846]],
      glabella: [931, 789], nasion: [931, 806], noseTip: [931, 842], subnasale: [931, 850],
      ulTop: [931, 863], stomion: [931, 873], llBottom: [931, 884], pogonion: [931, 903], menton: [931, 912],
    },
    contour: [[872, 55.5], [880, 53.5], [890, 48.5], [900, 40], [907, 29], [910, 21.5]],          // [y, half width from the midline]
    side: {     // profile portrait: [x, y]
      glabella: [1299, 790], nasion: [1293, 810], noseTip: [1306, 837], subnasale: [1293, 850],
      ulTop: [1296, 860], stomion: [1290, 866], llFront: [1294, 871], pogonion: [1288, 892], menton: [1273, 906],
      eyeOuter: [1254, 806], lidTop: [1269, 799], tragus: [1190, 830], earLobe: [1181, 852],
    },
    sideBox: [1150, 740, 1320, 960],
    frontBox: [835, 735, 1030, 948],                     // projection sources for the skin texture
    faceEllipse: [931, 842, 54, 74],                     // inside: always use the photo (brows, lashes, lips)
    sideKeep: [[1236, 770, 1320, 948], [1156, 798, 1197, 846], [1197, 852, 1320, 948]],   // face front, ear, jaw/neck
    skinSample: [888, 826, 902, 840],                    // her right cheek: base skin tone
    sideSkinSample: [1240, 826, 1262, 846],              // same cheek in the profile (colour-matches the two photos)
    eyeCrop: [868, 788, 994, 824],
    denseProfile: [[812, 833], [876, 900]],             // nose bridge, chin: follow the traced face line
  },
  hair: {
    color: [0.16, 0.115, 0.09], seed: 7,
    bunCentre: [1084, 788], bunRadius: 0.05, bunCarve: [1090, 815], bunRadii: [0.062, 0.075, 0.062],           // profile pixels: the low, loose bun level with the ears
    thickTop: 0.031, thickSide: 0.021, napeAbove: -0.012, minFrontY: -1,
    cards: 0, bunLoops: 22, maxThick: 0.075, hullScale: 0.95, thickMin: 0.004, shellSmooth: 6, edgeTaper: 2.5, edgeFade: 0.7, maskOpen: 5, sideHairLum: 0.33,
    back: { ppm: 582 / 1.415, mid: 1262, floor: 637, box: [1215, 40, 1310, 125] },   // full back view: the back of her head
    frontBox: [835, 680, 1030, 900], sideBox: [1060, 670, 1310, 900],   // where the photos show her hair
    tendrils: [                                          // sheet px [front x, front y, profile x]; mirrored to both sides
      { from: [879, 788, 1222], to: [873, 886, 1214], turns: 2.6, curl: 0.0045, width: 0.008, mirror: true },
      { from: [869, 812, 1204], to: [866, 902, 1198], turns: 3.2, curl: 0.005, width: 0.007, mirror: true },
      { from: [880, 850, 1166], to: [884, 905, 1170], turns: 2.4, curl: 0.004, width: 0.006, mirror: true },
    ],
  },
  // portraits (front: midline x 931; profile: facing image right, i.e. her right side, camera at -x)
  portrait: {
    front: { box: [820, 670, 1040, 990] },
    side: { box: [1090, 670, 1330, 990] },
  },
};
