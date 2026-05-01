import { useEffect, useState } from 'react';

/** Tiny hash router. Routes look like #/founder, #/commercial, #/apply, #/recrutement. */
export function getRoute(): string {
  const h = window.location.hash || '#/';
  return h.startsWith('#') ? h.slice(1) : h;
}

export function useRoute(): string {
  const [route, setRoute] = useState<string>(getRoute());
  useEffect(() => {
    const onHash = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}

export function navigate(path: string) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`;
}
