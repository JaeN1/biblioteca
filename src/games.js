// Catálogo de la biblioteca. Para añadir un juego, añade una entrada.
// `url` es relativa a esta web: ../triangulacion/ → https://jaen1.github.io/triangulacion/
// `rooms` es el nodo de la base de datos donde viven sus salas.
export const GAMES = [
  {
    id: 'triangulacion',
    title: 'Triangulación',
    tagline: 'Pistas por equipos: haz que tu equipo adivine el mensaje antes de que lo intercepten los rivales.',
    players: '4–10',
    teams: 2,
    minPerTeam: 2,
    maxPerTeam: 5,
    time: '30–45 min',
    url: '../triangulacion/',
    rooms: 'rooms',
    color: '#ff7a5c',
    rules: [
      'Dos equipos. En cada ronda, cada equipo tiene un Insider que recibe una carta con 6 nombres propios y elige uno en secreto.',
      'El Insider escribe 3 pistas (A, B y C). Ninguna puede contener una palabra del mensaje.',
      'Los rivales destapan una pista e intentan adivinar. Si fallan, destapan otra y vuelven a intentarlo.',
      'Si los rivales fallan dos veces, el equipo del Insider destapa la última pista y responde con las tres a la vista.',
      'Si los rivales aciertan, interceptan el mensaje y se llevan el punto. Si acierta el equipo, el punto es suyo. Si el equipo falla, el punto es para los rivales.',
      'Gana el primer equipo que llega a los puntos acordados (4 por defecto).',
    ],
    defaults: { casual: false, lastChance: false, target: 4 },
  },
];
