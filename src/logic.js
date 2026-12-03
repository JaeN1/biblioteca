// Reglas compartidas con el juego (mismo cálculo que triangulacion/src/game/logic.js)

export const teamPlayers = (players, team) => Object.entries(players || {})
  .filter(([, p]) => p.team === team).map(([uid, p]) => ({ uid, ...p }))
  .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));

export const teamSizes = (players) => ({ A: teamPlayers(players, 'A').length, B: teamPlayers(players, 'B').length });

export function canStart(players, game) {
  const n = teamSizes(players);
  return ['A', 'B'].every((t) => n[t] >= game.minPerTeam && n[t] <= game.maxPerTeam);
}

// El Insider rota por orden de llegada dentro de cada equipo
export function pickInsiders(players, round) {
  const out = {};
  for (const t of ['A', 'B']) {
    const list = teamPlayers(players, t);
    out[t] = list.length ? list[(round - 1) % list.length].uid : null;
  }
  return out;
}

export function startState(players, settings, game) {
  return {
    phase: 'write',
    gameId: Math.random().toString(36).slice(2, 8),
    cfg: { ...game.defaults, ...(settings || {}) },
    round: 1,
    insiders: pickInsiders(players, 1),
    score: { A: 0, B: 0 },
  };
}

// Si se expulsa a un Insider en plena ronda, la ronda vuelve a empezar con otro Insider
export function needsRestart(s, uid) {
  if (!s || !Object.values(s.insiders || {}).includes(uid)) return false;
  return s.phase === 'write' || s.phase === 'guess' || (s.phase === 'turnEnd' && (s.turnIdx ?? 0) === 0);
}

export function restartRound(s, players) {
  const round = s.round || 1;
  return {
    phase: 'write', gameId: s.gameId, cfg: s.cfg || null, round, retry: (s.retry || 0) + 1,
    insiders: pickInsiders(players, round), score: s.score || null, used: s.used || null, history: s.history || null,
  };
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newCode() {
  return [...crypto.getRandomValues(new Uint32Array(6))].map((n) => CODE_ALPHABET[n % CODE_ALPHABET.length]).join('');
}
