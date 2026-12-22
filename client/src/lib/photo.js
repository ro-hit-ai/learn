import { useEffect, useState } from 'react';

// Your own pictures, in client/public. All are git-ignored: they stay on your machine.
// Each has a file saying where the eyes and mouth are (see photoFace.js). The first one found is used.
export const PICTURES = [
  // portrait: a half-body picture, taller in the dock. badge: the small round sidebar picture to use instead,
  // badgeZoom: how close to crop it.
  { src: '/avatar-halfbody.png', faceUrl: '/avatar-halfbody.json', portrait: true, badge: '/avatar-toon.png', badgeZoom: 1.25 },
  { src: '/avatar-toon.png', faceUrl: '/avatar-toon.json', badgeZoom: 1.25 },
  { src: '/avatar-cartoon.png', faceUrl: '/avatar-cartoon.json' },
  { src: '/avatar.jpg', faceUrl: '/avatar.json' },
];

const loads = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(true);
  img.onerror = () => resolve(false);
  img.src = src;
});

export async function findPicture(pictures = PICTURES, check = loads) {
  for (const picture of pictures) {
    if (await check(picture.src)) return picture;
  }
  return null;
}

// The picture to show, or null while looking and when there is none. Looked up once per page load.
let search = null;
let found = null;
export function usePhoto() {
  const [picture, setPicture] = useState(found);
  useEffect(() => {
    let live = true;
    search ??= findPicture().then((p) => { found = p; return p; });
    search.then((p) => live && setPicture(p));
    return () => { live = false; };
  }, []);
  return picture;
}
