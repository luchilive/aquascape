// Couleur d'une rampe haut de gamme selon l'heure (heure locale décimale). Valeurs de DESIGN (rendu), pas des mesures de spectre.
const KEYS: [number, string][] = [[0, '#1d2f6b'], [5.5, '#2c3f86'], [6.5, '#ff9a4d'], [8, '#ffd9a8'], [10, '#fff4e6'], [13, '#e4efff'], [16, '#fff0d8'], [18.5, '#ffb066'], [20, '#ff7a4a'], [21.5, '#3a4590'], [24, '#1d2f6b']];
const KEYS_SEA: [number, string][] = [[0, '#14246e'], [5.5, '#1f3a9a'], [6.5, '#5d8cff'], [8, '#bcd6ff'], [10, '#e6f1ff'], [13, '#d6e8ff'], [16, '#cfe2ff'], [18.5, '#7aa6ff'], [20, '#4d6ef0'], [21.5, '#26358f'], [24, '#14246e']];
const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
export function lampColor(hour: number, marine = false): string {
  const K = marine ? KEYS_SEA : KEYS; const h = ((hour % 24) + 24) % 24;
  let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++;
  const [h0, c0] = K[i], [h1, c1] = K[i + 1]; const f = (h - h0) / (h1 - h0); const a = rgb(c0), b = rgb(c1);
  return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * f).toString(16).padStart(2, '0')).join('');
}
