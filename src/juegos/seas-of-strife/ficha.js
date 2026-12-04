// Ficha de Seas of Strife (de Mark Major; antes «Strife» y «Texas Showdown»). Reglas «Strife» del autor.
// Es ligera a propósito: las pantallas se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, startGame, afterPlayerLeft, clasificacion } from './logica.js';

export default {
  id: 'seas-of-strife',
  titulo: 'Seas of Strife',
  resumen: 'Bazas al revés: llévate las menos posibles. Manda el palo con más cartas en la mesa… y cada Figura anula el suyo.',
  jugadores: '3–6',
  duracion: '30–45 min',
  color: '#2ec4b6',

  asientos: { tipo: 'individual', min: 3, max: 6 },

  reglas: [
    'Objetivo: llevarte el MENOR número de bazas. Cada baza que te llevas es 1 punto de penalización.',
    'Hay 60 cartas de 8 palos (colores), del 0 al 74. Cada palo tiene un número distinto de cartas: el naranja 11 (0–10) y el granate solo 4 (71–74).',
    'Se reparten todas las cartas: 15 por jugador a 4, 12 a 5 y 10 a 6. A 3 jugadores se quitan el naranja, el rojo y el gris, y cada uno tiene 10.',
    'Quien tiene el 0 abre la primera baza jugándolo (a 3 jugadores, el 31). Después se juega por turnos en el orden de la mesa.',
    'Hay que jugar una carta de algún palo que YA esté en la baza, si tienes. Si no tienes ninguno, juegas la que quieras. La app solo te deja jugar las cartas válidas.',
    'Cuando todos han jugado, manda el palo con MÁS cartas en la baza y se la lleva quien jugó la carta más alta de ese palo. Si varios palos empatan, gana la carta más alta de cualquiera de ellos.',
    'Figuras: la carta más alta de cada palo (10, 20, 29, 38, 47, 56, 65 y 74, con ★). Si se juega una Figura, su palo queda anulado: no cuenta para mandar y ninguna carta de ese palo gana la baza.',
    'Si todos los palos de la baza quedan anulados, se la lleva la carta más alta de la baza, sea del color que sea.',
    'Quien se lleva una baza abre la siguiente con la carta que quiera.',
    'Al acabar las cartas, cada uno suma 1 punto por baza. La partida termina cuando alguien llega a 15 puntos (a 3 o 4 jugadores), 12 (a 5) o 10 (a 6). Gana quien tenga MENOS.',
    'Desempate: si al terminar hay empate en cabeza, se juega otra ronda con todos y gana quien acabe con menos puntos, aunque no fuera de los empatados. Si vuelve a haber empate en cabeza, otra más.',
    'Opción «Ayuda»: los móviles y la tele muestran quién se lleva la baza mientras se juega, y tu móvil marca con ⚓ las cartas con las que ahora mismo te la llevarías.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [
    { id: 'ayuda', tipo: 'si-no', etiqueta: 'Ayuda: quién se lleva la baza', ayuda: 'Durante la baza se ve quién se la llevaría y por qué, y tu móvil marca con ⚓ las cartas con las que te la llevarías.' },
  ],

  iniciar: (players, settings) => startGame(players, settings),
  // Si sale alguien en plena ronda, la ronda se reparte de nuevo sin él
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    const top = clasificacion(state)[0];
    return {
      texto: state.phase === 'gameEnd' ? 'Partida terminada'
        : state.desempate && state.phase !== 'roundEnd' ? `Desempate · baza ${(state.trickN ?? 0) + 1} de ${state.hand}`
        : state.phase === 'play' ? `Ronda ${state.round || 1} · baza ${(state.trickN ?? 0) + 1} de ${state.hand}`
        : `Ronda ${state.round || 1}`,
      marcador: top && Object.values(state.score || {}).some((v) => v > 0) ? `${state.names?.[top.uid] || '?'} ${top.puntos} (menos)` : null,
      destacados: state.turn ? [state.turn] : [],
      etiquetaDestacado: 'le toca',
    };
  },
};
