// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';
import * as M from './maestro.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

// Lo que el máster me ha escrito para esta partida (carta de identidad, políticas, prever, investigar)
export const miCarta = (secret, s) => (secret?.carta?.gk && secret.carta.gk === s?.gameId ? secret.carta : null);
export const deLaPeticion = (x, s) => (x?.gk === s?.gameId && x?.n === s?.pide?.n ? x : null);

// Pantalla que hará de máster: la primera activa
export function pantallaMaestra(room) {
  return Object.entries(room?.screens || {})
    .filter(([, sc]) => sc?.approved)
    .sort(([a, x], [b, y]) => (x.at ?? 0) - (y.at ?? 0) || a.localeCompare(b))[0]?.[0] || null;
}

export const elegirMaster = (net, code, room) =>
  tx(net, code, (cur) => L.claimMaster(cur, net.uid, pantallaMaestra(room) || net.uid));
export const tomarMaster = (net, code, anterior) => tx(net, code, (cur) => L.tomarMaster(cur, net.uid, anterior));

// El máster atiende la petición en curso: todo en una sola escritura
export async function atender(net, code, s, m) {
  const res = M.procesar(s, m);
  if (!res) return false;
  await net.update(M.escrituras(code, s, net.uid, res));
  return true;
}

export const resolver = (net, code, n, valor) => tx(net, code, (cur) => L.resolver(cur, n, valor));
export const nominar = (net, code, canc) => tx(net, code, (cur) => L.nominar(cur, net.uid, canc));
export const votar = (net, code, ja) => tx(net, code, (cur) => L.votar(cur, net.uid, ja));
export const descartar = (net, code, i) => tx(net, code, (cur) => L.descartarPres(cur, net.uid, i));
export const aprobar = (net, code, tipo) => tx(net, code, (cur) => L.aprobar(cur, net.uid, tipo));
export const pedirVeto = (net, code) => tx(net, code, (cur) => L.pedirVeto(cur, net.uid));
export const responderVeto = (net, code, si) => tx(net, code, (cur) => L.responderVeto(cur, net.uid, si));
export const investigar = (net, code, obj) => tx(net, code, (cur) => L.investigar(cur, net.uid, obj));
export const especial = (net, code, obj) => tx(net, code, (cur) => L.especial(cur, net.uid, obj));
export const ejecutar = (net, code, obj) => tx(net, code, (cur) => L.ejecutar(cur, net.uid, obj));
export const terminarPoder = (net, code) => tx(net, code, (cur) => L.terminarPoder(cur, net.uid));
