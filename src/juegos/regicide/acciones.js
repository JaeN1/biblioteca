// Acciones del jugador: cada una es una transacción sobre el estado con las reglas puras de logica.js
import * as L from './logica.js';

const tx = async (net, code, fn) => (await net.transaction(`rooms/${code}/state`, fn)).committed;

export const atacar = (net, code, cartas) => tx(net, code, (cur) => L.atacar(cur, net.uid, cartas));
export const pasar = (net, code) => tx(net, code, (cur) => L.pasar(cur, net.uid));
export const defender = (net, code, cartas) => tx(net, code, (cur) => L.defender(cur, net.uid, cartas));
export const elegir = (net, code, uid) => tx(net, code, (cur) => L.elegirSiguiente(cur, net.uid, uid));
export const comodin = (net, code) => tx(net, code, (cur) => L.usarComodin(cur, net.uid));
export const deNuevo = (net, code, room) => tx(net, code, (cur) => L.empezarDeNuevo(cur, room.players));
