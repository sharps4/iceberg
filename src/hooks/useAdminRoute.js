import { useCallback, useEffect, useState } from 'react';

const ANCRE = '#admin';

function estAdmin() {
  return window.location.hash.toLowerCase() === ANCRE;
}

/**
 * Le panel s'ouvre en ajoutant `#admin` à l'URL du site.
 * Pas de routeur : une ancre suffit, et le bouton retour du navigateur
 * referme le panel comme on s'y attend.
 */
export default function useAdminRoute() {
  const [ouvert, setOuvert] = useState(estAdmin);

  useEffect(() => {
    const surChangement = () => setOuvert(estAdmin());
    window.addEventListener('hashchange', surChangement);
    return () => window.removeEventListener('hashchange', surChangement);
  }, []);

  const fermer = useCallback(() => {
    if (estAdmin()) {
      // On retire l'ancre sans empiler une entrée d'historique de plus.
      const { pathname, search } = window.location;
      window.history.replaceState(null, '', pathname + search);
      setOuvert(false);
    }
  }, []);

  return { ouvert, fermer };
}
