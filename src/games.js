// Catálogo de la biblioteca. Para añadir un juego, añade una entrada.
// `url` es relativa a esta web: ../triangulacion/ → https://jaen1.github.io/triangulacion/
// El juego recibe ?crear y crea la sala con el usuario que ha iniciado sesión aquí.
export const GAMES = [
  {
    id: 'triangulacion',
    title: 'Triangulación',
    tagline: 'Pistas por equipos: haz que tu equipo adivine el mensaje antes de que lo intercepten los rivales.',
    players: '4–10',
    time: '30–45 min',
    url: '../triangulacion/',
    color: '#ff7a5c',
  },
];
