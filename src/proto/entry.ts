// Point d'entrée : une partie sans aquarium montre d'abord l'écran de départ (aucune scène 3D inutile), sinon la scène 3D.
import { session } from './session';
// PWA : service worker généré au build (vite.config.ts), seulement en production ; mise en cache du jeu et des modèles pour le hors ligne.
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
void (session.needsTank ? import('./start') : import('./main'));
