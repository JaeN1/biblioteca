// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

// Mano repartida a este jugador en la ronda en curso (o null si aún no ha llegado)
export function miMano(secret, s) {
  return secret && s?.gameId && secret.key === L.roundKey(s) ? L.numeros(secret.mano) : null;
}

// El primer móvil que lo consigue baraja, escribe la mano de cada uno en su zona privada y abre la ronda
export async function repartir(net, code) {
  const claimed = await net.transaction(`rooms/${code}/state`, (cur) => L.claimDeal(cur, net.uid));
  if (!claimed.committed) return false;
  const s = claimed.value;
  const key = L.roundKey(s);
  const { manos, abre } = L.repartir(s);
  const updates = {};
  for (const [u, mano] of Object.entries(manos)) updates[`secrets/${code}/${u}`] = { key, mano: mano.join(',') };
  await net.update(updates);
  return tx(net, code, (cur) => (cur && L.roundKey(cur) === key ? L.startPlay(cur, net.uid, abre) : undefined));
}

export const jugar = (net, code, n, mano) => tx(net, code, (cur) => L.jugar(cur, net.uid, n, mano));
export const siguienteRonda = (net, code, room) => tx(net, code, (cur) => L.nextRound(cur, room.players));
export const repetirRonda = (net, code, room) => tx(net, code, (cur) => L.repetirRonda(cur, room.players));
