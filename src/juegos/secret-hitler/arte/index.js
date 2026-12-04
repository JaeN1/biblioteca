// Arte de Secret Hitler (CC BY-NC-SA 4.0): ver LICENCIA.md en esta carpeta.
import rolDorso from './rol-dorso.webp';
import rolL from './rol-liberal.webp';
import rolF from './rol-fascista.webp';
import rolH from './rol-hitler.webp';
import partidoL from './partido-liberal.webp';
import partidoF from './partido-fascista.webp';
import polL from './politica-liberal.webp';
import polF from './politica-fascista.webp';
import votoJa from './voto-ja.webp';
import votoNein from './voto-nein.webp';
import tabLib from './tablero-liberal.webp';
import tabFas56 from './tablero-fascista-56.webp';
import tabFas78 from './tablero-fascista-78.webp';
import tabFas910 from './tablero-fascista-910.webp';

export default {
  rolDorso,
  rol: { L: rolL, F: rolF, H: rolH },
  partido: { L: partidoL, F: partidoF },
  politica: { L: polL, F: polF },
  voto: { ja: votoJa, nein: votoNein },
  // Tablero fascista según el número de jugadores (claves de L.tableroDe)
  tablero: { lib: tabLib, fas: { pequeno: tabFas56, mediano: tabFas78, grande: tabFas910 } },
};
