// Ficha de Secret Hitler (Mike Boxleiter, Tommy Maranges, Max Temkin; Goat, Wolf & Cabbage).
// El juego original se publica con licencia CC BY-NC-SA 4.0. Es ligera a propósito: las pantallas
// se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, MIN_JUGADORES, MAX_JUGADORES, startGame, afterPlayerLeft, vivos } from './logica.js';

const FASES = {
  reparto: 'Repartiendo roles',
  nominar: 'Eligiendo canciller',
  votar: 'Votación',
  gobierno: 'Gobierno aprobado',
  legPres: 'Sesión legislativa',
  legCanc: 'Sesión legislativa',
  veto: 'Veto',
  caos: 'Caos',
  poder: 'Acción ejecutiva',
  ejecutando: 'Ejecución',
};

export default {
  id: 'secret-hitler',
  titulo: 'Secret Hitler',
  resumen: 'Roles ocultos en la Alemania de 1932: los liberales intentan frenar a los fascistas… y descubrir quién es Hitler.',
  jugadores: '5–10',
  duracion: '45 min',
  color: '#d9532e',

  asientos: { tipo: 'individual', min: MIN_JUGADORES, max: MAX_JUGADORES },

  reglas: [
    'Cada jugador recibe en secreto un rol: Liberal, Fascista o Hitler. Los fascistas saben quién es Hitler; Hitler solo conoce a su fascista en partidas de 5 y 6. Los liberales no saben nada.',
    'Reparto: 5 jugadores, 3 liberales + 1 fascista + Hitler; 6: 4 + 1 + H; 7: 4 + 2 + H; 8: 5 + 2 + H; 9: 5 + 3 + H; 10: 6 + 3 + H.',
    'Ganan los liberales con 5 políticas liberales o si ejecutan a Hitler. Ganan los fascistas con 6 políticas fascistas o si Hitler es elegido canciller después de la 3.ª política fascista.',
    'Elecciones: la presidencia rota por la mesa. El candidato a presidente propone canciller (no puede ser el último canciller ni, con más de 5 vivos, el último presidente). Todos votan ¡Ja! o ¡Nein! a la vez: con más de la mitad de «Ja», hay gobierno.',
    'Si se rechazan 3 gobiernos seguidos, el pueblo aprueba la política de arriba del mazo (sin poderes) y cualquiera vuelve a poder ser canciller.',
    'Sesión legislativa: el presidente roba 3 políticas, descarta 1 en secreto y pasa 2 al canciller, que aprueba 1. Mientras tanto, ni presidente ni canciller pueden hablar. Después pueden contar lo que quieran… o mentir.',
    'Algunas políticas fascistas dan un poder al presidente: investigar la lealtad de un jugador, convocar elecciones especiales, prever las 3 políticas de arriba del mazo o ejecutar a un jugador. Dependen del número de jugadores (se ven en el tablero).',
    'Un jugador ejecutado no puede hablar, votar ni formar gobierno. Si era Hitler, ganan los liberales; si no, no se desvela su rol.',
    'Derecho a veto: desde la 5.ª política fascista, el canciller puede proponer vetar las dos políticas; si el presidente acepta, se descartan y el contador de elecciones avanza.',
    'Arte: Secret Hitler © Goat, Wolf & Cabbage (secrethitler.com), adaptado del port de Tabletop Simulator de FragaholiC y de la versión vectorial de Lee Yingtong Li. Licencia CC BY-NC-SA 4.0.',
    'La app guarda los roles y el mazo en la tele (si hay una pantalla activa) o, si no, en el primer móvil. Se debate en persona; en el móvil solo se vota, se eligen políticas y se usan los poderes.',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [],

  iniciar: (players, settings) => startGame(players, settings),
  // Si sale alguien, la partida se anula y se desvelan los roles
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    return {
      texto: state.phase === 'gameEnd'
        ? (state.ganador === 'liberales' ? 'Ganan los liberales' : state.ganador === 'fascistas' ? 'Ganan los fascistas' : 'Partida anulada')
        : FASES[state.phase] || '',
      marcador: `🕊 ${state.lib ?? 0}/5 · 💀 ${state.fas ?? 0}/6`,
      destacados: state.phase === 'votar' ? vivos(state).filter((u) => !state.votos?.[u]) : [],
      etiquetaDestacado: 'votando',
    };
  },
};
