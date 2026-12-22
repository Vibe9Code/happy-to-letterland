import { useEffect, useState } from 'react';
import type { GameId } from './games/registry';

export type Route =
  | { name: 'home' }
  | { name: 'game'; game: GameId }
  | { name: 'quest' }
  | { name: 'garden' }
  | { name: 'town' }
  | { name: 'parent' }
  | { name: 'book-buddy' };

export function routeToHash(r: Route): string {
  return r.name === 'game' ? `#/game/${r.game}` : r.name === 'home' ? '#/' : `#/${r.name}`;
}

function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/');
  switch (parts[0]) {
    case 'game':
      return parts[1] ? { name: 'game', game: parts[1] as GameId } : { name: 'home' };
    case 'quest':
    case 'garden':
    case 'town':
    case 'parent':
    case 'book-buddy':
      return { name: parts[0] };
    default:
      return { name: 'home' };
  }
}

/** Tiny hash router (works on GitHub Pages without server rewrites). */
export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const navigate = (r: Route) => {
    location.hash = routeToHash(r);
  };
  return [route, navigate];
}
