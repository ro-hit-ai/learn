import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useCurriculum } from './CurriculumContext.jsx';
import { loadTrack, saveTrack, scrollToTrack, trackOfPath, tracksEnabled } from '../lib/track.js';

// The track you are studying (AI, Web or Senior Web). The dashboard, roadmap and assistant follow it.
// With tracks off (see tracksEnabled) it is always AI and nothing here changes it.
const TrackContext = createContext(null);

const lessonSlugOf = (pathname) => {
  const match = pathname.match(/^\/lessons\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

// The lesson slugs in a track's day plan, or null while they load.
function usePlanSlugs(track) {
  const [state, setState] = useState({ track: null, slugs: null });
  useEffect(() => {
    if (!track) return undefined;
    let live = true;
    endpoints.plan(track)
      .then((plan) => new Set(plan.days.flatMap((d) => d.lessons.map((l) => l.slug))))
      .catch(() => new Set())
      .then((slugs) => live && setState({ track, slugs }));
    return () => { live = false; };
  }, [track]);
  return state.track === track ? state.slugs : null;
}

export function TrackProvider({ children }) {
  const { modules } = useCurriculum();
  const { pathname } = useLocation();
  const enabled = tracksEnabled();
  const [track, setTrack] = useState(loadTrack);
  const current = useRef(track);
  current.current = track;
  const here = enabled && modules ? trackOfPath(modules, pathname) : null;
  const planned = usePlanSlugs(enabled ? track : null);
  const decided = useRef(null);

  // Opening a module or lesson from another track switches to that track, once per page, except for a
  // lesson your own track's plan reuses (the AI plan's Terminal and Git lessons): that keeps your track.
  useEffect(() => {
    if (!here || decided.current === pathname) return;
    const slug = lessonSlugOf(pathname);
    if (slug && here !== current.current) {
      if (!planned) return; // decide once the plan has loaded
      if (planned.has(slug)) {
        decided.current = pathname;
        return;
      }
    }
    decided.current = pathname;
    setTrack(here);
  }, [here, pathname, planned]);
  useEffect(() => saveTrack(track), [track]);

  const chooseTrack = (next) => {
    if (!enabled) return;
    setTrack(next);
    scrollToTrack(next);
  };
  return <TrackContext.Provider value={{ track, chooseTrack }}>{children}</TrackContext.Provider>;
}

// Outside the provider (in some tests), the saved track is used and can't be changed.
export function useTrack() {
  return useContext(TrackContext) ?? { track: loadTrack(), chooseTrack: () => {} };
}
