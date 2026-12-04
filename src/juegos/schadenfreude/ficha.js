// Ficha de Schadenfreude (Yoshiharu Nakahara; Office Dog Games). Reglas oficiales.
// Es ligera a propósito: las pantallas se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, startGame, afterPlayerLeft, clasificacion, LIMITE } from './logica.js';

export default {
  id: 'schadenfreude',
  titulo: 'Schadenfreude',
  resumen: 'Bazas en las que gana la SEGUNDA carta más alta. Suma puntos sin pasarte de 40… y empuja a los demás a pasarse.',
  jugadores: '3–5',
  duracion: '20–30 min',
  color: '#c7323f',

  asientos: { tipo: 'individual', min: 3, max: 5 },

  reglas: [
    'Objetivo: acabar con la puntuación más alta SIN pasar de 40. Quien pasa de 40 cae en desgracia y no puede ganar.',
    'Hay 4 palos (rojo, azul, naranja y verde) con los valores -3, -2, -1 y del 1 al 9, y 2 Bufones: el 0 y el 10.',
    'Reparto: a 5 jugadores, 10 cartas a cada uno; a 4, 12 (sobran 2); a 3 se quitan los -2, -1 y 9 de cada palo y se reparten 12 (sobran 2).',
    'Quien abre juega la carta que quiera. Los demás, por turnos, tienen que seguir el palo si pueden; si no, juegan cualquier carta.',
    'Bufones: cuentan siempre como del palo de salida y se pueden jugar en cualquier baza, aunque tengas del palo (nunca es obligatorio jugarlos). Si se abre con un Bufón, la primera carta normal fija el palo.',
    'Gana la baza la SEGUNDA carta más alta del palo de salida (Bufones incluidos). Si solo hay una carta del palo, gana esa. Quien gana la baza abre la siguiente.',
    'El ganador se lleva su carta y las que no siguieron el palo (menos los Bufones) a su pila de puntuación, a la vista de todos. Las demás se descartan.',
    'Duplicados: si en tu pila quedan dos cartas del mismo valor, se descartan las dos (con tres iguales, se descartan dos y queda una).',
    'Al acabar las cartas, cada uno suma los valores de su pila a su puntuación. La puntuación nunca baja de 0.',
    `Si nadie pasa de ${LIMITE}, otra ronda. La abre quien tenga menos puntos; si hay empate en lo más bajo, se salta a esos y abre la siguiente puntuación más baja (si todos empatan, al azar). La primera ronda la abre alguien al azar.`,
    `Fin: en cuanto alguien pasa de ${LIMITE}. Gana la puntuación más alta de los que no pasan. Si hay empate en cabeza, esos quedan eliminados y gana la siguiente (puede que no gane nadie). Si todos pasan de ${LIMITE} a la vez, gana la más alta.`,
    'Opción «Ayuda»: los móviles y la tele muestran quién se llevaría la baza y qué cartas, y tu móvil marca en cada carta cuánto cambiaría tu pila si te la llevaras con ella.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [
    { id: 'ayuda', tipo: 'si-no', etiqueta: 'Ayuda: quién se lleva la baza', ayuda: 'Durante la baza se ve quién se la llevaría y qué cartas recogería, y en tu mano, cuánto cambiaría tu pila con cada carta.' },
  ],

  iniciar: (players, settings) => startGame(players, settings),
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    const top = clasificacion(state)[0];
    return {
      texto: state.phase === 'gameEnd' ? 'Partida terminada'
        : state.phase === 'play' ? `Ronda ${state.round || 1} · baza ${(state.trickN ?? 0) + 1} de ${state.hand}`
        : `Ronda ${state.round || 1}`,
      marcador: top && Object.values(state.score || {}).some((v) => v > 0) ? `${state.names?.[top.uid] || '?'} ${top.puntos}` : null,
      destacados: state.turn ? [state.turn] : [],
      etiquetaDestacado: 'le toca',
    };
  },
};
