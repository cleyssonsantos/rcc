import { useCallback, useEffect, useState } from 'react';
import { parseHash, toHash, type Route, type ViewId } from '../nav';

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((view: ViewId, param?: string) => {
    const hash = toHash({ view, param });
    if (window.location.hash.replace(/^#/, '') === hash) {
      setRoute({ view, param });
    } else if (hash === '') {
      history.pushState(null, '', window.location.pathname + window.location.search);
      setRoute({ view: 'home' });
    } else {
      window.location.hash = hash;
    }
  }, []);

  return { route, navigate };
}
