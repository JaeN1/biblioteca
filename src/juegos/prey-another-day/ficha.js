// Ficha de Prey Another Day (Brett J. Gilbert & Matthew Dunstan; Edition Spielwiese / Pegasus, 2023).
// Reglas del reglamento original (en alemán, «Schnitzeljagd»). Es ligera a propósito: las pantallas
// se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, MIN_JUGADORES, MAX_JUGADORES, startGame, afterPlayerLeft, clasificacion, vivos, nombreAnimal } from './logica.js';

export default {
  id: 'prey-another-day',
  titulo: 'Prey Another Day',
  resumen: 'Escóndete o sal a cazar: cada uno elige un animal en secreto. Si eres el único que lo ha jugado, cazas… si no, te pueden cazar a ti.',
  jugadores: '2–5',
  duracion: '20 min',
  color: '#3d7a3a',

  asientos: { tipo: 'individual', min: MIN_JUGADORES, max: MAX_JUGADORES },

  reglas: [
    'Objetivo: ser el primero en reunir 5 fichas de comida 🍖.',
    'Cada uno tiene los mismos 5 animales: Oso (1), Lobo (2), Lince (3), Búho (4) y Ratón (5).',
    'La partida va por rondas, y cada ronda tiene de 1 a 3 cacerías. Al empezar cada ronda, todos recuperan sus 5 animales.',
    '1. Elegir animal: cada uno elige en secreto en su móvil uno de los animales que le quedan en la mano. Puedes cambiarlo hasta que elija el último.',
    '2. Cantar: la app canta los animales en orden, del oso al ratón. Al cantar uno, se revelan todos los que lo han jugado.',
    'Si no lo ha jugado nadie, no pasa nada.',
    'Si lo has jugado tú solo, sales a cazar: eliges un animal con número MÁS ALTO que el tuyo (el oso puede cazar a cualquiera; el lince, al búho o al ratón; el ratón no caza). Todos los que hayan jugado ese animal quedan comidos y fuera hasta el final de la ronda. Puedes cazar un animal que no haya jugado nadie: entonces no pasa nada.',
    'Si lo habéis jugado dos o más, no os ponéis de acuerdo, las presas se esconden y nadie caza… pero sobrevivís a la cacería.',
    'Se sigue cantando hasta que se han revelado todos los animales jugados.',
    '3. Fin de la cacería: los animales jugados se quedan en la mesa (bocarriba); solo puedes usar los que te quedan en la mano.',
    'Si queda un solo superviviente, la ronda acaba enseguida y se lleva 2 fichas de comida.',
    'Si sobreviven varios y aún no era la 3.ª cacería, los supervivientes juegan otra.',
    'Tras la 3.ª cacería, cada superviviente suma los números de sus 3 animales jugados. El que más suma se lleva 2 fichas (si hay empate, 2 cada uno de los empatados); el resto de supervivientes, 1. Los comidos, nada.',
    'Fin: gana quien llegue primero a 5 o más fichas. Si llegan varios a la vez, gana el que más tenga; si empatan en cabeza, se sigue jugando hasta que haya uno solo con más que nadie.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [],

  iniciar: (players, settings) => startGame(players, settings),
  // Si sale alguien en plena ronda, la ronda empieza de nuevo sin él
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    const top = clasificacion(state)[0];
    const r = `Ronda ${state.round || 1} · cacería ${state.hunt || 1} de 3`;
    return {
      texto: state.phase === 'gameEnd' ? 'Partida terminada'
        : state.phase === 'roundEnd' ? `Fin de la ronda ${state.round || 1}`
        : state.phase === 'elegir' ? `${r} · eligiendo`
        : state.phase === 'cazar' ? `${r} · caza ${nombreAnimal(state.llama).toLowerCase()}`
        : r,
      marcador: top && top.fichas ? `${state.names?.[top.uid] || '?'} 🍖${top.fichas}` : null,
      destacados: state.phase === 'elegir' ? vivos(state).filter((u) => !state.listos?.[u])
        : state.phase === 'cazar' ? [state.cazador] : [],
      etiquetaDestacado: state.phase === 'cazar' ? 'cazando' : 'eligiendo',
    };
  },
};
