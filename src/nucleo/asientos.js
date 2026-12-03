// Cómo se sienta la gente en una sala, según la ficha del juego.
// Todos los tipos se reducen a «grupos de asientos»; el grupo de cada jugador se guarda en `team`.
//   { tipo: 'equipos', equipos: ['A', 'B'], min: 1, max: 5 }  → un grupo por equipo
//   { tipo: 'individual', min: 3, max: 8 }                     → un único grupo «J»
//   { tipo: 'duelo' }                                          → dos grupos de un asiento: «1» y «2»

export function grupos(ficha) {
  const a = ficha.asientos;
  if (a.tipo === 'equipos') {
    return a.equipos.map((id) => ({ id, label: `Equipo ${id}`, min: a.min, max: a.max }));
  }
  if (a.tipo === 'duelo') {
    return [{ id: '1', label: 'Jugador 1', min: 1, max: 1 }, { id: '2', label: 'Jugador 2', min: 1, max: 1 }];
  }
  return [{ id: 'J', label: 'Jugadores', min: a.min, max: a.max }];
}

export const enGrupo = (players, g) => Object.entries(players || {})
  .filter(([, p]) => p.team === g).map(([uid, p]) => ({ uid, ...p }))
  .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));

export const hayHueco = (players, ficha, g) => enGrupo(players, g).length < grupos(ficha).find((x) => x.id === g).max;

export const sePuedeLanzar = (players, ficha) =>
  grupos(ficha).every((g) => { const n = enGrupo(players, g.id).length; return n >= g.min && n <= g.max; });

export function faltan(players, ficha) {
  const gs = grupos(ficha);
  if (ficha.asientos.tipo === 'duelo') return 'Faltan jugadores (2 asientos)';
  if (ficha.asientos.tipo === 'equipos') return `Faltan jugadores (mín. ${gs[0].min} por equipo)`;
  return `Faltan jugadores (mín. ${gs[0].min})`;
}
