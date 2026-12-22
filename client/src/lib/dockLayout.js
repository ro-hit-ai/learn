// Where the assistant dock sits and how big its panel is. Remembered in this browser.
// Position is the distance from the bottom-right corner, so it survives a window resize.
// Version 3: the avatar view became head and shoulders, so sizes saved for the old one are ignored.
const KEY = 'mern-sprint:assistant-layout-3';
export const GAP = 8;
export const HOME = { right: 12, bottom: 12 };
export const SIZE = { width: 224, height: 190 }; // panel width and avatar view height
// A half-body picture needs a tall view. Its size is remembered separately, so switching pictures keeps both.
export const TALL = { width: 224, height: 404 };
const LIMITS = { width: [208, 320], height: [140, 340], tallHeight: [140, 620] };
const PANEL = 425; // what the header, suggestion, buttons and the Assistant button need

const between = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

export const clampSize = ({ width, height }, tall = false) => ({
  width: between(width, ...LIMITS.width),
  height: between(height, ...(tall ? LIMITS.tallHeight : LIMITS.height)),
});

// Fits the tall picture on the screen. When it can't stand above the buttons (most laptops), it goes
// beside them instead, so the whole figure still shows. Only a narrow, short screen makes it smaller.
export const SIDE = 216; // the buttons' column, with its gap
const FRAME = 120; // the header, padding and Assistant button
export function tallFit({ width, height }, room, viewWidth) {
  if (!room || height <= room - PANEL) return { height, beside: false };
  const beside = viewWidth >= width + SIDE + 2 * GAP;
  return { beside, height: Math.min(height, Math.max(LIMITS.tallHeight[0], room - (beside ? FRAME : PANEL))) };
}

// Keeps the dock on the screen and above the page's footer bar.
// floor = how far from the bottom of the screen the dock must stay.
export function clampPosition({ right, bottom }, box, view, floor = GAP) {
  return {
    right: between(right, GAP, view.width - box.width - GAP),
    bottom: between(bottom, floor, view.height - box.height - GAP),
  };
}

// The footer bar is any element marked data-assistant-avoid.
export function footerFloor(viewHeight, rect) {
  if (!rect || !rect.height || rect.top >= viewHeight || rect.bottom <= 0) return GAP;
  return viewHeight - rect.top + GAP;
}

export function loadLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const position = Number.isFinite(saved.right) && Number.isFinite(saved.bottom)
      ? { right: saved.right, bottom: saved.bottom }
      : null;
    return { position, size: clampSize({ ...SIZE, ...saved.size }), tall: clampSize({ ...TALL, ...saved.tall }, true) };
  } catch {
    return { position: null, size: SIZE, tall: TALL };
  }
}

export function storeLayout({ position, size, tall = TALL }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...position, size, ...((tall.width !== TALL.width || tall.height !== TALL.height) && { tall }) }));
  } catch {
    // storage blocked: the layout lasts until the page reloads
  }
}
