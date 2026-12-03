// Ficha de Wavelength (de Wolfgang Warsch, Alex Hague y Justin Vickers / Palm Court).
// Es ligera a propósito: las pantallas y las cartas se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, startGame, afterPlayerLeft } from './logica.js';

const FASES = { pista: 'el Psíquico piensa', equipo: 'girando el dial', lado: '¿izquierda o derecha?', revelar: 'revelando', resultado: 'entre turnos' };

export default {
  id: 'wavelength',
  titulo: 'Wavelength',
  resumen: 'Leed la mente de vuestro Psíquico: una pista, un espectro entre dos ideas y un dial que girar entre todos.',
  jugadores: '2–12 móviles',
  duracion: '30–45 min',
  color: '#5aa9ff',

  asientos: { tipo: 'equipos', equipos: ['A', 'B'], min: 1, max: 6 },
  entrarConLaPartidaEmpezada: true,

  reglas: [
    'Dos equipos. En cada turno, un jugador del equipo es el Psíquico: saca una carta con dos espectros (por ejemplo, Frío ↔ Caliente) y elige uno.',
    'Su móvil le enseña dónde está la diana, escondida en un punto al azar del espectro. Nadie más la ve.',
    'El Psíquico da una pista que esté EN EL ESPECTRO justo donde está la diana. Por ejemplo, si está un poco hacia «Caliente», «Café» (caliente, pero no lo más caliente del mundo).',
    'Después de la pista, el Psíquico no puede decir nada, ni poner caras.',
    'Su equipo discute y gira el dial entre todos: cualquiera puede moverlo desde su móvil y todos lo ven moverse. Cuando estén de acuerdo, pulsan «¡Lo dejamos aquí!».',
    'El otro equipo apuesta si el centro de la diana está a la izquierda o a la derecha del dial.',
    'Se abre la pantalla: el equipo del Psíquico gana 2, 3 o 4 puntos según la cuña donde haya caído el dial (4 en el centro). El otro equipo gana 1 punto si acierta el lado, salvo que el dial haya caído en el centro.',
    'Remontada: si el equipo da en el centro (4) y aun así sigue perdiendo, vuelve a jugar con otro Psíquico.',
    'El equipo A empieza con 0 puntos y el B con 1. Gana quien tenga más puntos cuando un equipo llega a 10. Si empatan, muerte súbita: un turno más para cada equipo y gana quien más sume.',
    'Normas de la pista: una sola idea, algo que exista (aunque sea ficción), relacionada con la carta, sin palabras de la carta ni sinónimos y sin números. Mejor cinco palabras o menos, sin «muy» ni «un poco», y con nombres propios.',
    'Opción «Pista escrita»: el Psíquico la escribe y sale en todos los móviles y en la tele. Si no, la dice en voz alta.',
    'Basta un móvil por equipo: si el Psíquico es el único móvil de su equipo, después de la pista se lo pasa a sus compañeros para girar el dial.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [
    { id: 'pistaEscrita', tipo: 'si-no', etiqueta: 'Pista escrita', ayuda: 'El Psíquico escribe la pista y sale en todos los móviles y en la tele. Si no, la dice en voz alta.' },
    { id: 'target', tipo: 'numero', etiqueta: 'Puntos para ganar', valores: [6, 8, 10, 12, 15] },
  ],

  iniciar: (players, settings) => startGame(players, settings),
  // Si sale el Psíquico en pleno turno, el turno pasa a otro Psíquico de su equipo
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    return {
      texto: state.phase === 'gameEnd' ? 'Partida terminada' : `Turno ${state.turno || 1} · ${FASES[state.phase] || ''}`,
      marcador: state.score ? `A ${state.score.A ?? 0} · ${state.score.B ?? 0} B` : null,
      destacados: state.psiquico ? [state.psiquico] : [],
      etiquetaDestacado: 'Psíquico',
    };
  },
};
