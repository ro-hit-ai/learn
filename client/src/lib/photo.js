import { useEffect, useState } from 'react';

// Your own picture, client/public/avatar.jpg. It is git-ignored: it stays on your machine.
export const PHOTO_URL = '/avatar.jpg';

// True once the picture has loaded, false if there is none. Checked once per page load.
let known = null;
export function usePhoto() {
  const [ok, setOk] = useState(known);
  useEffect(() => {
    if (known !== null) return undefined;
    let live = true;
    const img = new Image();
    img.onload = () => { known = true; if (live) setOk(true); };
    img.onerror = () => { known = false; if (live) setOk(false); };
    img.src = PHOTO_URL;
    return () => { live = false; };
  }, []);
  return ok === true;
}
