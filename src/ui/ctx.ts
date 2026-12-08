import type { Game, Tank } from '../core/types';
import type { Mode, TankView } from '../render/view';
import type { Res } from '../sim/game';
import { toast } from './dom';

/** Contexte partagé entre le shell (main.ts) et les panneaux. */
export interface App {
  g: Game; view: TankView;
  tank(): Tank;
  refresh(): void;              // met à jour le HUD
  setMode(m: Mode): void;
  openFish(id: number): void;
  persist(): void;
  newGame(): void;
  setWall(on: boolean): void;   // bascule Jeu <-> Fond d'écran
  isWall(): boolean;
}
export const app = {} as App;
export function say(r: Res): boolean { toast(r.msg, r.ok ? 'good' : 'bad'); app.refresh(); app.persist(); return r.ok; }
