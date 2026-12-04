// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

// El animal que he escondido en esta cacería (o null si aún no he elegido)
export function miCarta(secret, s) {
  return secret && s?.gameId && secret.key === L.huntKey(s) ? Number(secret.carta) : null;
}

// Elegir: primero a mi zona privada (solo la leo yo) y luego «ya he elegido» en el estado
export async function elegir(net, code, s, carta) {
  if (!L.manoDe(s, net.uid).includes(carta)) return false;
  await net.set(`secrets/${code}/${net.uid}`, { key: L.huntKey(s), carta });
  return tx(net, code, (cur) => (cur && L.huntKey(cur) === L.huntKey(s) ? L.listo(cur, net.uid) : undefined));
}

export const responder = (net, code, carta) => tx(net, code, (cur) => L.responder(cur, net.uid, carta));
export const cazar = (net, code, presa) => tx(net, code, (cur) => L.cazar(cur, net.uid, presa));
export const siguienteRonda = (net, code, room) => tx(net, code, (cur) => L.nextRound(cur, room.players));
export const repetirRonda = (net, code, room) => tx(net, code, (cur) => L.repetirRonda(cur, room.players));
