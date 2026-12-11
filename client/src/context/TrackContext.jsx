import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCurriculum } from './CurriculumContext.jsx';
import { loadTrack, saveTrack, scrollToTrack, trackOfPath } from '../lib/track.js';

// The track you are studying (AI, Web or Senior Web). The dashboard, roadmap and assistant follow it.
const TrackContext = createContext(null);

export function TrackProvider({ children }) {
  const { modules } = useCurriculum();
  const { pathname } = useLocation();
  const [track, setTrack] = useState(loadTrack);
  const here = modules ? trackOfPath(modules, pathname) : null;

  // Opening a module or lesson from another track switches to that track.
  useEffect(() => {
    if (here) setTrack(here);
  }, [here, pathname]);
  useEffect(() => saveTrack(track), [track]);

  const chooseTrack = (next) => {
    setTrack(next);
    scrollToTrack(next);
  };
  return <TrackContext.Provider value={{ track, chooseTrack }}>{children}</TrackContext.Provider>;
}

// Outside the provider (in some tests), the saved track is used and can't be changed.
export function useTrack() {
  return useContext(TrackContext) ?? { track: loadTrack(), chooseTrack: () => {} };
}
