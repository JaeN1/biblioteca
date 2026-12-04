// Ficha de Skull King (Grandpa Beck's Games). Reglas del reglamento en castellano (edición 2021).
// Es ligera a propósito: las pantallas se cargan solo al entrar en una partida.
import { DEFAULT_SETTINGS, REPARTOS, startGame, afterPlayerLeft, clasificacion } from './logica.js';

export default {
  id: 'skull-king',
  titulo: 'Skull King',
  resumen: 'Bazas piratas: apuesta cuántas vas a ganar y acierta exacto. Piratas, sirenas y el Rey Calavera rompen las reglas.',
  jugadores: '3–8',
  duracion: '30–60 min',
  color: '#c92a2a',

  asientos: { tipo: 'individual', min: 3, max: 8 },

  reglas: [
    'Objetivo: acertar en cada ronda el número EXACTO de bazas que vas a ganar. Gana quien más puntos tenga al final.',
    'Se juegan 10 rondas: en la 1.ª se reparte 1 carta a cada uno, en la 2.ª 2… hasta 10 (a 8 jugadores las últimas rondas se quedan en 8 cartas para que haya para todos). Cada ronda abre un jugador distinto.',
    'Apuesta: mira tu mano y elige en el móvil cuántas bazas ganarás (de 0 al nº de cartas). Nadie ve las apuestas hasta que han apostado todos; hasta entonces puedes cambiarla.',
    'Palos: verde (loro), amarillo (cofre), lila (mapa) y negro (Jolly Roger), del 1 al 14. El negro es triunfo: cualquier negra gana a las otras tres.',
    'Hay que seguir el palo de la primera carta numerada si lo tienes. Las cartas especiales se pueden jugar siempre, aunque tengas el palo. La app solo te deja jugar las válidas.',
    'Gana la baza la carta más alta del palo de salida, salvo que haya negras (gana la negra más alta) o especiales.',
    'Huida 🏳️ (5): vale 0 y pierde siempre. Si todas son huidas, gana la primera.',
    'Pirata ⚔️ (5): gana a todas las numeradas y a las sirenas. Si hay varios, gana el primero.',
    'Tigresa 🐯: al jugarla eliges si es Pirata o Huida.',
    'Rey Calavera 💀: gana a todos los piratas y numeradas… pero pierde con la sirena.',
    'Sirena 🧜‍♀️ (2): gana a las numeradas, pierde con los piratas y captura al Rey Calavera. Si salen pirata, Rey y sirena, gana la sirena. Si hay dos, la primera.',
    'Si la baza la abre una huida, marca el palo el siguiente. Si la abre un personaje (pirata, Rey, sirena, Kraken, Ballena), no hay palo que seguir.',
    'Puntuación Rey Calavera: apuestas 1 o más y aciertas → 20 por baza; fallas → −10 por cada baza de diferencia. Apuestas 0 y aciertas → 10 × cartas de la ronda; fallas → −10 × cartas de la ronda.',
    'Bonificaciones (solo si aciertas tu apuesta): cada 14 de color que te lleves +10, el 14 negro +20, cada sirena capturada por tu pirata +20, cada pirata capturado por tu Rey Calavera +30, capturar al Rey con tu sirena +40.',
    'Puntuación Bribón (opción de sala): cada ronda vale 10 × cartas para todos. Aciertas → todo; fallas por 1 → la mitad (y la mitad del bonus); fallas por 2 o más → nada.',
    'Bribón con cañón (opción): tras ver las apuestas, cada uno elige en secreto Metralla (Bribón normal) o Bola de Cañón (15 × cartas si aciertas, 0 si fallas aunque sea por 1).',
    'Kraken 🐙 (opción): la baza se destruye y nadie la gana; abre la siguiente quien la habría ganado.',
    'Ballena Blanca 🐋 (opción): las especiales se destruyen y gana el número más alto, sea del palo que sea (empate: el primero). Si solo hay especiales, nadie gana y abre quien jugó la Ballena. Si salen Kraken y Ballena, manda la que se jugó después.',
    'Botín 🪙 (opción, 2 cartas): cuenta como huida. Te alías con quien se lleve la baza: si los dos acertáis la apuesta, +20 cada uno.',
    'Habilidades de piratas (opción): si GANAS una baza con un pirata, usas su habilidad en el momento. Rosie: eliges quién abre la siguiente. Bendt: robas 2 de las no repartidas y descartas 2. Bribón de Roatán: apuestas 0, 10 o 20 puntos a que aciertas. Juanita Jade: ves las cartas no repartidas. Harry el Gigante: cambias tu apuesta en ±1 (también tras la última baza).',
    'Reparto alternativo (opción): Quilla Pareja (2,2,4,4…10,10), Evitar la Pelea (6 a 10), Escaramuza Rápida (5 rondas de 5), Tablón de Borda (10 rondas de 10), Huracán (9,9,7,7…1,1) o Tras la Hora de Dormir (1 ronda de 1).',
  ],

  opcionesPorDefecto: DEFAULT_SETTINGS,
  opciones: [
    {
      id: 'puntuacion', tipo: 'elegir', etiqueta: 'Puntuación',
      valores: [{ v: 'calavera', t: 'Rey Calavera' }, { v: 'bribon', t: 'Bribón' }, { v: 'canon', t: 'Bribón con cañón' }],
    },
    { id: 'reparto', tipo: 'elegir', etiqueta: 'Reparto', valores: Object.entries(REPARTOS).map(([v, r]) => ({ v, t: r.nombre })) },
    { id: 'ayuda', tipo: 'si-no', etiqueta: 'Ayuda: quién se lleva la baza', ayuda: 'Durante la baza se ve quién se la llevaría y por qué.' },
    { id: 'kraken', tipo: 'si-no', etiqueta: 'Kraken', ayuda: 'Destruye la baza: nadie la gana.' },
    { id: 'ballena', tipo: 'si-no', etiqueta: 'Ballena Blanca', ayuda: 'Destruye las especiales: gana el número más alto.' },
    { id: 'botin', tipo: 'si-no', etiqueta: 'Botín', ayuda: 'Alianza con quien se lleve la baza: +20 a cada uno si los dos aciertan.' },
    { id: 'habilidades', tipo: 'si-no', etiqueta: 'Habilidades de piratas', ayuda: 'Ganar una baza con un pirata activa su habilidad.' },
  ],

  iniciar: (players, settings) => startGame(players, settings),
  alSalirJugador: (state, players, uid) => afterPlayerLeft(state, players, uid),
  resumenEstado(state) {
    if (!state || state.phase === 'lobby') return null;
    const top = clasificacion(state)[0];
    const r = `Ronda ${state.round || 1} de ${state.rondas || 10}`;
    return {
      texto: state.phase === 'gameEnd' ? 'Partida terminada'
        : state.phase === 'bid' ? `${r} · apostando`
        : state.phase === 'play' ? `${r} · baza ${Math.min((state.trickN ?? 0) + 1, state.hand)} de ${state.hand}`
        : r,
      marcador: top && Object.values(state.score || {}).some((v) => v) ? `${state.names?.[top.uid] || '?'} ${top.puntos}` : null,
      destacados: state.turn ? [state.turn] : [],
      etiquetaDestacado: 'le toca',
    };
  },
};
