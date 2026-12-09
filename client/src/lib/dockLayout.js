// Where the assistant dock sits and how big its panel is. Remembered in this browser.
// Position is the distance from the bottom-right corner, so it survives a window resize.
// Version 3: the avatar view became head and shoulders, so sizes saved for the old one are ignored.
const KEY = 'mern-sprint:assistant-layout-3';
export const GAP = 8;
export const HOME = { right: 12, bottom: 12 };
export const SIZE = { width: 224, height: 190 }; // panel width and avatar view height
const LIMITS = { width: [208, 320], height: [140, 340] };

const between = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

export const clampSize = ({ width, height }) => ({
  width: between(width, ...LIMITS.width),
  height: between(height, ...LIMITS.height),
});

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
    return { position, size: clampSize({ ...SIZE, ...saved.size }) };
  } catch {
    return { position: null, size: SIZE };
  }
}

export function storeLayout({ position, size }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...position, size }));
  } catch {
    // storage blocked: the layout lasts until the page reloads
  }
}
