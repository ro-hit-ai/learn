import { describe, expect, it } from 'vitest';
import { findPicture } from './photo.js';

const having = (...files) => async (src) => files.includes(src);

describe('findPicture', () => {
  it('prefers the half-body drawing, with a face picture for the sidebar', async () => {
    expect(await findPicture(undefined, having('/avatar-halfbody.png', '/avatar-toon.png')))
      .toMatchObject({ src: '/avatar-halfbody.png', faceUrl: '/avatar-halfbody.json', portrait: true, badge: '/avatar-toon.png' });
  });

  it('falls back to the head-only drawing, with its own face points', async () => {
    expect(await findPicture(undefined, having('/avatar-toon.png', '/avatar-cartoon.png', '/avatar.jpg')))
      .toMatchObject({ src: '/avatar-toon.png', faceUrl: '/avatar-toon.json' });
  });

  it('falls back to the older cartoon', async () => {
    expect((await findPicture(undefined, having('/avatar-cartoon.png', '/avatar.jpg'))).src).toBe('/avatar-cartoon.png');
  });

  it('falls back to the photo, then to nothing', async () => {
    expect((await findPicture(undefined, having('/avatar.jpg'))).src).toBe('/avatar.jpg');
    expect(await findPicture(undefined, having())).toBeNull();
  });
});
