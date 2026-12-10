// Point d'entrée : une partie sans aquarium montre d'abord l'écran de départ (aucune scène 3D inutile), sinon la scène 3D.
import { session } from './session';
void (session.needsTank ? import('./start') : import('./main'));
