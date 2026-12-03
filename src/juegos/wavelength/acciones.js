// Acciones del jugador: combinan la red con las reglas puras de logica.js
import * as L from './logica.js';
import { PARES } from './pares.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

// Objetivo de este turno, si este móvil es el del Psíquico (o null)
export const miObjetivo = (secret, s) => (secret && s && secret.key === L.turnKey(s) && typeof secret.objetivo === 'number' ? secret.objetivo : null);

export const par = (i) => (i === null || i === undefined ? null : PARES[i] || null);

// ---------- Psíquico ----------

export const ponerCarta = (net, code) => tx(net, code, (s) => L.ponerCarta(s, net.uid, PARES.length));

// El objetivo se sortea en el móvil del Psíquico y solo lo lee él
export const sortearObjetivo = (net, code, s) =>
  net.set(`secrets/${code}/${net.uid}`, { key: L.turnKey(s), objetivo: L.sortearObjetivo() });

export const elegirPar = (net, code, k) => tx(net, code, (s) => L.elegirPar(s, net.uid, k));

export const darPista = (net, code, texto, secret) =>
  tx(net, code, (s) => L.darPista(s, net.uid, texto, miObjetivo(secret, s) !== null));

export function revelar(net, code, secret) {
  return tx(net, code, (s) => {
    const obj = miObjetivo(secret, s);
    return obj === null ? undefined : L.revelar(s, net.uid, obj);
  });
}

// ---------- equipos ----------

// Mueve el dial compartido (sin transacción: es un número que se pisa, y se envía a ráfagas)
export const moverDial = (net, code, v) => net.set(`rooms/${code}/state/dial`, L.clamp(v));

export const fijarDial = (net, code, team, dial, players) =>
  tx(net, code, (s) => L.fijarDial(s, net.uid, team, dial, players));

export const elegirLado = (net, code, team, lado) => tx(net, code, (s) => L.elegirLado(s, net.uid, team, lado));

export const siguienteTurno = (net, code, room) => tx(net, code, (s) => L.siguienteTurno(s, room.players));

export const repetirTurno = (net, code, room) => tx(net, code, (s) => L.repetirTurno(s, room.players));
