// A small illustration for every card, drawn here so there are no image files to load.
import * as THREE from 'three';

const W = 512, H = 660;

function draw(c, title) {
  const fill = (color) => { c.fillStyle = color; };
  const box = (x, y, w, h, color, r = 0) => { fill(color); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dot = (x, y, r, color) => { fill(color); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const poly = (color, ...p) => { fill(color); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const line = (color, width, fn) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); fn(); c.stroke(); };
  const sky = (top, bottom) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); box(0, 0, W, H, g); };
  const person = (x, y, s, color) => { dot(x, y - 74 * s, 30 * s, color); box(x - 40 * s, y - 40 * s, 80 * s, 110 * s, color, 34 * s); };
  const heart = (x, y, s, color) => {
    fill(color); c.beginPath(); c.moveTo(x, y + 30 * s);
    c.bezierCurveTo(x - 60 * s, y - 10 * s, x - 30 * s, y - 55 * s, x, y - 22 * s);
    c.bezierCurveTo(x + 30 * s, y - 55 * s, x + 60 * s, y - 10 * s, x, y + 30 * s); c.fill();
  };
  const cake = (x, y) => {
    box(x - 62, y - 40, 124, 56, '#f6e3c8', 10); box(x - 62, y - 40, 124, 16, '#d9586a', 8);
    for (const dx of [-34, 0, 34]) { box(x + dx - 4, y - 72, 8, 32, '#2b74ba'); dot(x + dx, y - 82, 9, '#ffce4a'); }
  };

  switch (title) {
    case 'Living far from home': {                       // a plane crossing the sea, from a white house to Paris
      sky('#f6b26b', '#f9e0b0'); dot(380, 130, 55, '#fff1c2');
      box(0, 440, W, 220, '#2b74ba');
      for (let y = 480; y < 660; y += 44) line('#ffffff55', 5, () => { for (let x = 0; x < W; x += 80) { c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - 14, x + 40, y); } });
      box(30, 350, 130, 100, '#fbf6ec'); dot(95, 350, 46, '#fbf6ec'); box(78, 392, 36, 58, '#1f5f99', 18);
      line('#4a2a35', 9, () => { c.moveTo(360, 450); c.quadraticCurveTo(415, 380, 420, 250); c.quadraticCurveTo(425, 380, 480, 450); c.moveTo(385, 395); c.lineTo(455, 395); c.moveTo(402, 340); c.lineTo(438, 340); });
      c.setLineDash([4, 18]); line('#4a2a35', 6, () => { c.moveTo(100, 290); c.quadraticCurveTo(230, 110, 400, 210); }); c.setLineDash([]);
      c.save(); c.translate(244, 172); c.rotate(-0.08);
      box(-52, -11, 104, 22, '#fff', 11); poly('#fff', [-8, -2], [-36, -52], [-14, -52], [24, -2]); poly('#e8e0d4', [-8, 2], [-36, 50], [-14, 50], [24, 2]); poly('#fff', [-50, -4], [-68, -30], [-54, -30], [-34, -4]);
      c.restore();
      break;
    }
    case 'A personal story': {                           // a video call on a phone
      sky('#4a2a45', '#8a3f45'); box(120, 70, 272, 520, '#17141c', 44); box(136, 108, 240, 440, '#bfe3f2', 14);
      person(256, 390, 1.35, '#3a2b3c'); dot(256, 290, 34, '#e7b893');
      box(290, 120, 74, 92, '#f2c27a', 10); person(327, 193, 0.45, '#7a2e3a');
      dot(256, 500, 30, '#d63a3a'); box(238, 494, 36, 12, '#fff', 6);
      heart(410, 120, 0.9, '#ff7d8c'); heart(96, 470, 0.7, '#ff7d8c');
      break;
    }
    case 'Together again': {                             // the family round one table
      sky('#f0c35a', '#f7dfae'); heart(256, 130, 1.3, '#a94f2d');
      person(110, 420, 1.1, '#7a2e3a'); person(402, 420, 1.1, '#2b74ba'); person(256, 360, 1.15, '#4aa8d8');
      c.globalAlpha = 0.45; line('#dff6ff', 6, () => { for (let y = 240; y < 420; y += 18) { c.moveTo(206, y); c.lineTo(306, y); } }); c.globalAlpha = 1;
      box(60, 440, 392, 44, '#8c5a34', 20); box(236, 484, 40, 120, '#5a3a24'); cake(256, 440);
      break;
    }
    case 'How it works': {                               // the device and the light it throws
      sky('#08192e', '#123a5c');
      poly('#6fdcff33', [160, 470], [352, 470], [440, 110], [72, 110]);
      c.globalAlpha = 0.85; person(256, 370, 1.6, '#7fe3ff'); c.globalAlpha = 1;
      line('#08192e88', 5, () => { for (let y = 190; y < 480; y += 16) { c.moveTo(150, y); c.lineTo(362, y); } });
      box(130, 480, 252, 66, '#d9c38a', 32); box(152, 466, 208, 36, '#20242c', 18); box(150, 514, 212, 10, '#6fdcff', 5);
      for (const r of [40, 70, 100]) line('#8fe6ff', 6, () => c.arc(400, 210, r, -0.6, 0.6));
      break;
    }
    case "Grandma's table": {                            // the pot on the fire
      sky('#c96f3f', '#f3c98a'); box(0, 480, W, 180, '#8c5a34');
      box(136, 330, 240, 160, '#a8432c', 60); box(120, 320, 272, 34, '#c2573a', 16); dot(256, 300, 24, '#8a3524');
      for (const x of [200, 256, 312]) line('#ffffffaa', 9, () => { c.moveTo(x, 270); c.bezierCurveTo(x - 34, 220, x + 34, 190, x, 130); });
      heart(110, 150, 0.9, '#fff1e0'); heart(410, 190, 0.7, '#fff1e0');
      break;
    }
    case 'Benefits': {                                   // two homes joined, and a birthday shared
      sky('#2f8f6b', '#bfe6c9');
      for (const [x, roof] of [[110, '#a94f2d'], [402, '#2b5f99']]) { box(x - 70, 250, 140, 120, '#fbf6ec'); poly(roof, [x - 88, 258], [x, 170], [x + 88, 258]); box(x - 22, 300, 44, 70, roof, 20); }
      line('#fff6e6', 10, () => { c.moveTo(130, 160); c.quadraticCurveTo(256, 30, 382, 160); }); heart(256, 100, 1.2, '#ff6f7f');
      box(170, 500, 172, 26, '#8c5a34', 10); cake(256, 490);
      break;
    }
    case 'Risks': {                                      // a warning
      sky('#5a1f2a', '#a9452f');
      poly('#f0c35a', [256, 90], [470, 450], [42, 450]); box(236, 210, 40, 140, '#4a1a22', 20); dot(256, 398, 24, '#4a1a22');
      line('#fbf6ec', 10, () => { for (const r of [26, 58, 90]) { c.moveTo(256 - r * 0.8, 590 - r * 0.6); c.arc(256, 590, r, Math.PI * 1.21, Math.PI * 1.79); } }); dot(256, 590, 12, '#fbf6ec');
      line('#d63a3a', 14, () => { c.moveTo(196, 500); c.lineTo(316, 610); });
      break;
    }
    case 'Our answers': {                                // a shield and a lock
      sky('#12385c', '#3f8fc0');
      poly('#fbf6ec', [256, 90], [440, 160], [416, 400], [256, 560], [96, 400], [72, 160]);
      poly('#2f8f6b', [256, 128], [404, 184], [384, 386], [256, 512], [128, 386], [108, 184]);
      line('#fbf6ec', 26, () => c.arc(256, 280, 54, Math.PI, 0)); line('#fbf6ec', 26, () => { c.moveTo(202, 280); c.lineTo(202, 320); c.moveTo(310, 280); c.lineTo(310, 320); });
      box(176, 310, 160, 122, '#f0c35a', 22); dot(256, 360, 20, '#5a3a24'); box(247, 366, 18, 40, '#5a3a24', 8);
      break;
    }
    default: {                                           // the quiz
      sky('#6b2a4a', '#e0884a');
      for (const [x, y, color] of [[90, 120, '#e0425a'], [420, 150, '#2f6fdb'], [100, 540, '#d99a12'], [418, 520, '#23925a'], [256, 80, '#fff1c2']]) dot(x, y, 26, color);
      fill('#fff6e6'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 380px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('?', 256, 340);
    }
  }
}

export function pictureTexture(title) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  draw(canvas.getContext('2d'), title);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
