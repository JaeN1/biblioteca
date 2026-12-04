// Ficha de Regicide (Paul Abrahams, Luke Badger y Andy Richdale; Badgers From Mars). Cooperativo, 1–4.
// Es ligera a propósito: las pantallas se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, MIN_JUGADORES, MAX_JUGADORES, startGame, afterPlayerLeft, datosEnemigo, nombreCarta, totalCaidos, vidaRestante } from './logica.js';

export default {
  id: 'regicide',
  titulo: 'Regicide',
  resumen: 'Cooperativo con una baraja francesa: derrotad entre todos a las 12 figuras corruptas, de las Jotas a los Reyes.',
  jugadores: '1–4',
  duracion: '20–40 min',
  color: '#8f2f24',

  asientos: { tipo: 'individual', min: MIN_JUGADORES, max: MAX_JUGADORES },

  reglas: [
    'Cooperativo: ganáis juntos si derrotáis a los 12 enemigos del castillo (4 Jotas, luego 4 Reinas y por último 4 Reyes) y perdéis juntos si alguien no puede aguantar un ataque.',
    'Enemigos: Jota ataque 10 / vida 20; Reina 15 / 30; Rey 20 / 40. Cada enemigo es inmune a los poderes de las cartas de su palo (el número sí hace daño).',
    'Taberna: las cartas del 2 al 10, las 4 Mascotas (A) y los Bufones (1 a 3 jugadores, 2 a 4; ninguno a 1–2). Mano máxima: 8 (solo), 7, 6 o 5 cartas según seáis 1, 2, 3 o 4.',
    'Turno: 1) juega cartas o pasa; 2) se activan los poderes de sus palos; 3) se hace daño y, si llega a la vida del enemigo, cae; 4) si no ha caído, el enemigo te ataca y tienes que descartar cartas que sumen al menos su ataque.',
    '♥ Corazones: cura desde el descarte (se baraja el descarte y esa cantidad de cartas vuelve bocabajo debajo de la taberna). ♦ Diamantes: robáis esa cantidad de cartas, una cada uno empezando por quien juega, sin pasar de la mano máxima.',
    '♣ Tréboles: daño doble. ♠ Picas: reducen el ataque del enemigo esa cantidad; se acumulan hasta que cae.',
    'Mascotas (A): valen 1 y se pueden jugar solas o con otra carta cualquiera (no con el Bufón); suman su valor y se aplican los dos poderes por el total.',
    'Combos: 2, 3 o 4 cartas del mismo número que sumen 10 o menos (parejas de 2, 3, 4 o 5; tríos de 2 o 3; cuatro 2). Los poderes se resuelven por el total.',
    'Bufón: se juega solo, no hace daño y anula la inmunidad del enemigo. No hay ataque: quien lo juega elige quién va después (incluso él). Hasta entonces podéis decir en voz alta si tenéis una buena jugada o preferís no ir, sin revelar cartas.',
    'Enemigo derrotado: si el daño es exacto, se pone bocabajo encima de la taberna (en la mano: Jota 10, Reina 15, Rey 20); si no, al descarte. Quien lo derrota no recibe daño y empieza contra el siguiente.',
    'Pasar: se salta al paso 4. No se puede si todos los demás han pasado en su último turno, ni en solitario.',
    'Perdéis si alguien no puede descartar lo suficiente para aguantar un ataque o no puede jugar ni pasar en su turno.',
    'Comunicación: no se puede decir ni insinuar nada de vuestra mano; solo información pública (cuántas cartas tenéis, cuántas quedan en la taberna…).',
    'Solitario: mano de 8 y sin Bufones en la taberna. Puedes dar la vuelta a un Bufón (2 por partida) al empezar el paso 1 o el paso 4 para descartar tu mano y robar 8. Victoria de oro sin usarlos, de plata con 1 y de bronce con 2.',
    'Opción «Ayuda»: al elegir cartas, la app te dice el ataque total, qué poderes se activan, si derrotas al enemigo (y si es justo) y cuánto daño recibirías después.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [
    { id: 'ayuda', tipo: 'si-no', etiqueta: 'Ayuda al elegir cartas', ayuda: 'Al elegir cartas se ve el ataque total, qué poderes se activan, si derrotas al enemigo y cuánto daño recibirías después.' },
  ],

  iniciar: (players, settings) => startGame(players, settings),
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    if (state.phase === 'gameEnd') return { texto: state.result?.gana ? '¡Victoria!' : 'Derrota', marcador: `${totalCaidos(state)}/12`, destacados: [] };
    const e = datosEnemigo(state.enemigo);
    return {
      texto: `${nombreCarta(state.enemigo)} · vida ${vidaRestante(state)}/${e?.vida}`,
      marcador: `${totalCaidos(state)}/12`,
      destacados: state.turn ? [state.turn] : [],
      etiquetaDestacado: 'le toca',
    };
  },
};
