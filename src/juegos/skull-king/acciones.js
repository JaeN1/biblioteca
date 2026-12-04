// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

const vale = (secret, s) => secret && s?.gameId && secret.key === L.roundKey(s);
// Mano repartida a este jugador en la ronda en curso (o null si aún no ha llegado)
export const miMano = (secret, s) => (vale(secret, s) ? L.cartas(secret.mano) : null);
// Cartas no repartidas (solo con «Habilidades de piratas»), sin las que ya robó Bendt
export const miResto = (secret, s) => (vale(secret, s) ? L.cartas(secret.resto).slice(s.robadas || 0) : []);

// El primer móvil que lo consigue baraja, escribe la mano de cada uno en su zona privada y abre las apuestas
export async function repartir(net, code) {
  const claimed = await net.transaction(`rooms/${code}/state`, (cur) => L.claimDeal(cur, net.uid));
  if (!claimed.committed) return false;
  const s = claimed.value;
  const key = L.roundKey(s);
  const { manos, resto } = L.repartir(s);
  const conResto = s.cfg?.habilidades ? resto.join(',') : null;
  const updates = {};
  for (const [u, mano] of Object.entries(manos)) updates[`secrets/${code}/${u}`] = { key, mano: mano.join(','), resto: conResto };
  await net.update(updates);
  return tx(net, code, (cur) => (cur && L.roundKey(cur) === key ? L.startBid(cur, net.uid) : undefined));
}

export const pujar = (net, code, n) => tx(net, code, (cur) => L.pujar(cur, net.uid, n));
export const elegirCanon = (net, code, v) => tx(net, code, (cur) => L.elegirCanon(cur, net.uid, v));
export const jugar = (net, code, c, mano) => tx(net, code, (cur) => L.jugar(cur, net.uid, c, mano));
export const habilidad = (net, code, dato) => tx(net, code, (cur) => L.resolverHab(cur, net.uid, dato));

// Bendt: el propio jugador reescribe su mano (puede escribir en su zona privada) y luego cierra la habilidad
export async function bendt(net, code, s, secret, robadas, descartes) {
  const mano = L.manoTrasBendt(miMano(secret, s), s, net.uid, robadas, descartes);
  if (!mano) return false;
  await net.update({ [`secrets/${code}/${net.uid}`]: { ...secret, mano: mano.join(',') } });
  return habilidad(net, code, robadas.length);
}

export const siguienteRonda = (net, code, room) => tx(net, code, (cur) => L.nextRound(cur, room.players));
export const repetirRonda = (net, code, room) => tx(net, code, (cur) => L.repetirRonda(cur, room.players));
