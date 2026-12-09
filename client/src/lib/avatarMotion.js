// The numbers behind the avatar's idle movement. No three.js here, so it is easy to test.

export const FACES = ['happy', 'surprised', 'sad', 'relaxed']; // all at 0 = neutral
export const FACE_MS = 6000; // how long a face stays before going back to neutral
const BLINK_SECONDS = 0.16;

// A blink every 2 to 6 seconds.
export const nextBlink = (now, random = Math.random) => now + 2 + random() * 4;

// How closed the eyes are (0 to 1), `now` seconds into a blink that started at `start`.
export function blinkWeight(now, start) {
  const t = (now - start) / BLINK_SECONDS;
  return t <= 0 || t >= 1 ? 0 : 1 - Math.abs(t * 2 - 1);
}

// Small rotations (radians) added to the resting pose.
export const breathing = (t) => Math.sin(t * 1.6) * 0.02;
export const headSway = (t) => ({
  x: Math.sin(t * 0.7) * 0.02,
  y: Math.sin(t * 0.43) * 0.06,
  z: Math.sin(t * 0.31) * 0.02,
});

// Moves a value part of the way to its goal; the same speed at any frame rate.
export const ease = (value, goal, seconds, speed = 10) => value + (goal - value) * (1 - Math.exp(-speed * seconds));

// Where the eyes should aim, from the cursor's offset to the avatar. Returns -1..1 on each axis.
export function gaze(cursor, centre, view) {
  const clamp = (n) => Math.max(-1, Math.min(1, n));
  return {
    x: clamp((cursor.x - centre.x) / (view.width / 2)),
    y: clamp((centre.y - cursor.y) / (view.height / 2)), // screen y grows downwards
  };
}
