// Where things are in your photo, for the talking photo avatar. No three.js here, so it is easy to test.
// The numbers live in client/public/avatar.json (git-ignored, next to avatar.jpg), in pixels of the photo.
// Without that file the face is assumed to be in the middle of the picture.

export const DEFAULT_FACE = {
  size: [600, 800], // the photo's width and height in pixels
  crop: [0, 0, 600, 800], // the part shown: x, y, width, height
  leftEye: [250, 340], // the eye on the left of the picture
  rightEye: [350, 340],
  eye: [26, 14], // half the width and height of an eye
  mouth: [300, 520], // the middle of the lips
  mouthHalfWidth: 40,
  chin: 90, // pixels from the mouth down to the chin
  faceCentre: [300, 400],
  faceRadius: 170,
};

const pair = (v, fallback) =>
  Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v : fallback;
const num = (v, fallback) => (Number.isFinite(v) && v > 0 ? v : fallback);

// A drawn avatar can bring its own frames: one extra picture holding the eyes half and fully closed and
// four mouth shapes. rect = where that part sits in the main picture; the rest = where each frame is in
// the extra one. Null (use the photo effects instead) unless every number is there.
const MOUTHS = ['aa', 'oh', 'ou', 'ee'];
function readParts(p) {
  const numbers = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
  const good = typeof p?.src === 'string' && numbers(p.size, 2)
    && numbers(p.eyes?.rect, 4) && numbers(p.eyes.half, 2) && numbers(p.eyes.closed, 2)
    && numbers(p.mouth?.rect, 4) && MOUTHS.every((m) => numbers(p.mouth[m], 2));
  return good ? p : null;
}

// A half-body drawing also says where the head, neck and waist are, for its idle movement and its crops.
function readFigure(f) {
  const numbers = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
  return numbers(f?.head, 4) && numbers(f.neck, 2) && Number.isFinite(f.waist) ? f : null;
}

// A face file can give places as fractions of the picture (0 to 1), so they fit at any size.
// Everything after this works in pixels. Frame places inside the parts picture are always pixels.
function toPixels(f) {
  if (f?.units !== 'fraction' || !Array.isArray(f.size)) return f;
  const scale = (v) => (Array.isArray(v) ? v.map((n, i) => n * f.size[i % 2]) : v);
  const part = (p) => p && { ...p, rect: scale(p.rect) };
  const { figure, parts } = f;
  return {
    ...f,
    ...Object.fromEntries(['crop', 'leftEye', 'rightEye', 'mouth'].map((k) => [k, scale(f[k])])),
    figure: figure && { head: scale(figure.head), neck: scale(figure.neck), waist: figure.waist * f.size[1] },
    parts: parts && { ...parts, eyes: part(parts.eyes), mouth: part(parts.mouth) },
  };
}

// Which part of a half-body picture fills a box, as [x, y, width, height] in picture pixels.
// The crop always has the box's shape, so nothing is stretched. Tall boxes show the whole figure;
// short ones move in on the head and shoulders.
export function figureView([boxW, boxH], [w, h], { head }) {
  const shape = boxH / boxW;
  const tall = Math.min(1, Math.max(0, (shape - 1.4) / 0.45));
  const [hx, hy, hw, hh] = head;
  const bust = Math.max(hw * 1.8, (hh * 1.2) / shape); // wide enough for the shoulders, high enough for the chin
  const width = Math.min(bust + (w - bust) * tall, shape > h / w ? h / shape : Infinity);
  const height = width * shape;
  const middle = hx + hw / 2 + (w / 2 - hx - hw / 2) * tall;
  const top = Math.min((hy - hh * 0.06) * (1 - tall), Math.max(0, h - height));
  return [middle - width / 2, Math.max(0, top), width, height];
}

// Fills anything missing or wrong in avatar.json from the defaults.
export function readFace(json) {
  const f = json && typeof json === 'object' ? toPixels(json) : {};
  const d = DEFAULT_FACE;
  const size = pair(f.size, d.size);
  const crop = Array.isArray(f.crop) && f.crop.length === 4 && f.crop.every(Number.isFinite) ? f.crop : [0, 0, ...size];
  return {
    size,
    crop,
    leftEye: pair(f.leftEye, d.leftEye),
    rightEye: pair(f.rightEye, d.rightEye),
    eye: pair(f.eye, d.eye),
    mouth: pair(f.mouth, d.mouth),
    mouthHalfWidth: num(f.mouthHalfWidth, d.mouthHalfWidth),
    chin: num(f.chin, d.chin),
    faceCentre: pair(f.faceCentre, d.faceCentre),
    faceRadius: num(f.faceRadius, d.faceRadius),
    parts: readParts(f.parts),
    figure: readFigure(f.figure),
  };
}

// How far the head is tilted (radians), from the line between the eyes. Picture y grows downwards.
export const tilt = (face) =>
  Math.atan2(face.leftEye[1] - face.rightEye[1], face.rightEye[0] - face.leftEye[0]);

// How open the mouth is (0 to 1) from the lip-sync shapes: "aa" opens widest, "ee" least.
const OPEN_BY = { aa: 1, oh: 0.85, ou: 0.6, ih: 0.5, ee: 0.4 };
export function mouthOpen(weights) {
  return Math.min(1, Math.max(0, ...Object.entries(weights).map(([k, w]) => (OPEN_BY[k] ?? 0) * w)));
}

// Which drawn mouth to show for the lip-sync shapes. A wide mouth passes through a smaller one
// on its way open and shut, like the in-between drawings of an animation.
export function mouthFrame(weights) {
  const [shape, weight] = Object.entries(weights).reduce((a, b) => (b[1] > a[1] ? b : a), ['rest', 0]);
  if (weight < 0.15) return 'rest';
  if (shape === 'aa') return weight < 0.4 ? 'ee' : 'aa';
  if (shape === 'oh') return weight < 0.4 ? 'ou' : 'oh';
  return shape === 'ou' ? 'ou' : 'ee';
}

// Which drawn eyes to show, from how closed they are (0 to 1).
export const eyeFrame = (blink) => (blink > 0.6 ? 'closed' : blink > 0.15 ? 'half' : 'open');
